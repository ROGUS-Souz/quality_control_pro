import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../services/supabase';

const AuthContext = createContext(null);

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
      isSuperAdmin: true,
    },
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
      isSuperAdmin: false,
    },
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
      isSuperAdmin: false,
    },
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
      isSuperAdmin: false,
    },
  },
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [roleAtiva, setRoleAtiva] = useState(null);
  const [activeRestaurant, setActiveRestaurant] = useState(null);
  const [modulosInclusos, setModulosInclusos] = useState([]);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [carregandoAuth, setCarregandoAuth] = useState(true);
  const [authError, setAuthError] = useState(null);
  const inflightProfileRef = useRef(null);

  const limparEstadoSessao = useCallback(() => {
    setSession(null);
    setUser(null);
    setRoleAtiva(null);
    setActiveRestaurant(null);
    setModulosInclusos([]);
    localStorage.removeItem('qc_super_admin');
    localStorage.removeItem('qc_role_ativa');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('qc_active_rest');
  }, []);

  /**
   * Carrega o perfil real do usuário autenticado via Supabase (fail-closed)
   */
  const carregarPerfilUsuario = useCallback(
    async (authUser) => {
      if (!authUser?.id) {
        limparEstadoSessao();
        return null;
      }

      if (inflightProfileRef.current?.userId === authUser.id) {
        return inflightProfileRef.current.promise;
      }

      const promise = (async () => {
        try {
          const { data: perfil, error: perfilErr } = await supabase
            .from('perfis_usuarios')
            .select(
              `
              *,
              restaurante:restaurantes(
                *,
                tenant:tenants(
                  *,
                  plano:planos(*)
                )
              )
            `
            )
            .eq('id', authUser.id)
            .maybeSingle();

          // Fallback seguro APENAS se app_metadata (assinado pelo servidor) indicar super_admin
          if ((!perfil || perfilErr) && authUser.app_metadata?.role === 'super_admin') {
            const adminUser = {
              id: authUser.id,
              name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Super Admin',
              email: authUser.email,
              restaurantId: null,
              restaurantName: 'Console Master Multi-Tenant',
              tenantId: null,
              ...METADADOS_PERFIS.super_admin,
            };
            setUser(adminUser);
            setRoleAtiva('super_admin');
            setActiveRestaurant(null);
            setModulosInclusos([]);
            return adminUser;
          }

          if (perfilErr || !perfil) {
            setAuthError('Perfil operacional não provisionado para esta conta.');
            await supabase.auth.signOut().catch(() => {});
            limparEstadoSessao();
            return null;
          }

          const role = METADADOS_PERFIS[perfil.role] ? perfil.role : 'manipulador';
          const meta = METADADOS_PERFIS[role];

          if (role === 'super_admin') {
            const adminUser = {
              id: perfil.id,
              name: perfil.nome || authUser.email?.split('@')[0] || 'Super Admin',
              email: perfil.email || authUser.email,
              restaurantId: null,
              restaurantName: 'Console Master Multi-Tenant',
              tenantId: null,
              ...meta,
            };
            setUser(adminUser);
            setRoleAtiva('super_admin');
            setActiveRestaurant(null);
            setModulosInclusos([]);
            return adminUser;
          }

          const restRaw = perfil.restaurante;
          const tenant = restRaw?.tenant || null;

          if (
            tenant &&
            (tenant.bloqueado_inadimplencia || tenant.status === 'suspenso' || tenant.status === 'cancelado')
          ) {
            setAuthError('Acesso suspenso para esta unidade. Entre em contato com o suporte administrativo.');
            await supabase.auth.signOut().catch(() => {});
            limparEstadoSessao();
            return null;
          }

          if (!restRaw?.id) {
            setAuthError('Nenhuma unidade operacional vinculada a este usuário.');
            await supabase.auth.signOut().catch(() => {});
            limparEstadoSessao();
            return null;
          }

          const restNormalized = {
            ...restRaw,
            id: restRaw.id,
            name: restRaw.name || restRaw.nome || restRaw.nome_fantasia || 'Unidade Operacional',
            cnpj: restRaw.cnpj || tenant?.cnpj || '',
          };

          const modulosPlano = Array.isArray(restRaw.modulos_customizados)
            ? restRaw.modulos_customizados
            : Array.isArray(tenant?.modulos_customizados)
              ? tenant.modulos_customizados
              : Array.isArray(tenant?.plano?.modulos_inclusos)
                ? tenant.plano.modulos_inclusos
                : [];

          const isMatriz = Boolean(
            restRaw.is_matriz || (restRaw.nome || restRaw.name || '').toLowerCase().includes('matriz')
          );

          const usuarioCarregado = {
            id: perfil.id,
            name: perfil.nome || authUser.email?.split('@')[0] || 'Operador',
            email: perfil.email || authUser.email,
            restaurantId: restNormalized.id,
            restaurantName: restNormalized.name,
            isMatriz,
            mustChangePassword: Boolean(authUser.user_metadata?.must_change_password || perfil.must_change_password),
            tenantId: perfil.tenant_id || restRaw.tenant_id || null,
            planoSlug: tenant?.plano?.slug || null,
            planoNome: tenant?.plano?.nome || null,
            ...meta,
          };

          setUser(usuarioCarregado);
          setRoleAtiva(role);
          setActiveRestaurant(restNormalized);
          setModulosInclusos(modulosPlano);
          setAuthError(null);
          return usuarioCarregado;
        } catch (e) {
          console.error('Erro ao carregar perfil autenticado:', e.message);
          setAuthError('Falha ao validar permissões da conta no servidor.');
          await supabase.auth.signOut().catch(() => {});
          limparEstadoSessao();
          return null;
        } finally {
          if (inflightProfileRef.current?.userId === authUser.id) {
            inflightProfileRef.current = null;
          }
        }
      })();

      inflightProfileRef.current = { userId: authUser.id, promise };
      return promise;
    },
    [limparEstadoSessao]
  );

  // Inicialização e listener de sessão real Supabase Auth
  useEffect(() => {
    let active = true;

    async function inicializarSessao() {
      setCarregandoAuth(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData?.session) {
          if (active) limparEstadoSessao();
          return;
        }

        const { data: userData, error: userErr } = await supabase.auth.getUser();
        if (userErr || !userData?.user) {
          await supabase.auth.signOut().catch(() => {});
          if (active) limparEstadoSessao();
          return;
        }

        if (active) {
          setSession(sessionData.session);
          await carregarPerfilUsuario(userData.user);
        }
      } catch (err) {
        console.warn('Sessão não autenticada:', err?.message);
        if (active) limparEstadoSessao();
      } finally {
        if (active) setCarregandoAuth(false);
      }
    }

    inicializarSessao();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, novaSessao) => {
      if (!active) return;

      if (event === 'SIGNED_OUT' || !novaSessao?.user) {
        limparEstadoSessao();
        return;
      }

      setSession(novaSessao);
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        await carregarPerfilUsuario(novaSessao.user);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [carregarPerfilUsuario, limparEstadoSessao]);

  /**
   * Login Real de Produção via Supabase Auth (sem credenciais hardcoded no cliente)
   */
  const login = async (email, password) => {
    setIsAuthenticating(true);
    setAuthError(null);

    const emailLimpo = (email || '').trim().toLowerCase();
    if (!emailLimpo || !password) {
      setIsAuthenticating(false);
      return { success: false, error: 'Informe e-mail e senha para entrar.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLimpo,
        password,
      });

      if (error || !data?.user || !data?.session) {
        setIsAuthenticating(false);
        const msg = 'E-mail ou senha incorretos. Verifique seus dados de acesso.';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      setSession(data.session);
      const usuario = await carregarPerfilUsuario(data.user);
      setIsAuthenticating(false);

      if (!usuario) {
        return {
          success: false,
          error: authError || 'Conta sem perfil operacional ativo ou unidade suspensa.',
        };
      }

      return {
        success: true,
        isSuperAdmin: usuario.role === 'super_admin',
        initialRoute: usuario.initialRoute,
      };
    } catch (err) {
      setIsAuthenticating(false);
      const msg = 'Erro de conexão com o servidor de autenticação.';
      setAuthError(err?.message || msg);
      return { success: false, error: msg };
    }
  };

  /**
   * Logout Real de Produção
   */
  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignora erro de rede ao encerrar sessão local
    }
    limparEstadoSessao();
  };

  const hasModule = useCallback(
    (moduleSlug) => {
      if (!moduleSlug) return true;
      if (roleAtiva === 'super_admin') return false;
      // Se o plano ainda não tiver array configurado no banco, libera apenas módulos essenciais base
      if (!modulosInclusos || modulosInclusos.length === 0) {
        return [
          'temperaturas_equipamentos',
          'oleo_fritura',
          'higienizacao_hortifruti',
          'documentacao',
          'estoque_validade_recebimento',
        ].includes(moduleSlug);
      }
      return modulosInclusos.includes(moduleSlug);
    },
    [modulosInclusos, roleAtiva]
  );

  const completeForcedPasswordChange = async (newPassword) => {
    if (!newPassword || newPassword.length < 8) {
      throw new Error('A nova senha deve ter no mínimo 8 caracteres.');
    }

    const { error: authErr } = await supabase.auth.updateUser({
      password: newPassword,
      data: { must_change_password: false },
    });

    if (authErr) {
      throw new Error(authErr.message || 'Não foi possível atualizar a senha.');
    }

    const { error: rpcErr } = await supabase.rpc('concluir_troca_senha_obrigatoria');
    if (rpcErr) {
      console.warn('Aviso ao concluir troca de senha no perfil:', rpcErr.message);
    }

    setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    return { success: true };
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isAuthenticated: Boolean(user),
        roleAtiva,
        activeRestaurant,
        modulosInclusos,
        hasModule,
        carregandoAuth,
        login,
        logout,
        completeForcedPasswordChange,
        isAuthenticating,
        authError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.');
  }
  return ctx;
};
