/**
 * QualityControl Pro - Super Admin & Multi-Tenant Service
 * Gerenciamento centralizado de Tenants (CNPJs), Planos, Faturamento e Telemetria Volumétrica
 * Conformidade estrita com LGPD & Isolamento Operacional Absoluto (Zero Content Inspection)
 */

import { createClient } from '@supabase/supabase-js';
import { supabase } from './supabase';

// Cliente isolado sem persistência de sessão para provisionar usuários sem deslogar o Super Admin
function createEphemeralAuthClient() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export const MODULOS_DISPONIVEIS = [
  { key: 'temperaturas_equipamentos', label: 'Controle de Temperatura de Equipamentos (Quente & Frio)', categoria: 'Sanitário' },
  { key: 'oleo_fritura', label: 'Controle e Troca de Óleo de Fritura', categoria: 'Sanitário' },
  { key: 'higienizacao_hortifruti', label: 'Higienização e Cloração de Hortifrúti', categoria: 'Sanitário' },
  { key: 'documentacao', label: 'Dossiê Sanitário & Alvarás (ANVISA)', categoria: 'Sanitário' },
  { key: 'estoque_validade_recebimento', label: 'Planilha de Validade & Recebimento', categoria: 'Operação' },
  { key: 'rendimento_proteinas', label: 'Controle de Rendimento de Carnes/Proteínas', categoria: 'Custos' },
  { key: 'descartes_perdas', label: 'Gestão de Descartes & Perdas', categoria: 'Custos' },
  { key: 'cmv_gestao', label: 'Dashboard de CMV & Rentabilidade', categoria: 'Gestão' },
  { key: 'fichas_tecnicas', label: 'Fichas Técnicas Operacionais Completas', categoria: 'Cardápio' },
  { key: 'rotulagem_anvisa', label: 'Rotulagem ANVISA RDC 429/543', categoria: 'Regulatório' },
  { key: 'checklists_avancados', label: 'Checklists Sanitários Customizáveis', categoria: 'Sanitário' },
  { key: 'manual_boas_praticas_editavel', label: 'Manual de Boas Práticas Editável', categoria: 'Regulatório' },
];

// ==============================================================================
// UTILITÁRIOS: VALIDAÇÃO E FORMATAÇÃO DE CNPJ
// ==============================================================================
export function formatarCNPJ(cnpj) {
  if (!cnpj) return '';
  const limpo = cnpj.replace(/\D/g, '').slice(0, 14);
  return limpo
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function validarCNPJ(cnpj) {
  if (!cnpj) return false;
  const limpo = cnpj.replace(/\D/g, '');
  if (limpo.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(limpo)) return false;

  let tamanho = limpo.length - 2;
  let numeros = limpo.substring(0, tamanho);
  const digitos = limpo.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;

  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }

  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0), 10)) return false;

  tamanho += 1;
  numeros = limpo.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;

  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }

  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  return resultado === parseInt(digitos.charAt(1), 10);
}

