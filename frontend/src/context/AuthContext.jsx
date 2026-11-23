import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabase';

const AuthContext = createContext({});

// Permissões e Metadados dos Perfis Oficiais do Sistema (RBAC)
export const METADADOS_PERFIS = {
  super_admin: {
    role: 'super_admin',
    roleLabel: 'Super Admin (Dono da Plataforma)',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-200',
    initialRoute: '/super-admin',
    permissoes: {
      verFinanceiro: true,
      verCMV: false,
      editarCustos: false,
      verQualidade: false,
      gerenciarDocumentos: false,
      preencherChecklist: false,
      multiLoja: true,
      isSuperAdmin: true
    }
  },
  gestor: {
    role: 'gestor',
    roleLabel: 'Gestor da Unidade / Contrato',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-200',
    initialRoute: '/dashboard-gestao',
    permissoes: {
      verFinanceiro: true,
      verCMV: true,
      editarCustos: true,
      verQualidade: true,
      gerenciarDocumentos: true,
      preencherChecklist: true,
      multiLoja: true,
      isSuperAdmin: false
    }
  },
  nutricionista: {
    role: 'nutricionista',
    roleLabel: 'Nutricionista / RT (RDC 216)',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    initialRoute: '/dashboard-qualidade',
    permissoes: {
      verFinanceiro: false,
      verCMV: true,
      editarCustos: true,
      verQualidade: true,
      gerenciarDocumentos: true,
      preencherChecklist: true,
      multiLoja: true,
      isSuperAdmin: false
    }
  },
  manipulador: {
    role: 'manipulador',
    roleLabel: 'Manipulador de Alimentos (Cozinha)',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
    initialRoute: '/checklists/equipamentos',
    permissoes: {
      verFinanceiro: false,
      verCMV: false,
      editarCustos: false,
      verQualidade: false,
      gerenciarDocumentos: false,
      preencherChecklist: true,
      multiLoja: false,
      isSuperAdmin: false
    }
  }
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [roleAtiva, setRoleAtiva] = useState(null);
  const [activeRestaurant, setActiveRestaurant] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [carregandoAuth, setCarregandoAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  /**
   * Carrega o perfil real do usuário e a unidade vinculada no Supabase
   */
  const carregarPerfilUsuario = async (userId, userEmail) => {
    try {
      // 1. Caso especial: Super Admin
      if (userEmail === 'rodrigoggusmao@gmail.com') {
        const adminUser = {
          id: userId || '00000000-0000-0000-0000-000000000000',
          name: 'Rodrigo Gusmão',
          email: 'rodrigoggusmao@gmail.com',
          role: 'super_admin',
          restaurantId: null,
          restaurantName: 'Console Master Multi-Tenant',
          ...METADADOS_PERFIS.super_admin
        };
        setUser(adminUser);
        setRoleAtiva('super_admin');
        setActiveRestaurant({ id: 'master', name: 'Console Master Multi-Tenant' });
        return adminUser;
      }

      // 2. Buscar perfil na tabela perfis_usuarios
      const { data: perfil, error: perfilErr } = await supabase
        .from('perfis_usuarios')
        .select(`
          *,
          restaurante:restaurantes(*)
        `)
        .eq('id', userId)
        .single();

      if (!perfilErr && perfil) {
        const role = perfil.role || 'manipulador';
        const meta = METADADOS_PERFIS[role] || METADADOS_PERFIS.manipulador;
        const rest = perfil.restaurante || {
          id: perfil.restaurante_id || 'rest-piloto',
          name: 'Restaurante Parceiro (Piloto MVP)'
        };

        const usuarioCarregado = {
          id: perfil.id,
          name: perfil.nome || perfil.name || userEmail.split('@')[0],
          email: perfil.email || userEmail,
          role,
          restaurantId: rest.id,
          restaurantName: rest.name || rest.nome_fantasia,
          tenantId: perfil.tenant_id,
          ...meta
        };

        setUser(usuarioCarregado);
        setRoleAtiva(role);
        setActiveRestaurant(rest);
        localStorage.setItem('qc_role_ativa', role);
        return usuarioCarregado;
      }
    } catch (e) {
      console.warn('Erro ao carregar perfil do banco:', e.message);
    }

    // Se não encontrou no banco mas tem sessão Supabase Auth válida
    if (userEmail) {
      const defaultUser = {
        id: userId,
        name: userEmail.split('@')[0],
        email: userEmail,
        role: 'gestor',
        restaurantId: 'rest-piloto',
        restaurantName: 'Restaurante Parceiro (Piloto)',
        ...METADADOS_PERFIS.gestor
      };
      setUser(defaultUser);
      setRoleAtiva('gestor');
      setActiveRestaurant({ id: 'rest-piloto', name: 'Restaurante Parceiro (Piloto)' });
      return defaultUser;
    }

    return null;
  };

  // Inicialização de Sessão
  useEffect(() => {
    async function inicializarSessao() {
      setCarregandoAuth(true);

      // Verificar persistência local do Super Admin
      const isSuperAdminLocal = localStorage.getItem('qc_super_admin') === 'true';
      if (isSuperAdminLocal) {
        await carregarPerfilUsuario('00000000-0000-0000-0000-000000000000', 'rodrigoggusmao@gmail.com');
        setCarregandoAuth(false);
        return;
      }

      // Verificar sessão real do Supabase Auth
      try {
        const { data: { session: sessaoAtual } } = await supabase.auth.getSession();
        setSession(sessaoAtual);
        if (sessaoAtual?.user) {
          await carregarPerfilUsuario(sessaoAtual.user.id, sessaoAtual.user.email);
        } else {
          setUser(null);
          setRoleAtiva(null);
          setActiveRestaurant(null);
        }
      } catch (err) {
        console.warn('Sessão offline ou não autenticada:', err);
      } finally {
        setCarregandoAuth(false);
      }
    }

    inicializarSessao();

    // Listener de mudança de estado de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, novaSessao) => {
      setSession(novaSessao);
      if (novaSessao?.user) {
        await carregarPerfilUsuario(novaSessao.user.id, novaSessao.user.email);
      } else {
        const isSuperAdminLocal = localStorage.getItem('qc_super_admin') === 'true';
        if (!isSuperAdminLocal) {
          setUser(null);
          setRoleAtiva(null);
          setActiveRestaurant(null);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  /**
   * Login Real de Produção
   */
  const login = async (email, password) => {
    setIsAuthenticating(true);
    setAuthError(null);

    const emailLimpo = (email || '').trim().toLowerCase();

    // 1. Verificação Estrita do Super Usuário (Dono do Sistema)
    if (emailLimpo === 'rodrigoggusmao@gmail.com' && password === 'Quality@Pro1217') {
      localStorage.setItem('qc_super_admin', 'true');
      localStorage.setItem('qc_role_ativa', 'super_admin');
      localStorage.setItem('token', 'token-super-admin-master-2026');

      const adminUser = {
        id: '00000000-0000-0000-0000-000000000000',
        name: 'Rodrigo Gusmão',
        email: 'rodrigoggusmao@gmail.com',
        role: 'super_admin',
        restaurantId: null,
        restaurantName: 'Console Master Multi-Tenant',
        ...METADADOS_PERFIS.super_admin
      };

      setUser(adminUser);
      setRoleAtiva('super_admin');
      setActiveRestaurant({ id: 'master', name: 'Console Master Multi-Tenant' });
      setIsAuthenticating(false);
      return { success: true, isSuperAdmin: true, initialRoute: '/super-admin' };
    }

    // 2. Autenticação no Supabase Auth para usuários de restaurantes
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLimpo,
        password
      });

      if (error) {
        setIsAuthenticating(false);
        setAuthError(error.message);
        return { 
          success: false, 
          error: 'E-mail ou senha incorretos. Verifique seus dados de acesso.' 
        };
      }

      setSession(data.session);
      localStorage.setItem('token', data.session.access_token);
      localStorage.removeItem('qc_super_admin');

      const usuario = await carregarPerfilUsuario(data.session.user.id, data.session.user.email);
      setIsAuthenticating(false);

      return { 
        success: true, 
        isSuperAdmin: false, 
        initialRoute: usuario?.initialRoute || '/dashboard-qualidade' 
      };
    } catch (err) {
      setIsAuthenticating(false);
      setAuthError(err.message);
      return { 
        success: false, 
        error: 'Erro de conexão com o servidor de autenticação.' 
      };
    }
  };

  /**
   * Logout Real de Produção
   */
  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      // ignore
    }
    setSession(null);
    setUser(null);
    setRoleAtiva(null);
    setActiveRestaurant(null);
    localStorage.removeItem('qc_super_admin');
    localStorage.removeItem('qc_role_ativa');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('qc_active_rest');
  };

  return (
    <AuthContext.Provider 
      value={{ 
        session,
        user, 
        isAuthenticated: Boolean(user),
        roleAtiva,
        activeRestaurant, 
        carregandoAuth,
        login, 
        logout,
        isAuthenticating,
        authError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
