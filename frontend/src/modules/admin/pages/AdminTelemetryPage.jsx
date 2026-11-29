import React, { useState, useEffect } from 'react';
import {
  Activity,
  HardDrive,
  Lock,
  TrendingUp,
  Server,
  Database,
  ChevronDown,
  ChevronUp,
  Camera,
  ClipboardCheck,
  Thermometer,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminTelemetryPage() {
  const [telemetria, setTelemetria] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [expandedTenantId, setExpandedTenantId] = useState(null);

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
      <div className="flex items-center justify-center min-h-[360px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#ff9d0a]" />
      </div>
    );
  }

  const mg = telemetria?.metricasGlobais || {};
  const tenantsTel = telemetria?.telemetriaPorTenant || [];
  const totalPrevisao30d = tenantsTel.reduce((acc, t) => acc + (t.previsao30dRegistros || 0), 0);
  const totalPrevisao90d = tenantsTel.reduce((acc, t) => acc + (t.previsao90dRegistros || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
          <Activity className="text-[#b86e00]" size={22} />
          Telemetria Granular & Previsão de Demanda (LGPD)
        </h1>
        <p className="text-xs text-slate-400">
          Clique em qualquer cliente abaixo para expandir o detalhamento de fotos, checklists, aferições, cadastros e projeção de demanda.
        </p>
      </div>

      {/* Garantia LGPD */}
      <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
          <Lock size={20} />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-black text-white">Zero Content Inspection Ativo</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              100% LGPD
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Apenas contadores volumétricos agregados por CNPJ são exibidos para dimensionamento de infraestrutura e previsão de demanda.
          </p>
        </div>
      </div>

      {/* Cards Globais + Previsão de Demanda */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Fotos Processadas</span>
            <Camera size={16} className="text-[#b86e00]" />
          </div>
          <div className="text-2xl font-black text-white">{(mg.totalFotos || 0).toLocaleString('pt-BR')}</div>
          <p className="text-[11px] text-slate-400">Evidências enviadas no storage</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Checklists & Registros</span>
            <Database size={16} className="text-purple-500" />
          </div>
          <div className="text-2xl font-black text-white">{(mg.totalRegistros || 0).toLocaleString('pt-BR')}</div>
          <p className="text-[11px] text-slate-400">{mg.totalChecklists || 0} checklists • {mg.totalCadastros || 0} cadastros</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Storage / Contratado</span>
            <HardDrive size={16} className="text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-white">
            {mg.totalStorageGb || '0.00'} <span className="text-xs font-normal text-slate-400">/ {mg.limiteStorageGbTotal || 0} GB</span>
          </div>
          <p className="text-[11px] text-slate-400">{mg.totalStorageMb || 0} MB em uso real</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Previsão de Demanda</span>
            <TrendingUp size={16} className="text-blue-500" />
          </div>
          <div className="text-2xl font-black text-white">
            {totalPrevisao30d.toLocaleString('pt-BR')} <span className="text-xs font-normal text-slate-400">reg/30d</span>
          </div>
          <p className="text-[11px] text-slate-400">Projeção 90 dias: {totalPrevisao90d.toLocaleString('pt-BR')} registros</p>
        </div>
      </div>

      {/* Lista com Dropdown Detalhado por Cliente */}
      <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div>
          <h2 className="text-sm font-black text-white">Detalhamento por Cliente (Clique para expandir)</h2>
          <p className="text-xs text-slate-400">Consumo operacional granular e projeção de crescimento de uso</p>
        </div>

        <div className="space-y-3">
          {tenantsTel.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">Nenhum cliente cadastrado ainda.</div>
          ) : (
            tenantsTel.map((t) => {
              const isOpen = expandedTenantId === t.tenantId;
              return (
                <div key={t.tenantId} className="rounded-2xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedTenantId(isOpen ? null : t.tenantId)}
                    className="w-full p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-sm text-white flex items-center gap-2">
                        <span>{t.nome}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#ffefd6] text-[#b86e00] font-bold">
                          {t.plano}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        CNPJ: {t.cnpj} • Storage: {t.storageUsadoMb} MB / {Math.round(t.storageLimiteMb / 1024)} GB
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <div className="text-right">
                        <div className="font-black text-white">{t.registros} registros</div>
                        <div className="text-[10px] text-slate-400">{t.requisicoes} reqs HTTP</div>
                      </div>
                      {isOpen ? <ChevronUp size={18} className="text-[#b86e00]" /> : <ChevronDown size={18} className="text-slate-400" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-800/80 space-y-3 animate-fadeIn">
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1"><Camera size={11} /> Fotos</span>
                          <strong className="text-sm text-white block mt-1">{t.fotosEnviadas}</strong>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1"><ClipboardCheck size={11} /> Checklists</span>
                          <strong className="text-sm text-white block mt-1">{t.checklistsCriados}</strong>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1"><Thermometer size={11} /> Aferições</span>
                          <strong className="text-sm text-white block mt-1">{t.afericoesTemperatura}</strong>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1"><UserPlus size={11} /> Cadastros</span>
                          <strong className="text-sm text-white block mt-1">{t.cadastrosRealizados}</strong>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1"><Trash2 size={11} /> Descartes</span>
                          <strong className="text-sm text-white block mt-1">{t.descartesRegistrados}</strong>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1"><Server size={11} /> Tráfego</span>
                          <strong className="text-sm text-white block mt-1">{t.trafegoMb} MB</strong>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#ffefd6]/50 border border-[#ffce85] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#b86e00]">
                        <span className="font-bold flex items-center gap-1.5">
                          <TrendingUp size={14} />
                          Previsão de Demanda deste Cliente:
                        </span>
                        <span className="font-mono font-bold">
                          ~{t.previsao30dRegistros} registros (30d) • ~{t.previsao90dRegistros} registros (90d)
                        </span>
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