export function gerarCNPJTesteValido() {
  const n = Array.from({ length: 8 }, () => Math.floor(Math.random() * 10));
  const base = [...n, 0, 0, 0, 1];
  const calcDigito = (arr, pesos) => {
    const soma = arr.reduce((acc, val, idx) => acc + val * pesos[idx], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = calcDigito(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calcDigito([...base, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return formatarCNPJ([...base, d1, d2].join(''));
}

// ==============================================================================
// DEFINIÇÃO ESTRUTURAL DE PLANOS SAAS (METADADOS DE UI / SCHEMA)
// ==============================================================================
export const PLANOS_SISTEMA = [
  {
    id: '10000000-0000-0000-0000-000000000001',
    nome: 'Plano Essencial',
    slug: 'essencial',
    preco_mensal: 149.0,
    preco_loja_adicional: 0.0,
    minimo_lojas: 1,
    limite_lojas: 1,
    limite_operadores: 10,
    limite_rts: 1,
    limite_storage_mb: 3072,
    modulos_inclusos: [
      'temperaturas_equipamentos',
      'oleo_fritura',
      'higienizacao_hortifruti',
      'documentacao',
      'estoque_validade_recebimento',
    ],
    modulos_labels: [
      'Controle de Temperatura de Equipamentos (Quente/Frio)',
      'Controle e Troca de Óleo de Fritura',
      'Higienização e Cloração de Hortifrúti',
      'Documentação e Alvarás Sanitários (ANVISA)',
      'Planilha de Validade e Recebimento de Estoque',
    ],
    badgeColor: 'border-blue-500/30 text-blue-400 bg-blue-500/10',
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    nome: 'Plano Profissional',
    slug: 'profissional',
    preco_mensal: 299.0,
    preco_loja_adicional: 0.0,
    minimo_lojas: 1,
    limite_lojas: 2,
    limite_operadores: 30,
    limite_rts: 2,
    limite_storage_mb: 15360,
    modulos_inclusos: [
      'temperaturas_equipamentos',
      'oleo_fritura',
      'higienizacao_hortifruti',
      'documentacao',
      'estoque_validade_recebimento',
      'rendimento_proteinas',
      'descartes_perdas',
      'cmv_gestao',
    ],
    modulos_labels: [
      'Todas as rotinas do Plano Essencial (Equipamentos, Óleo e Hortifrúti)',
      'Documentação e Alvarás Sanitários',
      'Validade e Recebimento de Mercadorias',
      'Controle de Rendimento de Proteínas/Carnes',
      'Gestão de Descarte e Perdas',
      'CMV e Rentabilidade de Gestão',
    ],
    badgeColor: 'border-amber-500/30 text-amber-400 bg-amber-500/10',
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    nome: 'Plano Premium Enterprise',
    slug: 'premium',
    preco_mensal: 599.0,
    preco_loja_adicional: 50.0,
    minimo_lojas: 5,
    limite_lojas: 999,
    limite_operadores: 9999,
    limite_rts: 9999,
    limite_storage_mb: 30720,
    modulos_inclusos: [
      'temperaturas_equipamentos',
      'oleo_fritura',
      'higienizacao_hortifruti',
      'documentacao',
      'estoque_validade_recebimento',
      'rendimento_proteinas',
      'descartes_perdas',
      'cmv_gestao',
      'fichas_tecnicas',
      'rotulagem_anvisa',
      'checklists_avancados',
      'manual_boas_praticas_editavel',
    ],
    modulos_labels: [
      'Todas as rotinas sanitárias e financeiras do Plano Profissional',
      'Mínimo de 5 Lojas (+R$ 50/loja adicional)',
      'Operadores e RTs Ilimitados',
      '30 GB de Storage em Nuvem',
      'Fichas Técnicas Operacionais Completas',
      'Rotulagem ANVISA RDC 429/543',
      'Manual de Boas Práticas Editável',
      'Simulador de Fiscalização Sanitária',
    ],
    badgeColor: 'border-purple-500/30 text-purple-400 bg-purple-500/10',
  },
  {
    id: '10000000-0000-0000-0000-000000000004',
    nome: 'Plano Personalizado',
    slug: 'personalizado',
    preco_mensal: 0.0,
    preco_loja_adicional: 50.0,
    minimo_lojas: 1,
    limite_lojas: 999,
    limite_operadores: 9999,
    limite_rts: 9999,
    limite_storage_mb: 30720,
    modulos_inclusos: [],
    modulos_labels: ['Módulos individuais selecionados sob medida para cada cliente ou unidade'],
    badgeColor: 'border-amber-500/40 text-amber-500 bg-amber-500/10',
  },
];

export function calcularValorPlano(plano, lojasContratadas = 1) {
  if (!plano) return 0;
  const base = Number(plano.preco_mensal || 0);
  const minimo = Number(plano.minimo_lojas || 1);
  const adicional = Number(plano.preco_loja_adicional || 0);
  const extras = Math.max(0, Number(lojasContratadas || 1) - minimo);
  return +(base + extras * adicional).toFixed(2);
}

// ==============================================================================
// SERVIÇOS DO SUPER ADMIN (PERSISTÊNCIA REAL SUPABASE - FAIL FAST)
// ==============================================================================
export const adminService = {
  async getTenants() {
    const { data, error } = await supabase
      .from('tenants')
      .select(`
        *,
        plano:planos(*),
        restaurantes(id, nome, cnpj, cidade)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao carregar empresas: ${error.message}`);
    }

    return (data || []).map((t) => {
      const badge = PLANOS_SISTEMA.find((p) => p.slug === t.plano?.slug)?.badgeColor || '';
      return {
        ...t,
        plano: t.plano ? { ...t.plano, badgeColor: badge } : null,
      };
    });
  },

  async createTenant(tenantData) {
    const cnpjLimpo = (tenantData.cnpj || '').replace(/\D/g, '');
    if (cnpjLimpo.length !== 14) {
      throw new Error('O CNPJ deve conter exatamente 14 dígitos.');
    }
    if (!tenantData.is_piloto_gratuito && !validarCNPJ(tenantData.cnpj)) {
      throw new Error(
        'CNPJ inválido pela Receita Federal. Use um CNPJ oficial, clique em "Gerar CNPJ Válido" ou marque "Cliente Piloto / Teste".'
      );
    }

    const planos = await this.getPlans();
    const planoSelecionado = planos.find((p) => p.id === tenantData.plano_id) || planos[0];
    const lojasContratadas = parseInt(tenantData.lojas_contratadas, 10) || planoSelecionado?.minimo_lojas || 1;

    if (planoSelecionado && lojasContratadas < (planoSelecionado.minimo_lojas || 1)) {
      throw new Error(
        `O ${planoSelecionado.nome} exige no mínimo ${planoSelecionado.minimo_lojas} loja(s) contratada(s).`
      );
    }

    if (planoSelecionado && lojasContratadas > (planoSelecionado.limite_lojas || 999)) {
      throw new Error(
        `O ${planoSelecionado.nome} suporta no máximo ${planoSelecionado.limite_lojas} loja(s).`
      );
    }

    const payload = {
      razao_social: (tenantData.razao_social || '').trim(),
      nome_fantasia: (tenantData.nome_fantasia || tenantData.razao_social || '').trim(),
      cnpj: formatarCNPJ(tenantData.cnpj),
      inscricao_estadual: tenantData.inscricao_estadual || null,
      contato_nome: (tenantData.contato_nome || '').trim(),
      contato_email: (tenantData.contato_email || '').trim().toLowerCase(),
      contato_telefone: (tenantData.contato_telefone || '').trim(),
      cidade: (tenantData.cidade || 'Rio de Janeiro').trim(),
      estado: (tenantData.estado || 'RJ').trim().toUpperCase(),
      status: tenantData.is_piloto_gratuito ? 'ativo' : tenantData.status || 'trial',
      plano_id: planoSelecionado.id,
      lojas_contratadas: lojasContratadas,
      modulos_customizados:
        Array.isArray(tenantData.modulos_customizados) && tenantData.modulos_customizados.length > 0
          ? tenantData.modulos_customizados
          : null,
      is_piloto_gratuito: Boolean(tenantData.is_piloto_gratuito),
      bloqueado_inadimplencia: false,
      trial_expira_em:
        !tenantData.is_piloto_gratuito && (tenantData.status || 'trial') === 'trial'
          ? new Date(Date.now() + 14 * 86400000).toISOString()
          : null,
    };

    const { data, error } = await supabase
      .from('tenants')
      .insert([payload])
      .select('*, plano:planos(*)')
      .single();

    if (error || !data) {
      if (error?.code === '23505' || error?.message?.includes('duplicate key')) {
        throw new Error(`Já existe uma empresa cadastrada com o CNPJ ${payload.cnpj}.`);
      }
      throw new Error(error?.message || 'Não foi possível cadastrar a empresa no banco de dados.');
    }

    // Cria a unidade matriz inicial vinculada ao tenant
    const { data: restCriado, error: restErr } = await supabase
      .from('restaurantes')
      .insert([
        {
          tenant_id: data.id,
          nome: `${payload.nome_fantasia} - Matriz`,
          cnpj: payload.cnpj,
          cidade: `${payload.cidade} - ${payload.estado}`,
        },
      ])
      .select('id, nome, cnpj, cidade')
      .single();

    if (restErr) {
      console.error('Aviso ao criar unidade matriz:', restErr.message);
    }

    data.restaurantes = restCriado ? [restCriado] : [];

    // Se piloto gratuito MVP, registra fatura inicial isenta
    if (payload.is_piloto_gratuito) {
      const valorBruto = calcularValorPlano(planoSelecionado, lojasContratadas);
      await supabase.from('faturas').insert([
        {
          tenant_id: data.id,
          numero_fatura: `FAT-PILOTO-${Date.now().toString().slice(-6)}`,
          valor_bruto: valorBruto,
          valor_desconto: valorBruto,
          valor_liquido: 0,
          status: 'isento',
          data_vencimento: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          data_pagamento: new Date().toISOString(),
          metodo_pagamento: 'isento_piloto',
          observacoes: 'Acesso Piloto MVP Gratuito',
        },
      ]);
    }

    await this.logAdminAction('CRIAR_TENANT', { tenant: payload.nome_fantasia, cnpj: payload.cnpj }, data.id);
    return data;
  },

  async updateTenant(id, updates) {
    const { data, error } = await supabase
      .from('tenants')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*, plano:planos(*)')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Erro ao atualizar empresa.');
    }

    await this.logAdminAction('ATUALIZAR_TENANT', updates, id);
    return data;
  },

  async toggleTenantStatus(id, newStatus, motivo = '') {
    const isBloqueado = newStatus === 'suspenso' || newStatus === 'cancelado';
    const updates = {
      status: newStatus,
      bloqueado_inadimplencia: isBloqueado,
      motivo_bloqueio: isBloqueado ? motivo || 'Suspensão aplicada pelo Super Admin' : null,
    };

    return this.updateTenant(id, updates);
  },

  async updateTenantPlan(tenantId, planoId, modulosCustomizados = null, lojasContratadas = null) {
    const updates = {
      plano_id: planoId,
      modulos_customizados:
        Array.isArray(modulosCustomizados) && modulosCustomizados.length > 0
          ? modulosCustomizados
          : null,
    };
    if (lojasContratadas !== null && lojasContratadas !== undefined) {
      updates.lojas_contratadas = parseInt(lojasContratadas, 10) || 1;
    }
    return this.updateTenant(tenantId, updates);
  },

  async _limparDependenciasRestaurantes(restauranteIds = []) {
    if (!Array.isArray(restauranteIds) || restauranteIds.length === 0) return;

    // 1. Desvincula perfis super_admin e remove perfis operacionais das unidades
    const { error: errSuper } = await supabase
      .from('perfis_usuarios')
      .update({ restaurante_id: null })
      .in('restaurante_id', restauranteIds)
      .eq('role', 'super_admin');
    if (errSuper) throw errSuper;

    const { error: errPerfis } = await supabase
      .from('perfis_usuarios')
      .delete()
      .in('restaurante_id', restauranteIds)
      .neq('role', 'super_admin');
    if (errPerfis) throw errPerfis;

    // 2. Limpa tabelas filhas com FK NO ACTION para restaurantes
    const tabelasFilhas = [
      'afericoes_buffet',
      'afericoes_equipamentos',
      'audit_logs',
      'auditorias_sanitarias',
      'descartes_perdas',
      'insumos_estoque',
      'lotes_validade',
      'mtr_coletas',
      'oleo_fritura',
      'parceiros_coleta_oleo',
      'requisicoes_cozinha',
      'termos_aceite_lgpd',
    ];

    for (const tabela of tabelasFilhas) {
      const { error: errTab } = await supabase
        .from(tabela)
        .delete()
        .in('restaurante_id', restauranteIds);
      if (errTab && errTab.code !== '42P01') {
        throw errTab;
      }
    }
  },

  async deleteTenant(tenantId) {
    await this.logAdminAction('EXCLUIR_TENANT', { tenantId }, null);
    const { error } = await supabase.rpc('admin_excluir_tenant', { p_tenant_id: tenantId });
    if (!error) return { success: true };

    const rpcAusente =
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      error.message?.includes('Could not find the function') ||
      error.message?.includes('does not exist');

    if (rpcAusente) {
      try {
        const { data: rests, error: errRests } = await supabase
          .from('restaurantes')
          .select('id')
          .eq('tenant_id', tenantId);
        if (errRests) throw errRests;

        const restIds = (rests || []).map((r) => r.id);
        await this._limparDependenciasRestaurantes(restIds);

        await supabase
          .from('perfis_usuarios')
          .update({ tenant_id: null, restaurante_id: null })
          .eq('tenant_id', tenantId)
          .eq('role', 'super_admin');

        await supabase
          .from('perfis_usuarios')
          .delete()
          .eq('tenant_id', tenantId)
          .neq('role', 'super_admin');

        if (restIds.length > 0) {
          const { error: errDelRest } = await supabase
            .from('restaurantes')
            .delete()
            .in('id', restIds);
          if (errDelRest) throw errDelRest;
        }

        const { error: errDelTenant } = await supabase
          .from('tenants')
          .delete()
          .eq('id', tenantId);
        if (errDelTenant) throw errDelTenant;

        return { success: true };
      } catch (fallbackErr) {
        throw new Error(
          fallbackErr.message?.includes('Violação Sanitária') || fallbackErr.code === '23503'
            ? 'Este cliente já possui registros sanitários imutáveis (RDC 216/04). Suspenda o acesso em vez de excluir definitivamente.'
            : `Erro ao excluir cliente: ${fallbackErr.message}`
        );
      }
    }

    throw new Error(
      error.message.includes('Violação Sanitária') || error.code === '23503'
        ? 'Este cliente já possui registros sanitários imutáveis (RDC 216/04). Suspenda o acesso em vez de excluir definitivamente.'
        : `Erro ao excluir cliente: ${error.message}`
    );
  },

  async deleteRestaurante(restauranteId, tenantId = null) {
    await this.logAdminAction('EXCLUIR_RESTAURANTE', { restauranteId }, tenantId);
    const { error } = await supabase.rpc('admin_excluir_restaurante', { p_restaurante_id: restauranteId });
    if (!error) return { success: true };

    const rpcAusente =
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      error.message?.includes('Could not find the function') ||
      error.message?.includes('does not exist');

    if (rpcAusente) {
      try {
        await this._limparDependenciasRestaurantes([restauranteId]);
        const { error: errDelRest } = await supabase
          .from('restaurantes')
          .delete()
          .eq('id', restauranteId);
        if (errDelRest) throw errDelRest;
        return { success: true };
      } catch (fallbackErr) {
        throw new Error(
          fallbackErr.message?.includes('Violação Sanitária') || fallbackErr.code === '23503'
            ? 'Esta unidade possui registros sanitários vinculados (RDC 216/04) e não pode ser excluída.'
            : `Erro ao excluir restaurante: ${fallbackErr.message}`
        );
      }
    }

    throw new Error(
      error.message.includes('Violação Sanitária') || error.code === '23503'
        ? 'Esta unidade possui registros sanitários vinculados (RDC 216/04) e não pode ser excluída.'
        : `Erro ao excluir restaurante: ${error.message}`
    );
  },

  async updatePlan(planId, planUpdates) {
    const payload = {
      nome: planUpdates.nome,
      preco_mensal: Number(planUpdates.preco_mensal),
      preco_loja_adicional: Number(planUpdates.preco_loja_adicional || 0),
      minimo_lojas: parseInt(planUpdates.minimo_lojas, 10) || 1,
      limite_lojas: parseInt(planUpdates.limite_lojas, 10) || 1,
      limite_operadores: parseInt(planUpdates.limite_operadores, 10) || 10,
      limite_rts: parseInt(planUpdates.limite_rts, 10) || 1,
      limite_storage_mb: parseInt(planUpdates.limite_storage_mb, 10) || 3072,
      modulos_inclusos: Array.isArray(planUpdates.modulos_inclusos) ? planUpdates.modulos_inclusos : [],
      ativo: planUpdates.ativo !== undefined ? Boolean(planUpdates.ativo) : true,
    };

    const { data, error } = await supabase
      .from('planos')
      .update(payload)
      .eq('id', planId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Erro ao atualizar plano.');
    }

    await this.logAdminAction('ATUALIZAR_PLANO', { planId, nome: payload.nome, preco_mensal: payload.preco_mensal });
    return data;
  },

  async getPlans() {
    const { data, error } = await supabase
      .from('planos')
      .select('*')
      .order('preco_mensal', { ascending: true });

    if (error) {
      throw new Error(`Erro ao carregar planos: ${error.message}`);
    }

    return (data || []).map((p) => {
      const base = PLANOS_SISTEMA.find((b) => b.slug === p.slug) || {};
      return { ...base, ...p };
    });
  },

  async getInvoices(tenantId = null) {
    let query = supabase
      .from('faturas')
      .select('*, tenant:tenants(nome_fantasia, razao_social, cnpj)')
      .order('created_at', { ascending: false });

    if (tenantId) query = query.eq('tenant_id', tenantId);

    const { data, error } = await query;
    if (error) {
      throw new Error(`Erro ao carregar faturas: ${error.message}`);
    }

    return data || [];
  },

  async createInvoice(invoiceData) {
    const bruto = parseFloat(invoiceData.valor_bruto);
    const desconto = parseFloat(invoiceData.valor_desconto || 0);
    if (isNaN(bruto) || bruto < 0) {
      throw new Error('Informe um valor bruto válido para a fatura.');
    }

    const payload = {
      tenant_id: invoiceData.tenant_id,
      numero_fatura:
        invoiceData.numero_fatura ||
        `FAT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      valor_bruto: bruto,
      valor_desconto: Math.max(0, desconto),
      valor_liquido: Math.max(0, +(bruto - desconto).toFixed(2)),
      status: invoiceData.status || 'em_aberto',
      data_emissao: invoiceData.data_emissao || new Date().toISOString().split('T')[0],
      data_vencimento: invoiceData.data_vencimento,
      data_pagamento: invoiceData.status === 'pago' ? new Date().toISOString() : null,
      metodo_pagamento: invoiceData.metodo_pagamento || 'pix',
      observacoes: invoiceData.observacoes || '',
    };

    const { data, error } = await supabase
      .from('faturas')
      .insert([payload])
      .select('*, tenant:tenants(nome_fantasia, razao_social, cnpj)')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Erro ao emitir fatura.');
    }

    await this.logAdminAction(
      'EMISSAO_FATURA',
      { fatura: payload.numero_fatura, valor: payload.valor_liquido },
      payload.tenant_id
    );
    return data;
  },

  async updateInvoiceStatus(id, newStatus, observacoes = '') {
    const updates = {
      status: newStatus,
      data_pagamento: newStatus === 'pago' ? new Date().toISOString() : null,
    };
    if (observacoes) updates.observacoes = observacoes;

    const { data, error } = await supabase
      .from('faturas')
      .update(updates)
      .eq('id', id)
      .select('*, tenant:tenants(nome_fantasia, razao_social, cnpj)')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Erro ao atualizar status da fatura.');
    }

    await this.logAdminAction('ATUALIZAR_STATUS_FATURA', { faturaId: id, status: newStatus }, data.tenant_id);
    return data;
  },

  /**
   * Provisiona usuário inicial para um Tenant via Supabase Auth + perfis_usuarios
   */
  async provisionUser(tenantId, userData) {
    const { email, password, name, role, restaurantId } = userData;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanEmail || !name?.trim()) {
      throw new Error('Nome completo e e-mail são obrigatórios.');
    }
    if (!password || password.length < 8) {
      throw new Error('A senha provisória deve ter no mínimo 8 caracteres.');
    }

    // Descobre a unidade do tenant se restaurantId não veio preenchido
    let resolvedRestaurantId = restaurantId;
    if (!resolvedRestaurantId) {
      const { data: restList, error: restErr } = await supabase
        .from('restaurantes')
        .select('id')
        .eq('tenant_id', tenantId)
        .limit(1);

      if (restErr || !restList || restList.length === 0) {
        throw new Error('Nenhuma unidade encontrada para vincular este usuário.');
      }
      resolvedRestaurantId = restList[0].id;
    }

    const authClient = createEphemeralAuthClient();
    const { data: authData, error: authErr } = await authClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { name: name.trim() },
      },
    });

    const usuarioJaExistenteNoAuth =
      authErr?.message?.toLowerCase().includes('already') ||
      (authData?.user && Array.isArray(authData.user.identities) && authData.user.identities.length === 0);

    if (usuarioJaExistenteNoAuth) {
      const { data: linkedId, error: linkErr } = await supabase.rpc('admin_vincular_usuario_existente', {
        p_email: cleanEmail,
        p_password: password,
        p_nome: name.trim(),
        p_role: role || 'gestor',
        p_crn: userData.crn || '',
        p_restaurante_id: resolvedRestaurantId,
        p_tenant_id: tenantId,
      });
      if (linkErr) {
        throw new Error(linkErr.message || 'Este e-mail já existe no Auth e não pôde ser vinculado.');
      }
      await this.logAdminAction('PROVISIONAR_USUARIO', { email: cleanEmail, role, tenantId, revinculado: true }, tenantId).catch(() => {});
      return {
        success: true,
        user: { id: linkedId, email: cleanEmail },
        emailAutoConfirmed: true,
      };
    }

    if (authErr || !authData?.user) {
      throw new Error(authErr?.message || 'Falha ao criar conta no Supabase Auth.');
    }

    const { error: perfilErr } = await supabase.from('perfis_usuarios').upsert({
      id: authData.user.id,
      nome: name.trim(),
      email: cleanEmail,
      role: role || 'gestor',
      crn: userData.crn || null,
      restaurante_id: resolvedRestaurantId,
      tenant_id: tenantId,
    });

    if (perfilErr) {
      if (perfilErr.code === '23503' || perfilErr.message?.includes('perfis_usuarios_id_fkey')) {
        const { data: linkedId, error: linkErr } = await supabase.rpc('admin_vincular_usuario_existente', {
          p_email: cleanEmail,
          p_password: password,
          p_nome: name.trim(),
          p_role: role || 'gestor',
          p_crn: userData.crn || '',
          p_restaurante_id: resolvedRestaurantId,
          p_tenant_id: tenantId,
        });
        if (!linkErr) {
          await this.logAdminAction('PROVISIONAR_USUARIO', { email: cleanEmail, role, tenantId, revinculado: true }, tenantId).catch(() => {});
          return {
            success: true,
            user: { id: linkedId, email: cleanEmail },
            emailAutoConfirmed: true,
          };
        }
      }
      throw new Error(`Conta criada no Auth, mas falhou ao gravar perfil operacional: ${perfilErr.message}`);
    }

    // Confirma o e-mail automaticamente via RPC para permitir login imediato sem bloqueio de confirmação
    const { error: confirmErr } = await supabase.rpc('admin_confirmar_usuario_email', {
      p_user_id: authData.user.id,
    });
    if (confirmErr) {
      console.warn('Aviso ao confirmar e-mail automaticamente:', confirmErr.message);
    }

    await this.logAdminAction('PROVISIONAR_USUARIO', { email: cleanEmail, role, tenantId }, tenantId).catch(() => {});
    return {
      success: true,
      user: authData.user,
      emailAutoConfirmed: !confirmErr,
    };
  },

  async getTenantProfiles(tenantId) {
    const { data, error } = await supabase
      .from('perfis_usuarios')
      .select('id, nome, email, role, crn, restaurante_id, tenant_id, must_change_password, created_at, restaurante:restaurantes(id, nome)')
      .eq('tenant_id', tenantId)
      .neq('role', 'super_admin')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao carregar perfis do cliente: ${error.message}`);
    }
    return data || [];
  },

  async updateTenantProfile(perfilId, { nome, role, crn, restaurante_id }) {
    const { data, error } = await supabase
      .from('perfis_usuarios')
      .update({
        nome: (nome || '').trim(),
        role,
        crn: (crn || '').trim() || null,
        restaurante_id,
      })
      .eq('id', perfilId)
      .neq('role', 'super_admin')
      .select('id, nome, email, role, crn, restaurante_id, tenant_id, restaurante:restaurantes(id, nome)')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Erro ao atualizar perfil.');
    }
    await this.logAdminAction('ATUALIZAR_PERFIL', { perfilId, role, restaurante_id }, data.tenant_id).catch(() => {});
    return data;
  },

  async deleteTenantProfile(perfilId, tenantId = null) {
    const { error } = await supabase
      .from('perfis_usuarios')
      .delete()
      .eq('id', perfilId)
      .neq('role', 'super_admin');

    if (error) {
      throw new Error(`Erro ao excluir perfil: ${error.message}`);
    }
    await this.logAdminAction('EXCLUIR_PERFIL', { perfilId }, tenantId).catch(() => {});
    return { success: true };
  },

  async getGestorTeam() {
    const { data, error } = await supabase.rpc('gestor_listar_equipe_tenant');
    if (error) {
      throw new Error(error.message || 'Erro ao carregar equipe da matriz.');
    }
    return data || { restaurantes: [], perfis: [] };
  },

  async updateGestorTeamProfile(perfilId, { nome, role, crn, restaurante_id }) {
    const { error } = await supabase.rpc('gestor_atualizar_perfil', {
      p_perfil_id: perfilId,
      p_nome: (nome || '').trim(),
      p_role: role,
      p_crn: (crn || '').trim(),
      p_restaurante_id: restaurante_id,
    });
    if (error) {
      throw new Error(error.message || 'Erro ao atualizar colaborador.');
    }
    return { success: true };
  },

  async deleteGestorTeamProfile(perfilId) {
    const { error } = await supabase.rpc('gestor_excluir_perfil', {
      p_perfil_id: perfilId,
    });
    if (error) {
      throw new Error(error.message || 'Erro ao excluir colaborador.');
    }
    return { success: true };
  },

  gerarSenhaTemporaria() {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const pick = (str) => str[Math.floor(Math.random() * str.length)];
    return `Qc@${pick(upper)}${pick(digits)}${pick(lower)}${pick(upper)}${pick(digits)}${pick(lower)}${pick(digits)}`;
  },

  async resetUserTempPassword(perfilId, email, nome = '', tenantId = null) {
    const tempPassword = this.gerarSenhaTemporaria();
    const { error } = await supabase.rpc('admin_definir_senha_temporaria', {
      p_user_id: perfilId,
      p_senha_temporaria: tempPassword,
    });
    if (error) {
      throw new Error(error.message || 'Erro ao definir senha temporária.');
    }

    await this.logAdminAction('RESET_SENHA_TEMPORARIA', { perfilId, email }, tenantId).catch(() => {});

    const loginUrl = typeof window !== 'undefined' ? `${window.location.origin}/login` : '';
    const subject = 'QualityControl Pro — Sua senha temporária de acesso';
    const body = [
      `Olá${nome ? `, ${nome}` : ''}!`,
      '',
      'Sua senha de acesso ao QualityControl Pro foi redefinida.',
      '',
      `E-mail de acesso: ${email}`,
      `Senha temporária: ${tempPassword}`,
      loginUrl ? `Link de acesso: ${loginUrl}` : '',
      '',
      'IMPORTANTE: Ao entrar com esta senha temporária, o sistema solicitará automaticamente a criação de uma nova senha pessoal.',
    ]
      .filter(Boolean)
      .join('\n');

    const mailtoUrl = `mailto:${encodeURIComponent(email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    return {
      success: true,
      nome,
      email,
      tempPassword,
      subject,
      body,
      mailtoUrl,
    };
  },

  async provisionUsersBatch(tenantId, restaurantId, usersList = []) {
    const results = [];
    for (const u of usersList) {
      try {
        await this.provisionUser(tenantId, { ...u, restaurantId });
        results.push({ email: u.email, name: u.name, ok: true });
      } catch (err) {
        results.push({ email: u.email, name: u.name, ok: false, error: err.message });
      }
    }
    return results;
  },

  async gerarFaturasMensaisAutomaticas() {
    const hoje = new Date();
    const hojeStr = hoje.toISOString().split('T')[0];
    const mesAno = hojeStr.slice(0, 7); // YYYY-MM

    // 1. Atualiza faturas vencidas (em_aberto -> atrasado)
    await supabase
      .from('faturas')
      .update({ status: 'atrasado' })
      .eq('status', 'em_aberto')
      .lt('data_vencimento', hojeStr);

    // 2. Busca tenants ativos (não pilotos) e faturas do mês atual
    const [{ data: tenants }, { data: faturasMes }] = await Promise.all([
      supabase.from('tenants').select('*, plano:planos(*)').eq('status', 'ativo').eq('is_piloto_gratuito', false),
      supabase.from('faturas').select('tenant_id, data_emissao').gte('data_emissao', `${mesAno}-01`),
    ]);

    const tenantsComFatura = new Set((faturasMes || []).map((f) => f.tenant_id));
    const criadas = [];

    for (const t of tenants || []) {
      if (tenantsComFatura.has(t.id)) continue;
      const valor = calcularValorPlano(t.plano, t.lojas_contratadas || 1);
      if (valor <= 0) continue;

      const venc = new Date(hoje.getFullYear(), hoje.getMonth(), Math.min(28, hoje.getDate() + 10))
        .toISOString()
        .split('T')[0];

      const { data: novaFat } = await supabase
        .from('faturas')
        .insert([
          {
            tenant_id: t.id,
            numero_fatura: `FAT-${mesAno.replace('-', '')}-${String(Date.now()).slice(-5)}`,
            valor_bruto: valor,
            valor_desconto: 0,
            valor_liquido: valor,
            status: 'em_aberto',
            data_emissao: hojeStr,
            data_vencimento: venc,
            metodo_pagamento: 'boleto_pix',
            observacoes: `Mensalidade automática referente a ${mesAno}`,
          },
        ])
        .select('*')
        .single();

      if (novaFat) criadas.push(novaFat);
    }

    if (criadas.length > 0) {
      await this.logAdminAction('EMISSAO_AUTOMATICA_LOTE', { mesAno, quantidade: criadas.length });
    }
    return criadas;
  },

  async getOverdueInvoices() {
    const hojeStr = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('faturas')
      .select('*, tenant:tenants(id, nome_fantasia, razao_social, contato_nome, contato_email, cnpj)')
      .or(`status.eq.atrasado,and(status.eq.em_aberto,data_vencimento.lt.${hojeStr})`)
      .order('data_vencimento', { ascending: true });

    if (error) return [];
    return data || [];
  },

  buildOverdueEmailTemplate(fatura) {
    const empresa = fatura?.tenant?.nome_fantasia || fatura?.tenant?.razao_social || 'Cliente';
    const contato = fatura?.tenant?.contato_nome || 'Responsável Financeiro';
    const valor = Number(fatura?.valor_liquido || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const vencimento = fatura?.data_vencimento
      ? new Date(`${fatura.data_vencimento}T12:00:00`).toLocaleDateString('pt-BR')
      : '-';

    const subject = `[QualityControl Pro] Aviso de Fatura Vencida - ${fatura?.numero_fatura || ''} (${empresa})`;
    const html = `<!DOCTYPE html>
<html lang="pt-BR"><body style="margin:0;padding:24px;background:#faf8f5;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#ff9d0a 0%,#b86e00 100%);padding:24px 28px;color:#ffffff;">
      <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;">QualityControl Pro • Gestão Sanitária 360°</div>
      <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;">Aviso de Pendência Financeira</h1>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:14px;">Olá, <strong>${contato}</strong> (${empresa}),</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">Identificamos que a fatura abaixo encontra-se vencida em nosso sistema de faturamento:</p>
      <div style="background:#fff7ed;border:1px solid #ffce85;border-radius:12px;padding:16px;margin-bottom:20px;">
        <div style="font-size:12px;color:#92400e;"><strong>Fatura:</strong> ${fatura?.numero_fatura || '-'}</div>
        <div style="font-size:12px;color:#92400e;margin-top:4px;"><strong>Vencimento:</strong> ${vencimento}</div>
        <div style="font-size:16px;color:#b86e00;font-weight:800;margin-top:8px;">Valor: R$ ${valor}</div>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#475569;">Para evitar a suspensão preventiva de acesso à plataforma e aos registros sanitários (RDC 216/04), regularize o pagamento ou responda este e-mail com o comprovante.</p>
    </div>
    <div style="padding:16px 28px;background:#faf8f5;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
      QualityControl Pro • Compliance Sanitário & Gestão Operacional
    </div>
  </div>
</body></html>`;

    const text = `Olá ${contato} (${empresa}),\n\nIdentificamos que a fatura ${fatura?.numero_fatura || ''} no valor de R$ ${valor}, com vencimento em ${vencimento}, encontra-se em aberto.\n\nPor favor, regularize o pagamento ou envie o comprovante para manter seu acesso ativo.\n\nQualityControl Pro`;

    return { subject, html, text };
  },

  /**
   * Telemetria Volumétrica e de Tráfego orientada à Privacidade (LGPD)
   * Consulta exclusivamente public.tenant_usage_metrics e metadados comerciais.
   */
  async getTelemetry(tenantId = null) {
    const { data: tenantsData, error: tenantsErr } = await supabase
      .from('tenants')
      .select('id, nome_fantasia, cnpj, status, plano_id, lojas_contratadas, bloqueado_inadimplencia, created_at, plano:planos(nome, slug, limite_storage_mb, limite_lojas, limite_operadores)');

    if (tenantsErr) {
      throw new Error(`Erro ao carregar tenants para telemetria: ${tenantsErr.message}`);
    }

    const [{ data: metricsData, error: metricsErr }, { count: restaurantesCount }, { count: usuariosCount }] = await Promise.all([
      tenantId
        ? supabase.from('tenant_usage_metrics').select('*').eq('tenant_id', tenantId).order('periodo', { ascending: true })
        : supabase.from('tenant_usage_metrics').select('*').order('periodo', { ascending: true }),
      supabase.from('restaurantes').select('*', { count: 'exact', head: true }),
      supabase.from('perfis_usuarios').select('*', { count: 'exact', head: true }).neq('role', 'super_admin'),
    ]);

    if (metricsErr) {
      throw new Error(`Erro ao carregar métricas volumétricas: ${metricsErr.message}`);
    }

    const tenants = tenantsData || [];
    const metrics = metricsData || [];
    const targetTenants = tenantId ? tenants.filter((t) => t.id === tenantId) : tenants;

    // Agrupa métricas reais por tenant (incluindo detalhamento operacional)
    const metricasPorTenantMap = {};
    metrics.forEach((m) => {
      if (!metricasPorTenantMap[m.tenant_id]) {
        metricasPorTenantMap[m.tenant_id] = {
          storageBytes: 0,
          bytesTransferred: 0,
          requests: 0,
          registros: 0,
          fotosEnviadas: 0,
          checklistsCriados: 0,
          cadastrosRealizados: 0,
          afericoesTemperatura: 0,
          descartesRegistrados: 0,
          activeUsers: 0,
          diasAtivos: 0,
        };
      }
      const acc = metricasPorTenantMap[m.tenant_id];
      acc.storageBytes = Math.max(acc.storageBytes, Number(m.storage_bytes_used ?? m.storage_used_bytes ?? 0));
      acc.bytesTransferred += Number(m.bytes_transferred || 0);
      acc.requests += Number(m.total_requests ?? m.api_requests_count ?? 0);
      acc.registros += Number(m.records_created_count || 0);
      acc.fotosEnviadas += Number(m.fotos_enviadas || 0);
      acc.checklistsCriados += Number(m.checklists_criados || 0);
      acc.cadastrosRealizados += Number(m.cadastros_realizados || 0);
      acc.afericoesTemperatura += Number(m.afericoes_temperatura || 0);
      acc.descartesRegistrados += Number(m.descartes_registrados || 0);
      acc.activeUsers = Math.max(acc.activeUsers, Number(m.active_users_count || 0));
      acc.diasAtivos += 1;
    });

    const telemetriaPorTenant = targetTenants.map((t) => {
      const m = metricasPorTenantMap[t.id] || {
        storageBytes: 0,
        bytesTransferred: 0,
        requests: 0,
        registros: 0,
        fotosEnviadas: 0,
        checklistsCriados: 0,
        cadastrosRealizados: 0,
        afericoesTemperatura: 0,
        descartesRegistrados: 0,
        activeUsers: 0,
        diasAtivos: 0,
      };
      const storageUsadoMb = +(m.storageBytes / (1024 * 1024)).toFixed(2);
      const limiteMb = t.plano?.limite_storage_mb || 3072;
      const diasBase = Math.max(1, m.diasAtivos);
      const mediaDiariaRegistros = m.registros / diasBase;
      const previsao30dRegistros = Math.round(mediaDiariaRegistros * 30);
      const previsao90dRegistros = Math.round(mediaDiariaRegistros * 90);

      return {
        tenantId: t.id,
        nome: t.nome_fantasia,
        cnpj: t.cnpj,
        status: t.status,
        plano: t.plano?.nome || 'Plano Essencial',
        storageUsadoMb,
        storageLimiteMb: limiteMb,
        percentualStorage: Math.min(100, Math.round((storageUsadoMb / limiteMb) * 100)),
        requisicoes: m.requests,
        registros: m.registros,
        trafegoMb: +(m.bytesTransferred / (1024 * 1024)).toFixed(2),
        fotosEnviadas: m.fotosEnviadas,
        checklistsCriados: m.checklistsCriados,
        cadastrosRealizados: m.cadastrosRealizados,
        afericoesTemperatura: m.afericoesTemperatura,
        descartesRegistrados: m.descartesRegistrados,
        activeUsers: m.activeUsers,
        previsao30dRegistros,
        previsao90dRegistros,
      };
    });

    const totalStorageMb = +telemetriaPorTenant.reduce((acc, t) => acc + t.storageUsadoMb, 0).toFixed(2);
    const limiteStorageMbTotal = targetTenants.reduce((acc, t) => acc + (t.plano?.limite_storage_mb || 3072), 0);
    const totalRequests = telemetriaPorTenant.reduce((acc, t) => acc + t.requisicoes, 0);
    const totalRegistros = telemetriaPorTenant.reduce((acc, t) => acc + t.registros, 0);
    const totalFotos = telemetriaPorTenant.reduce((acc, t) => acc + t.fotosEnviadas, 0);
    const totalChecklists = telemetriaPorTenant.reduce((acc, t) => acc + t.checklistsCriados, 0);
    const totalCadastros = telemetriaPorTenant.reduce((acc, t) => acc + t.cadastrosRealizados, 0);
    const totalLojas = targetTenants.reduce((acc, t) => acc + (t.lojas_contratadas || 1), 0);
    const limiteOperadoresTotal = targetTenants.reduce((acc, t) => acc + (t.plano?.limite_operadores || 10), 0);

    // Série temporal agregada real por período
    const porDataMap = {};
    metrics.forEach((m) => {
      const key = m.periodo;
      if (!porDataMap[key]) {
        porDataMap[key] = { data: key, requisicoes: 0, registrosCriados: 0, storageMb: 0 };
      }
      porDataMap[key].requisicoes += Number(m.total_requests ?? m.api_requests_count ?? 0);
      porDataMap[key].registrosCriados += Number(m.records_created_count || 0);
      porDataMap[key].storageMb += Math.round(Number(m.storage_bytes_used ?? m.storage_used_bytes ?? 0) / (1024 * 1024));
    });

    return {
      metricasGlobais: {
        totalTenants: tenants.length,
        tenantsAtivos: tenants.filter((t) => t.status === 'ativo').length,
        tenantsTrial: tenants.filter((t) => t.status === 'trial').length,
        tenantsSuspensos: tenants.filter((t) => t.status === 'suspenso' || t.bloqueado_inadimplencia).length,
        totalLojas,
        restaurantesCadastrados: restaurantesCount || 0,
        usuariosAtivos: usuariosCount || 0,
        limiteOperadoresTotal,
        totalStorageMb,
        totalStorageGb: (totalStorageMb / 1024).toFixed(2),
        limiteStorageGbTotal: (limiteStorageMbTotal / 1024).toFixed(0),
        totalRequests,
        totalRegistros,
        totalFotos,
        totalChecklists,
        totalCadastros,
      },
      distribuicaoPlanos: {
        essencial: tenants.filter((t) => t.plano?.slug === 'essencial' || t.plano_id === PLANOS_SISTEMA[0].id).length,
        profissional: tenants.filter((t) => t.plano?.slug === 'profissional' || t.plano_id === PLANOS_SISTEMA[1].id).length,
        premium: tenants.filter((t) => t.plano?.slug === 'premium' || t.plano_id === PLANOS_SISTEMA[2].id).length,
        personalizado: tenants.filter((t) => t.plano?.slug === 'personalizado' || t.plano_id === PLANOS_SISTEMA[3].id).length,
      },
      serieTemporal: Object.values(porDataMap).slice(-7),
      telemetriaPorTenant,
    };
  },

  async getAuditLogs() {
    const { data, error } = await supabase
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      throw new Error(`Erro ao carregar trilha de auditoria: ${error.message}`);
    }
    return data || [];
  },

  async logAdminAction(acao, detalhes = {}, tenantId = null) {
    const { data: userData } = await supabase.auth.getUser();
    const adminUser = userData?.user;

    const logItem = {
      super_admin_id: adminUser?.id || null,
      super_admin_email: adminUser?.email || 'sistema@qualitycontrolpro',
      tenant_id: tenantId,
      acao,
      detalhes,
    };

    const { error } = await supabase.from('admin_audit_logs').insert([logItem]);
    if (error) {
      console.warn('Falha ao gravar log administrativo:', error.message);
    }
  },
};

export default adminService;
