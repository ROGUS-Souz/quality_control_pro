import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  HardDrive,
  Activity,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  Lock,
  Plus,
  Store,
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [telemetria, setTelemetria] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    async function carregarDados() {
      try {
        const [telData, tenData, audData] = await Promise.all([
          adminService.getTelemetry(),
          adminService.getTenants(),
          adminService.getAuditLogs(),
        ]);
        setTelemetria(telData);
        setTenants(tenData);
        setAuditLogs(audData);
      } catch (e) {
        console.error('Erro ao carregar dashboard admin:', e);
      } finally {
        setCarregando(false);
      }
    }
    carregarDados();
  }, []);

  if (carregando) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#ff9d0a]" />
      </div>
    );
  }

  const mg = telemetria?.metricasGlobais || {};
  const piloto = tenants.find((t) => t.is_piloto_gratuito) || null;
  const pilotoTelemetria = piloto
    ? telemetria?.telemetriaPorTenant?.find((t) => t.tenantId === piloto.id)
    : null;

  const pct = (atual, max) => {
    const m = Number(max) || 0;
    if (m <= 0) return 0;
    return Math.min(100, Math.round((Number(atual || 0) / m) * 100));
  };

  const storageAtualGb = Number(mg.totalStorageGb || 0);
  const storageMaxGb = Number(mg.limiteStorageGbTotal || 0);
  const lojasCadastradas = mg.restaurantesCadastrados || 0;
  const lojasContratadas = mg.totalLojas || 0;
  const usuariosAtivos = mg.usuariosAtivos || 0;
  const usuariosMax = mg.limiteOperadoresTotal || 0;
  const tenantsAtivos = mg.tenantsAtivos || 0;
  const tenantsTotal = mg.totalTenants || 0;

  return (
    <div className="space-y-6">
      {/* Banner Executivo */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ffefd6] text-[#b86e00] border border-[#ffce85]">
                Console Multi-Tenant
              </span>
              <span className="text-xs text-slate-400 font-mono">Operação em Produção</span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Visão Geral Executiva da Plataforma
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Acompanhamento de capacidade contratada versus consumo real de armazenamento, lojas, operadores e tráfego com isolamento sanitário (LGPD & RDC 216/04).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/super-admin/tenants')}
              className="px-4 py-2.5 rounded-xl brand-gradient text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer transition-all hover:opacity-95"
            >
              <Plus size={16} />
              <span>Novo Cliente (Wizard)</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPIs Executivos com Atual / Máximo Contratado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Storage em Nuvem */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Storage em Nuvem</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <HardDrive size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white tabular-nums">
              {storageAtualGb.toFixed(2)} <span className="text-sm font-bold text-slate-400">/ {storageMaxGb} GB</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct(storageAtualGb, storageMaxGb)}%` }} />
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5">
              {mg.totalStorageMb || 0} MB usados ({pct(storageAtualGb, storageMaxGb)}% do contratado)
            </div>
          </div>
        </div>

        {/* Lojas Cadastradas / Contratadas */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Lojas & Unidades</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-[#b86e00] flex items-center justify-center">
              <Store size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white tabular-nums">
              {lojasCadastradas} <span className="text-sm font-bold text-slate-400">/ {lojasContratadas} lojas</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-[#ff9d0a] rounded-full" style={{ width: `${pct(lojasCadastradas, lojasContratadas)}%` }} />
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5">
              Unidades ativas frente ao total contratado
            </div>
          </div>
        </div>

        {/* Operadores Ativos / Limite dos Planos */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Operadores & RTs</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white tabular-nums">
              {usuariosAtivos} <span className="text-sm font-bold text-slate-400">/ {usuariosMax >= 9999 ? 'Ilimitado' : usuariosMax}</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-purple-500 rounded-full" style={{ width: `${pct(usuariosAtivos, usuariosMax)}%` }} />
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5">
              Contas provisionadas nos planos vigentes
            </div>
          </div>
        </div>

        {/* Empresas Ativas / Total + Tráfego */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Empresas Ativas</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Building2 size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white tabular-nums">
              {tenantsAtivos} <span className="text-sm font-bold text-slate-400">/ {tenantsTotal} CNPJs</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct(tenantsAtivos, tenantsTotal)}%` }} />
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1">
              <Activity size={12} className="text-[#b86e00]" />
              <span>{mg.totalRegistros || 0} registros • {mg.totalFotos || 0} fotos</span>
            </div>
          </div>
        </div>
      </div>

      {/* Piloto & LGPD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                <Sparkles size={16} />
              </div>
              <div>
                <h2 className="text-sm font-black text-white">Restaurante Piloto Ativo (Validação MVP)</h2>
                <p className="text-[11px] text-slate-400">Parceiro homologado para acompanhamento em produção</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 border border-emerald-500/30">
              Isento / Grátis
            </span>
          </div>

          {piloto ? (
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div>
                  <div className="font-bold text-white text-sm">{piloto.nome_fantasia}</div>
                  <div className="text-xs text-slate-400">{piloto.razao_social} • CNPJ: {piloto.cnpj}</div>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#ffefd6] text-[#b86e00] border border-[#ffce85]">
                    {piloto.plano?.nome || 'Plano Ativo'}
                  </span>
                  <div className="text-[10px] text-slate-400 mt-0.5">{piloto.lojas_contratadas || 1} Loja(s)</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
                <div>
                  <span className="text-slate-400 text-[10px] block">Armazenamento</span>
                  <span className="font-bold text-slate-200">
                    {pilotoTelemetria?.storageUsadoMb ?? 0} MB / {Math.round((piloto.plano?.limite_storage_mb || 3072) / 1024)} GB
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Registros Criados</span>
                  <span className="font-bold text-slate-200">{pilotoTelemetria?.registros ?? 0} registros</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Fatura</span>
                  <span className="font-bold text-emerald-500">Isento (R$ 0,00)</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
              Nenhum restaurante piloto gratuito cadastrado até o momento.
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-400">Deseja alterar planos, excluir ou provisionar usuários?</span>
            <button
              type="button"
              onClick={() => navigate('/super-admin/tenants')}
              className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Gerenciar Clientes</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        {/* LGPD Card */}
        <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800/80 space-y-4">
          <div className="flex items-center gap-2 text-[#b86e00] font-bold text-xs uppercase tracking-wider">
            <Lock size={15} />
            <span>Zero Content Inspection</span>
          </div>
          <h3 className="text-base font-black text-white leading-tight">Isolamento de Dados Operacionais</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Em conformidade com a LGPD e RDC 216/04, este console acompanha apenas contadores volumétricos, planos e faturamento.
          </p>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-[11px]">
            <div className="flex items-center gap-2 text-emerald-500 font-semibold">
              <CheckCircle2 size={13} />
              <span>Telemetria granular por cliente</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-500 font-semibold">
              <CheckCircle2 size={13} />
              <span>Políticas RLS Postgres ativas</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-500 font-semibold">
              <CheckCircle2 size={13} />
              <span>Trilha de auditoria imutável</span>
            </div>
          </div>
        </div>
      </div>

      {/* Últimas Ações */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-white">Últimas Ações Administrativas</h2>
            <p className="text-[11px] text-slate-400">Registro automático de alterações no painel</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/super-admin/audit')}
            className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Ver trilha completa</span>
            <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="space-y-2">
          {auditLogs.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">Nenhuma ação administrativa registrada ainda.</div>
          ) : (
            auditLogs.slice(0, 4).map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300">
                    {log.acao}
                  </span>
                  <span className="text-slate-300 font-medium truncate">
                    {log.detalhes?.tenant || log.detalhes?.fatura || log.detalhes?.email || JSON.stringify(log.detalhes)}
                  </span>
                </div>
                <div className="text-slate-400 text-[11px] font-mono">
                  {new Date(log.created_at).toLocaleString('pt-BR')}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
