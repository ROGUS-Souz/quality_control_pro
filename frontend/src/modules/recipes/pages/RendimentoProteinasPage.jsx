import React, { useState, useMemo } from 'react';
import { 
  Scale, 
  Fish, 
  UtensilsCrossed, 
  AlertTriangle, 
  CheckCircle2, 
  DollarSign, 
  ArrowRight, 
  TrendingUp, 
  Sparkles, 
  Printer, 
  Plus, 
  Info, 
  Award,
  Layers,
  ChefHat,
  Droplets,
  Flame,
  X
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export default function RendimentoProteinasPage() {
  const { user, roleAtiva } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';

  const [proteinaAtiva, setProteinaAtiva] = useState('salmao'); // 'salmao' | 'atum' | 'mignon' | 'camarao' | 'polvo'

  // =========================================================================
  // 1. SALMÃO FRESCO EVISCERADO
  // =========================================================================
  const [salmaoForm, setSalmaoForm] = useState({
    pesoBruto: 4.800,
    custoKgBruto: 68.00,
    fileNobre: 2.300,
    barrigaNobre: 0.310,
    raspaEspinha: 0.240,
    fornecedor: 'Pescados da Costa Atlântica',
    lote: 'L-SAL-2026-99'
  });

  const salmaoResultados = useMemo(() => {
    const pb = parseFloat(salmaoForm.pesoBruto) || 0;
    const custoKg = parseFloat(salmaoForm.custoKgBruto) || 0;
    const custoTotalPeça = pb * custoKg;
    const file = parseFloat(salmaoForm.fileNobre) || 0;
    const barriga = parseFloat(salmaoForm.barrigaNobre) || 0;
    const raspa = parseFloat(salmaoForm.raspaEspinha) || 0;

    const plAproveitado = file + barriga + raspa;
    const perdaCarcaca = Math.max(0, pb - plAproveitado);
    const rendimentoPercent = pb > 0 ? +((plAproveitado / pb) * 100).toFixed(1) : 0;
    const fatorCorrecao = plAproveitado > 0 ? +(pb / plAproveitado).toFixed(2) : 0;
    const custoKgLimpo = plAproveitado > 0 ? +(custoTotalPeça / plAproveitado).toFixed(2) : 0;

    let status = 'adequado';
    if (rendimentoPercent >= 58.0) status = 'excelente';
    else if (rendimentoPercent < 55.0) status = 'alerta';

    return {
      custoTotalPeça,
      plAproveitado,
      perdaCarcaca,
      rendimentoPercent,
      fatorCorrecao,
      custoKgLimpo,
      status
    };
  }, [salmaoForm]);

  // =========================================================================
  // 2. ATUM FRESCO (LOMBO NOBRE & SANGACHO)
  // =========================================================================
  const [atumForm, setAtumForm] = useState({
    pesoBruto: 14.500,
    custoKgBruto: 52.00,
    lomboNobre: 9.100,
    sangacho: 1.300,
    fornecedor: 'Mar Azul Pescados',
    lote: 'L-ATM-2026-44'
  });

  const atumResultados = useMemo(() => {
    const pb = parseFloat(atumForm.pesoBruto) || 0;
    const custoKg = parseFloat(atumForm.custoKgBruto) || 0;
    const custoTotal = pb * custoKg;
    const lombo = parseFloat(atumForm.lomboNobre) || 0;
    const sangacho = parseFloat(atumForm.sangacho) || 0;

    const plAproveitado = lombo + sangacho;
    const perdaPeleEspinha = Math.max(0, pb - plAproveitado);
    const rendimentoPercent = pb > 0 ? +((plAproveitado / pb) * 100).toFixed(1) : 0;
    const rendimentoLomboPuro = pb > 0 ? +((lombo / pb) * 100).toFixed(1) : 0;
    const custoKgAproveitado = plAproveitado > 0 ? +(custoTotal / plAproveitado).toFixed(2) : 0;
    const custoKgLomboNobre = lombo > 0 ? +(custoTotal / lombo).toFixed(2) : 0;

    let status = 'adequado';
    if (rendimentoPercent >= 68.0) status = 'excelente';
    else if (rendimentoPercent < 60.0) status = 'alerta';

    return {
      custoTotal,
      plAproveitado,
      perdaPeleEspinha,
      rendimentoPercent,
      rendimentoLomboPuro,
      custoKgAproveitado,
      custoKgLomboNobre,
      status
    };
  }, [atumForm]);

  // =========================================================================
  // 3. FILÉ MIGNON BOVINO (MEDALHÕES & CORDÃO)
  // =========================================================================
  const [mignonForm, setMignonForm] = useState({
    pesoBruto: 2.600,
    custoKgBruto: 58.00,
    medalhaoNobre: 1.780,
    cordaoPonta: 0.420,
    fornecedor: 'Frigorífico Premium Carnes',
    lote: 'L-MIG-2026-12'
  });

  const mignonResultados = useMemo(() => {
    const pb = parseFloat(mignonForm.pesoBruto) || 0;
    const custoKg = parseFloat(mignonForm.custoKgBruto) || 0;
    const custoTotal = pb * custoKg;
    const medalhao = parseFloat(mignonForm.medalhaoNobre) || 0;
    const cordao = parseFloat(mignonForm.cordaoPonta) || 0;

    const plTotalAproveitado = medalhao + cordao;
    const seboDescarte = Math.max(0, pb - plTotalAproveitado);
    const fcMedalhaoNobre = medalhao > 0 ? +(pb / medalhao).toFixed(2) : 0;
    const fcTotal = plTotalAproveitado > 0 ? +(pb / plTotalAproveitado).toFixed(2) : 0;
    const rendimentoTotalPercent = pb > 0 ? +((plTotalAproveitado / pb) * 100).toFixed(1) : 0;
    const custoKgMedalhao = medalhao > 0 ? +(custoTotal / medalhao).toFixed(2) : 0;

    let status = 'adequado';
    if (rendimentoTotalPercent >= 84.0) status = 'excelente';
    else if (rendimentoTotalPercent < 78.0) status = 'alerta';

    return {
      custoTotal,
      plTotalAproveitado,
      seboDescarte,
      fcMedalhaoNobre,
      fcTotal,
      rendimentoTotalPercent,
      custoKgMedalhao,
      status
    };
  }, [mignonForm]);

  // =========================================================================
  // 4. CAMARÃO CONGELADO (TESTE DE GLAZEAMENTO - IN MAPA 23/2019)
  // =========================================================================
  const [camaraoForm, setCamaraoForm] = useState({
    pesoCongelado: 1.000,
    pesoDescongeladoEscorrido: 0.880,
    precoPacote: 58.00,
    fornecedor: 'Pescados do Norte Frigorífico',
    lote: 'L-CAM-2026-88'
  });

  const camaraoResultados = useMemo(() => {
    const pCong = parseFloat(camaraoForm.pesoCongelado) || 0;
    const pDesc = parseFloat(camaraoForm.pesoDescongeladoEscorrido) || 0;
    const preco = parseFloat(camaraoForm.precoPacote) || 0;

    const perdaAguaGelo = Math.max(0, pCong - pDesc);
    const percentualGlazeamento = pCong > 0 ? +((perdaAguaGelo / pCong) * 100).toFixed(1) : 0;
    const custoRealKgCamarao = pDesc > 0 ? +(preco / pDesc).toFixed(2) : 0;

    // Conforme Instrução Normativa MAPA nº 23/2019: Limite máximo tolerado de 14,0% de água de congelamento
    const limiteLegal = 14.0;
    const conforme = percentualGlazeamento <= limiteLegal;

    return {
      perdaAguaGelo,
      percentualGlazeamento,
      custoRealKgCamarao,
      conforme,
      limiteLegal
    };
  }, [camaraoForm]);

  // =========================================================================
  // 5. POLVO INTEIRO (FATOR DE COCÇÃO - FCc)
  // =========================================================================
  const [polvoForm, setPolvoForm] = useState({
    pesoCruLimpo: 2.200,
    pesoCozidoEscorrido: 1.050,
    custoKgCru: 76.00,
    fornecedor: 'Frutos do Mar Oceânica',
    lote: 'L-POL-2026-03'
  });

  const polvoResultados = useMemo(() => {
    const pCru = parseFloat(polvoForm.pesoCruLimpo) || 0;
    const pCozido = parseFloat(polvoForm.pesoCozidoEscorrido) || 0;
    const custoCru = parseFloat(polvoForm.custoKgCru) || 0;
    const custoTotalCru = pCru * custoCru;

    const fatorCoccao = pCru > 0 ? +(pCozido / pCru).toFixed(2) : 0; // FCc = Cozido / Cru (~0.45 a 0.55)
    const perdaTermicaPercent = pCru > 0 ? +(((pCru - pCozido) / pCru) * 100).toFixed(1) : 0;
    const custoKgCozido = pCozido > 0 ? +(custoTotalCru / pCozido).toFixed(2) : 0;

    let status = 'adequado';
    if (fatorCoccao >= 0.50) status = 'excelente';
    else if (fatorCoccao < 0.45) status = 'alerta';

    return {
      custoTotalCru,
      fatorCoccao,
      perdaTermicaPercent,
      custoKgCozido,
      status
    };
  }, [polvoForm]);

  // Histórico de Testes Salvos na Unidade
  const [historicoTestes, setHistoricoTestes] = useState([
    {
      id: 1,
      data: '2026-10-24',
      proteina: 'Salmão Inteiro Fresco',
      lote: 'L-SAL-2026-88',
      operador: 'Carlos Eduardo Souza',
      pesoBruto: '4.950 kg',
      pesoLimpo: '2.940 kg',
      rendimento: '59.4%',
      custoEfetivoKg: 'R$ 114,20/kg',
      status: 'excelente'
    },
    {
      id: 2,
      data: '2026-10-22',
      proteina: 'Camarão Congelado (Glazeamento)',
      lote: 'L-CAM-2026-72',
      operador: 'Mariana Lima Santos',
      pesoBruto: '1.000 kg',
      pesoLimpo: '0.865 kg',
      rendimento: '13.5% gelo',
      custoEfetivoKg: 'R$ 67,05/kg',
      status: 'conforme'
    },
    {
      id: 3,
      data: '2026-10-20',
      proteina: 'Filé Mignon Bovino',
      lote: 'L-MIG-2026-09',
      operador: 'João Pedro da Silva',
      pesoBruto: '2.450 kg',
      pesoLimpo: '2.080 kg',
      rendimento: '84.9%',
      custoEfetivoKg: 'R$ 81,10/kg (Med.)',
      status: 'excelente'
    }
  ]);

  const handleSalvarTesteAtual = () => {
    const dataHoje = new Date().toISOString().split('T')[0];
    let novoItem = null;

    if (proteinaAtiva === 'salmao') {
      novoItem = {
        id: Date.now(),
        data: dataHoje,
        proteina: 'Salmão Inteiro Fresco',
        lote: salmaoForm.lote,
        operador: user?.name || 'Manipulador de Plantão',
        pesoBruto: `${salmaoForm.pesoBruto} kg`,
        pesoLimpo: `${salmaoResultados.plAproveitado.toFixed(3)} kg`,
        rendimento: `${salmaoResultados.rendimentoPercent}%`,
        custoEfetivoKg: `R$ ${salmaoResultados.custoKgLimpo.toFixed(2)}/kg`,
        status: salmaoResultados.status
      };
    } else if (proteinaAtiva === 'atum') {
      novoItem = {
        id: Date.now(),
        data: dataHoje,
        proteina: 'Atum Fresco (Corte em Lombo)',
        lote: atumForm.lote,
        operador: user?.name || 'Manipulador de Plantão',
        pesoBruto: `${atumForm.pesoBruto} kg`,
        pesoLimpo: `${atumResultados.plAproveitado.toFixed(3)} kg`,
        rendimento: `${atumResultados.rendimentoPercent}%`,
        custoEfetivoKg: `R$ ${atumResultados.custoKgAproveitado.toFixed(2)}/kg`,
        status: atumResultados.status
      };
    } else if (proteinaAtiva === 'mignon') {
      novoItem = {
        id: Date.now(),
        data: dataHoje,
        proteina: 'Filé Mignon Bovino',
        lote: mignonForm.lote,
        operador: user?.name || 'Manipulador de Plantão',
        pesoBruto: `${mignonForm.pesoBruto} kg`,
        pesoLimpo: `${mignonResultados.plTotalAproveitado.toFixed(3)} kg`,
        rendimento: `${mignonResultados.rendimentoTotalPercent}%`,
        custoEfetivoKg: `R$ ${mignonResultados.custoKgMedalhao.toFixed(2)}/kg (Med.)`,
        status: mignonResultados.status
      };
    } else if (proteinaAtiva === 'camarao') {
      novoItem = {
        id: Date.now(),
        data: dataHoje,
        proteina: 'Camarão Congelado (Glazeamento MAPA)',
        lote: camaraoForm.lote,
        operador: user?.name || 'Manipulador de Plantão',
        pesoBruto: `${camaraoForm.pesoCongelado} kg`,
        pesoLimpo: `${camaraoForm.pesoDescongeladoEscorrido} kg`,
        rendimento: `${camaraoResultados.percentualGlazeamento}% gelo`,
        custoEfetivoKg: `R$ ${camaraoResultados.custoRealKgCamarao.toFixed(2)}/kg`,
        status: camaraoResultados.conforme ? 'conforme' : 'alerta'
      };
    } else if (proteinaAtiva === 'polvo') {
      novoItem = {
        id: Date.now(),
        data: dataHoje,
        proteina: 'Polvo Inteiro (Cocção FCc)',
        lote: polvoForm.lote,
        operador: user?.name || 'Manipulador de Plantão',
        pesoBruto: `${polvoForm.pesoCruLimpo} kg`,
        pesoLimpo: `${polvoForm.pesoCozidoEscorrido} kg`,
        rendimento: `FCc: ${polvoResultados.fatorCoccao}`,
        custoEfetivoKg: `R$ ${polvoResultados.custoKgCozido.toFixed(2)}/kg`,
        status: polvoResultados.status
      };
    }

    if (novoItem) {
      setHistoricoTestes([novoItem, ...historicoTestes]);
      alert('Teste de rendimento registrado com sucesso no histórico da unidade!');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Topo do Módulo */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-3xl text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 rounded-full text-[11px] font-bold uppercase tracking-wider">
              Engenharia de Cardápio & Controle de Insumos
            </span>
            <span className="text-slate-400 text-xs">• Rendimentos de Excelência</span>
          </div>
          <h1 className="text-2xl font-black mt-2 tracking-tight">
            Módulo Operacional de Rendimento de Proteínas
          </h1>
          <p className="text-slate-300 text-xs mt-1 max-w-2xl">
            Calculadora técnica de rendimento de cortes nobres (Salmão, Atum, Mignon, Camarão e Polvo), auditoria de glazeamento e custo efetivo por kg limpo.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-white/15"
          >
            <Printer size={14} /> Imprimir Laudo Técnico
          </button>
        </div>
      </div>

      {/* Seletor de Proteína com Abas */}
      <div className="flex gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'salmao', label: 'Salmão Fresco Eviscerado', icone: Fish },
          { id: 'atum', label: 'Atum Fresco (Lombo & Sangacho)', icone: Fish },
          { id: 'mignon', label: 'Filé Mignon Bovino', icone: UtensilsCrossed },
          { id: 'camarao', label: 'Camarão (Glazeamento MAPA)', icone: Droplets },
          { id: 'polvo', label: 'Polvo (Fator de Cocção FCc)', icone: Flame },
        ].map((tab) => {
          const Icone = tab.icone;
          const ativa = proteinaAtiva === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setProteinaAtiva(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                ativa
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icone size={14} className={ativa ? 'text-amber-400' : 'text-slate-400'} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. CALCULADORA: SALMÃO FRESCO */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'salmao' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Formulário de Entradas */}
          <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Entrada de Pesagem do Lote</span>
              <h3 className="text-base font-extrabold text-slate-900">Salmão Fresco Eviscerado</h3>
              <p className="text-[11px] text-slate-500">Benchmark técnico de excelência: 55% a 62%</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Bruto da Peça Inteira (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={salmaoForm.pesoBruto}
                  onChange={(e) => setSalmaoForm({...salmaoForm, pesoBruto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Custo Bruto Faturado (R$/kg) *</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={salmaoForm.custoKgBruto}
                  onChange={(e) => setSalmaoForm({...salmaoForm, custoKgBruto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-700 block mb-2">Desmembramento dos Subprodutos Limpos:</span>
                
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Filé Nobre Limpo (kg)</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={salmaoForm.fileNobre}
                      onChange={(e) => setSalmaoForm({...salmaoForm, fileNobre: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Barriga Nobre / Haramasu (kg)</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={salmaoForm.barrigaNobre}
                      onChange={(e) => setSalmaoForm({...salmaoForm, barrigaNobre: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Raspa de Espinha / Tartar (kg)</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={salmaoForm.raspaEspinha}
                      onChange={(e) => setSalmaoForm({...salmaoForm, raspaEspinha: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Fornecedor</label>
                  <input 
                    type="text" 
                    value={salmaoForm.fornecedor}
                    onChange={(e) => setSalmaoForm({...salmaoForm, fornecedor: e.target.value})}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Lote / NF</label>
                  <input 
                    type="text" 
                    value={salmaoForm.lote}
                    onChange={(e) => setSalmaoForm({...salmaoForm, lote: e.target.value})}
                    className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSalvarTesteAtual}
                className="w-full mt-2 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Plus size={14} /> Salvar Teste no Histórico
              </button>
            </div>
          </div>

          {/* Painel de Resultados Técnicos */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Resultado Técnico do Rendimento do Salmão</h3>
                  <p className="text-xs text-slate-500">Cálculo de custo efetivo e fator de correção da carcaça</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider self-start sm:self-auto ${
                  salmaoResultados.status === 'excelente' 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                    : salmaoResultados.status === 'adequado'
                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}>
                  {salmaoResultados.status === 'excelente' ? '🌟 Rendimento Excelente (>=58%)' : salmaoResultados.status === 'adequado' ? '✓ Dentro do Padrão (55-57%)' : '⚠️ Rendimento Abaixo (<55%)'}
                </span>
              </div>

              {/* Métricas Principais */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Rendimento Total</span>
                  <span className="text-3xl font-black text-slate-900">{salmaoResultados.rendimentoPercent}%</span>
                  <span className="text-xs text-slate-500 block mt-1">
                    {salmaoResultados.plAproveitado.toFixed(3)} kg aproveitados
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Custo Efetivo do Kg Limpo</span>
                  <span className="text-3xl font-black text-amber-950">R$ {salmaoResultados.custoKgLimpo.toFixed(2)}</span>
                  <span className="text-xs text-amber-800 block mt-1">
                    Custo Peça Bruta: R$ {salmaoResultados.custoTotalPeça.toFixed(2)}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fator de Correção (FC)</span>
                  <span className="text-3xl font-black text-slate-900">{salmaoResultados.fatorCorrecao}</span>
                  <span className="text-xs text-slate-500 block mt-1">
                    Perda de Carcaça: {salmaoResultados.perdaCarcaca.toFixed(3)} kg
                  </span>
                </div>
              </div>

              {/* Gráfico / Barra de Distribuição de Peso */}
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold text-slate-700 block">Composição do Peso Bruto ({salmaoForm.pesoBruto} kg):</span>
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
                  <div 
                    style={{ width: `${(salmaoForm.fileNobre / salmaoForm.pesoBruto) * 100}%` }} 
                    className="bg-amber-500 transition-all" 
                    title={`Filé Nobre: ${salmaoForm.fileNobre} kg`}
                  />
                  <div 
                    style={{ width: `${(salmaoForm.barrigaNobre / salmaoForm.pesoBruto) * 100}%` }} 
                    className="bg-rose-400 transition-all" 
                    title={`Barriga Haramasu: ${salmaoForm.barrigaNobre} kg`}
                  />
                  <div 
                    style={{ width: `${(salmaoForm.raspaEspinha / salmaoForm.pesoBruto) * 100}%` }} 
                    className="bg-purple-400 transition-all" 
                    title={`Raspa de Espinha: ${salmaoForm.raspaEspinha} kg`}
                  />
                  <div 
                    style={{ width: `${(salmaoResultados.perdaCarcaca / salmaoForm.pesoBruto) * 100}%` }} 
                    className="bg-slate-300 transition-all" 
                    title={`Carcaça / Cabeça (Perda): ${salmaoResultados.perdaCarcaca.toFixed(3)} kg`}
                  />
                </div>

                <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 pt-1">
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Filé Nobre: {((salmaoForm.fileNobre / salmaoForm.pesoBruto) * 100).toFixed(1)}%</span>
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Barriga: {((salmaoForm.barrigaNobre / salmaoForm.pesoBruto) * 100).toFixed(1)}%</span>
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Raspa Espinha: {((salmaoForm.raspaEspinha / salmaoForm.pesoBruto) * 100).toFixed(1)}%</span>
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Carcaça (Perda): {((salmaoResultados.perdaCarcaca / salmaoForm.pesoBruto) * 100).toFixed(1)}%</span>
                </div>
              </div>

              {/* Dica Operacional de Corte */}
              <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs text-amber-950 space-y-1">
                <strong className="font-bold flex items-center gap-1">
                  <ChefHat size={14} className="text-[#b86e00]" /> Dica Operacional para Sushi Chef / Cozinha:
                </strong>
                <p className="leading-relaxed">
                  Para maximizar o rendimento acima de 58%, utilize colher de sopa com borda fina rente à espinha dorsal para extração da raspa, e evite deixar excesso de carne na cabeça ao realizar o corte em V na nadadeira peitoral.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. CALCULADORA: ATUM FRESCO */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'atum' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Entrada de Pesagem do Lote</span>
              <h3 className="text-base font-extrabold text-slate-900">Atum Fresco (Corte em Lombo)</h3>
              <p className="text-[11px] text-slate-500">Benchmark técnico de excelência: 60% a 72%</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Bruto com Pele/Espinha (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={atumForm.pesoBruto}
                  onChange={(e) => setAtumForm({...atumForm, pesoBruto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Custo Bruto (R$/kg) *</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={atumForm.custoKgBruto}
                  onChange={(e) => setAtumForm({...atumForm, custoKgBruto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lombo Nobre Limpo (Akami/Sashimi) (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={atumForm.lomboNobre}
                  onChange={(e) => setAtumForm({...atumForm, lomboNobre: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sangacho Aproveitável (Grelhados/Tartar) (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={atumForm.sangacho}
                  onChange={(e) => setAtumForm({...atumForm, sangacho: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleSalvarTesteAtual}
                className="w-full mt-2 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Plus size={14} /> Salvar Teste no Histórico
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">Rendimento do Atum Fresco</h3>
                <span className="badge-legal bg-blue-100 text-blue-800 font-bold">
                  Rendimento Total: {atumResultados.rendimentoPercent}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Lombo Nobre Puro</span>
                  <span className="text-3xl font-black text-slate-900">{atumResultados.rendimentoLomboPuro}%</span>
                  <span className="text-xs text-slate-500 block mt-1">{atumForm.lomboNobre} kg de lombo nobre</span>
                </div>

                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Custo Efetivo Nobre</span>
                  <span className="text-3xl font-black text-blue-950">R$ {atumResultados.custoKgLomboNobre.toFixed(2)}</span>
                  <span className="text-xs text-blue-800 block mt-1">R$/kg de lombo exclusivo</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Perda (Pele & Espinhas)</span>
                  <span className="text-3xl font-black text-slate-900">{atumResultados.perdaPeleEspinha.toFixed(3)} <span className="text-base">kg</span></span>
                  <span className="text-xs text-slate-500 block mt-1">Subproduto não comestível</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. CALCULADORA: FILÉ MIGNON BOVINO */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'mignon' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Entrada de Pesagem do Lote</span>
              <h3 className="text-base font-extrabold text-slate-900">Filé Mignon Bovino Resfriado</h3>
              <p className="text-[11px] text-slate-500">Benchmark técnico de excelência: 80% a 87%</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Bruto da Peça Inteira (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={mignonForm.pesoBruto}
                  onChange={(e) => setMignonForm({...mignonForm, pesoBruto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Custo Bruto (R$/kg) *</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={mignonForm.custoKgBruto}
                  onChange={(e) => setMignonForm({...mignonForm, custoKgBruto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Medalhões Nobres (Tornedor/Chapa) (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={mignonForm.medalhaoNobre}
                  onChange={(e) => setMignonForm({...mignonForm, medalhaoNobre: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cordão & Pontas (Iscas / Strogonoff) (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={mignonForm.cordaoPonta}
                  onChange={(e) => setMignonForm({...mignonForm, cordaoPonta: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <button
                type="button"
                onClick={handleSalvarTesteAtual}
                className="w-full mt-2 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Plus size={14} /> Salvar Teste no Histórico
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">Rendimento do Filé Mignon</h3>
                <span className="badge-legal bg-emerald-100 text-emerald-800 font-bold">
                  Rendimento Total: {mignonResultados.rendimentoTotalPercent}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">FC Medalhão Nobre</span>
                  <span className="text-3xl font-black text-slate-900">{mignonResultados.fcMedalhaoNobre}</span>
                  <span className="text-xs text-slate-500 block mt-1">FC Peça Bruta / Medalhão</span>
                </div>

                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                  <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">Custo Real Medalhão</span>
                  <span className="text-3xl font-black text-rose-950">R$ {mignonResultados.custoKgMedalhao.toFixed(2)}</span>
                  <span className="text-xs text-rose-800 block mt-1">Por kg de corte nobre</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sebo / Descarte</span>
                  <span className="text-3xl font-black text-slate-900">{mignonResultados.seboDescarte.toFixed(3)} <span className="text-base">kg</span></span>
                  <span className="text-xs text-slate-500 block mt-1">Tecido conjuntivo não aproveitável</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. CALCULADORA: CAMARÃO (TESTE DE GLAZEAMENTO - IN MAPA 23/2019) */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'camarao' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Auditoria Legal de Pescados</span>
              <h3 className="text-base font-extrabold text-slate-900">Teste de Glazeamento (IN MAPA 23/19)</h3>
              <p className="text-[11px] text-slate-500">Limite legal máximo: 14,0% de água de degelo</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Congelado com Gelo (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={camaraoForm.pesoCongelado}
                  onChange={(e) => setCamaraoForm({...camaraoForm, pesoCongelado: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Descongelado e Escorrido (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={camaraoForm.pesoDescongeladoEscorrido}
                  onChange={(e) => setCamaraoForm({...camaraoForm, pesoDescongeladoEscorrido: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-teal-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Preço Faturado do Pacote (R$) *</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={camaraoForm.precoPacote}
                  onChange={(e) => setCamaraoForm({...camaraoForm, precoPacote: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <button
                type="button"
                onClick={handleSalvarTesteAtual}
                className="w-full mt-2 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Plus size={14} /> Salvar Teste no Histórico
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">Resultado do Teste de Glazeamento</h3>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider self-start sm:self-auto ${
                  camaraoResultados.conforme 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}>
                  {camaraoResultados.conforme ? '✓ CONFORME (IN MAPA 23/2019)' : '⚠️ NÃO CONFORME - Glazeamento Excessivo'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Água de Glazeamento</span>
                  <span className={`text-3xl font-black ${camaraoResultados.conforme ? 'text-slate-900' : 'text-rose-700'}`}>
                    {camaraoResultados.percentualGlazeamento}%
                  </span>
                  <span className="text-xs text-slate-500 block mt-1">Limite Máximo Legal: 14.0%</span>
                </div>

                <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
                  <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">Custo Real por Kg Real</span>
                  <span className="text-3xl font-black text-teal-950">R$ {camaraoResultados.custoRealKgCamarao.toFixed(2)}</span>
                  <span className="text-xs text-teal-800 block mt-1">Após descongelamento</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Perda em Água</span>
                  <span className="text-3xl font-black text-slate-900">{camaraoResultados.perdaAguaGelo.toFixed(3)} <span className="text-base">kg</span></span>
                  <span className="text-xs text-slate-500 block mt-1">Gelo líquido escorrido</span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong>Base Legal:</strong> A Instrução Normativa MAPA nº 23/2019 estabelece que o camarão congelado não pode conter mais de 14% de peso em água de congelamento/glazeamento. Se o teste acusar valor superior, o lote deve ser glosado ou o fornecedor notificado por sobrepeso artificial de gelo.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. CALCULADORA: POLVO (FATOR DE COCÇÃO - FCc) */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'polvo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Culinária Térmica</span>
              <h3 className="text-base font-extrabold text-slate-900">Fator de Cocção do Polvo (FCc)</h3>
              <p className="text-[11px] text-slate-500">Benchmark técnico: FCc 0.45 a 0.55</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Crú Limpo (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={polvoForm.pesoCruLimpo}
                  onChange={(e) => setPolvoForm({...polvoForm, pesoCruLimpo: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Peso Cozido Escorrido (kg) *</label>
                <input 
                  type="number" 
                  step="0.001"
                  value={polvoForm.pesoCozidoEscorrido}
                  onChange={(e) => setPolvoForm({...polvoForm, pesoCozidoEscorrido: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-indigo-950"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Custo Crú (R$/kg) *</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={polvoForm.custoKgCru}
                  onChange={(e) => setPolvoForm({...polvoForm, custoKgCru: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <button
                type="button"
                onClick={handleSalvarTesteAtual}
                className="w-full mt-2 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Plus size={14} /> Salvar Teste no Histórico
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-base font-extrabold text-slate-900">Resultado do Fator de Cocção (FCc)</h3>
                <span className="badge-legal bg-indigo-100 text-indigo-800 font-bold">
                  FCc: {polvoResultados.fatorCoccao}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fator de Cocção (FCc)</span>
                  <span className="text-3xl font-black text-slate-900">{polvoResultados.fatorCoccao}</span>
                  <span className="text-xs text-slate-500 block mt-1">Peso Cozido / Peso Crú</span>
                </div>

                <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                  <span className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider block">Custo do Kg Cozido</span>
                  <span className="text-3xl font-black text-indigo-950">R$ {polvoResultados.custoKgCozido.toFixed(2)}</span>
                  <span className="text-xs text-indigo-800 block mt-1">Base para Ficha Técnica</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Encolhimento Térmico</span>
                  <span className="text-3xl font-black text-slate-900">{polvoResultados.perdaTermicaPercent}%</span>
                  <span className="text-xs text-slate-500 block mt-1">Retração de colágeno natural</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HISTÓRICO DE AUDITORIA DE RENDIMENTOS NA UNIDADE */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Histórico de Testes de Rendimento Realizados</h3>
            <p className="text-xs text-slate-500">Rastreabilidade metrológica de cortes e compras por lote</p>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {historicoTestes.length} teste(s) registrados
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Data</th>
                <th className="py-2.5 px-3">Proteína</th>
                <th className="py-2.5 px-3">Lote</th>
                <th className="py-2.5 px-3">Operador</th>
                <th className="py-2.5 px-2 text-center">Peso Bruto</th>
                <th className="py-2.5 px-2 text-center">Peso Limpo/Cozido</th>
                <th className="py-2.5 px-2 text-center">Rendimento</th>
                <th className="py-2.5 px-3 text-right">Custo Efetivo</th>
                <th className="py-2.5 px-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {historicoTestes.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3 font-semibold text-slate-700">{h.data}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{h.proteina}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{h.lote}</td>
                  <td className="py-2.5 px-3 text-slate-600">{h.operador}</td>
                  <td className="py-2.5 px-2 text-center text-slate-800">{h.pesoBruto}</td>
                  <td className="py-2.5 px-2 text-center font-bold text-slate-900">{h.pesoLimpo}</td>
                  <td className="py-2.5 px-2 text-center font-black text-amber-700">{h.rendimento}</td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-900">{h.custoEfetivoKg}</td>
                  <td className="py-2.5 px-2 text-center">
                    <span className="badge-legal bg-emerald-100 text-emerald-800 text-[10px]">
                      Conforme
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
