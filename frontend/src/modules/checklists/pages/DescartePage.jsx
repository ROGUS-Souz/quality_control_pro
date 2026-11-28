import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Trash2, 
  AlertTriangle, 
  TrendingDown, 
  DollarSign, 
  Scale, 
  Calendar, 
  Plus, 
  Filter, 
  Printer, 
  Download, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Utensils, 
  ShieldAlert,
  Flame,
  Thermometer,
  Layers,
  ChefHat,
  X
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../services/supabase';

export default function DescartePage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const location = useLocation();

  const [periodoFiltro, setPeriodoFiltro] = useState('mes_atual');
  const [motivoFiltro, setMotivoFiltro] = useState('todos');
  const [mostrarModalNovoDescarte, setMostrarModalNovoDescarte] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [salvando, setSalvando] = useState(false);

  // Lista Padronizada de Motivos Regulamentares de Descarte
  const motivosPadronizados = [
    { id: 'vencimento', rotulo: '1. Vencimento da Validade (FEFO)', cor: 'bg-rose-100 text-rose-800 border-rose-200' },
    { id: 'desvio_termico', rotulo: '2. Desvio Térmico / Falha de Refrigeração', cor: 'bg-amber-100 text-amber-800 border-amber-200' },
    { id: 'avaria', rotulo: '3. Avaria Embalagem / Contaminação Acidental', cor: 'bg-purple-100 text-purple-800 border-purple-200' },
    { id: 'sobra_limpa', rotulo: '4. Sobra Limpa Pré-Buffet (Excedente sem Refrigeração)', cor: 'bg-blue-100 text-blue-800 border-blue-200' },
    { id: 'sobra_suja', rotulo: '5. Sobra Suja / Resto-Ingesta (Exposto em Pista)', cor: 'bg-red-100 text-red-900 border-red-300' },
    { id: 'falha_coccao', rotulo: '6. Falha de Cocção / Queima / Erro Manipulação', cor: 'bg-orange-100 text-orange-800 border-orange-200' },
  ];

  // Base de dados inicial de descartes operacionais da unidade (carregada do Supabase)
  const [registrosDescarte, setRegistrosDescarte] = useState([]);

  useEffect(() => {
    let ativo = true;
    const carregarDescartes = async () => {
      if (!restauranteId) return;
      const { data, error } = await supabase
        .from('descartes_perdas')
        .select('*')
        .eq('restaurante_id', restauranteId)
        .order('created_at', { ascending: false });
      if (!error && data && ativo) {
        setRegistrosDescarte(
          data.map((row) => {
            const qtd = Number(row.quantidade) || 0;
            const total = Number(row.custo_total) || 0;
            return {
              id: row.id,
              data: row.data || (row.created_at ? row.created_at.split('T')[0] : ''),
              hora: row.created_at ? new Date(row.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '--:--',
              turno: 'Operacional',
              item: row.item,
              categoria: row.categoria || 'Outros',
              quantidade: qtd,
              unidade: row.unidade || 'kg',
              custoUnitario: qtd > 0 ? +(total / qtd).toFixed(2) : 0,
              custoTotal: total,
              motivoId: row.motivo_id || 'vencimento',
              motivoDescricao: row.motivo_descricao || '',
              responsavel: row.responsavel || 'Operador',
              acaoPreventiva: row.acao_preventiva || ''
            };
          })
        );
      }
    };
    carregarDescartes();
    return () => { ativo = false; };
  }, [restauranteId]);

  // Novo descarte formulário
  const [novoDescarte, setNovoDescarte] = useState({
    item: '',
    categoria: 'Proteínas / Carnes',
    quantidade: '',
    unidade: 'kg',
    custoUnitario: '',
    motivoId: 'vencimento',
    turno: 'Almoço',
    responsavel: user?.name || 'Manipulador de Plantão',
    acaoPreventiva: ''
  });

  // Preenchimento automático caso venha encaminhado do Módulo de Rendimento de Proteínas
  useEffect(() => {
    if (location.state?.prefill) {
      const p = location.state.prefill;
      setNovoDescarte(prev => ({
        ...prev,
        item: p.item || prev.item,
        categoria: p.categoria || prev.categoria,
        quantidade: p.quantidade || prev.quantidade,
        unidade: p.unidade || prev.unidade,
        custoUnitario: p.custoUnitario || prev.custoUnitario,
        motivoId: p.motivoId || prev.motivoId,
        acaoPreventiva: p.observacao || prev.acaoPreventiva
      }));
      setMostrarModalNovoDescarte(true);
    }
  }, [location.state]);

  const custoTotalCalculadoNovo = useMemo(() => {
    const q = parseFloat(novoDescarte.quantidade) || 0;
    const c = parseFloat(novoDescarte.custoUnitario) || 0;
    return +(q * c).toFixed(2);
  }, [novoDescarte.quantidade, novoDescarte.custoUnitario]);

  const handleSalvarDescarte = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!novoDescarte.item || !novoDescarte.quantidade || (!isManipulador && novoDescarte.custoUnitario === '')) {
      setFeedback({ type: 'error', text: 'Preencha os campos obrigatórios antes de registrar o descarte.' });
      return;
    }

    const motivoObj = motivosPadronizados.find(m => m.id === novoDescarte.motivoId) || motivosPadronizados[0];
    const dataHoje = new Date().toISOString().split('T')[0];
    const horaAgora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const qtdNum = parseFloat(novoDescarte.quantidade) || 0;
    const custoUnitNum = isManipulador ? 0 : (parseFloat(novoDescarte.custoUnitario) || 0);
    const totalNum = +(qtdNum * custoUnitNum).toFixed(2);
    const acaoPrev = novoDescarte.acaoPreventiva || 'Registro efetuado na rotina operacional de perdas.';

    setSalvando(true);
    try {
      let insertedId = Date.now();
      if (restauranteId) {
        const { data, error } = await supabase
          .from('descartes_perdas')
          .insert({
            restaurante_id: restauranteId,
            data: dataHoje,
            item: novoDescarte.item,
            categoria: novoDescarte.categoria,
            quantidade: qtdNum,
            unidade: novoDescarte.unidade,
            custo_total: totalNum,
            motivo_id: novoDescarte.motivoId,
            motivo_descricao: motivoObj.rotulo,
            responsavel: novoDescarte.responsavel,
            acao_preventiva: acaoPrev
          })
          .select('id')
          .single();
        if (error) throw error;
        if (data?.id) insertedId = data.id;
      }

      const novo = {
        id: insertedId,
        data: dataHoje,
        hora: horaAgora,
        turno: novoDescarte.turno,
        item: novoDescarte.item,
        categoria: novoDescarte.categoria,
        quantidade: qtdNum,
        unidade: novoDescarte.unidade,
        custoUnitario: custoUnitNum,
        custoTotal: totalNum,
        motivoId: novoDescarte.motivoId,
        motivoDescricao: motivoObj.rotulo,
        responsavel: novoDescarte.responsavel,
        acaoPreventiva: acaoPrev
      };

      setRegistrosDescarte(prev => [novo, ...prev]);
      setMostrarModalNovoDescarte(false);
      setFeedback({ type: 'success', text: `Descarte de "${novo.item}" registrado com sucesso.` });
      setNovoDescarte({
        item: '',
        categoria: 'Proteínas / Carnes',
        quantidade: '',
        unidade: 'kg',
        custoUnitario: '',
        motivoId: 'vencimento',
        turno: 'Almoço',
        responsavel: user?.name || 'Manipulador de Plantão',
        acaoPreventiva: ''
      });
    } catch (err) {
      setFeedback({ type: 'error', text: `Falha ao salvar descarte: ${err.message}` });
    } finally {
      setSalvando(false);
    }
  };

  // Filtragem
  const registrosFiltrados = useMemo(() => {
    return registrosDescarte.filter(r => {
      if (motivoFiltro !== 'todos' && r.motivoId !== motivoFiltro) return false;
      return true;
    });
  }, [registrosDescarte, motivoFiltro]);

  // Cálculos de KPI
  const custoTotalPerdas = useMemo(() => {
    return registrosFiltrados.reduce((acc, curr) => acc + curr.custoTotal, 0);
  }, [registrosFiltrados]);

  const pesoTotalDescartadoKg = useMemo(() => {
    return registrosFiltrados
      .filter(r => r.unidade === 'kg')
      .reduce((acc, curr) => acc + curr.quantidade, 0);
  }, [registrosFiltrados]);

  // Distribuição por Motivo
  const perdasPorMotivo = useMemo(() => {
    const mapa = {};
    motivosPadronizados.forEach(m => {
      mapa[m.id] = { rotulo: m.rotulo, total: 0, count: 0 };
    });
    registrosDescarte.forEach(r => {
      if (mapa[r.motivoId]) {
        mapa[r.motivoId].total += r.custoTotal;
        mapa[r.motivoId].count += 1;
      }
    });
    return Object.values(mapa).sort((a, b) => b.total - a.total);
  }, [registrosDescarte]);

  const motivoMaisCustoso = (perdasPorMotivo[0] && perdasPorMotivo[0].total > 0)
    ? perdasPorMotivo[0]
    : { rotulo: 'Nenhum registro ainda', total: 0 };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {feedback && (
        <div className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
          feedback.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline ml-3 cursor-pointer">
            Fechar
          </button>
        </div>
      )}
      {/* Topo do Módulo */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-rose-950 p-6 rounded-3xl text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-rose-500/20 text-rose-300 border border-rose-400/30 rounded-full text-[11px] font-bold uppercase tracking-wider">
              Controle Operacional de Perdas & Descarte
            </span>
            <span className="text-slate-400 text-xs">• RDC 216/04 & Gestão de CMV</span>
          </div>
          <h1 className="text-2xl font-black mt-2 tracking-tight">
            Planilha Oficial de Descarte & Perdas da Cozinha
          </h1>
          <p className="text-slate-300 text-xs mt-1 max-w-2xl">
            Rastreamento diário de desperdício com classificação padronizada em 6 motivos oficiais, impacto financeiro em reais e insights de reaproveitamento seguro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-white/15"
          >
            <Printer size={14} /> Imprimir Relatório
          </button>
          <button
            type="button"
            onClick={() => setMostrarModalNovoDescarte(true)}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus size={15} /> + Novo Registro de Descarte
          </button>
        </div>
      </div>

      {/* Grid de KPIs de Desperdício */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isManipulador ? 'lg:grid-cols-1' : 'lg:grid-cols-4'} gap-4`}>
        {!isManipulador && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prejuízo Financeiro Acumulado</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-rose-950">
              R$ {custoTotalPerdas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-1 text-xs text-rose-800 font-medium">
            {registrosFiltrados.length} ocorrência(s) no período
          </p>
        </div>
        )}

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Volume Físico Descartado</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Scale size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900">
              {pesoTotalDescartadoKg.toFixed(1)} <span className="text-sm font-bold text-slate-500">kg</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Alimentos orgânicos e matérias-primas
          </p>
        </div>

        {!isManipulador && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Maior Gargalo Financeiro</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-sm font-black text-slate-900 line-clamp-1">
              {motivoMaisCustoso.rotulo}
            </span>
            <span className="text-xs font-bold text-purple-700 block mt-0.5">
              R$ {motivoMaisCustoso.total.toFixed(2)} em perdas
            </span>
          </div>
        </div>
        )}

        {!isManipulador && (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-5 rounded-2xl border border-emerald-200/90 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-emerald-900 uppercase tracking-wider">Potencial de Economia</span>
            <div className="p-2 rounded-xl bg-emerald-500 text-white shadow-xs">
              <Sparkles size={18} />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-emerald-950">
              R$ {(custoTotalPerdas * 0.45).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-800 font-semibold">
            Até 45% recuperável com fracionamento e abatimento térmico
          </p>
        </div>
        )}
      </div>

      {/* Caixa de Insights Operacionais de Prevenção e Economia */}
      <div className="bg-white rounded-2xl border border-amber-200 p-5 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Insights do Sistema: Ações Práticas de Economia & Redução de CMV
            </h3>
            <p className="text-xs text-slate-500">
              Orientações regulamentares da RDC 216/04 para transformar sobras limpas em margem operacional
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/70 space-y-1.5">
            <strong className="text-xs font-black text-amber-950 flex items-center gap-1.5">
              <Thermometer size={14} className="text-[#b86e00]" /> Abatimento de Sobra Limpa Pré-Buffet
            </strong>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              Alimentos preparados na cozinha quente que <strong>NUNCA foram para a pista/salão</strong> podem ser resfriados com segurança (+60°C para +10°C em até 2 horas) e reaproveitados em caldos, recheios de tortas, risotos ou molhos especiais no turno seguinte.
            </p>
          </div>

          <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/70 space-y-1.5">
            <strong className="text-xs font-black text-blue-950 flex items-center gap-1.5">
              <Clock size={14} className="text-blue-700" /> Fracionamento de Cubas no Final do Turno
            </strong>
            <p className="text-[11px] text-blue-900/90 leading-relaxed">
              Entre 14h00 e 15h00 (ou última hora do almoço/jantar), substitua cubas GN cheias por cubas 1/2 ou 1/3. Todo alimento levado para a pista pública é considerado sobra suja (descarte obrigatório) e não pode retornar à refrigeração.
            </p>
          </div>

          <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200/70 space-y-1.5">
            <strong className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
              <DollarSign size={14} className="text-emerald-700" /> Impacto Direto na Margem Líquida
            </strong>
            <p className="text-[11px] text-emerald-900/90 leading-relaxed">
              Cada <strong>R$ 1.000,00</strong> economizados em descarte evitável equivale a aproximadamente <strong>+0,35% direto</strong> na margem de lucro líquido do restaurante, sem necessidade de aumentar o preço do cardápio.
            </p>
          </div>
        </div>
      </div>

      {/* Tabela de Registros com Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Registros Detalhados de Descarte Sanitário
            </h3>
            <p className="text-xs text-slate-500">
              Relação cronológica com cálculo automático de perda monetária e justificativa operacional
            </p>
          </div>

          {/* Filtro por Motivo */}
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <select
              value={motivoFiltro}
              onChange={(e) => setMotivoFiltro(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-800 outline-none cursor-pointer"
            >
              <option value="todos">Todos os Motivos ({registrosDescarte.length})</option>
              {motivosPadronizados.map(m => (
                <option key={m.id} value={m.id}>{m.rotulo}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabela Responsiva */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Data/Hora</th>
                <th className="py-2.5 px-3">Item / Alimento Descartado</th>
                <th className="py-2.5 px-3">Categoria</th>
                <th className="py-2.5 px-2 text-center">Quantidade</th>
                {!isManipulador && <th className="py-2.5 px-2 text-right">Custo Unitário</th>}
                {!isManipulador && <th className="py-2.5 px-3 text-right">Perda Total</th>}
                <th className="py-2.5 px-3">Motivo Padronizado</th>
                <th className="py-2.5 px-3">Responsável</th>
                <th className="py-2.5 px-3">Ação Preventiva</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {registrosFiltrados.length > 0 ? (
                registrosFiltrados.map((reg) => {
                  const badgeMotivo = motivosPadronizados.find(m => m.id === reg.motivoId) || motivosPadronizados[0];

                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <strong className="text-slate-800">{reg.data}</strong>
                        <span className="text-[10px] text-slate-500 block">{reg.hora} • {reg.turno}</span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {reg.item}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {reg.categoria}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-slate-800">
                        {reg.quantidade} {reg.unidade}
                      </td>
                      {!isManipulador && (
                        <td className="py-2.5 px-2 text-right text-slate-600 font-medium">
                          R$ {reg.custoUnitario.toFixed(2)}
                        </td>
                      )}
                      {!isManipulador && (
                        <td className="py-2.5 px-3 text-right font-black text-rose-700 whitespace-nowrap">
                          R$ {reg.custoTotal.toFixed(2)}
                        </td>
                      )}
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeMotivo.cor} inline-block`}>
                          {reg.motivoDescricao}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 text-[11px] font-medium whitespace-nowrap">
                        {reg.responsavel}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 text-[11px] max-w-xs truncate" title={reg.acaoPreventiva}>
                        {reg.acaoPreventiva}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-slate-400 italic">
                    Nenhum registro de descarte encontrado para o filtro selecionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: NOVO REGISTRO DE DESCARTE */}
      {mostrarModalNovoDescarte && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold border border-rose-200 shrink-0">
                  <Trash2 size={17} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Qualidade Sanitária & Estoque</span>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">Novo Registro de Descarte</h3>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalNovoDescarte(false)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarDescarte} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Item / Alimento Descartado *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Salmão Fresco Eviscerado ou Molho Bechamel"
                  value={novoDescarte.item}
                  onChange={(e) => setNovoDescarte({...novoDescarte, item: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Categoria *</label>
                  <select 
                    value={novoDescarte.categoria}
                    onChange={(e) => setNovoDescarte({...novoDescarte, categoria: e.target.value})}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Proteínas / Carnes">Proteínas / Carnes</option>
                    <option value="Pescados">Pescados</option>
                    <option value="Hortifrúti">Hortifrúti</option>
                    <option value="Molhos & Bases">Molhos & Bases</option>
                    <option value="Laticínios">Laticínios</option>
                    <option value="Acompanhamentos / Buffet">Acompanhamentos / Buffet</option>
                    <option value="Sobremesas">Sobremesas</option>
                    <option value="Mercearia">Mercearia</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Turno *</label>
                  <select 
                    value={novoDescarte.turno}
                    onChange={(e) => setNovoDescarte({...novoDescarte, turno: e.target.value})}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Manhã">Manhã</option>
                    <option value="Almoço">Almoço</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Jantar">Jantar</option>
                  </select>
                </div>
              </div>

              {/* Quantidade, Unidade e Custo Organizados em Grid Responsivo */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantidade *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    placeholder="Ex: 2.5"
                    value={novoDescarte.quantidade}
                    onChange={(e) => setNovoDescarte({...novoDescarte, quantidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unidade *</label>
                  <select 
                    value={novoDescarte.unidade}
                    onChange={(e) => setNovoDescarte({...novoDescarte, unidade: e.target.value})}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="kg">kg (Quilos)</option>
                    <option value="L">L (Litros)</option>
                    <option value="porções">porções</option>
                    <option value="unidades">unidades</option>
                  </select>
                </div>

                {!isManipulador && (
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custo Unitário (R$) *</label>
                  <input 
                    type="number" 
                    step="0.01"
                    required
                    placeholder="Ex: 28.50"
                    value={novoDescarte.custoUnitario}
                    onChange={(e) => setNovoDescarte({...novoDescarte, custoUnitario: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>
                )}
              </div>

              {/* Cálculo em tempo real do custo total da perda */}
              {!isManipulador && (
              <div className="p-3 bg-rose-50/80 rounded-xl border border-rose-200 flex items-center justify-between text-xs">
                <span className="font-bold text-rose-950">Prejuízo Calculado deste Descarte:</span>
                <span className="text-base font-black text-rose-700">
                  R$ {custoTotalCalculadoNovo.toFixed(2)}
                </span>
              </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Motivo Padronizado de Descarte *</label>
                <select 
                  value={novoDescarte.motivoId}
                  onChange={(e) => setNovoDescarte({...novoDescarte, motivoId: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold text-slate-800"
                >
                  {motivosPadronizados.map(m => (
                    <option key={m.id} value={m.id}>{m.rotulo}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ação Preventiva / Observação Operacional</label>
                <textarea 
                  rows="2"
                  placeholder="Ex: Ajustar tamanho do lote de cocção para 1,5kg; checar termostato da câmara fria."
                  value={novoDescarte.acaoPreventiva}
                  onChange={(e) => setNovoDescarte({...novoDescarte, acaoPreventiva: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none resize-none"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalNovoDescarte(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer active:scale-98 transition-transform"
                >
                  Salvar Descarte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
