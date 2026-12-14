import React, { useState, useEffect } from 'react';
import {
  Thermometer,
  Flame,
  Plus,
  Trash2,
  Save,
  Check,
  AlertTriangle,
  Sliders,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { supabase } from '../../../services/supabase';
import { isValidUuid, sanitizeText } from '../../../utils/security';

const FRIOS_PADRAO = [
  { id: 1, nome: 'Câmara Fria de Carnes & Aves', local: 'Cozinha 1º Andar', tipo: 'Refrigerado' },
  { id: 2, nome: 'Geladeira de Laticínios e Sobremesas', local: 'Cozinha Fria', tipo: 'Refrigerado' },
  { id: 3, nome: 'Freezer Vertical de Alimentos Congelados', local: 'Estoque Congelados', tipo: 'Congelado' },
];

const OLEO_PADRAO = [
  { id: 1, nome: 'Fritadeira 01', local: 'Cozinha Quente', capacidadeCubaLitros: 18 },
  { id: 2, nome: 'Fritadeira 02', local: 'Cozinha Quente', capacidadeCubaLitros: 20 },
];

export default function ConfigurarEquipamentosPage() {
  const { user, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;

  const [frios, setFrios] = useState(FRIOS_PADRAO);
  const [oleo, setOleo] = useState(OLEO_PADRAO);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      if (!isValidUuid(restauranteId)) {
        setCarregando(false);
        return;
      }
      setCarregando(true);
      try {
        const { data, error } = await supabase.rpc('obter_config_equipamentos_unidade', {
          p_restaurante_id: restauranteId,
        });
        if (!ativo || error) return;
        if (Array.isArray(data?.frios) && data.frios.length > 0) {
          setFrios(data.frios);
        }
        if (Array.isArray(data?.oleo) && data.oleo.length > 0) {
          setOleo(data.oleo);
        }
      } catch {
        // fallback padrão
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    carregar();
    return () => { ativo = false; };
  }, [restauranteId]);

  const handleAlterarQtdFrios = (qtd) => {
    const n = Math.max(1, Math.min(20, parseInt(qtd, 10) || 1));
    if (n > frios.length) {
      const novos = [...frios];
      for (let i = frios.length; i < n; i++) {
        novos.push({
          id: Date.now() + i,
          nome: `Equipamento Frio ${String(i + 1).padStart(2, '0')}`,
          local: '',
          tipo: 'Refrigerado',
        });
      }
      setFrios(novos);
    } else {
      setFrios(frios.slice(0, n));
    }
  };

  const handleAlterarQtdOleo = (qtd) => {
    const n = Math.max(1, Math.min(12, parseInt(qtd, 10) || 1));
    if (n > oleo.length) {
      const novos = [...oleo];
      for (let i = oleo.length; i < n; i++) {
        novos.push({
          id: Date.now() + i,
          nome: `Fritadeira ${String(i + 1).padStart(2, '0')}`,
          local: 'Cozinha Quente',
          capacidadeCubaLitros: 18,
        });
      }
      setOleo(novos);
    } else {
      setOleo(oleo.slice(0, n));
    }
  };

  const handleSalvar = async (e) => {
    e.preventDefault();
    if (!isValidUuid(restauranteId)) {
      const msg = 'Unidade operacional não identificada.';
      setFeedback({ type: 'error', text: msg });
      toast.error(msg);
      return;
    }
    setSalvando(true);
    setFeedback(null);
    try {
      const payload = {
        frios: frios.map((eq, idx) => ({
          id: eq.id || idx + 1,
          nome: sanitizeText(eq.nome || `Equipamento Frio ${idx + 1}`),
          local: sanitizeText(eq.local || ''),
          tipo: eq.tipo === 'Congelado' ? 'Congelado' : 'Refrigerado',
        })),
        oleo: oleo.map((fr, idx) => ({
          id: fr.id || idx + 1,
          nome: sanitizeText(fr.nome || `Fritadeira ${idx + 1}`),
          local: sanitizeText(fr.local || ''),
          capacidadeCubaLitros: Number(fr.capacidadeCubaLitros) || 18,
        })),
      };

      const { error } = await supabase.rpc('salvar_config_equipamentos_unidade', {
        p_restaurante_id: restauranteId,
        p_config: payload,
      });
      if (error) throw error;

      const okMsg = `Configuração salva! ${payload.frios.length} equipamento(s) frios e ${payload.oleo.length} fritadeira(s) fixados para a operação.`;
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = `Erro ao salvar configuração: ${err.message}`;
      setFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70 flex items-center gap-1 w-fit">
            <Sliders size={12} /> Painéis & Dashboards • Configuração da Unidade
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tracking-tight">
            Equipamentos Oficiais da Loja
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Defina aqui a quantidade, nome e local dos equipamentos de frio e fritadeiras. Os manipuladores apenas preenchem as aferições diárias.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {feedback.type === 'error' ? <AlertTriangle size={16} /> : <Check size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {carregando ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Carregando equipamentos da unidade...
        </div>
      ) : (
        <form onSubmit={handleSalvar} className="space-y-6">
          {/* 1. EQUIPAMENTOS FRIOS */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Thermometer size={18} className="text-sky-600" />
                <div>
                  <h2 className="text-sm font-black text-slate-900">Equipamentos de Frio (Câmaras, Geladeiras, Freezers)</h2>
                  <p className="text-[11px] text-slate-500">Quantidade atual: {frios.length} equipamento(s)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={frios.length}
                  onChange={(e) => handleAlterarQtdFrios(e.target.value)}
                  className="text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 outline-none cursor-pointer"
                >
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n} equipamento(s)</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAlterarQtdFrios(frios.length + 1)}
                  className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} /> Adicionar
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {frios.map((eq, idx) => (
                <div key={eq.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nome do Equipamento *</label>
                    <input
                      type="text"
                      required
                      value={eq.nome}
                      onChange={(e) => {
                        const next = [...frios];
                        next[idx] = { ...next[idx], nome: e.target.value };
                        setFrios(next);
                      }}
                      placeholder="Ex: Câmara Fria de Carnes 01"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Local</label>
                    <input
                      type="text"
                      value={eq.local || ''}
                      onChange={(e) => {
                        const next = [...frios];
                        next[idx] = { ...next[idx], local: e.target.value };
                        setFrios(next);
                      }}
                      placeholder="Ex: Cozinha 2º andar"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Faixa Térmica</label>
                    <select
                      value={eq.tipo}
                      onChange={(e) => {
                        const next = [...frios];
                        next[idx] = { ...next[idx], tipo: e.target.value };
                        setFrios(next);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold outline-none"
                    >
                      <option value="Refrigerado">Refrigerado (≤ 4.0°C)</option>
                      <option value="Congelado">Congelado (≤ -18.0°C)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    {frios.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setFrios(frios.filter((_, i) => i !== idx))}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Excluir equipamento"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. FRITADEIRAS (ÓLEO DE FRITURA) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Flame size={18} className="text-amber-600" />
                <div>
                  <h2 className="text-sm font-black text-slate-900">Fritadeiras / Pontos de Óleo</h2>
                  <p className="text-[11px] text-slate-500">Quantidade atual: {oleo.length} fritadeira(s)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={oleo.length}
                  onChange={(e) => handleAlterarQtdOleo(e.target.value)}
                  className="text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 outline-none cursor-pointer"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n} fritadeira(s)</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAlterarQtdOleo(oleo.length + 1)}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#b86e00] border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} /> Adicionar
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {oleo.map((fr, idx) => (
                <div key={fr.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Nome da Fritadeira *</label>
                    <input
                      type="text"
                      required
                      value={fr.nome}
                      onChange={(e) => {
                        const next = [...oleo];
                        next[idx] = { ...next[idx], nome: e.target.value };
                        setOleo(next);
                      }}
                      placeholder="Ex: Fritadeira 01 (Batatas)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Local</label>
                    <input
                      type="text"
                      value={fr.local || ''}
                      onChange={(e) => {
                        const next = [...oleo];
                        next[idx] = { ...next[idx], local: e.target.value };
                        setOleo(next);
                      }}
                      placeholder="Ex: Cozinha Quente"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Cuba (Litros)</label>
                    <input
                      type="number"
                      min="1"
                      value={fr.capacidadeCubaLitros}
                      onChange={(e) => {
                        const next = [...oleo];
                        next[idx] = { ...next[idx], capacidadeCubaLitros: Number(e.target.value) || 18 };
                        setOleo(next);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    {oleo.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setOleo(oleo.filter((_, i) => i !== idx))}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Excluir fritadeira"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={salvando}
              className="px-6 py-3 rounded-xl brand-gradient text-white text-xs font-black flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Save size={15} />
              <span>{salvando ? 'Salvando...' : 'Salvar Equipamentos da Unidade'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
