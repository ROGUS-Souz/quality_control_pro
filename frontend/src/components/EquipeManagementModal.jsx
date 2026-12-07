import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  X,
  Edit3,
  Trash2,
  Check,
  UserPlus,
  Store,
  Search,
  ShieldCheck,
  AlertTriangle,
  KeyRound,
  Mail,
  Copy,
} from 'lucide-react';
import { adminService } from '../services/adminService';

const ROLES_DISPONIVEIS = [
  { value: 'gestor', label: 'Gestor da Unidade' },
  { value: 'nutricionista', label: 'Nutricionista / RT' },
  { value: 'manipulador', label: 'Manipulador (Cozinha)' },
];

const ROLE_BADGE = {
  gestor: 'bg-purple-100 text-purple-800 border-purple-200',
  nutricionista: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  manipulador: 'bg-amber-100 text-amber-800 border-amber-200',
};

export default function EquipeManagementModal({
  isOpen,
  onClose,
  mode = 'super_admin',
  tenant = null,
  currentUser = null,
  onChanged = null,
}) {
  const [loading, setLoading] = useState(false);
  const [perfis, setPerfis] = useState([]);
  const [restaurantes, setRestaurantes] = useState([]);
  const [resolvedTenantId, setResolvedTenantId] = useState(null);
  const [filtroLoja, setFiltroLoja] = useState('todas');
  const [busca, setBusca] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Edição inline
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ nome: '', role: 'nutricionista', crn: '', restaurante_id: '' });
  const [salvandoEdit, setSalvandoEdit] = useState(false);

  // Confirmação exclusão e reset de senha
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmResetId, setConfirmResetId] = useState(null);
  const [resetandoId, setResetandoId] = useState(null);
  const [resetResult, setResetResult] = useState(null);

  // Novo colaborador inline
  const [mostrarNovo, setMostrarNovo] = useState(false);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [novoForm, setNovoForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'nutricionista',
    crn: '',
    restaurantId: '',
  });

  const carregarEquipe = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    setFeedback(null);
    try {
      if (mode === 'gestor_matriz') {
        const res = await adminService.getGestorTeam();
        const rests = res?.restaurantes || [];
        setResolvedTenantId(res?.tenant_id || currentUser?.tenantId || null);
        setRestaurantes(rests);
        setPerfis(res?.perfis || []);
        setNovoForm((prev) => ({
          ...prev,
          restaurantId: prev.restaurantId || rests[0]?.id || currentUser?.restaurantId || '',
        }));
      } else if (tenant?.id) {
        const lista = await adminService.getTenantProfiles(tenant.id);
        const rests = tenant.restaurantes || [];
        setResolvedTenantId(tenant.id);
        setRestaurantes(rests);
        setPerfis(lista);
        setNovoForm((prev) => ({
          ...prev,
          restaurantId: prev.restaurantId || rests[0]?.id || '',
        }));
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [isOpen, mode, tenant, currentUser]);

  useEffect(() => {
    if (isOpen) {
      setEditId(null);
      setConfirmDeleteId(null);
      setConfirmResetId(null);
      setResetResult(null);
      setMostrarNovo(false);
      setFiltroLoja('todas');
      setBusca('');
      carregarEquipe();
    }
  }, [isOpen, carregarEquipe]);

  if (!isOpen) return null;

  const iniciarEdicao = (p) => {
    setEditId(p.id);
    setConfirmDeleteId(null);
    setEditForm({
      nome: p.nome || '',
      role: p.role || 'manipulador',
      crn: p.crn || '',
      restaurante_id: p.restaurante_id || restaurantes[0]?.id || '',
    });
  };

  const salvarEdicao = async (perfilId) => {
    if (!editForm.nome.trim()) {
      setFeedback({ type: 'error', text: 'O nome do colaborador é obrigatório.' });
      return;
    }
    setSalvandoEdit(true);
    setFeedback(null);
    try {
      if (mode === 'gestor_matriz') {
        await adminService.updateGestorTeamProfile(perfilId, editForm);
      } else {
        await adminService.updateTenantProfile(perfilId, editForm);
      }
      setEditId(null);
      setFeedback({ type: 'success', text: 'Perfil atualizado com sucesso.' });
      await carregarEquipe();
      if (onChanged) onChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSalvandoEdit(false);
    }
  };

  const excluirPerfil = async (perfilId) => {
    setFeedback(null);
    try {
      if (mode === 'gestor_matriz') {
        await adminService.deleteGestorTeamProfile(perfilId);
      } else {
        await adminService.deleteTenantProfile(perfilId, resolvedTenantId);
      }
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Perfil removido da equipe.' });
      await carregarEquipe();
      if (onChanged) onChanged();
    } catch (err) {
      setConfirmDeleteId(null);
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const resetarSenhaPerfil = async (perfil) => {
    setResetandoId(perfil.id);
    setFeedback(null);
    try {
      const res = await adminService.resetUserTempPassword(
        perfil.id,
        perfil.email,
        perfil.nome,
        resolvedTenantId
      );
      setConfirmResetId(null);
      setResetResult(res);
      setFeedback({
        type: 'success',
        text: `Senha temporária gerada para ${perfil.email}. Envie por e-mail abaixo; no próximo login será exigida a troca.`,
      });
      await carregarEquipe();
    } catch (err) {
      setConfirmResetId(null);
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setResetandoId(null);
    }
  };

  const criarNovoColaborador = async (e) => {
    e.preventDefault();
    if (!resolvedTenantId) {
      setFeedback({ type: 'error', text: 'Contrato (tenant) não identificado para provisionamento.' });
      return;
    }
    setCriandoNovo(true);
    setFeedback(null);
    try {
      const res = await adminService.provisionUser(resolvedTenantId, novoForm);
      setNovoForm({
        name: '',
        email: '',
        password: '',
        role: 'nutricionista',
        crn: '',
        restaurantId: restaurantes[0]?.id || '',
      });
      setMostrarNovo(false);
      setFeedback({
        type: 'success',
        text: res.emailAutoConfirmed
          ? 'Colaborador provisionado e liberado para login imediato!'
          : 'Colaborador provisionado! Caso peça confirmação de e-mail, execute o script SQL de migração no Supabase.',
      });
      await carregarEquipe();
      if (onChanged) onChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setCriandoNovo(false);
    }
  };

  const perfisFiltrados = perfis.filter((p) => {
    if (filtroLoja !== 'todas' && p.restaurante_id !== filtroLoja) return false;
    if (busca.trim()) {
      const q = busca.toLowerCase();
      return (
        (p.nome || '').toLowerCase().includes(q) ||
        (p.email || '').toLowerCase().includes(q) ||
        (p.role || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const nomeLojaPorId = (id) => restaurantes.find((r) => r.id === id)?.nome || 'Unidade não vinculada';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#b86e00] flex items-center gap-1">
              <ShieldCheck size={12} />
              {mode === 'gestor_matriz' ? 'Gestão Exclusiva da Matriz • Todas as Lojas' : 'Gestão de Perfis • Super Admin'}
            </span>
            <h3 className="text-lg font-black flex items-center gap-2 mt-0.5">
              <Users size={18} className="text-[#ff9d0a]" />
              <span>
                {mode === 'gestor_matriz'
                  ? `Equipe da Rede (${currentUser?.restaurantName || 'Matriz'})`
                  : `Equipe — ${tenant?.nome_fantasia || 'Cliente'}`}
              </span>
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMostrarNovo((v) => !v)}
              className="px-3 py-1.5 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <UserPlus size={14} />
              <span>{mostrarNovo ? 'Fechar Cadastro' : 'Novo Colaborador'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Fechar modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
              feedback.type === 'error'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {feedback.type === 'error' ? <AlertTriangle size={14} /> : <Check size={14} />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Resultado do Reset de Senha Temporária + Envio por E-mail */}
        {resetResult && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-black text-sky-900 flex items-center gap-1.5">
                <KeyRound size={14} className="text-sky-700" />
                <span>Senha Temporária Gerada — {resetResult.nome || resetResult.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="text-sky-700 hover:text-sky-900 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 bg-white border border-sky-200 rounded-xl px-3 py-2">
              <span className="text-slate-600 font-semibold">Senha temporária:</span>
              <code className="font-mono font-black text-sm text-sky-900 select-all">
                {resetResult.tempPassword}
              </code>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                Troca obrigatória no 1º acesso
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={resetResult.mailtoUrl}
                className="px-3 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold flex items-center gap-1.5"
              >
                <Mail size={13} />
                <span>Enviar por E-mail ({resetResult.email})</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(resetResult.tempPassword);
                  setFeedback({ type: 'success', text: 'Senha temporária copiada!' });
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-100 text-sky-900 border border-sky-300 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy size={13} />
                <span>Copiar Senha</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(resetResult.body);
                  setFeedback({ type: 'success', text: 'Texto completo do e-mail copiado!' });
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-100 text-sky-900 border border-sky-300 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy size={13} />
                <span>Copiar Mensagem</span>
              </button>
            </div>
          </div>
        )}

        {/* Formulário Novo Colaborador Inline */}
        {mostrarNovo && (
          <form
            onSubmit={criarNovoColaborador}
            className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3 text-xs"
          >
            <div className="font-black text-slate-800 flex items-center gap-1.5">
              <UserPlus size={14} className="text-[#b86e00]" />
              <span>Provisionar Novo Acesso para Qualquer Loja</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={novoForm.name}
                  onChange={(e) => setNovoForm({ ...novoForm, name: e.target.value })}
                  placeholder="Ex: Dra. Mariana Silva"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white outline-none focus:border-[#ff9d0a]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">E-mail de Acesso *</label>
                <input
                  type="email"
                  required
                  value={novoForm.email}
                  onChange={(e) => setNovoForm({ ...novoForm, email: e.target.value })}
                  placeholder="email@restaurante.com.br"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white outline-none focus:border-[#ff9d0a]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Senha Provisória (mín. 8) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={novoForm.password}
                  onChange={(e) => setNovoForm({ ...novoForm, password: e.target.value })}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white outline-none focus:border-[#ff9d0a]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Loja / Unidade *</label>
                <select
                  value={novoForm.restaurantId}
                  onChange={(e) => setNovoForm({ ...novoForm, restaurantId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none"
                >
                  {restaurantes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nome} {r.is_matriz ? '(Matriz)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Perfil / Cargo *</label>
                <select
                  value={novoForm.role}
                  onChange={(e) => setNovoForm({ ...novoForm, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold outline-none"
                >
                  {ROLES_DISPONIVEIS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">CRN (se Nutricionista)</label>
                <input
                  type="text"
                  value={novoForm.crn}
                  onChange={(e) => setNovoForm({ ...novoForm, crn: e.target.value })}
                  placeholder="Ex: CRN-4 12345"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white outline-none focus:border-[#ff9d0a]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMostrarNovo(false)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={criandoNovo}
                className="px-4 py-1.5 rounded-xl brand-gradient text-white font-bold cursor-pointer disabled:opacity-60"
              >
                {criandoNovo ? 'Provisionando...' : 'Criar e Liberar Acesso'}
              </button>
            </div>
          </form>
        )}

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, e-mail ou cargo..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 outline-none focus:border-[#ff9d0a] focus:bg-white"
            />
          </div>
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Store size={14} className="text-slate-500" />
            <select
              value={filtroLoja}
              onChange={(e) => setFiltroLoja(e.target.value)}
              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="todas">Todas as Lojas ({restaurantes.length})</option>
              {restaurantes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Lista de Perfis */}
        <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
          {loading ? (
            <div className="text-center py-8 text-xs text-slate-500">Carregando equipe...</div>
          ) : perfisFiltrados.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
              Nenhum perfil encontrado para este filtro. Clique em &quot;Novo Colaborador&quot; para provisionar.
            </div>
          ) : (
            perfisFiltrados.map((p) => {
              const emEdicao = editId === p.id;
              const isSelf = currentUser?.id && p.id === currentUser.id;
              return (
                <div
                  key={p.id}
                  className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-colors"
                >
                  {emEdicao ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs items-end">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nome</label>
                        <input
                          type="text"
                          value={editForm.nome}
                          onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Cargo</label>
                        <select
                          value={editForm.role}
                          onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold outline-none"
                        >
                          {ROLES_DISPONIVEIS.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Loja</label>
                        <select
                          value={editForm.restaurante_id}
                          onChange={(e) => setEditForm({ ...editForm, restaurante_id: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold outline-none"
                        >
                          {restaurantes.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.nome}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editForm.crn}
                          onChange={(e) => setEditForm({ ...editForm, crn: e.target.value })}
                          placeholder="CRN"
                          className="w-20 px-2 py-1.5 rounded-lg border border-slate-300 bg-white outline-none"
                        />
                        <button
                          type="button"
                          disabled={salvandoEdit}
                          onClick={() => salvarEdicao(p.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditId(null)}
                          className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-bold cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{p.nome}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              ROLE_BADGE[p.role] || 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {p.role}
                          </span>
                          {p.crn && <span className="text-[10px] font-mono text-slate-500">CRN: {p.crn}</span>}
                          {p.must_change_password && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                              Troca de senha pendente
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              Você
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span className="font-mono">{p.email}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1 font-semibold text-slate-700">
                            <Store size={12} className="text-amber-600" />
                            {p.restaurante?.nome || p.restaurante_nome || nomeLojaPorId(p.restaurante_id)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isSelf &&
                          (confirmResetId === p.id ? (
                            <div className="flex items-center gap-1 bg-sky-50 border border-sky-200 px-2 py-1 rounded-xl text-[11px]">
                              <span className="font-bold text-sky-800">Resetar senha?</span>
                              <button
                                type="button"
                                disabled={resetandoId === p.id}
                                onClick={() => resetarSenhaPerfil(p)}
                                className="px-2 py-0.5 rounded bg-sky-700 text-white font-bold cursor-pointer disabled:opacity-60"
                              >
                                {resetandoId === p.id ? '...' : 'Sim'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmResetId(null)}
                                className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold cursor-pointer"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmResetId(p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="Gerar senha temporária e enviar por e-mail"
                            >
                              <KeyRound size={12} />
                              <span>Resetar Senha</span>
                            </button>
                          ))}

                        <button
                          type="button"
                          onClick={() => iniciarEdicao(p)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 size={12} />
                          <span>Editar</span>
                        </button>

                        {!isSelf &&
                          (confirmDeleteId === p.id ? (
                            <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-1 rounded-xl text-[11px]">
                              <span className="font-bold text-rose-700">Remover?</span>
                              <button
                                type="button"
                                onClick={() => excluirPerfil(p.id)}
                                className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                              >
                                Sim
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold cursor-pointer"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                              title="Remover perfil"
                            >
                              <Trash2 size={14} />
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
