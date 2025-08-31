import { createClient } from '@supabase/supabase-js';

// Get environment variables with fallbacks and validation
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

// Enhanced validation for environment variables
if (!supabaseUrl || !supabaseAnonKey || supabaseUrl === 'undefined' || supabaseAnonKey === 'undefined') {
  console.error('❌ SUPABASE CONFIGURATION ERROR:', {
    hasUrl: !!supabaseUrl,
    hasKey: !!supabaseAnonKey,
    urlValue: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : 'undefined',
    keyValue: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'undefined',
    environment: import.meta.env.MODE,
    allEnvVars: Object.keys(import.meta.env).filter(key => key.startsWith('VITE_'))
  });
  
  throw new Error(
    `❌ ERRO DE CONFIGURAÇÃO: Variáveis de ambiente do Supabase não encontradas ou inválidas.
    
    Verifique se as seguintes variáveis estão configuradas corretamente:
    - VITE_SUPABASE_URL: ${supabaseUrl ? 'Configurada' : 'NÃO ENCONTRADA'}
    - VITE_SUPABASE_ANON_KEY: ${supabaseAnonKey ? 'Configurada' : 'NÃO ENCONTRADA'}
    
    Ambiente atual: ${import.meta.env.MODE}
    
    Para resolver:
    1. Verifique se as variáveis estão no arquivo .env correto
    2. Certifique-se de que começam com VITE_
    3. Reinicie o servidor de desenvolvimento
    4. Em produção, configure as variáveis no painel de hospedagem`
  );
}

// Log successful configuration (only in development)
if (import.meta.env.DEV) {
  console.log('✅ SUPABASE CONFIGURED:', {
    url: `${supabaseUrl.substring(0, 30)}...`,
    keyLength: supabaseAnonKey.length,
    environment: import.meta.env.MODE
  });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: localStorage,
    flowType: 'pkce'
  },
  global: {
    headers: {
      'X-Client-Info': 'vitrineturbo-web'
    }
  },
  db: {
    schema: 'public'
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Add session change listener for debugging
supabase.auth.onAuthStateChange((event, session) => {
  if (process.env.NODE_ENV === 'development') {
    console.log('Auth state changed:', event, session?.user?.email);
  }
  
  if (event === 'TOKEN_REFRESHED') {
    if (process.env.NODE_ENV === 'development') {
      console.log('Token refreshed successfully');
    }
  }
  
  if (event === 'SIGNED_OUT') {
    if (process.env.NODE_ENV === 'development') {
      console.log('User signed out');
    }
    localStorage.clear(); // Clear all stored data on sign out
  }
});

export default supabase;