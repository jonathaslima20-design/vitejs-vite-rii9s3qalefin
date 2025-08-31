import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Loader2, Phone, Mail, Calendar, User, Shield, Users, CheckCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getInitials, formatPhone } from '@/lib/utils';
import { UserStats } from '@/components/admin/UserStats';

interface UserDetail {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  avatar_url?: string;
  bio?: string;
  whatsapp?: string;
  instagram?: string;
  location_url?: string;
  slug?: string;
  listing_limit: number;
  is_blocked: boolean;
  created_at: string;
  updated_at?: string;
  created_by?: string;
  creator?: {
    name: string;
    email: string;
  };
}

export default function UserDetailPage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [userDetail, setUserDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      fetchUserDetail();
    }
  }, [userId]);

  const fetchUserDetail = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('users')
        .select(`
          *,
          creator:created_by (
            name,
            email
          )
        `)
        .eq('id', userId)
        .single();

      if (error) throw error;

      // Check permissions
      const isOwner = data.id === currentUser?.id;
      const isAdmin = currentUser?.role === 'admin';
      
      let isPartnerAndCreator = false;
      if (currentUser?.role === 'parceiro') {
        isPartnerAndCreator = data.created_by === currentUser.id;
      }

      if (!isOwner && !isAdmin && !isPartnerAndCreator) {
        setError('Você não tem permissão para visualizar este usuário.');
        return;
      }

      setUserDetail(data);
    } catch (error: any) {
      console.error('Error fetching user detail:', error);
      setError('Erro ao carregar dados do usuário');
      toast.error('Erro ao carregar dados do usuário');
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Shield className="h-5 w-5 text-primary" />;
      case 'parceiro':
        return <Users className="h-5 w-5 text-blue-500" />;
      default:
        return <CheckCircle className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getRoleText = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Administrador';
      case 'parceiro':
        return 'Parceiro';
      default:
        return 'Vendedor';
    }
  };

  const handleGoBack = () => {
    navigate('/admin/users');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !userDetail) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" onClick={handleGoBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
        </div>
        
        <div className="flex flex-col items-center justify-center min-h-[300px]">
          <h2 className="text-xl font-semibold mb-2">Erro ao carregar usuário</h2>
          <p className="text-muted-foreground mb-4">
            {error || 'Usuário não encontrado'}
          </p>
          <Button onClick={handleGoBack}>
            Voltar para lista de usuários
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" onClick={handleGoBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <h1 className="text-3xl font-bold">Detalhes do Usuário</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Profile Card */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={userDetail.avatar_url} alt={userDetail.name} />
                  <AvatarFallback className="text-2xl">
                    {getInitials(userDetail.name)}
                  </AvatarFallback>
                </Avatar>
              </div>
              <CardTitle className="text-xl">{userDetail.name}</CardTitle>
              <div className="flex items-center justify-center gap-2 mt-2">
                {getRoleIcon(userDetail.role)}
                <span className="text-sm text-muted-foreground">
                  {getRoleText(userDetail.role)}
                </span>
                {userDetail.is_blocked && (
                  <Badge variant="destructive" className="ml-2">Bloqueado</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{userDetail.email}</span>
              </div>

              {userDetail.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{formatPhone(userDetail.phone)}</span>
                </div>
              )}

              {userDetail.whatsapp && (
                <div className="flex items-center gap-3">
                  <svg className="h-4 w-4 text-muted-foreground" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  <span className="text-sm">{formatPhone(userDetail.whatsapp)}</span>
                </div>
              )}

              {userDetail.slug && (
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <a 
                    href={`/${userDetail.slug}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    vitrineturbo.com/{userDetail.slug}
                  </a>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  Cadastrado em {format(new Date(userDetail.created_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </span>
              </div>

              {userDetail.creator && (
                <div>
                  <Separator className="my-4" />
                  <div className="text-sm">
                    <span className="text-muted-foreground">Criado por:</span>
                    <div className="mt-1">
                      <div className="font-medium">{userDetail.creator.name}</div>
                      <div className="text-muted-foreground">{userDetail.creator.email}</div>
                    </div>
                  </div>
                </div>
              )}

              {userDetail.bio && (
                <div>
                  <Separator className="my-4" />
                  <div className="text-sm">
                    <span className="text-muted-foreground">Biografia:</span>
                    <p className="mt-1">{userDetail.bio}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Statistics and Details */}
        <div className="lg:col-span-2">
          <UserStats userId={userDetail.id} />
        </div>
      </div>
    </div>
  );
}