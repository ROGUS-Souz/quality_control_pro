import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Search, 
  Clock, 
  UserCheck, 
  Terminal, 
  FileJson,
  Filter,
  CheckCircle2
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminAuditPage() {
  const [logs, setLogs] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');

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

  const logsFiltrados = logs.filter(l => {
    const termo = busca.toLowerCase();
    return (
      l.acao?.toLowerCase().includes(termo) ||
      l.super_admin_email?.toLowerCase().includes(termo) ||
      JSON.stringify(l.detalhes)?.toLowerCase().includes(termo)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
          <ShieldAlert className="text-rose-400" size={22} />
          Trilha de Auditoria Imutável do Super Admin
        </h1>
        <p className="text-xs text-slate-400">
          Registro forense de todas as ações de provisionamento, alteração de status, faturamento e isenções de planos.
        </p>
      </div>

      {/* Busca */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por ação, operador ou detalhes..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-400 outline-none focus:border-rose-500 transition-all"
          />
        </div>
        <div className="text-[11px] text-slate-400 font-mono hidden sm:block">
          {logsFiltrados.length} evento(s) registrado(s)
        </div>
      </div>

      {/* Tabela de Logs */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Timestamp (UTC / Local)</th>
                <th className="py-3 px-4">Super Admin</th>
                <th className="py-3 px-4">Ação Executada</th>
                <th className="py-3 px-4">Detalhes do Evento</th>
                <th className="py-3 px-4 text-right">IP Origem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {logsFiltrados.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  {/* Timestamp */}
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('pt-BR')}
                  </td>

                  {/* Super Admin */}
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <UserCheck size={13} className="text-rose-400" />
                      {log.super_admin_email}
                    </span>
                  </td>

                  {/* Ação */}
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-rose-500/10 text-rose-300 border border-rose-500/30">
                      {log.acao}
                    </span>
                  </td>

                  {/* Detalhes */}
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300 max-w-md">
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 overflow-x-auto">
                      {JSON.stringify(log.detalhes, null, 1)}
                    </div>
                  </td>

                  {/* IP */}
                  <td className="py-3.5 px-4 text-right font-mono text-[11px] text-slate-400">
                    {log.ip_origem || '127.0.0.1'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
