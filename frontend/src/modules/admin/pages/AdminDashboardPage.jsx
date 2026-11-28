import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, 
  Users, 
  HardDrive, 
  TrendingUp, 
  Receipt, 
  Activity, 
  ShieldCheck, 
  AlertTriangle, 
  ArrowUpRight, 
  Sparkles,
  CheckCircle2,
  Lock,
  Plus
} from 'lucide-react';
import { adminService } from '../../../services/adminService';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [carregando, setCarregando] = useState(true);
  const [telemetria, setTelemetria] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [faturas, setFaturas] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    async function carregarDados() {
      try {
        const [telData, tenData, fatData, audData] = await Promise.all([
          adminService.getTelemetry(),
          adminService.getTenants(),
          adminService.getInvoices(),
          adminService.getAuditLogs()
        ]);
        setTelemetria(telData);
        setTenants(tenData);
        setFaturas(fatData);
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
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  const mg = telemetria?.metricasGlobais || {};
  const piloto = tenants.find((t) => t.is_piloto_gratuito) || null;
  const pilotoTelemetria = piloto
    ? telemetria?.telemetriaPorTenant?.find((t) => t.tenantId === piloto.id)
    : null;

  return (
    <div className="space-y-6">
      {/* Banner de Boas-vindas e Alinhamento Executivo */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                Console Multi-Tenant
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Operação em Produção
              </span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Painel Geral de Controle da Plataforma
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Gestão centralizada de restaurantes parceiros, faturas comerciais, limites de planos e telemetria volumétrica com estrita preservação da privacidade e isolamento sanitário (RDC 216/04).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/super-admin/tenants')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-lg shadow-rose-900/30 flex items-center gap-2 cursor-pointer transition-all"
            >
              <Plus size={16} />
              <span>Cadastrar Novo CNPJ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cards de Métricas Principais (MRR, Tenants, Storage, Tráfego) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Tenants */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Empresas (Tenants)</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Building2 size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{mg.totalTenants || 0}</div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
              <span className="text-emerald-400 font-bold">{mg.tenantsAtivos || 0} Ativos</span>
              <span>•</span>
              <span className="text-amber-400 font-bold">{mg.tenantsTrial || 0} Trial</span>
            </div>
          </div>
        </div>

        {/* Lojas Contratadas */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Lojas Operando</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">{mg.totalLojas || 0}</div>
            <div className="text-[11px] text-slate-400 mt-1">
              Unidades físicas com checklists ativos
            </div>
          </div>
        </div>

        {/* Storage em Nuvem Consumido */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Storage em Nuvem</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <HardDrive size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">
              {mg.totalStorageGb || '0.00'} <span className="text-xs text-slate-400 font-normal">GB</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {mg.totalStorageMb || 0} MB (Fotos e comprovantes)
            </div>
          </div>
        </div>

        {/* Requisições & Checklists */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Tráfego de Dados</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-white">
              {(mg.totalRequests || 0).toLocaleString('pt-BR')}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {mg.totalRegistros || 0} checklists gerados no mês
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Tenant Piloto Gratuito (Amigo) + Isolamento LGPD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card Especial do Piloto Gratuito (Amigo / Validação do MVP) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Sparkles size={16} />
              </div>
              <div>
                <h2 className="text-sm font-black text-white">
                  Restaurante Piloto Ativo (Validação Gratuita MVP)
                </h2>
                <p className="text-[11px] text-slate-400">
                  Parceiro homologado para teste de estresse do fluxo de dados real
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Isento / 100% Grátis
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
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                    {piloto.plano?.nome || 'Plano Ativo'}
                  </span>
                  <div className="text-[10px] text-slate-400 mt-0.5">{piloto.lojas_contratadas || 1} Loja(s) Conectada(s)</div>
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
                  <span className="text-slate-400 text-[10px] block">Status de Fatura</span>
                  <span className="font-bold text-emerald-400">Isento (R$ 0,00)</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
              Nenhum restaurante piloto gratuito cadastrado até o momento.
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-400">
              Precisa alterar os limites ou vincular um gestor?
            </span>
            <button
              onClick={() => navigate('/super-admin/tenants')}
              className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
            >
              <span>Gerenciar este Tenant</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        {/* Card de Compromisso com LGPD e Isolamento */}
        <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800/80 space-y-4">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
            <Lock size={15} />
            <span>Zero Content Inspection</span>
          </div>

          <h3 className="text-base font-black text-white leading-tight">
            Isolamento Absoluto de Conteúdo Operacional
          </h3>

          <p className="text-xs text-slate-400 leading-relaxed">
            Em total conformidade com a LGPD e as normas sanitárias da RDC 216/04, este console de administração não armazena nem exibe fotos de pratos, textos de checklists ou dados privados de receitas.
          </p>

          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-[11px]">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <CheckCircle2 size={13} />
              <span>Apenas telemetria agregada</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <CheckCircle2 size={13} />
              <span>Políticas RLS Postgres ativas</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <CheckCircle2 size={13} />
              <span>Trilha de auditoria imutável</span>
            </div>
          </div>
        </div>
      </div>

      {/* Lista Recente de Ações de Auditoria */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-white">Últimas Ações Administrativas (Audit Trail)</h2>
            <p className="text-[11px] text-slate-400">Histórico de alterações e auditoria do Super Admin</p>
          </div>
          <button
            onClick={() => navigate('/super-admin/audit')}
            className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
          >
            <span>Ver todos</span>
            <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="space-y-2">
          {auditLogs.slice(0, 4).map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300">
                  {log.acao}
                </span>
                <span className="text-slate-300 font-medium truncate">
                  {log.detalhes?.tenant || log.detalhes?.fatura || JSON.stringify(log.detalhes)}
                </span>
              </div>
              <div className="text-slate-400 text-[11px] font-mono">
                {new Date(log.created_at).toLocaleString('pt-BR')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
