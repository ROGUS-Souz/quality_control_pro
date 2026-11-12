import React, { useState } from 'react';
import { 
  LayoutGrid, 
  AlignVerticalJustifyCenter, 
  AlignHorizontalJustifyCenter, 
  Columns, 
  AlignLeft, 
  CheckCircle2, 
  Info 
} from 'lucide-react';

/**
 * Componente oficial de Tabela Nutricional & Lupa Frontal (FOPL)
 * Conforme RDC nº 429/2020 e Instrução Normativa nº 75/2020 da ANVISA.
 * Suporta os modelos regulamentares oficiais:
 * - Vertical Padrão (Anexo X)
 * - Vertical Quebrado (Anexo XI)
 * - Horizontal Oficial (Anexo XII)
 * - Linear / Texto Corrido (Anexo XIII)
 * - Modelo Simplificado (Anexo XIV)
 */
export default function TabelaNutricionalAnvisa({
  nutricao,
  pesoPorcaoGramas = 100,
  medidaCaseira = '1 porção',
  lupaRotulagem = {},
  modeloInicial = 'vertical',
  permitirTrocaModelo = true
}) {
  const [modelo, setModelo] = useState(modeloInicial); // 'vertical' | 'quebrado' | 'horizontal' | 'linear' | 'simplificada'
  const [orientacaoLupa, setOrientacaoLupa] = useState('horizontal'); // 'horizontal' | 'vertical'

  const { por100g = {}, porPorcao = {}, percentualVD = {} } = nutricao || {};

  const temLupa = Boolean(lupaRotulagem.altoAcucar || lupaRotulagem.altoGorduraSaturada || lupaRotulagem.altoSodio);

  // Lista dos nutrientes obrigatórios conforme RDC 429 / IN 75
  const nutrientes = [
    { nome: 'Valor energético (kcal)', chave: 'valorEnergeticoKcal', vdChave: 'valorEnergetico', bold: true, indent: false },
    { nome: 'Carboidratos (g)', chave: 'carboidratos', vdChave: 'carboidratos', bold: true, indent: false },
    { nome: 'Açúcares totais (g)', chave: 'acucaresTotais', vdChave: null, bold: false, indent: true },
    { nome: 'Açúcares adicionados (g)', chave: 'acucaresAdicionados', vdChave: 'acucaresAdicionados', bold: false, indent: true },
    { nome: 'Proteínas (g)', chave: 'proteinas', vdChave: 'proteinas', bold: true, indent: false },
    { nome: 'Gorduras totais (g)', chave: 'gordurasTotais', vdChave: 'gordurasTotais', bold: true, indent: false },
    { nome: 'Gorduras saturadas (g)', chave: 'gordurasSaturadas', vdChave: 'gordurasSaturadas', bold: false, indent: true },
    { nome: 'Gorduras trans (g)', chave: 'gordurasTrans', vdChave: 'gordurasTrans', bold: false, indent: true },
    { nome: 'Fibras alimentares (g)', chave: 'fibras', vdChave: 'fibras', bold: true, indent: false },
    { nome: 'Sódio (mg)', chave: 'sodio', vdChave: 'sodio', bold: true, indent: false }
  ];

  return (
    <div className="space-y-4">
      {/* Barra de Seleção de Modelo Oficial ANVISA */}
      {permitirTrocaModelo && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
            <LayoutGrid size={14} className="text-[#b86e00]" />
            <span>Modelos Oficiais RDC 429 / IN 75:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setModelo('vertical')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                modelo === 'vertical'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <AlignVerticalJustifyCenter size={12} /> Vertical Padrão
            </button>

            <button
              type="button"
              onClick={() => setModelo('quebrado')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                modelo === 'quebrado'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Columns size={12} /> Vertical Quebrado
            </button>

            <button
              type="button"
              onClick={() => setModelo('horizontal')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                modelo === 'horizontal'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <AlignHorizontalJustifyCenter size={12} /> Horizontal
            </button>

            <button
              type="button"
              onClick={() => setModelo('linear')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                modelo === 'linear'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <AlignLeft size={12} /> Linear (Texto)
            </button>

            <button
              type="button"
              onClick={() => setModelo('simplificada')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                modelo === 'simplificada'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Simplificada
            </button>
          </div>
        </div>
      )}

      {/* Alerta de Rotulagem Nutricional Frontal (FOPL) - Lupa Oficial ANVISA (IN 75/2020 Art. 19 & Anexo XVII) */}
      {temLupa ? (
        <div className="p-3.5 bg-white rounded-xl shadow-2xs space-y-2.5 border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-black"></span>
              Rotulagem Nutricional Frontal Obrigatória (IN 75/2020 • Padrão Oficial Preto e Branco)
            </span>

            <div className="flex items-center gap-2 text-[10px]">
              <span className="text-slate-500 font-semibold">Formato da Lupa:</span>
              <button
                type="button"
                onClick={() => setOrientacaoLupa(orientacaoLupa === 'horizontal' ? 'vertical' : 'horizontal')}
                className="font-bold text-[#b86e00] hover:underline cursor-pointer bg-amber-50 px-2 py-0.5 rounded border border-amber-200"
              >
                {orientacaoLupa === 'horizontal' ? 'Horizontal (Alternar p/ Vertical)' : 'Vertical (Alternar p/ Horizontal)'}
              </button>
            </div>
          </div>

          <div className="flex justify-center py-1">
            {/* Símbolo Oficial da Lupa ANVISA (Fundo Estritamente Branco, Contorno Preto 100% K - Sem cores secundárias) */}
            <div 
              className={`bg-white text-black p-2.5 rounded-lg border-2 border-black inline-flex shadow-xs select-none ${
                orientacaoLupa === 'horizontal' 
                  ? 'flex-row items-center gap-3.5' 
                  : 'flex-col items-center gap-2'
              }`}
            >
              {/* Bloco da Lupa com texto ALTO EM */}
              <div 
                className={`flex items-center gap-1.5 font-black text-xs tracking-tight uppercase ${
                  orientacaoLupa === 'horizontal' 
                    ? 'border-r-2 border-black pr-3' 
                    : 'border-b-2 border-black pb-1.5 w-full justify-center'
                }`}
              >
                <svg className="w-5 h-5 shrink-0 text-black stroke-[3]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <line x1="21" y1="21" x2="15.5" y2="15.5" />
                </svg>
                <span className="font-extrabold text-[12px] tracking-tight">ALTO EM</span>
              </div>

              {/* Nutrientes em Destaque conforme Anexo XVII da IN 75/2020 */}
              <div 
                className={`flex ${
                  orientacaoLupa === 'horizontal' 
                    ? 'flex-row items-center gap-1.5' 
                    : 'flex-col items-stretch gap-1 w-full'
                } text-center font-black text-[10px] uppercase`}
              >
                {lupaRotulagem.altoAcucar && (
                  <span className="bg-black text-white px-2 py-1 rounded-[3px] border border-black font-extrabold tracking-wide">
                    AÇÚCAR ADICIONADO
                  </span>
                )}
                {lupaRotulagem.altoGorduraSaturada && (
                  <span className="bg-black text-white px-2 py-1 rounded-[3px] border border-black font-extrabold tracking-wide">
                    GORDURA SATURADA
                  </span>
                )}
                {lupaRotulagem.altoSodio && (
                  <span className="bg-black text-white px-2 py-1 rounded-[3px] border border-black font-extrabold tracking-wide">
                    SÓDIO
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className="text-[10px] text-center text-slate-500">
            * Padrão oficial ANVISA: Impressão estritamente monocromática em preto sobre fundo branco (IN nº 75/2020, Art. 19).
          </p>
        </div>
      ) : (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 size={14} className="text-emerald-600" />
            Sem necessidade de lupa frontal (teores de açúcares adicionados, gorduras saturadas e sódio dentro dos limites regulamentares).
          </span>
          <span className="text-[10px] font-bold uppercase bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded">
            Conforme IN 75/20
          </span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. MODELO VERTICAL PADRÃO (Anexo X) */}
      {/* ========================================================================= */}
      {modelo === 'vertical' && (
        <div className="border-2 border-black rounded-lg overflow-hidden bg-white max-w-md mx-auto shadow-sm">
          <div className="border-b-2 border-black p-2 bg-white text-center">
            <h4 className="text-xs font-black tracking-wider uppercase text-black">INFORMAÇÃO NUTRICIONAL</h4>
            <p className="text-[10px] text-black font-semibold mt-0.5">
              Porções por embalagem: 1 porção • Porção: {pesoPorcaoGramas} g ({medidaCaseira})
            </p>
          </div>

          <table className="w-full text-xs text-black border-collapse">
            <thead>
              <tr className="border-b-2 border-black text-[10px] font-black">
                <th className="py-1 px-2.5 text-left"></th>
                <th className="py-1 px-1.5 text-center">100 g</th>
                <th className="py-1 px-1.5 text-center">{pesoPorcaoGramas} g</th>
                <th className="py-1 px-1.5 text-center">%VD*</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/30 text-[11px]">
              {nutrientes.map((nut, idx) => (
                <tr key={idx} className={nut.indent ? 'text-[10px]' : ''}>
                  <td className={`py-1 px-2.5 ${nut.indent ? 'pl-6 text-black/80' : nut.bold ? 'font-bold' : 'font-semibold'}`}>
                    {nut.nome}
                  </td>
                  <td className="py-1 px-1.5 text-center">{por100g[nut.chave] ?? 0}</td>
                  <td className={`py-1 px-1.5 text-center ${nut.bold ? 'font-bold' : ''}`}>
                    {porPorcao[nut.chave] ?? 0}
                  </td>
                  <td className={`py-1 px-1.5 text-center ${nut.bold ? 'font-bold' : ''}`}>
                    {nut.vdChave ? `${percentualVD[nut.vdChave] ?? 0}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t-2 border-black p-1.5 bg-white text-[9px] text-black leading-tight">
            *Percentual de valores diários fornecidos pela porção com base em uma dieta de 2.000 kcal (8.400 kJ). Seus valores diários podem ser maiores ou menores dependendo de suas necessidades energéticas.
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MODELO VERTICAL QUEBRADO (Anexo XI - 2 Colunas lado a lado) */}
      {/* ========================================================================= */}
      {modelo === 'quebrado' && (
        <div className="border-2 border-black rounded-lg overflow-hidden bg-white max-w-2xl mx-auto shadow-sm">
          <div className="border-b-2 border-black p-2 bg-white text-center">
            <h4 className="text-xs font-black tracking-wider uppercase text-black">INFORMAÇÃO NUTRICIONAL</h4>
            <p className="text-[10px] text-black font-semibold mt-0.5">
              Porções por embalagem: 1 porção • Porção: {pesoPorcaoGramas} g ({medidaCaseira})
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x-2 divide-black">
            {/* Bloco 1: Primeiros 5 nutrientes */}
            <table className="w-full text-xs text-black border-collapse">
              <thead>
                <tr className="border-b-2 border-black text-[10px] font-black">
                  <th className="py-1 px-2 text-left"></th>
                  <th className="py-1 px-1 text-center">100g</th>
                  <th className="py-1 px-1 text-center">Porção</th>
                  <th className="py-1 px-1 text-center">%VD*</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/30 text-[10px]">
                {nutrientes.slice(0, 5).map((nut, idx) => (
                  <tr key={idx}>
                    <td className={`py-1 px-2 ${nut.indent ? 'pl-4 text-black/80' : nut.bold ? 'font-bold' : 'font-semibold'}`}>
                      {nut.nome}
                    </td>
                    <td className="py-1 px-1 text-center">{por100g[nut.chave] ?? 0}</td>
                    <td className="py-1 px-1 text-center font-bold">{porPorcao[nut.chave] ?? 0}</td>
                    <td className="py-1 px-1 text-center font-bold">
                      {nut.vdChave ? `${percentualVD[nut.vdChave] ?? 0}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bloco 2: Últimos 5 nutrientes */}
            <table className="w-full text-xs text-black border-collapse">
              <thead>
                <tr className="border-b-2 border-black text-[10px] font-black">
                  <th className="py-1 px-2 text-left"></th>
                  <th className="py-1 px-1 text-center">100g</th>
                  <th className="py-1 px-1 text-center">Porção</th>
                  <th className="py-1 px-1 text-center">%VD*</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/30 text-[10px]">
                {nutrientes.slice(5).map((nut, idx) => (
                  <tr key={idx}>
                    <td className={`py-1 px-2 ${nut.indent ? 'pl-4 text-black/80' : nut.bold ? 'font-bold' : 'font-semibold'}`}>
                      {nut.nome}
                    </td>
                    <td className="py-1 px-1 text-center">{por100g[nut.chave] ?? 0}</td>
                    <td className="py-1 px-1 text-center font-bold">{porPorcao[nut.chave] ?? 0}</td>
                    <td className="py-1 px-1 text-center font-bold">
                      {nut.vdChave ? `${percentualVD[nut.vdChave] ?? 0}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t-2 border-black p-1.5 bg-white text-[9px] text-black leading-tight text-center">
            *Percentual de valores diários fornecidos pela porção (IN 75/2020 Anexo XI - Modelo Vertical Quebrado).
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. MODELO HORIZONTAL OFICIAL (Anexo XII) */}
      {/* ========================================================================= */}
      {modelo === 'horizontal' && (
        <div className="border-2 border-black rounded-lg overflow-hidden bg-white p-3 shadow-sm space-y-2 max-w-4xl mx-auto">
          <div className="border-b-2 border-black pb-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h4 className="text-xs font-black tracking-wider uppercase text-black">INFORMAÇÃO NUTRICIONAL</h4>
            <span className="text-[10px] text-black font-semibold">
              Porção: {pesoPorcaoGramas} g ({medidaCaseira}) • 1 porção por embalagem
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] text-black">
            {nutrientes.map((nut, idx) => (
              <div key={idx} className="p-1.5 border border-black/40 rounded bg-white">
                <span className="font-bold block text-[10px] truncate">{nut.nome}</span>
                <span className="text-[10px] text-black/70">100g: {por100g[nut.chave] ?? 0}</span>
                <span className="block text-[10px] font-black">
                  Porção: {porPorcao[nut.chave] ?? 0} {nut.vdChave ? `(${percentualVD[nut.vdChave]}% VD)` : ''}
                </span>
              </div>
            ))}
          </div>

          <div className="text-[9px] text-black border-t border-black/30 pt-1">
            *Percentual de valores diários fornecidos pela porção com base em dieta de 2.000 kcal (8.400 kJ).
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODELO LINEAR CONTÍNUO (Anexo XIII - Embalagens com área <= 100 cm²) */}
      {/* ========================================================================= */}
      {modelo === 'linear' && (
        <div className="border-2 border-black rounded-lg overflow-hidden bg-white p-3.5 shadow-sm max-w-2xl mx-auto space-y-2">
          <div className="flex items-center justify-between border-b border-black pb-1">
            <h4 className="text-[11px] font-black tracking-wider uppercase text-black">
              INFORMAÇÃO NUTRICIONAL (MODELO LINEAR - ANEXO XIII IN 75/20)
            </h4>
            <span className="text-[9px] font-bold text-slate-500 uppercase">Texto Corrido</span>
          </div>

          <p className="text-[11px] text-black font-medium leading-relaxed select-text">
            <strong>INFORMAÇÃO NUTRICIONAL:</strong> Porção de {pesoPorcaoGramas} g ({medidaCaseira}). 
            Por 100 g (por porção de {pesoPorcaoGramas} g, %VD*): 
            Valor energético {por100g.valorEnergeticoKcal ?? 0} kcal ({porPorcao.valorEnergeticoKcal ?? 0} kcal, {percentualVD.valorEnergetico ?? 0}%), 
            Carboidratos {por100g.carboidratos ?? 0} g ({porPorcao.carboidratos ?? 0} g, {percentualVD.carboidratos ?? 0}%), 
            dos quais Açúcares totais {por100g.acucaresTotais ?? 0} g ({porPorcao.acucaresTotais ?? 0} g), 
            Açúcares adicionados {por100g.acucaresAdicionados ?? 0} g ({porPorcao.acucaresAdicionados ?? 0} g, {percentualVD.acucaresAdicionados ?? 0}%), 
            Proteínas {por100g.proteinas ?? 0} g ({porPorcao.proteinas ?? 0} g, {percentualVD.proteinas ?? 0}%), 
            Gorduras totais {por100g.gordurasTotais ?? 0} g ({porPorcao.gordurasTotais ?? 0} g, {percentualVD.gordurasTotais ?? 0}%), 
            das quais Gorduras saturadas {por100g.gordurasSaturadas ?? 0} g ({porPorcao.gordurasSaturadas ?? 0} g, {percentualVD.gordurasSaturadas ?? 0}%), 
            Gorduras trans {por100g.gordurasTrans ?? 0} g ({porPorcao.gordurasTrans ?? 0} g, {percentualVD.gordurasTrans ?? 0}%), 
            Fibras alimentares {por100g.fibras ?? 0} g ({porPorcao.fibras ?? 0} g, {percentualVD.fibras ?? 0}%), 
            Sódio {por100g.sodio ?? 0} mg ({porPorcao.sodio ?? 0} mg, {percentualVD.sodio ?? 0}%). 
            *Percentual de valores diários fornecidos pela porção.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODELO SIMPLIFICADO (Anexo XIV) */}
      {/* ========================================================================= */}
      {modelo === 'simplificada' && (
        <div className="border-2 border-black rounded-lg overflow-hidden bg-white max-w-md mx-auto shadow-sm">
          <div className="border-b-2 border-black p-2 bg-white text-center">
            <h4 className="text-xs font-black tracking-wider uppercase text-black">INFORMAÇÃO NUTRICIONAL SIMPLIFICADA</h4>
            <p className="text-[10px] text-black font-semibold mt-0.5">
              Porção: {pesoPorcaoGramas} g ({medidaCaseira}) • 1 porção por embalagem
            </p>
          </div>

          <table className="w-full text-xs text-black border-collapse">
            <thead>
              <tr className="border-b-2 border-black text-[10px] font-black">
                <th className="py-1 px-2.5 text-left"></th>
                <th className="py-1 px-1.5 text-center">100 g</th>
                <th className="py-1 px-1.5 text-center">{pesoPorcaoGramas} g</th>
                <th className="py-1 px-1.5 text-center">%VD*</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/30 text-[11px]">
              <tr>
                <td className="py-1 px-2.5 font-bold">Valor energético (kcal)</td>
                <td className="py-1 px-1.5 text-center">{por100g.valorEnergeticoKcal ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-bold">{porPorcao.valorEnergeticoKcal ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-bold">{percentualVD.valorEnergetico ?? 0}</td>
              </tr>
              <tr>
                <td className="py-1 px-2.5 font-semibold">Carboidratos (g)</td>
                <td className="py-1 px-1.5 text-center">{por100g.carboidratos ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-semibold">{porPorcao.carboidratos ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-semibold">{percentualVD.carboidratos ?? 0}</td>
              </tr>
              <tr>
                <td className="py-1 px-2.5 font-semibold">Proteínas (g)</td>
                <td className="py-1 px-1.5 text-center">{por100g.proteinas ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-semibold">{porPorcao.proteinas ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-semibold">{percentualVD.proteinas ?? 0}</td>
              </tr>
              <tr>
                <td className="py-1 px-2.5 font-semibold">Gorduras totais (g)</td>
                <td className="py-1 px-1.5 text-center">{por100g.gordurasTotais ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-semibold">{porPorcao.gordurasTotais ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-semibold">{percentualVD.gordurasTotais ?? 0}</td>
              </tr>
              <tr>
                <td className="py-1 px-2.5 font-semibold">Sódio (mg)</td>
                <td className="py-1 px-1.5 text-center">{por100g.sodio ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-bold">{porPorcao.sodio ?? 0}</td>
                <td className="py-1 px-1.5 text-center font-bold">{percentualVD.sodio ?? 0}</td>
              </tr>
            </tbody>
          </table>

          <div className="border-t border-black p-2 bg-white text-[9px] text-black leading-tight space-y-1">
            <p>Não contém quantidades significativas de açúcares totais, açúcares adicionados, gorduras saturadas, gorduras trans e fibras alimentares.</p>
            <p className="font-semibold">*Percentual de valores diários fornecidos pela porção.</p>
          </div>
        </div>
      )}
    </div>
  );
}
