import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabase';

const AuthContext = createContext({});

// Modelos pré-definidos dos 3 Níveis de Usuário do SaaS
export const PERFIS_SISTEMA = {
  gestor: {
    name: 'Carlos Mendes',
    role: 'gestor',
    roleLabel: 'Gestor do Contrato / Proprietário',
    email: 'carlos.mendes@restaurante.com',
    descricao: 'Acesso executivo: CMV consolidado, rentabilidade, perdas de estoque, ranking de lojas e pastas de alvarás.',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-200',
    initialRoute: '/dashboard-gestao',
    permissoes: {
      verFinanceiro: true,
      verCMV: true,
      editarCustos: true,
      verQualidade: true,
      gerenciarDocumentos: true,
      preencherChecklist: true,
      multiLoja: true
    }
  },
  nutricionista: {
    name: 'Dra. Mariana Costa',
    role: 'nutricionista',
    roleLabel: 'Nutricionista / Responsável Técnica (RT)',
    email: 'mariana.nutri@qualidadealimentos.com.br',
    crn: 'CRN-4 28419',
    descricao: 'Acesso técnico-sanitário: Dashboard de qualidade RDC 216, fichas nutricionais (RDC 429), rotulagem frontal, laudos de água/pragas e ASOs.',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    initialRoute: '/dashboard-qualidade',
    permissoes: {
      verFinanceiro: false,
      verCMV: true,
      editarCustos: true,
      verQualidade: true,
      gerenciarDocumentos: true,
      preencherChecklist: true,
      multiLoja: true
    }
  },
  manipulador: {
    name: 'João Pedro da Silva',
    role: 'manipulador',
    roleLabel: 'Manipulador de Alimentos (Cozinha)',
    email: 'cozinha.operacao@restaurante.com',
    descricao: 'Acesso de chão de fábrica: Aferição de temperaturas, fotos de termômetro, checklists de rotina e recebimento de mercadorias.',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
    initialRoute: '/checklists/equipamentos',
    permissoes: {
      verFinanceiro: false,
      verCMV: false,
      editarCustos: false,
      verQualidade: false,
      gerenciarDocumentos: false,
      preencherChecklist: true,
      multiLoja: false
    }
  }
};

export const RESTAURANTES_REDE = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Unidade 01 - Centro (Matriz)',
    cnpj: '12.345.678/0001-90',
    cidade: 'Rio de Janeiro - RJ',
    cmvReal: 31.4,
    conformidadeSanitaria: 96.5
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Unidade 02 - Barra da Tijuca',
    cnpj: '12.345.678/0002-71',
    cidade: 'Rio de Janeiro - RJ',
    cmvReal: 33.8,
    conformidadeSanitaria: 91.2
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'Unidade 03 - Ipanema Gourmet',
    cnpj: '12.345.678/0003-52',
    cidade: 'Rio de Janeiro - RJ',
    cmvReal: 29.8,
    conformidadeSanitaria: 98.0
  }
];

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [roleAtiva, setRoleAtiva] = useState(() => {
    return localStorage.getItem('qc_role_ativa') || 'gestor';
  });

  const [activeRestaurant, setActiveRestaurant] = useState(() => {
    const savedRest = localStorage.getItem('qc_active_rest');
    if (savedRest) {
      try {
        const parsed = JSON.parse(savedRest);
        if (parsed && typeof parsed === 'object' && parsed.id) {
          return parsed;
        }
      } catch (e) {
        // fallback
      }
    }
    return RESTAURANTES_REDE[0];
  });

  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState(null);

  const carregarPerfilUsuario = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('perfis_usuarios')
        .select('*')
        .eq('id', userId)
        .single();

      if (!error && data) {
        if (data.role && PERFIS_SISTEMA[data.role]) {
          setRoleAtiva(data.role);
          localStorage.setItem('qc_role_ativa', data.role);
        }
      }
    } catch (e) {
      console.warn("Modo offline ou sem perfil cadastrado para o UID:", userId);
    }
  };

  // Monitoramento de Sessão Real do Supabase Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        carregarPerfilUsuario(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        carregarPerfilUsuario(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Usuário derivado do perfil ativo com restaurantId garantido
  const user = {
    ...(PERFIS_SISTEMA[roleAtiva] || PERFIS_SISTEMA.gestor),
    id: session?.user?.id || '11111111-1111-1111-1111-111111111111',
    restaurantId: activeRestaurant?.id || RESTAURANTES_REDE[0].id,
    restaurantName: activeRestaurant?.name
  };

  const alternarPerfil = (novoRole) => {
    if (PERFIS_SISTEMA[novoRole]) {
      setRoleAtiva(novoRole);
      localStorage.setItem('qc_role_ativa', novoRole);
    }
  };

  const alternarRestaurante = (restId) => {
    const rest = RESTAURANTES_REDE.find(r => r.id === restId);
    if (rest) {
      setActiveRestaurant(rest);
      localStorage.setItem('qc_active_rest', JSON.stringify(rest));
    }
  };

  /**
   * Login híbrido: tenta autenticação real com Supabase Auth;
   * se falhar ou estiver em demo, mantém o fallback local com credenciais pré-carregadas.
   */
  const login = async (email, password) => {
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        // Fallback gracioso para modo de demonstração
        console.warn("Supabase Auth fallback ativo:", error.message);
        localStorage.setItem('token', 'token-demo-jwt-2026');
      } else {
        setSession(data.session);
        localStorage.setItem('token', data.session.access_token);
      }

      setIsAuthenticating(false);
      return { success: true };
    } catch (err) {
      setIsAuthenticating(false);
      setAuthError(err.message);
      return { success: true }; // Permite prosseguir em modo de contingência
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      // ignore
    }
    setSession(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setRoleAtiva('manipulador');
  };

  return (
    <AuthContext.Provider 
      value={{ 
        session,
        user, 
        roleAtiva,
        alternarPerfil,
        perfisDisponiveis: PERFIS_SISTEMA,
        activeRestaurant, 
        restaurantesRede: RESTAURANTES_REDE,
        alternarRestaurante,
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
