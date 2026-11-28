import React, { useRef, useState } from 'react';
import { X, Printer, Barcode, ShieldAlert, Sparkles, Building2, SlidersHorizontal, Info, Check } from 'lucide-react';
import TabelaNutricionalAnvisa from './TabelaNutricionalAnvisa';
import LupaAnvisaOficial from './LupaAnvisaOficial';
import { useAuth } from '../../../context/AuthContext';

/**
 * Modal de Emissão & Impressão de Etiqueta Adesiva de Validade & Rótulo RDC 429/727
 * Com rastreabilidade de origem animal (SIF/SIE/SIM da carne/derivados) e Alvará VISA Municipal
 */
export default function EtiquetaEmbalagemModal({
  receita,
  aberto,
  aoFechar,
  dadosEstabelecimento
}) {
  const { activeRestaurant } = useAuth();
  const estabelecimento = dadosEstabelecimento || {
    razaoSocial: activeRestaurant?.name || activeRestaurant?.nome || 'Unidade Operacional',
    cnpj: activeRestaurant?.cnpj || '',
    endereco: activeRestaurant?.cidade || '',
    sac: ''
  };
  const etiquetaRef = useRef(null);

  // Estados de Rastreabilidade Sanitária (SIF de Origem & Alvará VISA)
  const temCarneOuDerivadoDetectado = receita?.ingredientes?.some(i => {
    const nome = (i.nome || '').toLowerCase();
    return nome.includes('carne') || nome.includes('frango') || nome.includes('mignon') || 
           nome.includes('bacon') || nome.includes('peixe') || nome.includes('queijo') || 
           nome.includes('leite') || nome.includes('ovo') || nome.includes('linguiça') ||
           nome.includes('presunto') || nome.includes('salmão') || nome.includes('camarão');
  }) || false;

  const [temOrigemAnimal, setTemOrigemAnimal] = useState(temCarneOuDerivadoDetectado);
  const [tipoInspecao, setTipoInspecao] = useState('SIF'); // 'SIF' | 'SIE' | 'SIM'
  const [numeroInspecao, setNumeroInspecao] = useState('');
  const [loteMateriaPrima, setLoteMateriaPrima] = useState('');
  const [alvaraVisa, setAlvaraVisa] = useState('');
  const [mostrarConfigEtiqueta, setMostrarConfigEtiqueta] = useState(false);

  if (!aberto || !receita) return null;

  const handleImprimir = () => {
    window.print();
  };

  // Montagem da lista de ingredientes em ordem decrescente de proporção
  const ingredientesOrdenados = [...(receita.ingredientes || [])].sort((a, b) => (b.pesoBruto || 0) - (a.pesoBruto || 0));
  const textoIngredientes = ingredientesOrdenados.map(i => i.nome).join(', ');

  const hoje = new Date().toLocaleDateString('pt-BR');
  const validadeCalculada = new Date(Date.now() + 48 * 3600 * 1000).toLocaleDateString('pt-BR');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header do Modal */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold">
              🏷️
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Etiqueta Adesiva de Rótulo & Embalagem
              </h3>
              <p className="text-[11px] text-slate-500">
                Padrão RDC 429/20, RDC 727/22, Lupa ANVISA & Rastreabilidade de Matéria-Prima
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMostrarConfigEtiqueta(!mostrarConfigEtiqueta)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
            >
              <SlidersHorizontal size={13} /> Configurar SIF/VISA
            </button>
            <button
              onClick={handleImprimir}
              className="px-3 py-1.5 bg-[#b86e00] hover:bg-[#995b00] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Printer size={13} /> Imprimir Etiqueta
            </button>
            <button
              onClick={aoFechar}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Gaveta de Configurações Regulatórias de SIF e VISA */}
        {mostrarConfigEtiqueta && (
          <div className="p-3.5 bg-amber-50/80 border-b border-amber-200 space-y-2 text-xs animate-fadeIn shrink-0">
            <div className="flex items-center gap-1.5 font-bold text-amber-950">
              <Info size={14} className="text-[#b86e00]" />
              <span>Regras de Rastreabilidade Sanitária (RIISPOA Dec. 9.013/17 vs RDC 216/04):</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Restaurantes e serviços de alimentação operam sob <strong>Alvará da Vigilância Sanitária Municipal (VISA)</strong> e não possuem SIF próprio. No entanto, para <strong>carnes e derivados cárneos</strong>, a legislação exige a comprovação de procedência inspecionada indicando o SIF/SIE/SIM da indústria fornecedora e o lote.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-700">Origem Animal?</label>
                <select
                  value={temOrigemAnimal ? 'sim' : 'nao'}
                  onChange={(e) => setTemOrigemAnimal(e.target.value === 'sim')}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold"
                >
                  <option value="sim">Sim (Carne/Derivado)</option>
                  <option value="nao">Não (Vegetal/Outros)</option>
                </select>
              </div>

              {temOrigemAnimal && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700">Órgão de Inspeção</label>
                    <select
                      value={tipoInspecao}
                      onChange={(e) => setTipoInspecao(e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-semibold"
                    >
                      <option value="SIF">SIF (Federal - MAPA)</option>
                      <option value="SIE">SIE (Estadual)</option>
                      <option value="SIM">SIM / SISBI (Municipal)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700">Nº Selo Matéria-Prima</label>
                    <input
                      type="text"
                      value={numeroInspecao}
                      onChange={(e) => setNumeroInspecao(e.target.value)}
                      placeholder="Ex: 1234"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700">Lote Fornecedor</label>
                    <input
                      type="text"
                      value={loteMateriaPrima}
                      onChange={(e) => setLoteMateriaPrima(e.target.value)}
                      placeholder="Ex: LOTE-882"
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono"
                    />
                  </div>
                </>
              )}

              <div className={temOrigemAnimal ? 'col-span-full sm:col-span-4' : 'col-span-3'}>
                <label className="block text-[10px] font-bold text-slate-700">Alvará Sanitário VISA Municipal (Estabelecimento)</label>
                <input
                  type="text"
                  value={alvaraVisa}
                  onChange={(e) => setAlvaraVisa(e.target.value)}
                  placeholder="Ex: VISA-RIO 2026/04419"
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold"
                />
              </div>
            </div>
          </div>
        )}

        {/* Corpo: Visualização Fiel da Etiqueta Adesiva */}
        <div className="p-5 overflow-y-auto bg-slate-100/80 space-y-4">
          <div 
            ref={etiquetaRef}
            className="bg-white p-5 rounded-xl border-2 border-slate-900 shadow-md max-w-lg mx-auto space-y-3 text-slate-900 font-sans"
          >
            {/* Cabeçalho do Estabelecimento & Rastreabilidade de Origem */}
            <div className="border-b border-black/40 pb-2 flex justify-between items-start text-[10px] leading-tight">
              <div>
                <strong className="block text-xs font-black uppercase">{estabelecimento.razaoSocial}</strong>
                <span>CNPJ: {estabelecimento.cnpj || 'Não informado'}{estabelecimento.sac ? ` • SAC: ${estabelecimento.sac}` : ''}</span>
                {estabelecimento.endereco && <span className="block text-slate-600">{estabelecimento.endereco}</span>}
              </div>
              
              <div className="text-right font-mono text-[9px] leading-tight shrink-0 pl-2">
                {temOrigemAnimal ? (
                  <div className="bg-slate-50 border border-black/40 p-1 rounded space-y-0.5 text-right">
                    <span className="block font-black text-black text-[8px] uppercase tracking-wider">Origem da Matéria-Prima:</span>
                    <span className="font-extrabold text-black block">{tipoInspecao} nº {numeroInspecao}</span>
                    <span className="text-[8px] text-slate-600 block">Lote: {loteMateriaPrima}</span>
                    <span className="block text-[8px] text-slate-500 pt-0.5 border-t border-slate-200">Alvará VISA: {alvaraVisa}</span>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-black/40 p-1 rounded text-right">
                    <span className="block font-black text-black text-[8px] uppercase">Registro Estabelecimento:</span>
                    <span className="font-bold text-black block">Alvará VISA nº {alvaraVisa}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Identificação do Produto */}
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                {receita.categoria} {receita.nome.includes('PREP') ? '• [SUB-PREPARAÇÃO]' : ''}
              </span>
              <h2 className="text-base font-black tracking-tight uppercase leading-snug">
                {receita.nome}
              </h2>
              <div className="flex items-center justify-between text-xs font-bold pt-0.5">
                <span>PESO LÍQUIDO: <strong>{receita.pesoPorcaoGramas} g ({receita.rendimentoKg} kg)</strong></span>
                <span className="text-[10px] font-mono">LOTE: <strong>{new Date().toISOString().slice(2, 10).replace(/-/g, '')}-A</strong></span>
              </div>
            </div>

            {/* Rotulagem Frontal Oficial ANVISA (Metade Superior do Painel - IN 75/2020) */}
            {receita.lupaRotulagem && (receita.lupaRotulagem.altoAcucar || receita.lupaRotulagem.altoGorduraSaturada || receita.lupaRotulagem.altoSodio) && (
              <div className="py-1.5 flex justify-center border-y border-dashed border-slate-300 my-1 bg-white">
                <LupaAnvisaOficial
                  altoAcucar={receita.lupaRotulagem.altoAcucar}
                  altoGorduraSaturada={receita.lupaRotulagem.altoGorduraSaturada}
                  altoSodio={receita.lupaRotulagem.altoSodio}
                  permitirAlternar={false}
                  formato="auto"
                />
              </div>
            )}

            {/* Datas Críticas de Validade e Conservação */}
            <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 border border-slate-300 rounded text-[11px] font-semibold">
              <div>
                <span className="block text-[9px] uppercase text-slate-500 font-bold">Data de Fabricação:</span>
                <strong className="text-slate-900">{hoje}</strong>
              </div>
              <div>
                <span className="block text-[9px] uppercase text-slate-500 font-bold">Válido Até:</span>
                <strong className="text-rose-700">{validadeCalculada}</strong>
              </div>
              <div className="col-span-2 text-[10px] text-slate-700 pt-1 border-t border-slate-200">
                <strong>Conservação:</strong> {receita.instrucoesArmazenamento || 'Manter sob refrigeração de 1°C a 4°C. Após aberto, consumir imediatamente.'}
              </div>
            </div>

            {/* Lista Oficial de Ingredientes (Ordem Decrescente de Proporção) */}
            <div className="space-y-1 text-[10px] leading-relaxed">
              <strong className="uppercase font-black block">INGREDIENTES:</strong>
              <p className="text-justify text-slate-800">
                {textoIngredientes}.
              </p>
            </div>

            {/* Declaração de Alérgenos & Glúten (RDC 727/2022) */}
            <div className="space-y-1 text-[10px] font-black border-y border-black/40 py-1.5 uppercase">
              <div className="flex gap-4">
                <span>{receita.contemGluten ? 'CONTÉM GLÚTEN.' : 'NÃO CONTÉM GLÚTEN.'}</span>
                <span>{receita.contemLactose ? 'CONTÉM LACTOSE.' : 'NÃO CONTÉM LACTOSE.'}</span>
              </div>
              {receita.alergenicos && receita.alergenicos.length > 0 && (
                <div className="text-rose-800">
                  ALÉRGICOS: CONTÉM {receita.alergenicos.join(', ').toUpperCase()}.
                </div>
              )}
              {receita.alergenicosPodeConter && receita.alergenicosPodeConter.length > 0 && (
                <div className="text-amber-800">
                  ALÉRGICOS: PODE CONTER {receita.alergenicosPodeConter.join(', ').toUpperCase()}.
                </div>
              )}
            </div>

            {/* Tabela Nutricional ANVISA Compactada & Lupa Frontal */}
            <div className="pt-1">
              <TabelaNutricionalAnvisa
                nutricao={receita.nutricao}
                pesoPorcaoGramas={receita.pesoPorcaoGramas}
                medidaCaseira={receita.medidaCaseira}
                lupaRotulagem={receita.lupaRotulagem}
                modeloInicial="vertical"
                permitirTrocaModelo={false}
              />
            </div>

            {/* Código de Barras Ilustrativo */}
            <div className="pt-2 border-t border-slate-200 flex flex-col items-center justify-center space-y-1">
              <div className="font-mono text-center tracking-widest text-[11px] font-bold">
                ||| | ||||| || |||||| | |||| | |||||| |||
              </div>
              <span className="font-mono text-[9px] text-slate-500">
                7 891234 567890
              </span>
            </div>
          </div>
        </div>

        {/* Rodapé do Modal */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Tamanho sugerido de impressão: <strong>100 mm × 70 mm (Térmica / Adesiva)</strong></span>
          <button
            onClick={aoFechar}
            className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
