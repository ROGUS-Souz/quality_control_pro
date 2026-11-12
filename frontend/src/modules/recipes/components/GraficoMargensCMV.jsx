import React, { useState, useMemo } from 'react';
import { PieChart, DollarSign, TrendingUp, HelpCircle, Calculator, Sliders } from 'lucide-react';

/**
 * Gráfico Interativo de Margens, CMV e Formação de Preço (Break-even)
 * Inspirado no módulo de precificação avançada do Tabela & Ficha
 */
export default function GraficoMargensCMV({
  custoInsumosTotal = 15.0,
  precoVendaAtual = 45.0,
  rendimentoKg = 0.35,
  rendimentoPorcoes = 1
}) {
  // Parâmetros de Custos Operacionais Configuráveis (com valores de mercado gastronômico)
  const [margemLucroAlvo, setMargemLucroAlvo] = useState(25); // 25% de lucro líquido
  const [despesasFixas, setDespesasFixas] = useState(15); // 15% (Aluguel, folha, luz, gás)
  const [despesasVariaveis, setDespesasVariaveis] = useState(12); // 12% (Impostos Simples/Lucro Presumido + Taxas de Cartão/iFood)

  // Cálculos Financeiros
  const analise = useMemo(() => {
    const custoInsumos = Math.max(0.01, parseFloat(custoInsumosTotal) || 0);
    const pv = Math.max(custoInsumos, parseFloat(precoVendaAtual) || (custoInsumos * 3));

    // Percentual real do CMV com base no preço praticado
    const cmvPercentual = Math.min(95, Math.max(5, (custoInsumos / pv) * 100));

    // Restante percentual distribuído
    const somaOperacional = despesasFixas + despesasVariaveis;
    const lucroLiquidoRealPercentual = Math.max(0, 100 - cmvPercentual - somaOperacional);

    // Preço de Equilíbrio (Break-even): Preço onde Lucro = 0 (cobre insumos + fixas + variáveis)
    // PV_eq = Custo_Insumo / (1 - (Fixas% + Variaveis%)/100)
    const divisorEquilibrio = Math.max(0.05, 1 - (somaOperacional / 100));
    const precoEquilibrio = custoInsumos / divisorEquilibrio;

    // Preço Sugerido com a Margem Alvo Desejada:
    // PV_sug = Custo_Insumo / (1 - (Fixas% + Variaveis% + LucroAlvo%)/100)
    const divisorAlvo = Math.max(0.05, 1 - ((somaOperacional + margemLucroAlvo) / 100));
    const precoSugerido = custoInsumos / divisorAlvo;

    const markupPraticado = pv / custoInsumos;
    const markupSugerido = precoSugerido / custoInsumos;

    const rendKg = Math.max(0.01, parseFloat(rendimentoKg) || 0.35);
    const custoKg = custoInsumos / rendKg;
    const precoVendaKg = pv / rendKg;

    return {
      cmvPercentual,
      despesasFixas,
      despesasVariaveis,
      lucroLiquidoRealPercentual,
      precoEquilibrio,
      precoSugerido,
      markupPraticado,
      markupSugerido,
      custoKg,
      precoVendaKg,
      pv,
      custoInsumos
    };
  }, [custoInsumosTotal, precoVendaAtual, despesasFixas, despesasVariaveis, margemLucroAlvo, rendimentoKg]);

  // Ângulos do Gráfico Donut SVG
  // Circunferência de raio 40: 2 * PI * 40 = 251.327
  const C = 251.327;
  const strokeCmv = (analise.cmvPercentual / 100) * C;
  const strokeVar = (analise.despesasVariaveis / 100) * C;
  const strokeFix = (analise.despesasFixas / 100) * C;
  const strokeLucro = (analise.lucroLiquidoRealPercentual / 100) * C;

  const offsetCmv = 0;
  const offsetVar = -strokeCmv;
  const offsetFix = -(strokeCmv + strokeVar);
  const offsetLucro = -(strokeCmv + strokeVar + strokeFix);

  return (
    <div className="space-y-4">
      {/* Topo: Painel de Indicadores & Gráfico Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-[#faf8f5] p-5 rounded-2xl border border-slate-200">
        {/* Lado Esquerdo: Barras de Percentual de Margens */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#b86e00]">
                Demonstrativo de Formação de Preço
              </span>
              <h4 className="text-sm font-extrabold text-slate-900">
                Composição do Preço de Venda (R$ {analise.pv.toFixed(2)})
              </h4>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-[#b86e00]">
              Markup: {analise.markupPraticado.toFixed(2)}x
            </span>
          </div>

          {/* 1. Ingredientes / CMV */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-rose-700 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                Insumos & Ingredientes (CMV Real):
              </span>
              <span className="text-slate-900 font-extrabold">{analise.cmvPercentual.toFixed(1)}% (R$ {analise.custoInsumos.toFixed(2)})</span>
            </div>
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-rose-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, analise.cmvPercentual)}%` }}
              ></div>
            </div>
          </div>

          {/* 2. Despesas Variáveis */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-blue-700 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                Despesas Variáveis (Impostos, Cartões, iFood):
              </span>
              <span className="text-slate-900">{analise.despesasVariaveis}% (R$ {((analise.pv * analise.despesasVariaveis) / 100).toFixed(2)})</span>
            </div>
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-blue-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${analise.despesasVariaveis}%` }}
              ></div>
            </div>
          </div>

          {/* 3. Despesas Fixas */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-amber-700 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                Despesas Fixas (Aluguel, Folha, Luz, Gás):
              </span>
              <span className="text-slate-900">{analise.despesasFixas}% (R$ {((analise.pv * analise.despesasFixas) / 100).toFixed(2)})</span>
            </div>
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-amber-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${analise.despesasFixas}%` }}
              ></div>
            </div>
          </div>

          {/* 4. Lucro Líquido Real */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-emerald-700 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                Margem de Lucro Líquida (Margem Real):
              </span>
              <span className="text-emerald-800 font-black">{analise.lucroLiquidoRealPercentual.toFixed(1)}% (R$ {((analise.pv * analise.lucroLiquidoRealPercentual) / 100).toFixed(2)})</span>
            </div>
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(0, analise.lucroLiquidoRealPercentual)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Lado Direito: Gráfico Donut Circular SVG */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {/* Círculo de Fundo */}
              <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f1f5f9" strokeWidth="14" />
              {/* Fatias do Donut */}
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#f43f5e" // CMV (Rose)
                strokeWidth="14"
                strokeDasharray={`${strokeCmv} ${C}`}
                strokeDashoffset={offsetCmv}
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#3b82f6" // Variáveis (Blue)
                strokeWidth="14"
                strokeDasharray={`${strokeVar} ${C}`}
                strokeDashoffset={offsetVar}
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#f59e0b" // Fixas (Amber)
                strokeWidth="14"
                strokeDasharray={`${strokeFix} ${C}`}
                strokeDashoffset={offsetFix}
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#10b981" // Lucro Real (Emerald)
                strokeWidth="14"
                strokeDasharray={`${strokeLucro} ${C}`}
                strokeDashoffset={offsetLucro}
              />
            </svg>

            {/* Centro do Donut */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Lucro Líquido</span>
              <span className="text-xl font-black text-emerald-700">
                {analise.lucroLiquidoRealPercentual.toFixed(0)}%
              </span>
              <span className="text-[9px] text-slate-500 font-semibold">
                R$ {((analise.pv * analise.lucroLiquidoRealPercentual) / 100).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 text-[10px] font-bold mt-2">
            <span className="text-rose-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span> CMV {analise.cmvPercentual.toFixed(0)}%
            </span>
            <span className="text-blue-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span> Var {analise.despesasVariaveis}%
            </span>
            <span className="text-amber-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> Fix {analise.despesasFixas}%
            </span>
            <span className="text-emerald-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Lucro {analise.lucroLiquidoRealPercentual.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Tabela de Preço de Equilíbrio & Sugestões Comerciais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Preço de Equilíbrio */}
        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
            Preço de Equilíbrio Estimado (Break-Even)
          </span>
          <span className="text-lg font-black text-slate-800">
            R$ {analise.precoEquilibrio.toFixed(2)}
          </span>
          <p className="text-[11px] text-slate-500 leading-tight">
            Preço mínimo sem margem de lucro; cobre rigorosamente o custo dos insumos e despesas operacionais cadastradas.
          </p>
        </div>

        {/* Preço Sugerido com Lucro Alvo */}
        <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
            Preço de Venda Sugerido ({margemLucroAlvo}% Lucro)
          </span>
          <span className="text-lg font-black text-emerald-700">
            R$ {analise.precoSugerido.toFixed(2)}
          </span>
          <p className="text-[11px] text-emerald-800 leading-tight">
            Markup sugerido de <strong>{analise.markupSugerido.toFixed(2)}x</strong> para atingir a meta líquida estipulada.
          </p>
        </div>

        {/* Custo & Venda por Kg */}
        <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#b86e00] block">
            Métricas por Quilograma Produzido
          </span>
          <div className="flex items-center justify-between text-xs pt-1 font-bold">
            <span className="text-slate-500">Custo Insumos/Kg:</span>
            <span className="text-slate-900 font-extrabold">R$ {analise.custoKg.toFixed(2)}/kg</span>
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-500">Preço Venda/Kg:</span>
            <span className="text-[#b86e00] font-black">R$ {analise.precoVendaKg.toFixed(2)}/kg</span>
          </div>
        </div>
      </div>
    </div>
  );
}
