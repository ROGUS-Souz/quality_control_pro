import React, { useState } from 'react';

/**
 * Componente Oficial da Lupa Frontal ANVISA (FOPL)
 * Conforme RDC nº 429/2020 e Instrução Normativa (IN) nº 75/2020 - Anexo XVII
 * 
 * Regras Estritas da Anvisa:
 * - Estritamente Preto e Branco (100% K sobre fundo branco).
 * - Símbolo da lupa em vetor com texto "ALTO EM" em caixa alta sobre fundo branco.
 * - Nutrientes em retângulos pretos sólidos com texto branco em negativo.
 * - Suporta formatações: Linear Horizontal, Empilhado Vertical, Grid 2x2 e Degrau (L-Shape).
 */

export function IconeLupaAnvisa({ className = "w-5 h-5" }) {
  return (
    <svg 
      className={`${className} shrink-0 text-black`} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5"
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      {/* Lente da Lupa */}
      <circle cx="13.5" cy="9" r="5.5" stroke="currentColor" fill="white" strokeWidth="2.5" />
      {/* Haste inclinada a 45 graus sólida com ponta arredondada */}
      <path d="M9.5 13 L4.2 18.3 C3.6 18.9 3.6 19.9 4.2 20.5 C4.8 21.1 5.8 21.1 6.4 20.5 L11.7 15.2 Z" fill="black" stroke="none" />
    </svg>
  );
}

