import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Thermometer, 
  Flame, 
  Apple, 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  UserCheck, 
  Award, 
  Sparkles, 
  ArrowUpRight, 
  Printer, 
  FileCheck, 
  BookOpen,
  ChevronRight,
  ExternalLink,
  Droplet
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import CalibracaoEquipamentosCard from '../../checklists/components/CalibracaoEquipamentosCard';

export default function DashboardQualidadePage() {
  const { activeRestaurant, user } = useAuth();
  const [dataFiltro, setDataFiltro] = useState(new Date().toISOString().split('T')[0]);

  // Indicador Global de Conformidade Sanitária (RDC 216/04 e VISA-RIO)
  const conformidade = {
    scoreGeral: 96.2,
    classificacao: 'Nível Ouro (Risco Sanitário Muito Baixo)',
    totalChecklistsMes: 124,
    conformesMes: 121,
    naoConformidadesMes: 3,
    medidasCorretivasAdotadas: 3
  };

  // Status das Rotinas Diárias de Hoje
  const rotinasHoje = [
    {
      nome: 'Equipamentos de Frio (2x ao dia)',
      tipo: 'temperatura',
      statusManha: 'concluido',
      statusTarde: 'pendente',
      horaManha: '08:30',
      rota: '/checklists/equipamentos',
      equipamentosTotal: 4,
      equipamentosConformes: 4
    },
    {
      nome: 'Exposição de Alimentos a Quente (Buffet / Pista)',
      tipo: 'quente',
      statusManha: 'concluido',
      statusTarde: 'pendente',
      horaManha: '11:45',
      rota: '/checklists/equipamentos-quentes',
      equipamentosTotal: 2,
      equipamentosConformes: 2
    },
    {
      nome: 'Monitoramento do Óleo de Fritura',
      tipo: 'oleo',
      statusManha: 'concluido',
      statusTarde: 'concluido',
      horaManha: '11:15',
      rota: '/checklists/oleo',
      equipamentosTotal: 2,
      equipamentosConformes: 2
    },
    {
      nome: 'Higienização e Desinfecção de Hortifrúti',
      tipo: 'hortifruti',
      statusManha: 'concluido',
      statusTarde: 'concluido',
      horaManha: '07:45',
      rota: '/checklists/higienizacao',
      equipamentosTotal: 1,
      equipamentosConformes: 1
    }
  ];

  // Aferição Térmica Atual dos Equipamentos
  const equipamentosTermicos = [
    { nome: 'Câmara Frigorífica de Carnes', tipo: 'Frio', temp: '1.4°C', limite: '-1°C a 4°C', status: 'conforme', horario: '08:30' },
    { nome: 'Geladeira de Pescados & Frutos do Mar', tipo: 'Frio', temp: '0.8°C', limite: '0°C a 2°C (com gelo)', status: 'conforme', horario: '08:30' },
    { nome: 'Câmara de Laticínios e Massas', tipo: 'Frio', temp: '3.6°C', limite: '2°C a 4°C', status: 'conforme', horario: '08:30' },
    { nome: 'Freezer de Estocagem de Congelados', tipo: 'Frio', temp: '-18.2°C', limite: '≤ -18°C', status: 'conforme', horario: '08:30' },
    { nome: 'Pista Quente de Buffet (Alimentos Prontos)', tipo: 'Quente', temp: '64.8°C', limite: '≥ 60°C (máx 6h)', status: 'conforme', horario: '11:45' }
  ];

  // Dossiê de Laudos Obrigatórios da Vigilância
  const laudosObrigatorios = [
    { nome: 'Controle Integrado de Pragas & Vetores', periodicidade: 'Mensal', vencimento: '2026-11-05', diasRestantes: 10, status: 'atencao' },
    { nome: 'Higienização de Caixa d\'Água & Laudo Bacteriológico', periodicidade: 'Semestral', vencimento: '2027-01-15', diasRestantes: 81, status: 'em_dia' },
    { nome: 'Limpeza e Desengorduramento de Coifa e Dutos', periodicidade: 'Semestral', vencimento: '2026-12-10', diasRestantes: 45, status: 'em_dia' },
    { nome: 'Alvará Sanitário VISA-RIO Vigente', periodicidade: 'Anual', vencimento: '2027-04-20', diasRestantes: 176, status: 'em_dia' },
  ];

  // Atestados de Saúde Ocupacional (ASO) dos Manipuladores
  const asosManipuladores = [
    { nome: 'Lucas Silveira', cargo: 'Cozinheiro Líder', vencimento: '2026-11-08', dias: 13, status: 'urgente' },
    { nome: 'Mariana Duarte', cargo: 'Auxiliar de Cozinha', vencimento: '2026-11-19', dias: 24, status: 'urgente' },
    { nome: 'Roberto Alves', cargo: 'Sushiman', vencimento: '2027-03-15', dias: 140, status: 'ok' },
    { nome: 'Ana Paula Ramos', cargo: 'Pizzaiola', vencimento: '2027-04-02', dias: 158, status: 'ok' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Banner Principal da Responsável Técnica (RT) */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={14} />
                Painel da Nutrição & Responsabilidade Técnica
              </span>
              <span className="text-slate-300 text-xs">• RDC 216/04 & VISA-RIO</span>
            </div>
            <h1 className="text-2xl font-black mt-2 tracking-tight">
              Qualidade Sanitária, Dossiê & Boas Práticas
            </h1>
            <p className="text-emerald-100/90 text-xs mt-1 max-w-2xl">
              Monitoramento técnico das obrigações da vigilância sanitária, registros térmicos de PCC, laudos de controle biológico e saúde dos manipuladores.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/relatorios"
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Printer size={15} />
              Exportar Dossiê VISA (PDF)
            </Link>
            <Link
              to="/documentos"
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors border border-white/15"
            >
              Pastas de Alvarás
            </Link>
          </div>
        </div>
      </div>

      {/* Grid de Métricas Sanitárias Oficiais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Score de Conformidade */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Índice Sanitário RDC 216</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Award size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-800">{conformidade.scoreGeral}%</span>
          </div>
          <p className="mt-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
            {conformidade.classificacao}
          </p>
        </div>

        {/* KPI 2: Rotinas Concluídas Hoje */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rotinas do Dia</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">4 / 4</span>
            <span className="text-xs text-slate-400">rotinas abertas</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Aferição manhã: <strong className="text-emerald-700">100% preenchida</strong>
          </p>
        </div>

        {/* KPI 3: Laudos & Alvarás Obrigatórios */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Laudos Sanitários</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <FileCheck size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">1 Alerta</span>
          </div>
          <p className="mt-2 text-xs text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-md inline-block">
            Dedetização vence em 10 dias
          </p>
        </div>

        {/* KPI 4: ASOs dos Manipuladores */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">ASOs Manipuladores</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <UserCheck size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">18 / 20</span>
            <span className="text-xs text-slate-400">em dia</span>
          </div>
          <p className="mt-2 text-xs text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-md inline-block">
            2 ASOs vencem em &lt; 30 dias
          </p>
        </div>
      </div>

      {/* Seção 2: Monitoramento Térmico de PCCs & Status das Rotinas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Painel de Equipamentos Térmicos em Tempo Real */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Thermometer size={18} className="text-[#b86e00]" />
                Termômetro de PCC: Equipamentos de Frio & Exposição de Alimentos
              </h3>
              <p className="text-xs text-slate-500">
                Aferições térmicas diárias obrigatórias com limites críticos da RDC 216/04.
              </p>
            </div>
            <Link
              to="/checklists/equipamentos"
              className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1"
            >
              Registrar Nova Aferição <ChevronRight size={14} />
            </Link>
          </div>

          <div className="space-y-3">
            {equipamentosTermicos.map((eq, idx) => (
              <div 
                key={idx} 
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition-colors gap-2"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${eq.tipo === 'Frio' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                    {eq.tipo === 'Frio' ? <Thermometer size={18} /> : <Flame size={18} />}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-900">{eq.nome}</h4>
                    <p className="text-[11px] text-slate-500">
                      Faixa Padrão: <span className="font-semibold text-slate-700">{eq.limite}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <div className="text-right">
                    <span className="text-sm font-black font-mono text-slate-900">{eq.temp}</span>
                    <span className="block text-[10px] text-slate-400">Aferido às {eq.horario}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Conforme
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Painel Lateral: Alertas Sanitários & Dossiê */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2 mb-1">
              <FileCheck size={18} className="text-emerald-700" />
              Laudos & Licenças Vigentes
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Vigência de contratos obrigatórios perante a fiscalização
            </p>

            <div className="space-y-3">
              {laudosObrigatorios.map((laudo, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 truncate max-w-[190px]">{laudo.nome}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                      laudo.status === 'atencao'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {laudo.status === 'atencao' ? `${laudo.diasRestantes} dias` : 'Válido'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Vencimento: {new Date(laudo.vencimento).toLocaleDateString('pt-BR')} ({laudo.periodicidade})
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <Link 
              to="/documentos"
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold text-center block transition-colors"
            >
              Acessar Dossiê de Documentos
            </Link>
          </div>
        </div>
      </div>

      {/* Seção Interativa de Calibração Metrológica Obrigatória */}
      <CalibracaoEquipamentosCard />

      {/* Seção 3: Saúde dos Manipuladores (ASOs) & Controle de Óleo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card ASOs dos Manipuladores */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <UserCheck size={18} className="text-purple-600" />
                Atestados de Saúde Ocupacional (ASO)
              </h3>
              <p className="text-xs text-slate-500">
                Controle de exames admissionais e periódicos (coprocultura e hemograma anual)
              </p>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 bg-rose-50 text-rose-700 rounded-lg border border-rose-200">
              2 Renovações Urgentes
            </span>
          </div>

          <div className="space-y-2.5">
            {asosManipuladores.map((aso, idx) => (
              <div 
                key={idx}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200/70 bg-slate-50/50"
              >
                <div>
                  <h4 className="font-bold text-xs text-slate-800">{aso.nome}</h4>
                  <p className="text-[11px] text-slate-500">{aso.cargo}</p>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                    aso.status === 'urgente' 
                      ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {aso.status === 'urgente' ? `Vence em ${aso.dias} dias` : 'Válido'}
                  </span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    {new Date(aso.vencimento).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card Controle do Óleo de Fritura & Descarte Ecológico */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <Droplet size={18} className="text-amber-500" />
                  Óleo de Fritura & Coleta Seletiva (MTR)
                </h3>
                <p className="text-xs text-slate-500">
                  Descarte responsável conforme Decreto Municipal e RDC 216/04
                </p>
              </div>
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-extrabold">
                Fita Teste Conforme
              </span>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/60">
                <div className="flex justify-between text-xs font-bold text-amber-950 mb-1">
                  <span>Bombona de Óleo Residual</span>
                  <span>38 L / 50 L (76%)</span>
                </div>
                <div className="w-full bg-amber-200/50 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: '76%' }} />
                </div>
                <p className="text-[10px] text-amber-800 mt-1.5">
                  Agendar recolhimento com empresa licenciada ao atingir 45L.
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Último Manifesto de Resíduos (MTR):</span>
                  <span className="text-slate-900">MTR-8829/2026</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Coletor: EcoGorduras Licenciado INEA/VISA • 45 Litros coletados em 02/10/2026.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Compostos polares médios: <strong>16%</strong> (limite: 25%)</span>
            <Link
              to="/checklists/oleo"
              className="text-xs font-bold text-[#b86e00] hover:underline"
            >
              Ficha do Óleo &gt;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
