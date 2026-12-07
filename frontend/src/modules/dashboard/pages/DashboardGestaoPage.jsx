import React, { useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Boxes, 
  AlertTriangle, 
  ArrowUpRight, 
  ArrowDownRight, 
  Store, 
  PieChart as PieIcon, 
  Layers, 
  Scale, 
  Target, 
  Sparkles, 
  FileText,
  Calendar,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Award,
  X,
  Edit3,
  Users
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import EquipeManagementModal from '../../../components/EquipeManagementModal';

export default function DashboardGestaoPage() {
  const { activeRestaurant, user } = useAuth();
  const [periodoFiltro, setPeriodoFiltro] = useState('mes_atual');
  const [unidadeSelecionada, setUnidadeSelecionada] = useState(activeRestaurant?.id || 'rest-1');
  const listaUnidades = [activeRestaurant || { id: 'rest-1', name: 'Unidade Operacional (Matriz)' }];

  // Estados Financeiros Interativos do Gestor
  const [faturamentoMensal, setFaturamentoMensal] = useState(0);
  const [faturamentoMeta, setFaturamentoMeta] = useState(0);
  const [custoInsumosTotal, setCustoInsumosTotal] = useState(0);
  const [custoPerdasMes, setCustoPerdasMes] = useState(0);
  const [cmvMetaPercent, setCmvMetaPercent] = useState(30.0);
  const [giroEstoqueDias, setGiroEstoqueDias] = useState(0);

  const [mostrarModalFaturamento, setMostrarModalFaturamento] = useState(false);
  const [mostrarModalEquipe, setMostrarModalEquipe] = useState(false);
  const [formFaturamento, setFormFaturamento] = useState({
    faturamentoMensal: '0',
    faturamentoMeta: '300000',
    custoInsumosTotal: '89615.60',
    custoPerdasMes: '3420.50',
    cmvMetaPercent: '30.0',
    giroEstoqueDias: '4.8'
  });

  // Recálculo dinâmico dos indicadores
  const cmvRealPercent = faturamentoMensal > 0 ? +((custoInsumosTotal / faturamentoMensal) * 100).toFixed(1) : 0;
  const percentualPerda = faturamentoMensal > 0 ? +((custoPerdasMes / faturamentoMensal) * 100).toFixed(2) : 0;
  const margemBrutaMedia = +(100 - cmvRealPercent).toFixed(1);
  const desvioCMV = +(cmvRealPercent - cmvMetaPercent).toFixed(1);

  const dadosFinanceiros = {
    faturamentoMensal,
    faturamentoMeta,
    cmvRealPercent,
    cmvMetaPercent,
    cmvValorReais: custoInsumosTotal,
    custoPerdasMes,
    percentualPerda,
    margemBrutaMedia,
    giroEstoqueDias
  };

  const handleSalvarFaturamento = (e) => {
    e.preventDefault();
    const fMensal = parseFloat(formFaturamento.faturamentoMensal) || 0;
    const fMeta = parseFloat(formFaturamento.faturamentoMeta) || 0;
    const cInsumos = parseFloat(formFaturamento.custoInsumosTotal) || 0;
    const cPerdas = parseFloat(formFaturamento.custoPerdasMes) || 0;
    const metaCMV = parseFloat(formFaturamento.cmvMetaPercent) || 30.0;
    const giro = parseFloat(formFaturamento.giroEstoqueDias) || 4.8;

    setFaturamentoMensal(fMensal);
    setFaturamentoMeta(fMeta);
    setCustoInsumosTotal(cInsumos);
    setCustoPerdasMes(cPerdas);
    setCmvMetaPercent(metaCMV);
    setGiroEstoqueDias(giro);

    setMostrarModalFaturamento(false);
  };

  // Curva ABC de Insumos (Maior Impacto no CMV da Cozinha)
  const curvaABCInsumos = [];

  // Composição do CMV por Categoria
  const categoriasCMV = [];

  // Comparativo de Unidades da Rede
  const rankingUnidades = [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Header Executivo & Seletor de Loja */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-purple-500/30 text-purple-200 border border-purple-400/30 rounded-full text-[11px] font-bold uppercase tracking-wider">
                Painel da Gestão & Finanças
              </span>
              <span className="text-slate-400 text-xs">• Visão Executiva Multi-Unidades</span>
            </div>
            <h1 className="text-2xl font-black mt-2 tracking-tight">
              Controle de Custos, CMV & Lucratividade
            </h1>
            <p className="text-slate-300 text-xs mt-1 max-w-2xl">
              Monitoramento em tempo real do Custo da Mercadoria Vendida (CMV), perdas por Fator de Correção (FC) e desempenho comparativo entre unidades.
            </p>
          </div>

          {/* Filtros de Loja e Período */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-2xl flex items-center gap-2">
              <Store size={15} className="text-amber-400 shrink-0" />
              <select
                aria-label="Selecionar Unidade da Rede"
                value={unidadeSelecionada}
                onChange={(e) => setUnidadeSelecionada(e.target.value)}
                className="bg-transparent text-white text-xs font-bold focus:outline-none cursor-pointer"
              >
                {listaUnidades.map(r => (
                  <option key={r.id} value={r.id} className="text-slate-900 font-semibold">
                    {r.name || r.nome_fantasia || 'Unidade Operacional'}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-2xl flex items-center gap-2 text-xs">
              <Calendar size={14} className="text-purple-300" />
              <select
                aria-label="Selecionar Período de Análise"
                value={periodoFiltro}
                onChange={(e) => setPeriodoFiltro(e.target.value)}
                className="bg-transparent text-white text-xs font-bold focus:outline-none cursor-pointer"
              >
                <option value="mes_atual" className="text-slate-900">Mês Atual</option>
                <option value="ultimos_30" className="text-slate-900">Últimos 30 dias</option>
                <option value="trimestre" className="text-slate-900">Último Trimestre</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setFormFaturamento({
                  faturamentoMensal: String(faturamentoMensal),
                  faturamentoMeta: String(faturamentoMeta),
                  custoInsumosTotal: String(custoInsumosTotal),
                  custoPerdasMes: String(custoPerdasMes),
                  cmvMetaPercent: String(cmvMetaPercent),
                  giroEstoqueDias: String(giroEstoqueDias)
                });
                setMostrarModalFaturamento(true);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-3.5 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <DollarSign size={14} />
              Lançar / Atualizar Faturamento
            </button>

            {user?.role === 'gestor' && user?.isMatriz && (
              <button
                type="button"
                onClick={() => setMostrarModalEquipe(true)}
                className="bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-black px-3.5 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Users size={14} />
                Gerenciar Equipe
              </button>
            )}
            {user?.role === 'gestor' && !user?.isMatriz && (
              <span className="text-[11px] font-semibold text-slate-300 bg-white/5 border border-white/10 px-3 py-1.5 rounded-2xl">
                Gestão de equipe exclusiva da Matriz
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Grid de KPIs Financeiros Primários */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: CMV Real x Meta */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">CMV Real Consolidado</span>
            <div className={`p-2 rounded-xl ${desvioCMV <= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
              <Target size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{dadosFinanceiros.cmvRealPercent}%</span>
            <span className="text-xs font-semibold text-slate-400">Meta: {dadosFinanceiros.cmvMetaPercent}%</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-bold">
            {desvioCMV <= 0 ? (
              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-0.5">
                <ArrowDownRight size={14} /> -{Math.abs(desvioCMV)}% da meta (Excelente)
              </span>
            ) : (
              <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md flex items-center gap-0.5">
                <ArrowUpRight size={14} /> +{desvioCMV}% acima da meta
              </span>
            )}
          </div>
        </div>

        {/* KPI 2: Custo das Mercadorias (R$) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Custo Total Insumos (CMV R$)</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              R$ {dadosFinanceiros.cmvValorReais.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Faturamento: <strong>R$ {dadosFinanceiros.faturamentoMensal.toLocaleString('pt-BR')}</strong>
          </p>
        </div>

        {/* KPI 3: Desperdício e Perdas */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Perdas & Descarte</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-950">
              R$ {dadosFinanceiros.custoPerdasMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-2 text-xs text-amber-800 font-medium">
            Representa <strong>{dadosFinanceiros.percentualPerda}%</strong> do faturamento bruto
          </p>
        </div>

        {/* KPI 4: Margem Média de Contribuição */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Margem Bruta Média</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{dadosFinanceiros.margemBrutaMedia}%</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Giro médio de estoque: <strong>{dadosFinanceiros.giroEstoqueDias} dias</strong>
          </p>
        </div>
      </div>

      {/* Seção 2: Curva ABC de Insumos & Composição do CMV */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Curva ABC de Insumos (Maior Impacto Financeiro) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Scale size={18} className="text-[#b86e00]" />
                Curva ABC: Top 5 Insumos de Maior Impacto no CMV
              </h3>
              <p className="text-xs text-slate-500">
                Insumos da Classe A representam mais de 60% do custo total da cozinha.
              </p>
            </div>
            <Link 
              to="/estoque"
              className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1"
            >
              Ver Estoque Completo <ChevronRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-2.5">Insumo</th>
                  <th className="py-2.5">Categoria</th>
                  <th className="py-2.5 text-right">Gasto Mês</th>
                  <th className="py-2.5 text-right">% no CMV</th>
                  <th className="py-2.5 text-center">Fator Correção (FC)</th>
                  <th className="py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {curvaABCInsumos.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-400 text-xs">
                      Nenhum insumo cadastrado no estoque desta unidade ainda.
                    </td>
                  </tr>
                ) : curvaABCInsumos.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 font-bold text-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-extrabold flex items-center justify-center text-[10px]">
                          {idx + 1}
                        </span>
                        {item.nome}
                      </div>
                    </td>
                    <td className="py-3 text-slate-600">{item.categoria}</td>
                    <td className="py-3 text-right font-extrabold text-slate-900">
                      R$ {item.custoMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 text-right font-bold text-purple-700">
                      {item.impactoCmv}
                    </td>
                    <td className="py-3 text-center">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-bold text-slate-700">
                        {item.fcAtual.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      {item.status === 'alerta_fc' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                          FC Subiu +4%
                        </span>
                      )}
                      {item.status === 'alta_preco' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                          Preço Subiu
                        </span>
                      )}
                      {item.status === 'estavel' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Estável
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Composição do CMV por Categoria */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2 mb-1">
              <PieIcon size={18} className="text-purple-600" />
              Composição de Gastos por Categoria
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Distribuição percentual do orçamento de matérias-primas
            </p>

            <div className="space-y-3.5">
              {categoriasCMV.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  Nenhuma movimentação de estoque registrada para compor o CMV por categoria.
                </div>
              ) : categoriasCMV.map((cat, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 truncate max-w-[180px]">{cat.categoria}</span>
                    <span className="font-extrabold text-slate-900">{cat.percent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className={`${cat.cor} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${cat.percent}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 text-right">
                    R$ {cat.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 p-3 rounded-xl bg-purple-50/70 border border-purple-200 text-xs text-purple-950 flex items-start gap-2">
            <Sparkles size={16} className="text-purple-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Insight de Gestão:</strong> {categoriasCMV.length > 0
                ? `A categoria líder (${categoriasCMV[0].categoria}) concentra ${categoriasCMV[0].percent}% do custo de insumos.`
                : 'Cadastre insumos no estoque e lance o faturamento do mês para acompanhar a distribuição real de CMV.'}
            </p>
          </div>
        </div>
      </div>

      {/* Seção 3: Ranking e Desempenho Multi-Unidades */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Award size={18} className="text-amber-500" />
              Comparativo de Desempenho por Unidade (Rede & Franquias)
            </h3>
            <p className="text-xs text-slate-500">
              Benchmark de CMV real, perdas no estoque e nota de conformidade operacional entre lojas.
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1 bg-slate-100 text-slate-700 rounded-xl">
            {rankingUnidades.length} Unidades Conectadas
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rankingUnidades.map((unidade) => (
            <div 
              key={unidade.id} 
              className={`p-4 rounded-2xl border transition-all ${
                unidade.id === unidadeSelecionada 
                  ? 'border-[#ff9d0a] bg-[#ffefd6]/30 shadow-xs ring-2 ring-[#ff9d0a]/20' 
                  : 'border-slate-200/80 bg-slate-50/40 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-extrabold text-xs text-slate-900 truncate">{unidade.nome}</span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                  unidade.nota === 'A+' ? 'bg-emerald-100 text-emerald-800' :
                  unidade.nota === 'A' ? 'bg-blue-100 text-blue-800' :
                  'bg-amber-100 text-amber-800'
                }`}>
                  Nota {unidade.nota}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Faturamento:</span>
                  <span className="font-bold text-slate-800">{unidade.faturamento}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>CMV Real:</span>
                  <span className={`font-black ${
                    unidade.cmv <= 30 ? 'text-emerald-700' :
                    unidade.cmv <= 32 ? 'text-amber-700' : 'text-rose-700'
                  }`}>
                    {unidade.cmv}%
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Perdas no Estoque:</span>
                  <span className="font-bold text-slate-800">{unidade.perdas}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setUnidadeSelecionada(unidade.id)}
                className={`mt-3 w-full py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  unidade.id === unidadeSelecionada
                    ? 'bg-[#b86e00] text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {unidade.id === activeRestaurant?.id ? 'Unidade Selecionada' : 'Selecionar Esta Loja'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Interativo de Lançamento e Atualização de Faturamento & Custos */}
      {mostrarModalFaturamento && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-[#b86e00] flex items-center justify-center font-bold border border-amber-200">
                  <DollarSign size={17} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Gestão Financeira & CMV</span>
                  <h3 className="text-base font-extrabold text-slate-900">Atualizar Faturamento & Custos do Mês</h3>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalFaturamento(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarFaturamento} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Faturamento Real do Mês (R$) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    value={formFaturamento.faturamentoMensal}
                    onChange={(e) => setFormFaturamento({...formFaturamento, faturamentoMensal: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Meta de Faturamento (R$) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    value={formFaturamento.faturamentoMeta}
                    onChange={(e) => setFormFaturamento({...formFaturamento, faturamentoMeta: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custo Total de Insumos (CMV R$) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    value={formFaturamento.custoInsumosTotal}
                    onChange={(e) => setFormFaturamento({...formFaturamento, custoInsumosTotal: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custo de Perdas & Descarte (R$) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    value={formFaturamento.custoPerdasMes}
                    onChange={(e) => setFormFaturamento({...formFaturamento, custoPerdasMes: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Meta de CMV (%) *</label>
                  <input 
                    type="number" 
                    step="0.1"
                    required
                    value={formFaturamento.cmvMetaPercent}
                    onChange={(e) => setFormFaturamento({...formFaturamento, cmvMetaPercent: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Giro de Estoque (Dias) *</label>
                  <input 
                    type="number" 
                    step="0.1"
                    required
                    value={formFaturamento.giroEstoqueDias}
                    onChange={(e) => setFormFaturamento({...formFaturamento, giroEstoqueDias: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              {/* Prévia de Simulação em Tempo Real */}
              {parseFloat(formFaturamento.faturamentoMensal) > 0 && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                  <span className="font-bold text-slate-700 block">Simulação Imediata dos Indicadores:</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <div>
                      CMV Calculado: <strong className="text-slate-900">
                        {((parseFloat(formFaturamento.custoInsumosTotal) / parseFloat(formFaturamento.faturamentoMensal)) * 100).toFixed(1)}%
                      </strong>
                    </div>
                    <div>
                      % Perdas / Faturamento: <strong className="text-amber-800">
                        {((parseFloat(formFaturamento.custoPerdasMes) / parseFloat(formFaturamento.faturamentoMensal)) * 100).toFixed(2)}%
                      </strong>
                    </div>
                    <div>
                      Margem Bruta Estimada: <strong className="text-emerald-800">
                        {(100 - ((parseFloat(formFaturamento.custoInsumosTotal) / parseFloat(formFaturamento.faturamentoMensal)) * 100)).toFixed(1)}%
                      </strong>
                    </div>
                    <div>
                      Atingimento da Meta de Vendas: <strong className="text-blue-800">
                        {((parseFloat(formFaturamento.faturamentoMensal) / parseFloat(formFaturamento.faturamentoMeta)) * 100).toFixed(1)}%
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalFaturamento(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Salvar e Recalcular Painel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EquipeManagementModal
        isOpen={mostrarModalEquipe}
        onClose={() => setMostrarModalEquipe(false)}
        mode="gestor_matriz"
        currentUser={user}
      />
    </div>
  );
}
