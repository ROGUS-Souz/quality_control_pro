import React, { useState } from 'react';

/**
 * Componente Oficial da Lupa Frontal ANVISA (FOPL)
 * Conforme RDC nº 429/2020 e Instrução Normativa (IN) nº 75/2020 - Anexo XVII
 * 
 * Padrão Geométrico Oficial:
 * - A Lupa fica posicionada no canto superior esquerdo da moldura.
 * - O contorno do bloco "ALTO EM" abraça a parte interna da lente e do cabo,
 *   fazendo com que a lupa forme o canto superior esquerdo externo.
 * - Tipografia estrita: Arial Narrow Bold (900), 100% K sobre fundo branco.
 * - Nutrientes em blocos pretos sólidos com texto branco em negativo.
 * - Suporta formatações: Linear Horizontal, Empilhado Vertical, Grid 2x2 e Degrau (L-Shape).
 */

export function IconeLupaAnvisa({ className = "w-5 h-5" }) {
  return (
    <svg 
      className={`${className} shrink-0 text-black`} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.2"
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      {/* Lente da Lupa */}
      <circle cx="14" cy="9.5" r="5.5" stroke="currentColor" fill="white" strokeWidth="2.2" />
      {/* Haste inclinada a 45 graus sólida com ponta arredondada */}
      <line x1="10" y1="13.5" x2="4" y2="19.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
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
  // Lista dos nutrientes ativados na ordem oficial ANVISA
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
    if (totalNutrientes === 3) return 'grid'; // Grid 2x2 é o padrão ouro oficial ANVISA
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

  // Bloco Branco Oficial ALTO EM:
  // Lupa no canto superior esquerdo com o contorno abraçando a parte interna da lente e do cabo
  const renderBlocoLupa = (estiloExtra = '', largura = 126) => (
    <svg 
      className={`shrink-0 select-none block ${estiloExtra}`}
      width={largura} 
      height="42" 
      viewBox={`0 0 ${largura} 42`} 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Moldura do campo ALTO EM:
          Abraça a lente pela parte interna, desce acompanhando a haste e fecha na base */}
      <path 
        d={`M ${largura - 6} 3 
           H 23.5 
           C 27.5 3, 29.5 8.5, 29.5 14.5
           C 29.5 20, 26.5 25, 21.5 29
           L 9.5 39
           H ${largura - 6}
           A 4 4 0 0 0 ${largura - 2} 35
           V 7
           A 4 4 0 0 0 ${largura - 6} 3
           Z`} 
        stroke="black" 
        strokeWidth="2" 
        fill="white" 
      />
      
      {/* Haste sólida da Lupa no canto superior esquerdo (inclinada a 45° com ponta arredondada) */}
      <line x1="10.5" y1="19.5" x2="4.5" y2="30.5" stroke="black" strokeWidth="4.2" strokeLinecap="round" />
      
      {/* Lente da Lupa no canto superior esquerdo (aro preto, miolo branco) */}
      <circle cx="15" cy="14" r="8" stroke="black" strokeWidth="2.2" fill="white" />
      
      {/* Texto Oficial ALTO EM (Arial Narrow Bold) */}
      <text 
        x={36 + Math.max(0, (largura - 126) / 2)} 
        y="26" 
        fill="black" 
        fontFamily="'Arial Narrow', Arial, -apple-system, sans-serif" 
        fontWeight="900" 
        fontSize="14.5" 
        letterSpacing="-0.3"
      >
        ALTO EM
      </text>
    </svg>
  );

  // Bloco Preto Sólido: Nutriente em Branco Negativo
  const renderBlocoNutriente = (nutriente, estiloExtra = '') => (
    <div 
      key={nutriente.id}
      className={`bg-black text-white rounded-[5px] border border-black px-2.5 h-[42px] flex flex-col items-center justify-center text-center font-black leading-tight shrink-0 select-none ${estiloExtra}`}
      style={{ fontFamily: "'Arial Narrow', Arial, -apple-system, sans-serif" }}
    >
      {nutriente.linha2 ? (
        <>
          <span className="text-[11.5px] uppercase tracking-wide block leading-[1.15]">
            {nutriente.linha1}
          </span>
          <span className="text-[11.5px] uppercase tracking-wide block leading-[1.15]">
            {nutriente.linha2}
          </span>
        </>
      ) : (
        <span className="text-[14px] uppercase tracking-wider block">
          {nutriente.linha1}
        </span>
      )}
    </div>
  );

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
      {/* Moldura Contínua Oficial ANVISA (Anexo XVII IN 75/2020) */}
      <div 
        className="bg-white border-2 border-black rounded-[9px] p-[3px] inline-flex shadow-2xs select-none"
        title="Padrão Oficial de Rotulagem Nutricional Frontal ANVISA (IN nº 75/2020)"
      >
        {/* ============================================================== */}
        {/* CASO 1: APENAS 1 NUTRIENTE */}
        {/* ============================================================== */}
        {totalNutrientes === 1 && (
          formatoAtivo === 'horizontal' ? (
            <div className="flex items-center gap-[3px]">
              {renderBlocoLupa('', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], nutrientesAtivos[0].linha2 ? 'min-w-[110px]' : 'min-w-[95px]')}
            </div>
          ) : (
            <div className="flex flex-col items-stretch gap-[3px] w-[126px]">
              {renderBlocoLupa('', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-[126px]')}
            </div>
          )
        )}

        {/* ============================================================== */}
        {/* CASO 2: 2 NUTRIENTES */}
        {/* ============================================================== */}
        {totalNutrientes === 2 && (
          formatoAtivo === 'horizontal' ? (
            <div className="flex items-center gap-[3px]">
              {renderBlocoLupa('', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], nutrientesAtivos[0].linha2 ? 'min-w-[110px]' : 'min-w-[95px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], nutrientesAtivos[1].linha2 ? 'min-w-[110px]' : 'min-w-[95px]')}
            </div>
          ) : formatoAtivo === 'vertical' ? (
            <div className="flex flex-col items-stretch gap-[3px] w-[126px]">
              {renderBlocoLupa('', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-[126px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'w-[126px]')}
            </div>
          ) : (
            /* Formato em Degrau / L-Shape (Anexo XVII) */
            <div className="flex flex-col gap-[3px]">
              <div className="flex items-center gap-[3px]">
                {renderBlocoLupa('', 126)}
                {renderBlocoNutriente(nutrientesAtivos[0], 'w-[126px]')}
              </div>
              <div className="flex justify-end">
                {renderBlocoNutriente(nutrientesAtivos[1], 'w-[126px]')}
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
            <div className="grid grid-cols-2 gap-[3px] w-[255px]">
              {renderBlocoLupa('w-full', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-[126px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'w-[126px]')}
              {renderBlocoNutriente(nutrientesAtivos[2], 'w-[126px]')}
            </div>
          ) : formatoAtivo === 'horizontal' ? (
            /* Linear Horizontal */
            <div className="flex items-center gap-[3px]">
              {renderBlocoLupa('', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], 'min-w-[110px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'min-w-[110px]')}
              {renderBlocoNutriente(nutrientesAtivos[2], 'min-w-[95px]')}
            </div>
          ) : (
            /* Empilhado Vertical */
            <div className="flex flex-col items-stretch gap-[3px] w-[126px]">
              {renderBlocoLupa('', 126)}
              {renderBlocoNutriente(nutrientesAtivos[0], 'w-[126px]')}
              {renderBlocoNutriente(nutrientesAtivos[1], 'w-[126px]')}
              {renderBlocoNutriente(nutrientesAtivos[2], 'w-[126px]')}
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
