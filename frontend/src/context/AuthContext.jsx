import React, { createContext, useContext, useState, useEffect } from 'react';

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
      verCMV: true, // Pode ver custo de ficha para engenharia de cardápio, mas não faturamento da empresa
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
    id: 'rest-1',
    name: 'Unidade 01 - Centro (Matriz)',
    cnpj: '12.345.678/0001-90',
    cidade: 'Rio de Janeiro - RJ',
    cmvReal: 31.4,
    conformidadeSanitaria: 96.5
  },
  {
    id: 'rest-2',
    name: 'Unidade 02 - Barra da Tijuca',
    cnpj: '12.345.678/0002-71',
    cidade: 'Rio de Janeiro - RJ',
    cmvReal: 33.8,
    conformidadeSanitaria: 91.2
  },
  {
    id: 'rest-3',
    name: 'Unidade 03 - Ipanema Gourmet',
    cnpj: '12.345.678/0003-52',
    cidade: 'Rio de Janeiro - RJ',
    cmvReal: 29.8,
    conformidadeSanitaria: 98.0
  }
];

export function AuthProvider({ children }) {
  // Inicializa com Gestor para visão ampla do MVP, persistindo escolha do usuário
  const [roleAtiva, setRoleAtiva] = useState(() => {
    return localStorage.getItem('qc_role_ativa') || 'gestor';
  });

  const [activeRestaurant, setActiveRestaurant] = useState(() => {
    const savedRest = localStorage.getItem('qc_active_rest');
    if (savedRest) {
      try {
        return JSON.parse(savedRest);
      } catch (e) {
        // fallback
      }
    }
    return RESTAURANTES_REDE[0];
  });

  // Usuário derivado do perfil ativo
  const user = {
    ...PERFIS_SISTEMA[roleAtiva] || PERFIS_SISTEMA.gestor,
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

  const login = (userData, token) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    if (userData?.role && PERFIS_SISTEMA[userData.role]) {
      setRoleAtiva(userData.role);
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setRoleAtiva('manipulador');
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        roleAtiva,
        alternarPerfil,
        perfisDisponiveis: PERFIS_SISTEMA,
        activeRestaurant, 
        restaurantesRede: RESTAURANTES_REDE,
        alternarRestaurante,
        login, 
        logout 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