export default function LupaAnvisaOficial({
  altoAcucar = false,
  altoGorduraSaturada = false,
  altoSodio = false,
  formato = 'auto', // 'auto' | 'horizontal' | 'vertical' | 'grid' | 'degrau'
  permitirAlternar = true,
  className = ''
}) {
  // Lista dos nutrientes ativados
  const nutrientesAtivos = [];
  if (altoAcucar) {
    nutrientesAtivos.push({
      id: 'acucar',
      linha1: 'AÇÚCAR',
      linha2: 'ADICIONADO'
    });
  }
  if (altoGorduraSaturada) {
    nutrientesAtivos.push({
      id: 'gordura',
      linha1: 'GORDURA',
      linha2: 'SATURADA'
    });
  }
  if (altoSodio) {
    nutrientesAtivos.push({
      id: 'sodio',
      linha1: 'SÓDIO',
      linha2: null
    });
  }

  const totalNutrientes = nutrientesAtivos.length;

  // Estado interno para alternar entre formatos caso permitido
  const [formatoAtivo, setFormatoAtivo] = useState(() => {
    if (formato !== 'auto') return formato;
    if (totalNutrientes === 3) return 'grid'; // Grid 2x2 é o padrão ouro para 3 nutrientes
    if (totalNutrientes === 2) return 'horizontal';
    return 'horizontal';
  });

  if (totalNutrientes === 0) {
    return null;
  }

  // Alterna cíclico entre formatos disponíveis para aquela quantidade de nutrientes
  const alternarFormato = () => {
    if (totalNutrientes === 1) {
      setFormatoAtivo(prev => prev === 'horizontal' ? 'vertical' : 'horizontal');
    } else if (totalNutrientes === 2) {
      setFormatoAtivo(prev => {
        if (prev === 'horizontal') return 'vertical';
        if (prev === 'vertical') return 'degrau';
        return 'horizontal';
      });
    } else if (totalNutrientes === 3) {
      setFormatoAtivo(prev => {
        if (prev === 'grid') return 'horizontal';
        if (prev === 'horizontal') return 'vertical';
        return 'grid';
      });
    }
  };

  // Bloco Branco: Ícone da Lupa + Texto "ALTO EM"
  const renderBlocoLupa = (estiloExtra = '') => (
    <div 
      className={`bg-white border-2 border-black rounded-[6px] px-2 py-1.5 flex items-center justify-center gap-1.5 shrink-0 ${estiloExtra}`}
    >
      <IconeLupaAnvisa className="w-5 h-5" />
      <span className="font-black text-[13px] tracking-tight text-black uppercase leading-none font-sans">
        ALTO EM
      </span>
    </div>
  );

  // Bloco Preto Sólido: Nutriente em Branco Negativo
  const renderBlocoNutriente = (nutriente, estiloExtra = '') => (
    <div 
      key={nutriente.id}
      className={`bg-black text-white rounded-[6px] border border-black px-2.5 py-1.5 flex flex-col items-center justify-center text-center font-black leading-tight shrink-0 select-none ${estiloExtra}`}
    >
      <span className="text-[11px] uppercase tracking-wide font-sans block">
        {nutriente.linha1}
      </span>
      {nutriente.linha2 && (
        <span className="text-[11px] uppercase tracking-wide font-sans block">
          {nutriente.linha2}
        </span>
      )}
    </div>
  );

  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      {/* Moldura Contínua Oficial ANVISA (Anexo XVII IN 75/2020) */}
      <div 
        className="bg-white border-2 border-black rounded-[10px] p-1.5 inline-flex shadow-2xs select-none"
        title="Padrão Oficial de Rotulagem Nutricional Frontal ANVISA (IN nº 75/2020)"
      >
        {/* ============================================================== */}
        {/* CASO 1: APENAS 1 NUTRIENTE */}
        {/* ============================================================== */}
        {totalNutrientes === 1 && (
          formatoAtivo === 'horizontal' ? (
            <div className="flex items-center gap-1.5">
              {renderBlocoLupa()}
              {renderBlocoNutriente(nutrientesAtivos[0], 'min-w-[95px]')}
            </div>
          ) : (
            <div className="flex flex-col items-stretch gap-1.5 min-w-[130px]">
              {renderBlocoLupa('w-full')}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-full')}
            </div>
          )
        )}

        {/* ============================================================== */}
        {/* CASO 2: 2 NUTRIENTES */}
        {/* ============================================================== */}
        {totalNutrientes === 2 && (
          formatoAtivo === 'horizontal' ? (
            <div className="flex items-center gap-1.5">
              {renderBlocoLupa()}
              {renderBlocoNutriente(nutrientesAtivos[0], 'min-w-[95px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'min-w-[85px]')}
            </div>
          ) : formatoAtivo === 'vertical' ? (
            <div className="flex flex-col items-stretch gap-1.5 min-w-[140px]">
              {renderBlocoLupa('w-full')}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-full')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'w-full')}
            </div>
          ) : (
            /* Formato em Degrau / L-Shape (Anexo XVII) */
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                {renderBlocoLupa()}
                {renderBlocoNutriente(nutrientesAtivos[0], 'min-w-[95px]')}
              </div>
              <div className="flex justify-end">
                {renderBlocoNutriente(nutrientesAtivos[1], 'min-w-[95px] w-full')}
              </div>
            </div>
          )
        )}

        {/* ============================================================== */}
        {/* CASO 3: 3 NUTRIENTES (AÇÚCAR + GORDURA + SÓDIO) */}
        {/* ============================================================== */}
        {totalNutrientes === 3 && (
          formatoAtivo === 'grid' ? (
            /* Gabarito Grid 2x2 Oficial ANVISA */
            <div className="grid grid-cols-2 gap-1.5 min-w-[260px]">
              {renderBlocoLupa('h-full')}
              {renderBlocoNutriente(nutrientesAtivos[0], 'h-full')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'h-full')}
              {renderBlocoNutriente(nutrientesAtivos[2], 'h-full')}
            </div>
          ) : formatoAtivo === 'horizontal' ? (
            /* Linear Horizontal */
            <div className="flex items-center gap-1.5">
              {renderBlocoLupa()}
              {renderBlocoNutriente(nutrientesAtivos[0], 'min-w-[95px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'min-w-[95px]')}
              {renderBlocoNutriente(nutrientesAtivos[2], 'min-w-[80px]')}
            </div>
          ) : (
            /* Empilhado Vertical */
            <div className="flex flex-col items-stretch gap-1.5 min-w-[145px]">
              {renderBlocoLupa('w-full')}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-full')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'w-full')}
              {renderBlocoNutriente(nutrientesAtivos[2], 'w-full')}
            </div>
          )
        )}
      </div>

      {/* Botão de Alternância de Formato para Adaptação à Embalagem */}
      {permitirAlternar && (
        <button
          type="button"
          onClick={alternarFormato}
          className="text-[9px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded border border-slate-300 cursor-pointer transition-colors"
        >
          Formato: <strong className="uppercase text-black">{formatoAtivo}</strong> (Clique p/ mudar)
        </button>
      )}
    </div>
  );
}
