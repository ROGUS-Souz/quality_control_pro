import React, { useState } from 'react';
import { Search, Plus, Database, AlertCircle, Check, X, Edit2, Eye, ShieldCheck, Tag } from 'lucide-react';
import { BANCO_INSUMOS_REFERENCIA } from '../data/tabelasNutricionais';

/**
 * Aba Completa de Consulta e Gestão de Insumos (TACO / TBCA & Insumos Próprios)
 * Inspirada na tela "Ingredientes do Sistema" e "Meus Ingredientes" do Tabela & Ficha
 */
export default function BancoInsumosTab({
  ingredientesCustomizados = [],
  onAbrirModalNovoInsumo
}) {
  const [busca, setBusca] = useState('');
  const [filtroFonte, setFiltroFonte] = useState('todos'); // 'todos' | 'taco' | 'tbca' | 'proprios'
  const [insumoSelecionado, setInsumoSelecionado] = useState(null);

  // Consolidação de todos os insumos (Bancos oficiais + Insumos cadastrados pelo usuário)
  const todosInsumos = [
    ...ingredientesCustomizados,
    ...BANCO_INSUMOS_REFERENCIA
  ];

  const filtrados = todosInsumos.filter(item => {
    const buscaLower = (busca || '').toLowerCase();
    const nomeStr = String(item?.nome || '').toLowerCase();
    const catStr = String(item?.categoria || '').toLowerCase();
    const idStr = String(item?.id || '').toLowerCase();

    const atendeBusca = nomeStr.includes(buscaLower) ||
      catStr.includes(buscaLower) ||
      idStr.includes(buscaLower);

    if (!atendeBusca) return false;

    if (filtroFonte === 'taco') return item.fonte?.toLowerCase().includes('taco');
    if (filtroFonte === 'tbca') return item.fonte?.toLowerCase().includes('tbca');
    if (filtroFonte === 'proprios') return item.fonte?.toLowerCase().includes('próprio') || String(item.id || '').startsWith('custom_');

    return true;
  });

  return (
    <div className="space-y-4">
      {/* Barra de Filtro e Busca */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
          <div className="relative w-full sm:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por código ou descrição do ingrediente..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#ff9d0a]"
            />
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <button
              onClick={() => setFiltroFonte('todos')}
              className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                filtroFonte === 'todos' ? 'bg-[#b86e00] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Todos ({todosInsumos.length})
            </button>
            <button
              onClick={() => setFiltroFonte('taco')}
              className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                filtroFonte === 'taco' ? 'bg-[#b86e00] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              TACO 4ª Ed.
            </button>
            <button
              onClick={() => setFiltroFonte('tbca')}
              className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                filtroFonte === 'tbca' ? 'bg-[#b86e00] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              TBCA (USP)
            </button>
            <button
              onClick={() => setFiltroFonte('proprios')}
              className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                filtroFonte === 'proprios' ? 'bg-[#b86e00] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Meus Insumos ({ingredientesCustomizados.length})
            </button>
          </div>
        </div>

        <button
          onClick={onAbrirModalNovoInsumo}
          className="px-3.5 py-1.5 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 self-start md:self-auto cursor-pointer shadow-2xs"
        >
          <Plus size={14} /> Cadastrar Ingrediente Próprio
        </button>
      </div>

      {/* Tabela de Insumos Integrados (Estilo Tabela & Ficha) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-3 w-16">ID</th>
                <th className="py-3 px-3">Nome do Ingrediente</th>
                <th className="py-3 px-2">Categoria</th>
                <th className="py-3 px-2">Fonte Referência</th>
                <th className="py-3 px-3 text-center">Tags Alérgenos</th>
                <th className="py-3 px-3 text-center">Calorias (100g)</th>
                <th className="py-3 px-3 text-right">Preço de Custo</th>
                <th className="py-3 px-3 text-center w-20">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((item, idx) => {
                const isCustom = item.id?.startsWith('custom_') || item.fonte?.toLowerCase().includes('próprio');

                return (
                  <tr key={idx} className="hover:bg-amber-50/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">
                      {item.id.replace('ins_', '').replace('custom_', '').slice(0, 6)}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        {item.nome}
                        {isCustom && (
                          <span className="text-[9px] bg-purple-100 text-purple-800 font-extrabold px-1.5 py-0.5 rounded">
                            Próprio
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-slate-500 font-medium">
                      {item.categoria || 'Geral'}
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {item.fonte}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {item.contemGluten ? (
                          <span className="w-5 h-5 rounded-full bg-rose-500 text-white font-black text-[9px] flex items-center justify-center" title="Contém Glúten">
                            G
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[8px] flex items-center justify-center" title="Não Contém Glúten">
                            NCG
                          </span>
                        )}

                        {item.contemLactose ? (
                          <span className="w-5 h-5 rounded-full bg-blue-500 text-white font-black text-[9px] flex items-center justify-center" title="Contém Lactose">
                            L
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[8px] flex items-center justify-center" title="Sem Lactose">
                            NCL
                          </span>
                        )}

                        {item.alergenos && item.alergenos.length > 0 && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded" title={item.alergenos.join(', ')}>
                            {item.alergenos.length} alérg.
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-700">
                      {item.nutrientes100g?.kcal || item.nutrientes100g?.valorEnergeticoKcal || 0} kcal
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-slate-900">
                      R$ {(item.custoUnitario || 10).toFixed(2)}/{item.unidade || 'KG'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => setInsumoSelecionado(item)}
                        className="p-1.5 text-slate-400 hover:text-[#b86e00] hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                        title="Ver Composição & Ficha Nutricional"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legenda de Tags (Exatamente como Tabela & Ficha Frame 004) */}
        <div className="p-3 bg-[#faf8f5] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-700">Legenda RDC 727:</span>
            <span className="flex items-center gap-1 font-semibold">
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">G</span> Glúten
            </span>
            <span className="flex items-center gap-1 font-semibold">
              <span className="w-4 h-4 rounded-full bg-blue-500 text-white text-[9px] font-bold flex items-center justify-center">L</span> Lactose
            </span>
            <span className="text-[10px] text-slate-400 hidden sm:inline">
              • Consulte o Guia Oficial no topo para a íntegra das legendas e normas.
            </span>
          </div>

          <span className="text-[10px] text-slate-400">
            {filtrados.length} ingredientes carregados da base científica
          </span>
        </div>
      </div>

      {/* Modal de Detalhes do Ingrediente (Estilo Frame 005 & 007 de Tabela & Ficha) */}
      {insumoSelecionado && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#b86e00] text-white flex items-center justify-center font-bold">
                  🥬
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900">{insumoSelecionado.nome}</h3>
                  <p className="text-[10px] text-slate-500">{insumoSelecionado.fonte} • {insumoSelecionado.categoria}</p>
                </div>
              </div>

              <button
                onClick={() => setInsumoSelecionado(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Tabela Nutricional por 100g */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-[#faf8f5] p-2 text-center border-b border-slate-200 font-bold text-xs text-slate-800">
                  Valores Nutricionais por 100 g / ml
                </div>
                <table className="w-full text-xs divide-y divide-slate-100 text-slate-700">
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-1.5 px-3 font-semibold">Valor Energético</td>
                      <td className="py-1.5 px-3 text-right font-black text-slate-900">
                        {insumoSelecionado.nutrientes100g?.kcal || insumoSelecionado.nutrientes100g?.valorEnergeticoKcal || 0} kcal
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3">Carboidratos</td>
                      <td className="py-1.5 px-3 text-right">{insumoSelecionado.nutrientes100g?.carboidratos || 0} g</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3">Proteínas</td>
                      <td className="py-1.5 px-3 text-right font-bold">{insumoSelecionado.nutrientes100g?.proteinas || 0} g</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3">Gorduras Totais</td>
                      <td className="py-1.5 px-3 text-right">{insumoSelecionado.nutrientes100g?.gordurasTotais || 0} g</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3">Gorduras Saturadas</td>
                      <td className="py-1.5 px-3 text-right">{insumoSelecionado.nutrientes100g?.gordurasSaturadas || 0} g</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3">Fibras Alimentares</td>
                      <td className="py-1.5 px-3 text-right">{insumoSelecionado.nutrientes100g?.fibras || 0} g</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold">Sódio</td>
                      <td className="py-1.5 px-3 text-right font-bold">{insumoSelecionado.nutrientes100g?.sodio || 0} mg</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Informações de Alérgenos */}
              <div className="p-3 bg-rose-50/60 border border-rose-200 rounded-xl space-y-1 text-xs">
                <span className="font-bold text-rose-900 block">Declaração de Alérgenos Regulamentada:</span>
                <p className="text-[11px] font-semibold text-rose-800">
                  {insumoSelecionado.alergenos && insumoSelecionado.alergenos.length > 0
                    ? `ALÉRGICOS: CONTÉM ${insumoSelecionado.alergenos.join(', ').toUpperCase()}`
                    : 'Nenhum alérgeno obrigatório cadastrado neste insumo.'}
                </p>
                <div className="flex gap-4 pt-1 font-bold text-[11px]">
                  <span className={insumoSelecionado.contemGluten ? 'text-rose-800' : 'text-emerald-800'}>
                    {insumoSelecionado.contemGluten ? '• CONTÉM GLÚTEN' : '• NÃO CONTÉM GLÚTEN'}
                  </span>
                  <span className={insumoSelecionado.contemLactose ? 'text-blue-800' : 'text-emerald-800'}>
                    {insumoSelecionado.contemLactose ? '• CONTÉM LACTOSE' : '• NÃO CONTÉM LACTOSE'}
                  </span>
                </div>
              </div>

              {/* Informações de Custo e Fator de Correção */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Preço Unitário</span>
                  <span className="text-base font-black text-slate-900">
                    R$ {(insumoSelecionado.custoUnitario || 10).toFixed(2)}/{insumoSelecionado.unidade || 'KG'}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Fator de Correção (FC)</span>
                  <span className="text-base font-black text-[#b86e00]">
                    {(insumoSelecionado.fatorCorrecaoPadrao || 1.0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setInsumoSelecionado(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
