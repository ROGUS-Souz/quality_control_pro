import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  UserPlus,
  Lock,
  Unlock,
  X,
  Trash2,
  Sliders,
  ArrowRight,
  ArrowLeft,
  Check,
  Users,
  Store,
} from 'lucide-react';
import {
  adminService,
  formatarCNPJ,
  validarCNPJ,
  gerarCNPJTesteValido,
  PLANOS_SISTEMA,
  MODULOS_DISPONIVEIS,
  calcularValorPlano,
} from '../../../services/adminService';
import EquipeManagementModal from '../../../components/EquipeManagementModal';

const EMPTY_USER_ROW = () => ({
  id: Date.now() + Math.random(),
  name: '',
  email: '',
  password: '',
  role: 'gestor',
  crn: '',
});

export default function AdminTenantsPage() {
  const [tenants, setTenants] = useState([]);
  const [planos, setPlanos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [feedback, setFeedback] = useState(null);

  // Stepper 1: Novo Cliente (4 etapas)
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [stepNovo, setStepNovo] = useState(1);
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
    modulos_customizados: [],
    status: 'ativo',
    is_piloto_gratuito: false,
  });
  const [erroCNPJ, setErroCNPJ] = useState('');
  const [salvandoNovo, setSalvandoNovo] = useState(false);

  // Stepper 2: Provisionamento em Lote (3 etapas)
  const [modalProvisionarAberto, setModalProvisionarAberto] = useState(false);
  const [stepProv, setStepProv] = useState(1);
  const [tenantSelecionado, setTenantSelecionado] = useState(null);
  const [restauranteSelecionadoId, setRestauranteSelecionadoId] = useState('');
  const [usuariosLote, setUsuariosLote] = useState([EMPTY_USER_ROW()]);
  const [provisionando, setProvisionando] = useState(false);
  const [resultadosLote, setResultadosLote] = useState(null);

  // Modal Alterar Plano / Módulos do Cliente
  const [modalPlanoTenant, setModalPlanoTenant] = useState(null);
  const [editPlanoId, setEditPlanoId] = useState('');
  const [editLojas, setEditLojas] = useState(1);
  const [editModulosCustom, setEditModulosCustom] = useState([]);
  const [salvandoPlano, setSalvandoPlano] = useState(false);

  // Confirmação Inline de Exclusão
  const [confirmDeleteTenantId, setConfirmDeleteTenantId] = useState(null);
  const [confirmDeleteRestId, setConfirmDeleteRestId] = useState(null);

  // Modal Gerenciar Perfis / Equipe do Cliente
  const [tenantGerenciarEquipe, setTenantGerenciarEquipe] = useState(null);

  async function carregarDados() {
    setCarregando(true);
    try {
      const [tList, pList] = await Promise.all([
        adminService.getTenants(),
        adminService.getPlans(),
      ]);
      setTenants(tList);
      setPlanos(pList);
    } catch (e) {
      setFeedback({ type: 'error', text: `Erro ao carregar empresas: ${e.message}` });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  const tenantsFiltrados = tenants.filter((t) => {
    const termo = busca.toLowerCase();
    const matchBusca =
      t.nome_fantasia?.toLowerCase().includes(termo) ||
      t.razao_social?.toLowerCase().includes(termo) ||
      t.cnpj?.includes(busca) ||
      t.contato_email?.toLowerCase().includes(termo);
    const matchStatus = filtroStatus === 'todos' || t.status === filtroStatus;
    return matchBusca && matchStatus;
  });

  const planoNovoSelecionado = planos.find((p) => p.id === novoTenant.plano_id) || planos[0];
  const isNovoPersonalizado = planoNovoSelecionado?.slug === 'personalizado';

  const toggleModuloNovo = (key) => {
    setNovoTenant((prev) => {
      const has = prev.modulos_customizados.includes(key);
      return {
        ...prev,
        modulos_customizados: has
          ? prev.modulos_customizados.filter((k) => k !== key)
          : [...prev.modulos_customizados, key],
      };
    });
  };

  const handleAvancarStepNovo = () => {
    setErroCNPJ('');
    if (stepNovo === 1) {
      if (!novoTenant.razao_social.trim() || !novoTenant.nome_fantasia.trim()) {
        setErroCNPJ('Informe Razão Social e Nome Fantasia.');
        return;
      }
      const cnpjDigitos = (novoTenant.cnpj || '').replace(/\D/g, '');
      if (cnpjDigitos.length !== 14) {
        setErroCNPJ('CNPJ deve ter exatamente 14 dígitos (use "Gerar CNPJ Válido" se estiver testando).');
        return;
      }
      if (!novoTenant.is_piloto_gratuito && !validarCNPJ(novoTenant.cnpj)) {
        setErroCNPJ('CNPJ inválido pela Receita Federal. Use um CNPJ oficial, clique em "Gerar CNPJ Válido" ou ative o modo "Piloto / Teste".');
        return;
      }
    }
    if (stepNovo === 2) {
      if (!novoTenant.contato_nome.trim() || !novoTenant.contato_email.trim() || !novoTenant.contato_telefone.trim()) {
        setErroCNPJ('Preencha nome, e-mail e telefone do responsável.');
        return;
      }
    }
    if (stepNovo === 3 && isNovoPersonalizado && novoTenant.modulos_customizados.length === 0) {
      setErroCNPJ('Selecione ao menos 1 módulo para o Plano Personalizado.');
      return;
    }
    setStepNovo((s) => Math.min(4, s + 1));
  };

  const handleCriarTenant = async (abrirProvisionamento = false) => {
    setSalvandoNovo(true);
    setErroCNPJ('');
    try {
      const criado = await adminService.createTenant(novoTenant);
      setModalNovoAberto(false);
      setStepNovo(1);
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
        plano_id: planos[0]?.id || PLANOS_SISTEMA[0].id,
        lojas_contratadas: 1,
        modulos_customizados: [],
        status: 'ativo',
        is_piloto_gratuito: false,
      });
      await carregarDados();
      if (abrirProvisionamento && criado) {
        setFeedback({ type: 'success', text: 'Cliente criado! Agora cadastre o 1º perfil da equipe abaixo.' });
        abrirModalProvisionar(criado);
      } else {
        setFeedback({ type: 'success', text: 'Cliente e unidade matriz cadastrados com sucesso!' });
      }
    } catch (err) {
      setErroCNPJ(err.message);
    } finally {
      setSalvandoNovo(false);
    }
  };

  const handleToggleStatus = async (tenant) => {
    const novoStatus = tenant.status === 'suspenso' || tenant.bloqueado_inadimplencia ? 'ativo' : 'suspenso';
    try {
      await adminService.toggleTenantStatus(tenant.id, novoStatus);
      setFeedback({ type: 'success', text: `Status de "${tenant.nome_fantasia}" alterado para ${novoStatus}.` });
      await carregarDados();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleExcluirTenant = async (tenantId) => {
    try {
      await adminService.deleteTenant(tenantId);
      setConfirmDeleteTenantId(null);
      setFeedback({ type: 'success', text: 'Cliente excluído com sucesso.' });
      await carregarDados();
    } catch (err) {
      setConfirmDeleteTenantId(null);
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleExcluirRestaurante = async (restId, tenantId) => {
    try {
      await adminService.deleteRestaurante(restId, tenantId);
      setConfirmDeleteRestId(null);
      setFeedback({ type: 'success', text: 'Unidade/restaurante excluído com sucesso.' });
      await carregarDados();
    } catch (err) {
      setConfirmDeleteRestId(null);
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const abrirModalPlanoTenant = (t) => {
    setModalPlanoTenant(t);
    setEditPlanoId(t.plano_id);
    setEditLojas(t.lojas_contratadas || 1);
    setEditModulosCustom(
      Array.isArray(t.modulos_customizados)
        ? [...t.modulos_customizados]
        : Array.isArray(t.plano?.modulos_inclusos)
        ? [...t.plano.modulos_inclusos]
        : []
    );
  };

  const handleSalvarPlanoTenant = async (e) => {
    e.preventDefault();
    if (!modalPlanoTenant) return;
    setSalvandoPlano(true);
    try {
      const planoSel = planos.find((p) => p.id === editPlanoId);
      const custom = planoSel?.slug === 'personalizado' ? editModulosCustom : null;
      await adminService.updateTenantPlan(modalPlanoTenant.id, editPlanoId, custom, editLojas);
      setModalPlanoTenant(null);
      setFeedback({ type: 'success', text: `Plano de "${modalPlanoTenant.nome_fantasia}" atualizado com sucesso.` });
      await carregarDados();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSalvandoPlano(false);
    }
  };

  const abrirModalProvisionar = (t) => {
    setTenantSelecionado(t);
    setRestauranteSelecionadoId(t.restaurantes?.[0]?.id || '');
    setUsuariosLote([EMPTY_USER_ROW()]);
    setResultadosLote(null);
    setStepProv(1);
    setModalProvisionarAberto(true);
  };

  const handleExecutarProvisionamentoLote = async () => {
    if (!tenantSelecionado) return;
    setProvisionando(true);
    try {
      const res = await adminService.provisionUsersBatch(
        tenantSelecionado.id,
        restauranteSelecionadoId || null,
        usuariosLote
      );
      setResultadosLote(res);
    } finally {
      setProvisionando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Building2 className="text-[#b86e00]" size={22} />
            Empresas, Unidades & Provisionamento
          </h1>
          <p className="text-xs text-slate-400">
            Cadastre novos clientes via Wizard, altere planos ou módulos personalizados, provisione equipes em lote e gerencie unidades.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setStepNovo(1);
            setErroCNPJ('');
            setModalNovoAberto(true);
          }}
          className="px-4 py-2.5 rounded-xl brand-gradient text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Novo Cliente (Stepper)</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="underline ml-3 cursor-pointer">
            Fechar
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, razão social ou CNPJ..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-400 outline-none focus:border-[#ff9d0a]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {['todos', 'ativo', 'trial', 'suspenso'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFiltroStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                filtroStatus === st ? 'brand-gradient text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {st === 'todos' ? 'Todos' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Clientes */}
      <div className="space-y-4">
        {carregando ? (
          <div className="p-10 text-center text-xs text-slate-400">Carregando clientes...</div>
        ) : tenantsFiltrados.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 bg-slate-900/60 rounded-2xl border border-slate-800">
            Nenhum cliente encontrado. Clique em "Novo Cliente (Stepper)" para cadastrar o primeiro.
          </div>
        ) : (
          tenantsFiltrados.map((t) => (
            <div key={t.id} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-black text-white">{t.nome_fantasia}</h2>
                    {t.is_piloto_gratuito && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                        Piloto Gratuito
                      </span>
                    )}
                    {t.status === 'ativo' && !t.bloqueado_inadimplencia && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600">
                        <CheckCircle2 size={11} /> Ativo
                      </span>
                    )}
                    {t.status === 'trial' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-[#b86e00]">
                        <AlertTriangle size={11} /> Trial
                      </span>
                    )}
                    {(t.status === 'suspenso' || t.bloqueado_inadimplencia) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600">
                        <XCircle size={11} /> Suspenso
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 font-mono">
                    {t.razao_social} • CNPJ: {t.cnpj} • {t.contato_email}
                  </div>
                </div>

                {/* Ações do Cliente */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => abrirModalPlanoTenant(t)}
                    className="px-3 py-1.5 rounded-xl bg-[#ffefd6] text-[#b86e00] border border-[#ffce85] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sliders size={13} />
                    <span>{t.plano?.nome || 'Alterar Plano'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirModalProvisionar(t)}
                    className="px-3 py-1.5 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus size={13} />
                    <span>Provisionar Equipe</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTenantGerenciarEquipe(t)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users size={13} />
                    <span>Gerenciar Perfis</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(t)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer border border-slate-700"
                  >
                    {t.status === 'suspenso' || t.bloqueado_inadimplencia ? <Unlock size={13} /> : <Lock size={13} />}
                    <span>{t.status === 'suspenso' || t.bloqueado_inadimplencia ? 'Reativar' : 'Suspender'}</span>
                  </button>

                  {confirmDeleteTenantId === t.id ? (
                    <div className="flex items-center gap-1 bg-rose-600/15 border border-rose-500/40 px-2 py-1 rounded-xl text-[11px]">
                      <span className="font-bold text-rose-500">Excluir?</span>
                      <button
                        type="button"
                        onClick={() => handleExcluirTenant(t.id)}
                        className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTenantId(null)}
                        className="px-2 py-0.5 rounded bg-slate-700 text-white font-bold cursor-pointer"
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTenantId(t.id)}
                      className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 cursor-pointer"
                      title="Excluir Cliente"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Unidades / Restaurantes vinculados (com opção de excluir unidade) */}
              <div className="pt-3 border-t border-slate-800/80">
                <div className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                  <Store size={12} /> Unidades / Restaurantes ({t.restaurantes?.length || 0} / {t.lojas_contratadas || 1} contratadas)
                </div>
                <div className="flex flex-wrap gap-2">
                  {(t.restaurantes || []).map((r) => (
                    <div
                      key={r.id}
                      className="px-3 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs flex items-center gap-2"
                    >
                      <span className="font-bold text-slate-200">{r.nome}</span>
                      <span className="text-[10px] text-slate-400">{r.cidade}</span>
                      {confirmDeleteRestId === r.id ? (
                        <span className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleExcluirRestaurante(r.id, t.id)}
                            className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRestId(null)}
                            className="px-1.5 py-0.5 bg-slate-700 text-white rounded text-[10px] cursor-pointer"
                          >
                            ✕
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRestId(r.id)}
                          className="text-rose-500 hover:text-rose-400 cursor-pointer"
                          title="Excluir restaurante"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* WIZARD 1: NOVO CLIENTE EM 4 ETAPAS */}
      {modalNovoAberto && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#b86e00]">Wizard de Implantação</span>
                <h3 className="text-base font-black">Cadastrar Novo Cliente</h3>
              </div>
              <button type="button" onClick={() => setModalNovoAberto(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Stepper Indicator */}
            <div className="grid grid-cols-4 gap-2 text-[11px]">
              {[
                { n: 1, label: '1. Empresa' },
                { n: 2, label: '2. Contato' },
                { n: 3, label: '3. Plano & Módulos' },
                { n: 4, label: '4. Revisão' },
              ].map((s) => (
                <div
                  key={s.n}
                  className={`p-2 rounded-xl text-center font-bold border ${
                    stepNovo === s.n
                      ? 'brand-gradient text-white border-transparent'
                      : stepNovo > s.n
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  {s.label}
                </div>
              ))}
            </div>

            {erroCNPJ && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{erroCNPJ}</div>
            )}

            {stepNovo === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Razão Social *</label>
                  <input
                    type="text"
                    value={novoTenant.razao_social}
                    onChange={(e) => setNovoTenant({ ...novoTenant, razao_social: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nome Fantasia *</label>
                  <input
                    type="text"
                    value={novoTenant.nome_fantasia}
                    onChange={(e) => setNovoTenant({ ...novoTenant, nome_fantasia: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">CNPJ *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setNovoTenant({ ...novoTenant, cnpj: gerarCNPJTesteValido() });
                        setErroCNPJ('');
                      }}
                      className="text-[11px] font-bold text-[#b86e00] hover:underline cursor-pointer"
                    >
                      Gerar CNPJ Válido (Teste)
                    </button>
                  </div>
                  <input
                    type="text"
                    value={novoTenant.cnpj}
                    onChange={(e) => setNovoTenant({ ...novoTenant, cnpj: formatarCNPJ(e.target.value) })}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono outline-none focus:border-[#ff9d0a]"
                  />
                  {(() => {
                    const digitos = (novoTenant.cnpj || '').replace(/\D/g, '');
                    if (!digitos) return null;
                    if (digitos.length === 14 && validarCNPJ(novoTenant.cnpj)) {
                      return <div className="mt-1 text-[10px] font-bold text-emerald-700">✓ CNPJ válido (dígitos verificadores Receita Federal ok)</div>;
                    }
                    if (digitos.length === 14 && novoTenant.is_piloto_gratuito) {
                      return <div className="mt-1 text-[10px] font-bold text-amber-700">✓ Modo Piloto/Teste: 14 dígitos aceito sem validação na Receita</div>;
                    }
                    return <div className="mt-1 text-[10px] font-bold text-rose-600">Informe 14 dígitos válidos ou clique em &quot;Gerar CNPJ Válido (Teste)&quot;</div>;
                  })()}
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={novoTenant.is_piloto_gratuito}
                      onChange={(e) => setNovoTenant({ ...novoTenant, is_piloto_gratuito: e.target.checked })}
                      className="accent-emerald-600"
                    />
                    <span className="font-bold text-emerald-800 text-[11px]">
                      Cliente Piloto / Teste (isento de cobrança e aceita qualquer CNPJ de 14 dígitos)
                    </span>
                  </label>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={novoTenant.cidade}
                    onChange={(e) => setNovoTenant({ ...novoTenant, cidade: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">UF</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={novoTenant.estado}
                    onChange={(e) => setNovoTenant({ ...novoTenant, estado: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl uppercase outline-none"
                  />
                </div>
              </div>
            )}

            {stepNovo === 2 && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nome do Responsável *</label>
                  <input
                    type="text"
                    value={novoTenant.contato_nome}
                    onChange={(e) => setNovoTenant({ ...novoTenant, contato_nome: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">E-mail de Contato / Cobrança *</label>
                  <input
                    type="email"
                    value={novoTenant.contato_email}
                    onChange={(e) => setNovoTenant({ ...novoTenant, contato_email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">WhatsApp / Telefone *</label>
                  <input
                    type="text"
                    value={novoTenant.contato_telefone}
                    onChange={(e) => setNovoTenant({ ...novoTenant, contato_telefone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
              </div>
            )}

            {stepNovo === 3 && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Plano Contratado</label>
                    <select
                      value={novoTenant.plano_id}
                      onChange={(e) => setNovoTenant({ ...novoTenant, plano_id: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-bold outline-none"
                    >
                      {planos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome} ({p.slug === 'personalizado' ? 'Módulos Individuais' : `R$ ${Number(p.preco_mensal).toFixed(2)}`})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Lojas Contratadas</label>
                    <input
                      type="number"
                      min="1"
                      value={novoTenant.lojas_contratadas}
                      onChange={(e) => setNovoTenant({ ...novoTenant, lojas_contratadas: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold outline-none"
                    />
                  </div>
                </div>

                {isNovoPersonalizado && (
                  <div className="space-y-2">
                    <label className="block font-bold text-[#b86e00]">Selecione os Módulos Individuais deste Cliente *</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 bg-[#faf8f5] rounded-xl border border-[#ffce85]">
                      {MODULOS_DISPONIVEIS.map((mod) => {
                        const checked = novoTenant.modulos_customizados.includes(mod.key);
                        return (
                          <label
                            key={mod.key}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-[11px] cursor-pointer ${
                              checked ? 'bg-[#ffefd6] border-[#ffce85] text-[#b86e00] font-bold' : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleModuloNovo(mod.key)}
                              className="accent-[#b86e00]"
                            />
                            <span>{mod.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-[#faf8f5] border border-[#ffefd6] flex items-center justify-between">
                  <span className="font-bold text-slate-700">Valor Mensal Estimado:</span>
                  <span className="text-base font-black text-[#b86e00]">
                    {novoTenant.is_piloto_gratuito
                      ? 'R$ 0,00 (Piloto)'
                      : `R$ ${calcularValorPlano(planoNovoSelecionado, novoTenant.lojas_contratadas).toFixed(2)}`}
                  </span>
                </div>
              </div>
            )}

            {stepNovo === 4 && (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-2xl bg-[#faf8f5] border border-[#ffce85] space-y-1.5">
                  <div><strong>Empresa:</strong> {novoTenant.nome_fantasia} ({novoTenant.razao_social})</div>
                  <div><strong>CNPJ:</strong> {novoTenant.cnpj} • {novoTenant.cidade}/{novoTenant.estado}</div>
                  <div><strong>Contato:</strong> {novoTenant.contato_nome} ({novoTenant.contato_email} • {novoTenant.contato_telefone})</div>
                  <div><strong>Plano:</strong> {planoNovoSelecionado?.nome} • {novoTenant.lojas_contratadas} loja(s)</div>
                  {isNovoPersonalizado && (
                    <div><strong>Módulos Customizados:</strong> {novoTenant.modulos_customizados.length} selecionado(s)</div>
                  )}
                </div>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={novoTenant.is_piloto_gratuito}
                    onChange={(e) => setNovoTenant({ ...novoTenant, is_piloto_gratuito: e.target.checked })}
                    className="accent-emerald-600"
                  />
                  <span className="font-bold text-emerald-800">Marcar como Cliente Piloto MVP (Isento de cobrança)</span>
                </label>
              </div>
            )}

            <div className="flex justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => (stepNovo > 1 ? setStepNovo((s) => s - 1) : setModalNovoAberto(false))}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>{stepNovo > 1 ? 'Voltar' : 'Cancelar'}</span>
              </button>

              {stepNovo < 4 ? (
                <button
                  type="button"
                  onClick={handleAvancarStepNovo}
                  className="px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>Próximo</span>
                  <ArrowRight size={14} />
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={salvandoNovo}
                    onClick={() => handleCriarTenant(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Check size={14} />
                    <span>{salvandoNovo ? 'Cadastrando...' : 'Apenas Criar Cliente'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={salvandoNovo}
                    onClick={() => handleCriarTenant(true)}
                    className="px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus size={14} />
                    <span>{salvandoNovo ? 'Cadastrando...' : 'Criar e Provisionar 1º Perfil'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WIZARD 2: PROVISIONAMENTO EM LOTE (3 ETAPAS / MÚLTIPLAS PESSOAS) */}
      {modalProvisionarAberto && tenantSelecionado && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#b86e00]">Wizard de Equipe</span>
                <h3 className="text-base font-black">Provisionar Usuários — {tenantSelecionado.nome_fantasia}</h3>
              </div>
              <button type="button" onClick={() => setModalProvisionarAberto(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {[
                { n: 1, label: '1. Unidade' },
                { n: 2, label: `2. Pessoas (${usuariosLote.length})` },
                { n: 3, label: '3. Confirmar Lote' },
              ].map((s) => (
                <div
                  key={s.n}
                  className={`p-2 rounded-xl text-center font-bold border ${
                    stepProv === s.n
                      ? 'brand-gradient text-white border-transparent'
                      : stepProv > s.n
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  {s.label}
                </div>
              ))}
            </div>

            {stepProv === 1 && (
              <div className="space-y-3 text-xs">
                <label className="block font-bold text-slate-700">Selecione a Unidade / Restaurante de Destino</label>
                <select
                  value={restauranteSelecionadoId}
                  onChange={(e) => setRestauranteSelecionadoId(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white font-bold outline-none"
                >
                  {(tenantSelecionado.restaurantes || []).map((r) => (
                    <option key={r.id} value={r.id}>{r.nome} ({r.cidade})</option>
                  ))}
                </select>
              </div>
            )}

            {stepProv === 2 && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Users size={14} className="text-[#b86e00]" /> Cadastro Múltiplo de Colaboradores
                  </span>
                  <button
                    type="button"
                    onClick={() => setUsuariosLote((prev) => [...prev, EMPTY_USER_ROW()])}
                    className="px-3 py-1 rounded-lg bg-[#ffefd6] text-[#b86e00] border border-[#ffce85] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Adicionar Pessoa
                  </button>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {usuariosLote.map((u, idx) => (
                    <div key={u.id} className="p-3 rounded-2xl bg-[#faf8f5] border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-[#b86e00]">Pessoa #{idx + 1}</span>
                        {usuariosLote.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setUsuariosLote((prev) => prev.filter((item) => item.id !== u.id))}
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Nome completo *"
                          value={u.name}
                          onChange={(e) =>
                            setUsuariosLote((prev) => prev.map((it) => (it.id === u.id ? { ...it, name: e.target.value } : it)))
                          }
                          className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white outline-none"
                        />
                        <input
                          type="email"
                          placeholder="E-mail *"
                          value={u.email}
                          onChange={(e) =>
                            setUsuariosLote((prev) => prev.map((it) => (it.id === u.id ? { ...it, email: e.target.value } : it)))
                          }
                          className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white outline-none"
                        />
                        <select
                          value={u.role}
                          onChange={(e) =>
                            setUsuariosLote((prev) => prev.map((it) => (it.id === u.id ? { ...it, role: e.target.value } : it)))
                          }
                          className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-bold outline-none"
                        >
                          <option value="gestor">Gestor / Sócio</option>
                          <option value="nutricionista">Nutricionista RT</option>
                          <option value="manipulador">Manipulador de Cozinha</option>
                        </select>
                        <input
                          type="password"
                          placeholder="Senha inicial (mín 8 chars) *"
                          value={u.password}
                          onChange={(e) =>
                            setUsuariosLote((prev) => prev.map((it) => (it.id === u.id ? { ...it, password: e.target.value } : it)))
                          }
                          className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stepProv === 3 && (
              <div className="space-y-3 text-xs">
                {!resultadosLote ? (
                  <div className="space-y-2">
                    <p className="font-bold text-slate-700">
                      Serão provisionados {usuariosLote.length} usuário(s) na unidade selecionada:
                    </p>
                    {usuariosLote.map((u, idx) => (
                      <div key={u.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                        <span><strong>{idx + 1}. {u.name || '(sem nome)'}</strong> — {u.email}</span>
                        <span className="uppercase font-bold text-[#b86e00]">{u.role}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {resultadosLote.map((r, i) => (
                      <div
                        key={i}
                        className={`p-2.5 rounded-xl border font-bold flex justify-between ${
                          r.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}
                      >
                        <span>{r.name} ({r.email})</span>
                        <span>{r.ok ? 'Provisionado' : r.error}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => (stepProv > 1 && !resultadosLote ? setStepProv((s) => s - 1) : setModalProvisionarAberto(false))}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {resultadosLote ? 'Fechar' : stepProv > 1 ? 'Voltar' : 'Cancelar'}
              </button>

              {!resultadosLote && (
                stepProv < 3 ? (
                  <button
                    type="button"
                    onClick={() => setStepProv((s) => s + 1)}
                    className="px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Próximo</span>
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={provisionando}
                    onClick={handleExecutarProvisionamentoLote}
                    className="px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Check size={14} />
                    <span>{provisionando ? 'Provisionando...' : 'Provisionar Equipe'}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ALTERAR PLANO & MÓDULOS PERSONALIZADOS DO CLIENTE */}
      {modalPlanoTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#b86e00]">Alteração de Assinatura</span>
                <h3 className="text-base font-black">{modalPlanoTenant.nome_fantasia}</h3>
              </div>
              <button type="button" onClick={() => setModalPlanoTenant(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSalvarPlanoTenant} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Plano</label>
                  <select
                    value={editPlanoId}
                    onChange={(e) => setEditPlanoId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-bold outline-none"
                  >
                    {planos.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lojas Contratadas</label>
                  <input
                    type="number"
                    min="1"
                    value={editLojas}
                    onChange={(e) => setEditLojas(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold outline-none"
                  />
                </div>
              </div>

              {planos.find((p) => p.id === editPlanoId)?.slug === 'personalizado' && (
                <div className="space-y-2">
                  <label className="block font-bold text-[#b86e00]">Módulos Individuais Liberados</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-2 bg-[#faf8f5] rounded-xl border border-[#ffce85]">
                    {MODULOS_DISPONIVEIS.map((mod) => {
                      const checked = editModulosCustom.includes(mod.key);
                      return (
                        <label
                          key={mod.key}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-[11px] cursor-pointer ${
                            checked ? 'bg-[#ffefd6] border-[#ffce85] text-[#b86e00] font-bold' : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditModulosCustom((prev) =>
                                prev.includes(mod.key) ? prev.filter((k) => k !== mod.key) : [...prev, mod.key]
                              )
                            }
                            className="accent-[#b86e00]"
                          />
                          <span>{mod.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalPlanoTenant(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoPlano}
                  className="px-5 py-2 rounded-xl brand-gradient text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {salvandoPlano ? 'Salvando...' : 'Salvar Plano do Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EquipeManagementModal
        isOpen={Boolean(tenantGerenciarEquipe)}
        onClose={() => setTenantGerenciarEquipe(null)}
        mode="super_admin"
        tenant={tenantGerenciarEquipe}
        onChanged={carregarDados}
      />
    </div>
  );
}
