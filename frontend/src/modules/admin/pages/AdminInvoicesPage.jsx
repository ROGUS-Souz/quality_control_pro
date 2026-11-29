import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Receipt,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  X,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminInvoicesPage() {
  const outletCtx = useOutletContext() || {};
  const setEmailModalFatura = outletCtx.setEmailModalFatura || (() => {});

  const [faturas, setFaturas] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [gerandoLote, setGerandoLote] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [busca, setBusca] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [modalNovaAberto, setModalNovaAberto] = useState(false);
  const [novaFatura, setNovaFatura] = useState({
    tenant_id: '',
    valor_bruto: 299.0,
    valor_desconto: 0.0,
    status: 'em_aberto',
    data_vencimento: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    metodo_pagamento: 'pix',
    observacoes: '',
  });

  async function carregarDados() {
    setCarregando(true);
    try {
      const [fList, tList] = await Promise.all([
        adminService.getInvoices(),
        adminService.getTenants(),
      ]);
      setFaturas(fList);
      setTenants(tList);
      if (tList.length > 0 && !novaFatura.tenant_id) {
        setNovaFatura((prev) => ({ ...prev, tenant_id: tList[0].id }));
      }
    } catch (e) {
      setFeedback({ type: 'error', text: `Erro ao carregar faturas: ${e.message}` });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  const handleGerarMensalidadesAutomaticas = async () => {
    setGerandoLote(true);
    setFeedback(null);
    try {
      const criadas = await adminService.gerarFaturasMensaisAutomaticas();
      await carregarDados();
      setFeedback({
        type: 'success',
        text:
          criadas.length > 0
            ? `${criadas.length} fatura(s) mensal(is) emitida(s) automaticamente para o ciclo atual.`
            : 'Todos os clientes ativos já possuem fatura emitida para este mês. Faturas vencidas foram atualizadas.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setGerandoLote(false);
    }
  };

  const faturasFiltradas = faturas.filter((f) => {
    const termo = busca.toLowerCase();
    const razao = f.tenant?.razao_social || f.razao_social || '';
    const fantasia = f.tenant?.nome_fantasia || '';
    const matchBusca =
      f.numero_fatura?.toLowerCase().includes(termo) ||
      razao.toLowerCase().includes(termo) ||
      fantasia.toLowerCase().includes(termo) ||
      f.observacoes?.toLowerCase().includes(termo);
    const matchStatus = filtroStatus === 'todos' || f.status === filtroStatus;
    return matchBusca && matchStatus;
  });

  const totalPago = faturas.filter((f) => f.status === 'pago').reduce((a, b) => a + (b.valor_liquido || 0), 0);
  const totalAberto = faturas.filter((f) => f.status === 'em_aberto').reduce((a, b) => a + (b.valor_liquido || 0), 0);
  const totalAtrasado = faturas.filter((f) => f.status === 'atrasado').reduce((a, b) => a + (b.valor_liquido || 0), 0);
  const totalIsento = faturas.filter((f) => f.status === 'isento').reduce((a, b) => a + (b.valor_desconto || 0), 0);

  const handleSalvarFatura = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await adminService.createInvoice(novaFatura);
      setModalNovaAberto(false);
      setFeedback({ type: 'success', text: 'Fatura emitida com sucesso.' });
      await carregarDados();
    } catch (err) {
      setFeedback({ type: 'error', text: `Erro ao emitir fatura: ${err.message}` });
    }
  };

  const handleMudarStatus = async (faturaId, novoStatus) => {
    setFeedback(null);
    try {
      await adminService.updateInvoiceStatus(faturaId, novoStatus);
      setFeedback({ type: 'success', text: `Status atualizado para "${novoStatus}".` });
      await carregarDados();
    } catch (err) {
      setFeedback({ type: 'error', text: `Erro ao atualizar status: ${err.message}` });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Receipt className="text-[#b86e00]" size={22} />
            Faturas Mensais Automáticas & Cobrança
          </h1>
          <p className="text-xs text-slate-400">
            Emissão mensal automática para clientes ativos, alertas de vencimento e comunicação com identidade visual da marca.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGerarMensalidadesAutomaticas}
            disabled={gerandoLote}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={14} className={gerandoLote ? 'animate-spin' : ''} />
            <span>{gerandoLote ? 'Processando...' : 'Gerar Mensalidades do Mês'}</span>
          </button>

          <button
            type="button"
            onClick={() => setModalNovaAberto(true)}
            className="px-4 py-2.5 rounded-xl brand-gradient text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Plus size={16} />
            <span>Fatura Avulsa</span>
          </button>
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

      {/* Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Liquidado</span>
          <div className="text-xl font-black text-emerald-500">
            R$ {totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">A Receber (Em Aberto)</span>
          <div className="text-xl font-black text-[#b86e00]">
            R$ {totalAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Vencido / Atrasado</span>
          <div className="text-xl font-black text-rose-500">
            R$ {totalAtrasado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Isenções / Descontos</span>
          <div className="text-xl font-black text-blue-500">
            R$ {totalIsento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por fatura ou empresa..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-400 outline-none focus:border-[#ff9d0a]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {[
            { id: 'todos', label: 'Todas' },
            { id: 'em_aberto', label: 'Em Aberto' },
            { id: 'atrasado', label: 'Vencidas' },
            { id: 'pago', label: 'Pagas' },
            { id: 'isento', label: 'Isentas' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroStatus(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filtroStatus === f.id
                  ? 'brand-gradient text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Fatura</th>
                <th className="py-3 px-4">Empresa</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4 text-right">Valor Líquido</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {carregando ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">Carregando faturas...</td>
                </tr>
              ) : faturasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">Nenhuma fatura encontrada.</td>
                </tr>
              ) : (
                faturasFiltradas.map((fat) => (
                  <tr key={fat.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-white">
                      {fat.numero_fatura}
                      <span className="block text-[10px] font-sans font-normal text-slate-400">{fat.observacoes || fat.metodo_pagamento}</span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-200">
                      {fat.tenant?.nome_fantasia || fat.tenant?.razao_social || '-'}
                      <span className="block text-[10px] font-mono font-normal text-slate-400">{fat.tenant?.cnpj || ''}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      {fat.data_vencimento ? new Date(`${fat.data_vencimento}T12:00:00`).toLocaleDateString('pt-BR') : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-white">
                      R$ {Number(fat.valor_liquido || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {fat.status === 'pago' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                          <CheckCircle2 size={11} /> Pago
                        </span>
                      )}
                      {fat.status === 'em_aberto' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-[#b86e00] border border-amber-500/30">
                          <Clock size={11} /> Em Aberto
                        </span>
                      )}
                      {fat.status === 'atrasado' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 border border-rose-500/30">
                          <AlertCircle size={11} /> Vencida
                        </span>
                      )}
                      {fat.status === 'isento' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-600 border border-blue-500/30">
                          <Sparkles size={11} /> Isento
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(fat.status === 'em_aberto' || fat.status === 'atrasado') && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEmailModalFatura(fat)}
                              className="px-2.5 py-1 rounded-lg bg-[#ffefd6] text-[#b86e00] border border-[#ffce85] font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                              title="Enviar comunicação por e-mail"
                            >
                              <Mail size={12} /> E-mail
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMudarStatus(fat.id, 'pago')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                            >
                              Dar Baixa
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Fatura Avulsa */}
      {modalNovaAberto && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black">Emitir Fatura Avulsa</h3>
              <button type="button" onClick={() => setModalNovaAberto(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSalvarFatura} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Empresa *</label>
                <select
                  required
                  value={novaFatura.tenant_id}
                  onChange={(e) => setNovaFatura({ ...novaFatura, tenant_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>{t.nome_fantasia}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Valor Bruto (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={novaFatura.valor_bruto}
                    onChange={(e) => setNovaFatura({ ...novaFatura, valor_bruto: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Desconto (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={novaFatura.valor_desconto}
                    onChange={(e) => setNovaFatura({ ...novaFatura, valor_desconto: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Vencimento *</label>
                <input
                  type="date"
                  required
                  value={novaFatura.data_vencimento}
                  onChange={(e) => setNovaFatura({ ...novaFatura, data_vencimento: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Observações</label>
                <input
                  type="text"
                  value={novaFatura.observacoes}
                  onChange={(e) => setNovaFatura({ ...novaFatura, observacoes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalNovaAberto(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl brand-gradient text-white font-bold cursor-pointer">
                  Emitir Fatura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
