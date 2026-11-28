/**
 * QualityControl Pro - Super Admin & Multi-Tenant Service
 * Gerenciamento centralizado de Tenants (CNPJs), Planos, Faturamento e Telemetria Volumétrica
 * Conformidade estrita com LGPD & Isolamento Operacional Absoluto (Zero Content Inspection)
 */

import { supabase } from './supabase';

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
    if (!validarCNPJ(tenantData.cnpj)) {
      throw new Error('CNPJ inválido. Digite um CNPJ oficial com dígitos verificadores corretos.');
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
      is_piloto_gratuito: Boolean(tenantData.is_piloto_gratuito),
      bloqueado_inadimplencia: false,
      trial_expira_em:
        !tenantData.is_piloto_gratuito && (tenantData.status || 'trial') === 'trial'
          ? new Date(Date.now() + 14 * 86400000).toISOString()
          : null,
    };

    const { data, error } = await supabase.from('tenants').insert([payload]).select('*, plano:planos(*)').single();
    if (error || !data) {
      throw new Error(error?.message || 'Não foi possível cadastrar a empresa no banco de dados.');
    }

    // Cria a unidade matriz inicial vinculada ao tenant
    const { error: restErr } = await supabase.from('restaurantes').insert([
      {
        tenant_id: data.id,
        nome: `${payload.nome_fantasia} - Matriz`,
        cnpj: payload.cnpj,
        cidade: `${payload.cidade} - ${payload.estado}`,
      },
    ]);

    if (restErr) {
      console.error('Aviso ao criar unidade matriz:', restErr.message);
    }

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

    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { name: name.trim() },
      },
    });

    if (authErr || !authData?.user) {
      throw new Error(authErr?.message || 'Falha ao criar conta no Supabase Auth.');
    }

    const { error: perfilErr } = await supabase.from('perfis_usuarios').upsert({
      id: authData.user.id,
      nome: name.trim(),
      email: cleanEmail,
      role: role || 'gestor',
      restaurante_id: resolvedRestaurantId,
      tenant_id: tenantId,
    });

    if (perfilErr) {
      throw new Error(`Conta criada no Auth, mas falhou ao gravar perfil operacional: ${perfilErr.message}`);
    }

    await this.logAdminAction('PROVISIONAR_USUARIO', { email: cleanEmail, role, tenantId }, tenantId);
    return { success: true, user: authData.user };
  },

  /**
   * Telemetria Volumétrica e de Tráfego orientada à Privacidade (LGPD)
   * Consulta exclusivamente public.tenant_usage_metrics e metadados comerciais.
   */
  async getTelemetry(tenantId = null) {
    const { data: tenantsData, error: tenantsErr } = await supabase
      .from('tenants')
      .select('id, nome_fantasia, cnpj, status, plano_id, lojas_contratadas, bloqueado_inadimplencia, plano:planos(nome, slug, limite_storage_mb)');

    if (tenantsErr) {
      throw new Error(`Erro ao carregar tenants para telemetria: ${tenantsErr.message}`);
    }

    let metricsQuery = supabase
      .from('tenant_usage_metrics')
      .select('*')
      .order('periodo', { ascending: true });

    if (tenantId) metricsQuery = metricsQuery.eq('tenant_id', tenantId);

    const { data: metricsData, error: metricsErr } = await metricsQuery;
    if (metricsErr) {
      throw new Error(`Erro ao carregar métricas volumétricas: ${metricsErr.message}`);
    }

    const tenants = tenantsData || [];
    const metrics = metricsData || [];
    const targetTenants = tenantId ? tenants.filter((t) => t.id === tenantId) : tenants;

    // Agrupa métricas reais por tenant
    const metricasPorTenantMap = {};
    metrics.forEach((m) => {
      if (!metricasPorTenantMap[m.tenant_id]) {
        metricasPorTenantMap[m.tenant_id] = {
          storageBytes: 0,
          requests: 0,
          registros: 0,
        };
      }
      metricasPorTenantMap[m.tenant_id].storageBytes = Math.max(
        metricasPorTenantMap[m.tenant_id].storageBytes,
        Number(m.storage_used_bytes || 0)
      );
      metricasPorTenantMap[m.tenant_id].requests += Number(m.api_requests_count || 0);
      metricasPorTenantMap[m.tenant_id].registros += Number(m.records_created_count || 0);
    });

    const telemetriaPorTenant = targetTenants.map((t) => {
      const m = metricasPorTenantMap[t.id] || { storageBytes: 0, requests: 0, registros: 0 };
      const storageUsadoMb = Math.round(m.storageBytes / (1024 * 1024));
      const limiteMb = t.plano?.limite_storage_mb || 3072;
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
      };
    });

    const totalStorageMb = telemetriaPorTenant.reduce((acc, t) => acc + t.storageUsadoMb, 0);
    const totalRequests = telemetriaPorTenant.reduce((acc, t) => acc + t.requisicoes, 0);
    const totalRegistros = telemetriaPorTenant.reduce((acc, t) => acc + t.registros, 0);
    const totalLojas = targetTenants.reduce((acc, t) => acc + (t.lojas_contratadas || 1), 0);

    // Série temporal agregada real por período
    const porDataMap = {};
    metrics.forEach((m) => {
      const key = m.periodo;
      if (!porDataMap[key]) {
        porDataMap[key] = { data: key, requisicoes: 0, registrosCriados: 0, storageMb: 0 };
      }
      porDataMap[key].requisicoes += Number(m.api_requests_count || 0);
      porDataMap[key].registrosCriados += Number(m.records_created_count || 0);
      porDataMap[key].storageMb += Math.round(Number(m.storage_used_bytes || 0) / (1024 * 1024));
    });

    return {
      metricasGlobais: {
        totalTenants: tenants.length,
        tenantsAtivos: tenants.filter((t) => t.status === 'ativo').length,
        tenantsTrial: tenants.filter((t) => t.status === 'trial').length,
        tenantsSuspensos: tenants.filter((t) => t.status === 'suspenso' || t.bloqueado_inadimplencia).length,
        totalLojas,
        totalStorageMb,
        totalStorageGb: (totalStorageMb / 1024).toFixed(2),
        totalRequests,
        totalRegistros,
      },
      distribuicaoPlanos: {
        essencial: tenants.filter((t) => t.plano?.slug === 'essencial' || t.plano_id === PLANOS_SISTEMA[0].id).length,
        profissional: tenants.filter((t) => t.plano?.slug === 'profissional' || t.plano_id === PLANOS_SISTEMA[1].id).length,
        premium: tenants.filter((t) => t.plano?.slug === 'premium' || t.plano_id === PLANOS_SISTEMA[2].id).length,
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
