import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errorMessages';
import type { User, NicheType } from '@/types';
import { toast } from 'sonner';
import {
  storeCredentials,
  getStoredCredentials,
  storeUser,
  getStoredUser,
  storeSession,
  getStoredSession,
  clearAllStoredData,
  updateStoredUser,
  type StoredUser
} from '@/lib/auth/simpleAuth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, data: { name: string; niche_type: NicheType }) => Promise<{ error: any, user: any }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: any }>;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      // Add environment validation at runtime
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseKey || supabaseUrl === 'undefined' || supabaseKey === 'undefined') {
        console.error('❌ AUTH CONTEXT: Missing Supabase environment variables');
        setLoading(false);
        return;
      }
      
      // First, check if we have a valid Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      // Check for invalid refresh token errors
      if (sessionError && (
        sessionError.message.includes('Refresh Token Not Found') || 
        sessionError.message.includes('Invalid Refresh Token')
      )) {
        console.log('Invalid refresh token detected, clearing stored data');
        clearAllStoredData();
        setUser(null);
        setLoading(false);
        return;
      }
      
      if (session?.user && !sessionError) {
        // We have a valid session, load user profile
        await loadUserProfile(session.user.id);
      } else {
        // No valid session, try auto-login with stored credentials
        const storedCredentials = getStoredCredentials();
        if (storedCredentials) {
          console.log('Attempting auto-login...');
          const { error } = await signIn(storedCredentials.email, storedCredentials.password);
          if (error) {
            console.log('Auto-login failed, clearing stored credentials');
            clearAllStoredData();
            // If auto-login fails due to blocked user, don't show error toast
            if (!error.includes('bloqueada')) {
              console.error('Auto-login error:', error);
            }
          }
        } else {
          // Check if we have stored user data (for offline mode)
          const storedUser = getStoredUser();
          if (storedUser && !storedUser.is_blocked) {
            setUser(storedUser as User);
          } else if (storedUser?.is_blocked) {
            // Clear stored data if user is blocked
            clearAllStoredData();
          }
        }
      }
    } catch (error) {
      console.error('❌ AUTH INITIALIZATION ERROR:', error);
      
      // Check if it's a Supabase configuration error
      if (error instanceof Error && error.message.includes('VITE_SUPABASE')) {
        console.error('This appears to be a configuration error. Please check your environment variables.');
      }
      
      clearAllStoredData();
    } finally {
      setLoading(false);
    }
  };

  const loadUserProfile = async (userId: string) => {
    try {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (userError) {
        console.error('User profile error:', userError);
        throw userError;
      }
      
      if (userData) {
        setUser(userData);
        storeUser(userData);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ 
        email, 
        password 
      });

      if (error) {
        console.error('Sign in error:', error);
        return { error: getErrorMessage(error) };
      }

      if (data.user && data.session) {
        // Check if user is blocked before allowing login
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('is_blocked, name')
          .eq('id', data.user.id)
          .single();

        if (userError) {
          console.error('Error checking user status:', userError);
          // Sign out the user since we can't verify their status
          await supabase.auth.signOut();
          return { error: 'Erro ao verificar status do usuário. Tente novamente.' };
        }

        if (userData?.is_blocked) {
          // Sign out the user immediately
          await supabase.auth.signOut();
          return { 
            error: 'Sua conta está bloqueada. Entre em contato com o administrador do sistema para mais informações.' 
          };
        }

        // Store credentials for auto-login
        storeCredentials(email, password);
        storeSession(data.session.access_token);
        
        // Load and store user profile
        await loadUserProfile(data.user.id);
      }

      return { error: null };
    } catch (error) {
      console.error('Unexpected sign in error:', error);
      return { error: getErrorMessage(error) };
    }
  };

  const signUp = async (email: string, password: string, userData: { name: string; niche_type: NicheType }) => {
    try {
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
        options: {
          data: {
            name: userData.name,
            role: 'corretor',
            niche_type: userData.niche_type
          }
        }
      });

      if (error) {
        return { error: getErrorMessage(error), user: null };
      }

      if (!data.user) {
        return { 
          error: 'Nenhum dado de usuário retornado', 
          user: null 
        };
      }

      // Create user profile
      const { error: profileError } = await supabase
        .from('users')
        .insert([{
          id: data.user.id,
          email: email,
          name: userData.name,
          role: 'corretor',
          niche_type: userData.niche_type,
          listing_limit: 5,
          is_blocked: false
        }]);

      if (profileError) {
        // Check if the error is a duplicate key violation (user profile already exists)
        if (profileError.code === '23505') {
          // Profile already exists, treat as successful registration
          storeCredentials(email, password);
          return { error: null, user: data.user };
        }
        
        return { error: getErrorMessage(profileError), user: null };
      }

      // Store credentials and load profile
      storeCredentials(email, password);
      if (data.session) {
        storeSession(data.session.access_token);
      }
      
      // Load user profile
      await loadUserProfile(data.user.id);
      
      return { error: null, user: data.user };
    } catch (error) {
      return { error: getErrorMessage(error), user: null };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        return { error: getErrorMessage(error) };
      }

      return { error: null };
    } catch (error) {
      return { error: getErrorMessage(error) };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      clearAllStoredData();
      window.location.href = '/login';
    } catch (error) {
      console.error('Error signing out:', error);
      // Force clear even if signOut fails
      setUser(null);
      clearAllStoredData();
      window.location.href = '/login';
    }
  };

  const updateUser = (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      updateStoredUser(updates);
    }
  };

  // Listen for auth changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth event:', event);
        
        if (event === 'SIGNED_OUT') {
          setUser(null);
          clearAllStoredData();
        } else if (event === 'TOKEN_REFRESHED' && session) {
          storeSession(session.access_token);
        } else if (event === 'USER_UPDATED' && session?.user) {
          // Handle email confirmation or other user updates
          console.log('User updated, reloading profile...');
          try {
            await loadUserProfile(session.user.id);
            toast.success('Email confirmado com sucesso! Agora você pode fazer login com o novo email.');
          } catch (error) {
            console.error('Error reloading profile after user update:', error);
          }
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};