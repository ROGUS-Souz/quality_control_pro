import React, { useState, useEffect } from 'react';
import { 
  Receipt, 
  Plus, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Sparkles, 
  Filter, 
  X,
  FileText
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminInvoicesPage() {
  const [faturas, setFaturas] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [busca, setBusca] = useState('');

  // Modal Nova Fatura
  const [modalNovaAberto, setModalNovaAberto] = useState(false);
  const [novaFatura, setNovaFatura] = useState({
    tenant_id: '',
    valor_bruto: 299.00,
    valor_desconto: 0.00,
    status: 'em_aberto',
    data_vencimento: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    metodo_pagamento: 'pix',
    observacoes: ''
  });

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    setCarregando(true);
    try {
      const [fList, tList] = await Promise.all([
        adminService.getInvoices(),
        adminService.getTenants()
      ]);
      setFaturas(fList);
      setTenants(tList);
      if (tList.length > 0 && !novaFatura.tenant_id) {
        setNovaFatura(prev => ({ ...prev, tenant_id: tList[0].id }));
      }
    } catch (e) {
      console.error('Erro ao carregar faturas:', e);
    } finally {
      setCarregando(false);
    }
  }

  // Filtragem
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

  // Métricas de Resumo
  const totalPago = faturas.filter(f => f.status === 'pago').reduce((a, b) => a + (b.valor_liquido || 0), 0);
  const totalAberto = faturas.filter(f => f.status === 'em_aberto').reduce((a, b) => a + (b.valor_liquido || 0), 0);
  const totalAtrasado = faturas.filter(f => f.status === 'atrasado').reduce((a, b) => a + (b.valor_liquido || 0), 0);
  const totalIsento = faturas.filter(f => f.status === 'isento').reduce((a, b) => a + (b.valor_desconto || 0), 0);

  const handleSalvarFatura = async (e) => {
    e.preventDefault();
    try {
      await adminService.createInvoice(novaFatura);
      setModalNovaAberto(false);
      await carregarDados();
    } catch (err) {
      alert('Erro ao emitir fatura: ' + err.message);
    }
  };

  const handleMudarStatus = async (faturaId, novoStatus) => {
    try {
      await adminService.updateInvoiceStatus(faturaId, novoStatus);
      await carregarDados();
    } catch (err) {
      alert('Erro ao atualizar status: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Receipt className="text-rose-400" size={22} />
            Gestão Comercial, Faturas & Inadimplência
          </h1>
          <p className="text-xs text-slate-400">
            Controle de mensalidades, histórico de vencimentos e isenções especiais de parceiros piloto do MVP.
          </p>
        </div>

        <button
          onClick={() => setModalNovaAberto(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-lg shadow-rose-900/30 flex items-center gap-2 cursor-pointer transition-all self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Emitir Fatura Manual</span>
        </button>
      </div>

      {/* Cards de Resumo Financeiro */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Recebido (Pago)</span>
            <CheckCircle2 size={16} className="text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">
            R$ {totalPago.toFixed(2)}
          </div>
          <p className="text-[10px] text-slate-400">Mensalidades liquidadas</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Em Aberto</span>
            <Clock size={16} className="text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">
            R$ {totalAberto.toFixed(2)}
          </div>
          <p className="text-[10px] text-slate-400">A vencer no mês corrente</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Atrasado (Inadimplente)</span>
            <AlertCircle size={16} className="text-rose-400" />
          </div>
          <div className="text-2xl font-black text-white">
            R$ {totalAtrasado.toFixed(2)}
          </div>
          <p className="text-[10px] text-rose-400 font-semibold">Sujeito a bloqueio de acesso (5d carência)</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Isenções Piloto MVP</span>
            <Sparkles size={16} className="text-amber-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">
            R$ {totalIsento.toFixed(2)}
          </div>
          <p className="text-[10px] text-slate-400">Parceiros em teste gratuito de fluxo</p>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por número da fatura, empresa ou observação..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-400 outline-none focus:border-rose-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
            <Filter size={13} /> Status:
          </span>
          {['todos', 'isento', 'pago', 'em_aberto', 'atrasado'].map(st => (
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

      {/* Tabela de Faturas */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Número / Empresa</th>
                <th className="py-3 px-4">Valores (Bruto / Desc)</th>
                <th className="py-3 px-4">Valor Líquido</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Alterar Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {faturasFiltradas.map((fat) => {
                const tenant = tenants.find(t => t.id === fat.tenant_id);
                return (
                  <tr key={fat.id} className="hover:bg-slate-800/40 transition-colors">
                    {/* Número / Empresa */}
                    <td className="py-3.5 px-4 space-y-1">
                      <div className="font-mono font-bold text-white flex items-center gap-2">
                        <FileText size={14} className="text-amber-400" />
                        <span>{fat.numero_fatura}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 font-semibold">
                        {tenant?.nome_fantasia || fat.tenant?.nome_fantasia || fat.tenant?.razao_social || 'Empresa Parceira'}
                      </div>
                      {fat.observacoes && (
                        <div className="text-[10px] text-slate-400 italic">
                          "{fat.observacoes}"
                        </div>
                      )}
                    </td>

                    {/* Valores */}
                    <td className="py-3.5 px-4 space-y-0.5">
                      <div className="text-slate-300">Bruto: R$ {fat.valor_bruto?.toFixed(2)}</div>
                      {fat.valor_desconto > 0 && (
                        <div className="text-emerald-400 text-[11px]">
                          Desc: - R$ {fat.valor_desconto?.toFixed(2)}
                        </div>
                      )}
                    </td>

                    {/* Líquido */}
                    <td className="py-3.5 px-4">
                      <span className="text-sm font-black text-white">
                        R$ {fat.valor_liquido?.toFixed(2)}
                      </span>
                    </td>

                    {/* Vencimento */}
                    <td className="py-3.5 px-4 space-y-0.5 tabular-nums">
                      <div className="font-medium text-slate-200">
                        {fat.data_vencimento ? fat.data_vencimento.split('T')[0].split('-').reverse().join('/') : '-'}
                      </div>
                      {fat.data_pagamento && (
                        <div className="text-[10px] text-emerald-400 font-semibold">
                          Pago em {new Date(fat.data_pagamento).toLocaleDateString('pt-BR')}
                        </div>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        fat.status === 'pago'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : fat.status === 'isento'
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                          : fat.status === 'atrasado'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                      }`}>
                        {fat.status}
                      </span>
                    </td>

                    {/* Ações */}
                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={fat.status}
                        onChange={(e) => handleMudarStatus(fat.id, e.target.value)}
                        className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 text-xs font-bold outline-none cursor-pointer"
                      >
                        <option value="em_aberto">Em aberto</option>
                        <option value="pago">Pago</option>
                        <option value="isento">Isento (Piloto)</option>
                        <option value="atrasado">Atrasado</option>
                        <option value="cancelado">Cancelado</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nova Fatura Manual */}
      {modalNovaAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Receipt size={18} className="text-rose-400" />
                Emitir Nova Fatura Manual
              </h2>
              <button onClick={() => setModalNovaAberto(false)}><X size={20} /></button>
            </div>

            <form onSubmit={handleSalvarFatura} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Empresa / Tenant *</label>
                <select
                  value={novaFatura.tenant_id}
                  onChange={(e) => setNovaFatura({ ...novaFatura, tenant_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  required
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>{t.nome_fantasia} ({t.cnpj})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Valor Bruto (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={novaFatura.valor_bruto}
                    onChange={(e) => setNovaFatura({ ...novaFatura, valor_bruto: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Desconto (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={novaFatura.valor_desconto}
                    onChange={(e) => setNovaFatura({ ...novaFatura, valor_desconto: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Data de Vencimento *</label>
                  <input
                    type="date"
                    required
                    value={novaFatura.data_vencimento}
                    onChange={(e) => setNovaFatura({ ...novaFatura, data_vencimento: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Status Inicial *</label>
                  <select
                    value={novaFatura.status}
                    onChange={(e) => setNovaFatura({ ...novaFatura, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                  >
                    <option value="em_aberto">Em aberto</option>
                    <option value="pago">Pago</option>
                    <option value="isento">Isento (Piloto)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Observações</label>
                <input
                  type="text"
                  value={novaFatura.observacoes}
                  onChange={(e) => setNovaFatura({ ...novaFatura, observacoes: e.target.value })}
                  placeholder="Ex: Mensalidade piloto ou desconto comercial"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalNovaAberto(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold"
                >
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
