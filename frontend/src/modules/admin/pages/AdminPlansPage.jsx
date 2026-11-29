import React, { useState, useEffect } from 'react';
import {
  Layers,
  Check,
  X,
  Building2,
  Users,
  HardDrive,
  Edit3,
  Save,
  Sliders,
} from 'lucide-react';
import { adminService, MODULOS_DISPONIVEIS } from '../../../services/adminService';

export default function AdminPlansPage() {
  const [planos, setPlanos] = useState([]);
  const [telemetria, setTelemetria] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [planoEditando, setPlanoEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function carregar() {
    setCarregando(true);
    try {
      const [pList, tel] = await Promise.all([
        adminService.getPlans(),
        adminService.getTelemetry(),
      ]);
      setPlanos(pList);
      setTelemetria(tel);
    } catch (e) {
      setFeedback({ type: 'error', text: `Erro ao carregar planos: ${e.message}` });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const dp = telemetria?.distribuicaoPlanos || { essencial: 0, profissional: 0, premium: 0, personalizado: 0 };

  const handleAbrirEdicao = (plano) => {
    setPlanoEditando({
      ...plano,
      modulos_inclusos: Array.isArray(plano.modulos_inclusos) ? [...plano.modulos_inclusos] : [],
    });
  };

  const toggleModulo = (modKey) => {
    if (!planoEditando) return;
    setPlanoEditando((prev) => {
      const exists = prev.modulos_inclusos.includes(modKey);
      return {
        ...prev,
        modulos_inclusos: exists
          ? prev.modulos_inclusos.filter((k) => k !== modKey)
          : [...prev.modulos_inclusos, modKey],
      };
    });
  };

  const handleSalvarPlano = async (e) => {
    e.preventDefault();
    if (!planoEditando) return;
    setSalvando(true);
    setFeedback(null);
    try {
      await adminService.updatePlan(planoEditando.id, planoEditando);
      setFeedback({ type: 'success', text: `Plano "${planoEditando.nome}" atualizado com sucesso.` });
      setPlanoEditando(null);
      await carregar();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center min-h-[320px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#ff9d0a]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Layers className="text-[#b86e00]" size={22} />
            Planos Oficiais & Plano Personalizado
          </h1>
          <p className="text-xs text-slate-400">
            Edite valores, cotas e módulos padrão de cada plano. Para módulos individuais por cliente, use o Plano Personalizado no cadastro de Empresas.
          </p>
        </div>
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

      {/* Cards dos Planos (Essencial, Profissional, Premium, Personalizado) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {planos.map((plano) => {
          const isProfissional = plano.slug === 'profissional';
          const isPersonalizado = plano.slug === 'personalizado';
          const countTenants = dp[plano.slug] || 0;

          return (
            <div
              key={plano.id}
              className={`rounded-3xl p-5 flex flex-col justify-between relative overflow-hidden transition-all bg-slate-900/80 border ${
                isProfissional
                  ? 'border-amber-500/50 shadow-lg'
                  : isPersonalizado
                  ? 'border-[#ff9d0a]/60 shadow-lg'
                  : 'border-slate-800'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${plano.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                    {plano.nome}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAbrirEdicao(plano)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-[#ffefd6] text-slate-300 hover:text-[#b86e00] transition-colors cursor-pointer"
                    title="Editar plano"
                  >
                    <Edit3 size={14} />
                  </button>
                </div>

                <div>
                  {isPersonalizado ? (
                    <div className="flex items-center gap-1.5 text-lg font-black text-white">
                      <Sliders size={18} className="text-[#b86e00]" />
                      <span>Sob Medida</span>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-white">
                        R$ {Number(plano.preco_mensal || 0).toFixed(2).replace('.', ',')}
                      </span>
                      <span className="text-xs text-slate-400">/mês</span>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1">
                    {plano.preco_loja_adicional > 0
                      ? `+ R$ ${Number(plano.preco_loja_adicional).toFixed(2)}/loja adicional`
                      : `Até ${plano.limite_lojas} loja(s) inclusa(s)`}
                  </p>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400"><Building2 size={13} /> Lojas</span>
                    <span className="font-bold">
                      {plano.minimo_lojas > 1 ? `Mín ${plano.minimo_lojas} / ` : ''}
                      {plano.limite_lojas >= 999 ? 'Ilimitado' : `Máx ${plano.limite_lojas}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400"><Users size={13} /> Operadores</span>
                    <span className="font-bold">{plano.limite_operadores >= 9999 ? 'Ilimitados' : `Até ${plano.limite_operadores}`}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400"><HardDrive size={13} /> Storage</span>
                    <span className="font-bold">{Math.round((plano.limite_storage_mb || 3072) / 1024)} GB</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  {isPersonalizado
                    ? 'Permite selecionar módulos individuais diretamente no cliente ou restaurante.'
                    : `${(plano.modulos_inclusos || []).length} módulo(s) incluso(s)`}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-400">Assinaturas ativas</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-black">{countTenants}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Matriz Comparativa */}
      <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800/80 space-y-4">
        <div>
          <h2 className="text-base font-black text-white">Matriz de Módulos por Plano</h2>
          <p className="text-xs text-slate-400">Controle de acesso aplicado automaticamente no Sidebar e nas rotas do sistema</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Módulo Funcional</th>
                {planos.map((p) => (
                  <th key={p.id} className="py-3 px-4 text-center">{p.nome}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {MODULOS_DISPONIVEIS.map((mod) => (
                <tr key={mod.key} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-bold text-white">
                    {mod.label}
                    <span className="block text-[10px] font-normal text-slate-400">{mod.categoria}</span>
                  </td>
                  {planos.map((p) => {
                    const isCustom = p.slug === 'personalizado';
                    const has = (p.modulos_inclusos || []).includes(mod.key);
                    return (
                      <td key={p.id} className="py-3 px-4 text-center">
                        {isCustom ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#ffefd6] text-[#b86e00]">Sob escolha</span>
                        ) : has ? (
                          <span className="inline-flex w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-500 items-center justify-center">
                            <Check size={14} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="inline-flex w-6 h-6 rounded-full bg-slate-800 text-slate-500 items-center justify-center">
                            <X size={13} />
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL EDITAR PLANO */}
      {planoEditando && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#b86e00]">Edição Comercial</span>
                <h3 className="text-base font-black text-slate-900">Editar {planoEditando.nome}</h3>
              </div>
              <button type="button" onClick={() => setPlanoEditando(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSalvarPlano} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nome do Plano</label>
                  <input
                    type="text"
                    required
                    value={planoEditando.nome}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, nome: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Preço Mensal (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={planoEditando.preco_mensal}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, preco_mensal: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Adicional por Loja Extra (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={planoEditando.preco_loja_adicional || 0}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, preco_loja_adicional: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Storage em Nuvem (MB)</label>
                  <input
                    type="number"
                    required
                    value={planoEditando.limite_storage_mb}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, limite_storage_mb: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mínimo de Lojas</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planoEditando.minimo_lojas}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, minimo_lojas: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Limite Máximo de Lojas</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planoEditando.limite_lojas}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, limite_lojas: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Limite de Operadores</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planoEditando.limite_operadores}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, limite_operadores: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Limite de RTs</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planoEditando.limite_rts}
                    onChange={(e) => setPlanoEditando({ ...planoEditando, limite_rts: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#ff9d0a]"
                  />
                </div>
              </div>

              {planoEditando.slug !== 'personalizado' && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700">Módulos Inclusos no Plano</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {MODULOS_DISPONIVEIS.map((mod) => {
                      const checked = planoEditando.modulos_inclusos.includes(mod.key);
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
                            onChange={() => toggleModulo(mod.key)}
                            className="accent-[#b86e00]"
                          />
                          <span>{mod.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPlanoEditando(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save size={14} />
                  <span>{salvando ? 'Salvando...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
