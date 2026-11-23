import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  HardDrive, 
  ShieldCheck, 
  Lock, 
  BarChart3, 
  TrendingUp, 
  CheckCircle2, 
  Server,
  Database,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminTelemetryPage() {
  const [telemetria, setTelemetria] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        const dados = await adminService.getTelemetry();
        setTelemetria(dados);
      } catch (e) {
        console.error('Erro ao carregar telemetria:', e);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  if (carregando) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  const mg = telemetria?.metricasGlobais || {};
  const serie = telemetria?.serieTemporal || [];
  const tenantsTel = telemetria?.telemetriaPorTenant || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
          <Activity className="text-rose-400" size={22} />
          Telemetria de Uso Orientada à Privacidade (LGPD)
        </h1>
        <p className="text-xs text-slate-400">
          Métricas puramente técnicas e volumétricas de tráfego, requisições e consumo de armazenamento por empresa.
        </p>
      </div>

      {/* Alerta de Garantia LGPD & Isolamento Operacional */}
      <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3 relative overflow-hidden">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
            <Lock size={20} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-white">
                Princípio de "Zero Content Inspection" Ativo
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                100% LGPD Compliant
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              O Super Admin visualiza exclusivamente contadores agregados (volume de requisições HTTP, megabytes de imagens em disco e quantidade de registros criados). As fotos de alimentos, laudos sanitários e textos de checklists operacionais são isolados por Row Level Security (RLS) no PostgreSQL e nunca são renderizados neste painel.
            </p>
          </div>
        </div>
      </div>

      {/* Cards de Métricas Técnicas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Requisições HTTP (Mês)</span>
            <Server size={16} className="text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {(mg.totalRequests || 0).toLocaleString('pt-BR')}
          </div>
          <p className="text-[10px] text-slate-400">Chamadas REST e Edge Supabase</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Storage em Nuvem Usado</span>
            <HardDrive size={16} className="text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {mg.totalStorageGb || '0.00'} <span className="text-xs text-slate-400 font-normal">GB</span>
          </div>
          <p className="text-[10px] text-slate-400">{mg.totalStorageMb || 0} MB de fotos comprimidas</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Registros Sanitários</span>
            <Database size={16} className="text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {(mg.totalRegistros || 0).toLocaleString('pt-BR')}
          </div>
          <p className="text-[10px] text-slate-400">Checklists e aferições criadas</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Lojas Ativas Monitoradas</span>
            <BarChart3 size={16} className="text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {mg.totalLojas || 0}
          </div>
          <p className="text-[10px] text-slate-400">Unidades transmitindo dados</p>
        </div>
      </div>

      {/* Gráfico / Barras de Série Temporal dos Últimos 7 Dias */}
      <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <TrendingUp size={16} className="text-rose-400" />
              Volume Diário de Requisições & Checklists (Últimos 7 Dias)
            </h2>
            <p className="text-xs text-slate-400">
              Tráfego de dados agregado em tempo real sem identificação de conteúdo pessoal
            </p>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 pt-4">
          {serie.map((item, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2">
              <div className="w-full h-32 bg-slate-950 rounded-xl p-2 flex flex-col justify-end items-center relative group">
                <div 
                  className="w-full bg-gradient-to-t from-rose-600 to-amber-500 rounded-lg transition-all group-hover:opacity-90"
                  style={{ height: `${Math.max(15, (item.requisicoes / 500) * 100)}%` }}
                />
                <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-[10px] text-white font-mono px-2 py-0.5 rounded shadow pointer-events-none whitespace-nowrap">
                  {item.requisicoes} reqs • {item.registrosCriados} checks
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-400">{item.data}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabela de Consumo Técnico por Tenant */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800">
          <h2 className="text-sm font-black text-white">
            Consumo de Infraestrutura por Empresa (Tenant)
          </h2>
          <p className="text-xs text-slate-400">
            Acompanhamento de cotas de storage e limites de plano contratados.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Empresa / CNPJ</th>
                <th className="py-3 px-4">Plano</th>
                <th className="py-3 px-4">Armazenamento em Nuvem</th>
                <th className="py-3 px-4">Requisições (Mês)</th>
                <th className="py-3 px-4">Registros Gerados</th>
                <th className="py-3 px-4 text-right">Status da Cota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {tenantsTel.map((t) => (
                <tr key={t.tenantId} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-white">{t.nome}</div>
                    <div className="font-mono text-[10px] text-slate-400">{t.cnpj}</div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="text-slate-300 font-medium">{t.plano}</span>
                  </td>

                  <td className="py-3 px-4 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">{t.storageUsadoMb} MB</span>
                      <span className="text-slate-400">{t.storageLimiteMb} MB ({t.percentualStorage}%)</span>
                    </div>
                    <div className="w-36 h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${
                          t.percentualStorage > 85 ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${t.percentualStorage}%` }}
                      />
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-200">
                    {t.requisicoes?.toLocaleString('pt-BR')} reqs
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-200">
                    {t.registros?.toLocaleString('pt-BR')} checks
                  </td>

                  <td className="py-3 px-4 text-right">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      <CheckCircle2 size={11} /> Cota Normal
                    </span>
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
