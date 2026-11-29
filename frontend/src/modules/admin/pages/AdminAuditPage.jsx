import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  UserCheck,
  Info,
  Lock,
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

const ACAO_LABELS = {
  CRIAR_TENANT: { label: 'Novo Cliente Cadastrado', color: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' },
  ATUALIZAR_TENANT: { label: 'Cliente / Plano Atualizado', color: 'bg-blue-500/15 text-blue-600 border-blue-500/30' },
  EXCLUIR_TENANT: { label: 'Cliente Excluído', color: 'bg-rose-500/15 text-rose-600 border-rose-500/30' },
  EXCLUIR_RESTAURANTE: { label: 'Unidade Excluída', color: 'bg-rose-500/15 text-rose-600 border-rose-500/30' },
  ATUALIZAR_PLANO: { label: 'Plano Comercial Editado', color: 'bg-amber-500/15 text-[#b86e00] border-amber-500/30' },
  PROVISIONAR_USUARIO: { label: 'Usuário Provisionado', color: 'bg-purple-500/15 text-purple-600 border-purple-500/30' },
  EMISSAO_FATURA: { label: 'Fatura Emitida', color: 'bg-amber-500/15 text-[#b86e00] border-amber-500/30' },
  EMISSAO_AUTOMATICA_LOTE: { label: 'Cobrança Mensal Automática', color: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' },
  ATUALIZAR_STATUS_FATURA: { label: 'Status de Fatura Alterado', color: 'bg-blue-500/15 text-blue-600 border-blue-500/30' },
};

export default function AdminAuditPage() {
  const [logs, setLogs] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroAcao, setFiltroAcao] = useState('todas');

  useEffect(() => {
    async function carregar() {
      try {
        const auditData = await adminService.getAuditLogs();
        setLogs(auditData);
      } catch (e) {
        console.error('Erro ao carregar audit logs:', e);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  const logsFiltrados = logs.filter((l) => {
    const termo = busca.toLowerCase();
    const matchBusca =
      l.acao?.toLowerCase().includes(termo) ||
      l.super_admin_email?.toLowerCase().includes(termo) ||
      JSON.stringify(l.detalhes)?.toLowerCase().includes(termo);
    const matchAcao = filtroAcao === 'todas' || l.acao === filtroAcao;
    return matchBusca && matchAcao;
  });

  const formatarDetalhes = (det) => {
    if (!det || typeof det !== 'object') return '-';
    return Object.entries(det)
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
      .join(' • ');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
          <ShieldAlert className="text-[#b86e00]" size={22} />
          Trilha de Auditoria Administrativa
        </h1>
        <p className="text-xs text-slate-400">
          Histórico automático e imutável de todas as ações sensíveis executadas pelo Super Admin.
        </p>
      </div>

      {/* Explicação Clara de Como Funciona */}
      <div className="p-4 rounded-2xl bg-[#ffefd6]/60 border border-[#ffce85] flex items-start gap-3 text-xs text-slate-800">
        <Info size={18} className="text-[#b86e00] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-black text-[#b86e00] flex items-center gap-1.5">
            <span>Como funciona esta aba?</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white text-[10px] border border-[#ffce85]">
              <Lock size={10} /> Somente Leitura
            </span>
          </div>
          <p className="text-slate-700 leading-relaxed">
            Sempre que você cadastra ou exclui um cliente, altera um plano, provisiona usuários ou emite/baixa faturas, o sistema grava um evento aqui automaticamente. Por segurança (LGPD e conformidade), nenhum evento desta lista pode ser editado ou apagado.
          </p>
        </div>
      </div>

      {/* Busca e Filtro */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por empresa, e-mail ou detalhe..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-400 outline-none focus:border-[#ff9d0a]"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between">
          <select
            value={filtroAcao}
            onChange={(e) => setFiltroAcao(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 outline-none cursor-pointer"
          >
            <option value="todas">Todas as Ações</option>
            {Object.entries(ACAO_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <span className="text-[11px] text-slate-400 font-mono">
            {logsFiltrados.length} evento(s)
          </span>
        </div>
      </div>

      {/* Tabela */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">O que foi feito</th>
                <th className="py-3 px-4">Resumo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {carregando ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400">Carregando trilha de auditoria...</td>
                </tr>
              ) : logsFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-slate-400">Nenhum evento encontrado para o filtro selecionado.</td>
                </tr>
              ) : (
                logsFiltrados.map((log) => {
                  const meta = ACAO_LABELS[log.acao] || { label: log.acao, color: 'bg-slate-800 text-slate-300 border-slate-700' };
                  return (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-200 flex items-center gap-1.5">
                          <UserCheck size={13} className="text-[#b86e00]" />
                          {log.super_admin_email}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${meta.color}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300 max-w-md truncate" title={formatarDetalhes(log.detalhes)}>
                        {formatarDetalhes(log.detalhes)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
