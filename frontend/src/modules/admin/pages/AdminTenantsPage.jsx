import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Users, 
  HardDrive, 
  UserPlus, 
  ShieldAlert, 
  Lock, 
  Unlock, 
  ExternalLink,
  ChevronRight,
  Filter,
  X
} from 'lucide-react';
import { adminService, formatarCNPJ, validarCNPJ, PLANOS_SISTEMA } from '../../../services/adminService';

export default function AdminTenantsPage() {
  const [tenants, setTenants] = useState([]);
  const [planos, setPlanos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');

  // Modais
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [modalProvisionarAberto, setModalProvisionarAberto] = useState(false);
  const [tenantSelecionado, setTenantSelecionado] = useState(null);

  // Form Novo Tenant
  const [novoTenant, setNovoTenant] = useState({
    razao_social: '',
    nome_fantasia: '',
    cnpj: '',
    inscricao_estadual: '',
    contato_nome: '',
    contato_email: '',
    contato_telefone: '',
    cidade: 'Rio de Janeiro',
    estado: 'RJ',
    plano_id: PLANOS_SISTEMA[0].id,
    lojas_contratadas: 1,
    status: 'ativo',
    is_piloto_gratuito: false
  });
  const [erroCNPJ, setErroCNPJ] = useState('');

  // Form Provisionar Usuário
  const [novoUsuario, setNovoUsuario] = useState({
    name: '',
    email: '',
    password: '',
    role: 'gestor'
  });
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    setCarregando(true);
    try {
      const [tList, pList] = await Promise.all([
        adminService.getTenants(),
        adminService.getPlans()
      ]);
      setTenants(tList);
      setPlanos(pList);
    } catch (e) {
      console.error('Erro ao carregar tenants:', e);
    } finally {
      setCarregando(false);
    }
  }

  // Filtragem
  const tenantsFiltrados = tenants.filter(t => {
    const termo = busca.toLowerCase();
    const matchBusca = (
      t.nome_fantasia?.toLowerCase().includes(termo) ||
      t.razao_social?.toLowerCase().includes(termo) ||
      t.cnpj?.includes(termo)
    );
    const matchStatus = filtroStatus === 'todos' || t.status === filtroStatus;
    return matchBusca && matchStatus;
  });

  // Handlers Novo Tenant
  const handleCNPJChange = (valor) => {
    const formatado = formatarCNPJ(valor);
    setNovoTenant(prev => ({ ...prev, cnpj: formatado }));
    if (formatado.length === 18) {
      if (!validarCNPJ(formatado)) {
        setErroCNPJ('CNPJ inválido (dígitos verificadores incorretos).');
      } else {
        setErroCNPJ('');
      }
    } else {
      setErroCNPJ('');
    }
  };

  const handleSalvarNovoTenant = async (e) => {
    e.preventDefault();
    if (!validarCNPJ(novoTenant.cnpj)) {
      setErroCNPJ('Por favor, informe um CNPJ válido com 14 dígitos.');
      return;
    }

    try {
      await adminService.createTenant(novoTenant);
      setModalNovoAberto(false);
      setNovoTenant({
        razao_social: '',
        nome_fantasia: '',
        cnpj: '',
        inscricao_estadual: '',
        contato_nome: '',
        contato_email: '',
        contato_telefone: '',
        cidade: 'Rio de Janeiro',
        estado: 'RJ',
        plano_id: PLANOS_SISTEMA[0].id,
        lojas_contratadas: 1,
        status: 'ativo',
        is_piloto_gratuito: false
      });
      await carregarDados();
      setFeedbackMsg({ tipo: 'sucesso', texto: 'Empresa cadastrada com sucesso!' });
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err) {
      setErroCNPJ(err.message);
    }
  };

  // Handlers Provisionar Usuário
  const handleAbrirProvisionar = (tenant) => {
    setTenantSelecionado(tenant);
    setNovoUsuario({
      name: '',
      email: '',
      password: '',
      role: 'gestor',
      restaurantId: tenant.restaurantes?.[0]?.id || '',
    });
    setModalProvisionarAberto(true);
  };

  const handleSalvarProvisionar = async (e) => {
    e.preventDefault();
    if (!tenantSelecionado) return;

    try {
      await adminService.provisionUser(tenantSelecionado.id, novoUsuario);
      setModalProvisionarAberto(false);
      setFeedbackMsg({
        tipo: 'sucesso',
        texto: `Usuário ${novoUsuario.email} provisionado com sucesso para ${tenantSelecionado.nome_fantasia}.`,
      });
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err) {
      setFeedbackMsg({ tipo: 'erro', texto: `Erro ao provisionar usuário: ${err.message}` });
      setTimeout(() => setFeedbackMsg(null), 5000);
    }
  };

  // Bloqueio / Desbloqueio Inadimplência
  const handleAlternarBloqueio = async (tenant) => {
    const novoStatus = tenant.bloqueado_inadimplencia ? 'ativo' : 'suspenso';
    try {
      await adminService.toggleTenantStatus(
        tenant.id,
        novoStatus,
        tenant.bloqueado_inadimplencia ? null : 'Inadimplência de mensalidade após período de carência (5 dias)'
      );
      await carregarDados();
      setFeedbackMsg({
        tipo: 'sucesso',
        texto: `Status de ${tenant.nome_fantasia} atualizado para ${novoStatus}.`,
      });
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err) {
      setFeedbackMsg({ tipo: 'erro', texto: `Erro ao alterar status: ${err.message}` });
      setTimeout(() => setFeedbackMsg(null), 5000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Toast */}
      {feedbackMsg && (
        <div
          role="status"
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${
            feedbackMsg.tipo === 'erro'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
          }`}
        >
          <span>{feedbackMsg.texto}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => setFeedbackMsg(null)}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Header com Busca e Ações */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Building2 className="text-rose-400" size={22} />
            Gestão de Empresas & CNPJs (Tenants)
          </h1>
          <p className="text-xs text-slate-400">
            Cadastro de restaurantes clientes, limites de lojas, controle de inadimplência e provisionamento de usuários.
          </p>
        </div>

        <button
          onClick={() => setModalNovoAberto(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-lg shadow-rose-900/30 flex items-center gap-2 cursor-pointer transition-all self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Cadastrar Nova Empresa</span>
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por Razão Social, Fantasia ou CNPJ..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-400 outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
            <Filter size={13} /> Status:
          </span>
          {['todos', 'ativo', 'trial', 'suspenso'].map(st => (
            <button
              key={st}
              onClick={() => setFiltroStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
                filtroStatus === st
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Lista / Tabela de Tenants */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Empresa / CNPJ</th>
                <th className="py-3 px-4">Plano Contratado</th>
                <th className="py-3 px-4">Lojas & Usuários</th>
                <th className="py-3 px-4">Storage (Fotos)</th>
                <th className="py-3 px-4">Status & Inadimplência</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {tenantsFiltrados.map((tenant) => {
                const plano = tenant.plano || PLANOS_SISTEMA[0];
                const isBloqueado = tenant.bloqueado_inadimplencia || tenant.status === 'suspenso';
                return (
                  <tr key={tenant.id} className="hover:bg-slate-800/40 transition-colors">
                    {/* Empresa / CNPJ */}
                    <td className="py-3.5 px-4 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">
                          {tenant.nome_fantasia}
                        </span>
                        {tenant.is_piloto_gratuito && (
                          <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Piloto Amigo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tenant.razao_social}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        CNPJ: {tenant.cnpj} • {tenant.cidade}/{tenant.estado}
                      </div>
                    </td>

                    {/* Plano */}
                    <td className="py-3.5 px-4 space-y-1">
                      <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold border ${plano.badgeColor || 'border-slate-700 text-slate-300'}`}>
                        {plano.nome}
                      </span>
                      <div className="text-[10px] text-slate-400">
                        R$ {plano.preco_mensal?.toFixed(2)}/mês
                      </div>
                    </td>

                    {/* Lojas e Usuários */}
                    <td className="py-3.5 px-4 space-y-1 tabular-nums">
                      <div className="flex items-center gap-1 text-slate-200 font-semibold">
                        <Building2 size={13} className="text-purple-400" />
                        <span>{tenant.lojas_contratadas || 1} loja(s) contratada(s)</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                        <Users size={13} className="text-blue-400" />
                        <span>{tenant.restaurantes?.length ?? 0} unidade(s) ativa(s)</span>
                      </div>
                    </td>

                    {/* Storage */}
                    <td className="py-3.5 px-4 space-y-1 tabular-nums">
                      <div className="flex items-center gap-1 font-semibold text-slate-200">
                        <HardDrive size={13} className="text-emerald-400" />
                        <span>{tenant.storage_usado_mb ?? 0} MB</span>
                      </div>
                      <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${Math.min(100, ((tenant.storage_usado_mb ?? 0) / (plano.limite_storage_mb || 3072)) * 100)}%` }}
                        />
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 space-y-1">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isBloqueado
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : tenant.status === 'trial'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {isBloqueado ? <Lock size={11} /> : <CheckCircle2 size={11} />}
                        {isBloqueado ? 'Suspenso' : tenant.status}
                      </span>
                      {isBloqueado && (
                        <p className="text-[10px] text-rose-400 font-medium">
                          Bloqueio por Inadimplência
                        </p>
                      )}
                    </td>

                    {/* Ações */}
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleAbrirProvisionar(tenant)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-bold transition-all cursor-pointer inline-flex items-center gap-1"
                        title="Provisionar Gestor ou RT"
                      >
                        <UserPlus size={13} />
                        <span>Provisionar</span>
                      </button>

                      <button
                        onClick={() => handleAlternarBloqueio(tenant)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                          isBloqueado
                            ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30'
                        }`}
                        title={isBloqueado ? 'Desbloquear Acesso' : 'Suspender por Inadimplência'}
                      >
                        {isBloqueado ? <Unlock size={13} /> : <Lock size={13} />}
                        <span>{isBloqueado ? 'Liberar' : 'Bloquear'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: CADASTRO DE NOVO TENANT (EMPRESA / RESTAURANTE) */}
      {/* ========================================================================= */}
      {modalNovoAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 space-y-5 text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  <Building2 size={18} className="text-rose-500" />
                  Cadastrar Nova Empresa / Tenant
                </h2>
                <p className="text-xs text-slate-400">
                  Preencha os dados cadastrais da empresa e selecione o plano contratado.
                </p>
              </div>
              <button 
                onClick={() => setModalNovoAberto(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSalvarNovoTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Razão Social */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Razão Social *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoTenant.razao_social}
                    onChange={(e) => setNovoTenant({ ...novoTenant, razao_social: e.target.value })}
                    placeholder="Ex: Cantina do Sul Alimentos Ltda"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:border-rose-500 outline-none"
                  />
                </div>

                {/* Nome Fantasia */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Nome Fantasia
                  </label>
                  <input
                    type="text"
                    value={novoTenant.nome_fantasia}
                    onChange={(e) => setNovoTenant({ ...novoTenant, nome_fantasia: e.target.value })}
                    placeholder="Ex: Cantina do Sul"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:border-rose-500 outline-none"
                  />
                </div>

                {/* CNPJ com Validação */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    CNPJ (Oficial) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={18}
                    value={novoTenant.cnpj}
                    onChange={(e) => handleCNPJChange(e.target.value)}
                    placeholder="00.000.000/0000-00"
                    className={`w-full px-3 py-2 bg-slate-950 border ${erroCNPJ ? 'border-rose-500' : 'border-slate-800'} rounded-xl text-slate-200 font-mono focus:border-rose-500 outline-none`}
                  />
                  {erroCNPJ && (
                    <span className="text-[10px] text-rose-400 font-bold block mt-1">{erroCNPJ}</span>
                  )}
                </div>

                {/* Inscrição Estadual */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Inscrição Estadual (Opcional)
                  </label>
                  <input
                    type="text"
                    value={novoTenant.inscricao_estadual}
                    onChange={(e) => setNovoTenant({ ...novoTenant, inscricao_estadual: e.target.value })}
                    placeholder="Ex: 12.345.678"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>

                {/* Contato Nome */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Nome do Contato Principal *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoTenant.contato_nome}
                    onChange={(e) => setNovoTenant({ ...novoTenant, contato_nome: e.target.value })}
                    placeholder="Ex: Rodrigo Mendes"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>

                {/* Contato E-mail */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    E-mail Administrativo *
                  </label>
                  <input
                    type="email"
                    required
                    value={novoTenant.contato_email}
                    onChange={(e) => setNovoTenant({ ...novoTenant, contato_email: e.target.value })}
                    placeholder="contato@restaurante.com"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>

                {/* Contato Telefone */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Telefone / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoTenant.contato_telefone}
                    onChange={(e) => setNovoTenant({ ...novoTenant, contato_telefone: e.target.value })}
                    placeholder="(21) 99999-9999"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>

                {/* Plano Contratado */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Plano de Assinatura *
                  </label>
                  <select
                    value={novoTenant.plano_id}
                    onChange={(e) => {
                      const pl = planos.find((p) => p.id === e.target.value);
                      setNovoTenant((prev) => ({
                        ...prev,
                        plano_id: e.target.value,
                        lojas_contratadas: Math.max(pl?.minimo_lojas || 1, Math.min(prev.lojas_contratadas || 1, pl?.limite_lojas || 999)),
                      }));
                    }}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-bold outline-none cursor-pointer"
                  >
                    {planos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome} (R$ {p.preco_mensal}/mês)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quantidade de Lojas Contratadas */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Lojas Contratadas *
                  </label>
                  <input
                    type="number"
                    min={planos.find((p) => p.id === novoTenant.plano_id)?.minimo_lojas || 1}
                    max={planos.find((p) => p.id === novoTenant.plano_id)?.limite_lojas || 999}
                    required
                    value={novoTenant.lojas_contratadas}
                    onChange={(e) =>
                      setNovoTenant({ ...novoTenant, lojas_contratadas: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-bold outline-none"
                  />
                </div>
              </div>

              {/* Opções Especiais: Piloto Gratuito (Amigo) */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-200">
                  <input
                    type="checkbox"
                    checked={novoTenant.is_piloto_gratuito}
                    onChange={(e) => setNovoTenant({ ...novoTenant, is_piloto_gratuito: e.target.checked })}
                    className="w-4 h-4 rounded text-rose-600 focus:ring-0 cursor-pointer"
                  />
                  <span>Parceiro Piloto Gratuito (MVP Teste de Carga de Dados)</span>
                </label>
                <p className="text-[11px] text-slate-400 pl-6.5">
                  Isenta faturas automaticamente durante a fase de validação e libera módulos do plano sem bloqueio financeiro.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalNovoAberto(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-xs font-bold shadow-lg shadow-rose-900/30 cursor-pointer"
                >
                  Salvar e Ativar Empresa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PROVISIONAR GESTOR / USUÁRIO INICIAL DO RESTAURANTE */}
      {/* ========================================================================= */}
      {modalProvisionarAberto && tenantSelecionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 space-y-5 text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  <UserPlus size={18} className="text-blue-400" />
                  Provisionar Usuário do Restaurante
                </h2>
                <p className="text-xs text-slate-400">
                  Criando acesso inicial para: <span className="text-white font-bold">{tenantSelecionado.nome_fantasia}</span>
                </p>
              </div>
              <button 
                onClick={() => setModalProvisionarAberto(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSalvarProvisionar} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={novoUsuario.name}
                  onChange={(e) => setNovoUsuario({ ...novoUsuario, name: e.target.value })}
                  placeholder="Ex: Carlos Mendes"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  E-mail de Login *
                </label>
                <input
                  type="email"
                  required
                  value={novoUsuario.email}
                  onChange={(e) => setNovoUsuario({ ...novoUsuario, email: e.target.value })}
                  placeholder="gestor@restaurante.com"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Senha Provisória *
                </label>
                <input
                  type="text"
                  required
                  value={novoUsuario.password}
                  onChange={(e) => setNovoUsuario({ ...novoUsuario, password: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Perfil de Acesso (Role) *
                </label>
                <select
                  value={novoUsuario.role}
                  onChange={(e) => setNovoUsuario({ ...novoUsuario, role: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-bold outline-none cursor-pointer"
                >
                  <option value="gestor">Gestor do Contrato / Proprietário</option>
                  <option value="nutricionista">Nutricionista / RT (RDC 216/04)</option>
                  <option value="manipulador">Manipulador de Alimentos (Cozinha)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalProvisionarAberto(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-900/30 cursor-pointer"
                >
                  Criar e Ativar Acesso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
