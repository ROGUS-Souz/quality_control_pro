import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Trash2,
  X
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export default function RendimentoProteinasPage() {
  const { user, roleAtiva } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';
  const navigate = useNavigate();

  const handleEnviarParaDescarte = (itemNome, pesoPerdaKg, custoKg, motivo = 'sobra_suja') => {
    navigate('/checklists/descarte', {
      state: {
        prefill: {
          item: `Aparas / Carcaça de ${itemNome}`,
          categoria: 'Proteínas / Carnes',
          quantidade: Number(pesoPerdaKg || 0).toFixed(3),
          unidade: 'kg',
          custoUnitario: Number(custoKg || 0).toFixed(2),
          motivoId: motivo,
          observacao: `Gerado automaticamente pelo teste de rendimento de ${itemNome}.`
        }
      }
    });
  };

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
        <div className="space-y-4 animate-fadeIn">
          {/* Resumo Executivo em Tempo Real (Visível no topo no Mobile) */}
          <div className="lg:hidden p-3.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                <Sparkles size={12} /> Resumo Operacional em Tempo Real
              </span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                salmaoResultados.status === 'excelente' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
                salmaoResultados.status === 'adequado' ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' :
                'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}>
                Rendimento: {salmaoResultados.rendimentoPercent}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/10">
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-slate-400 block font-semibold">Limpo Total</span>
                <strong className="text-white text-xs">{salmaoResultados.plAproveitado.toFixed(3)} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-rose-300 block font-semibold">Perda Carcaça</span>
                <strong className="text-rose-400 text-xs">{salmaoResultados.perdaCarcaca.toFixed(3)} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-amber-300 block font-semibold">Custo/kg Limpo</span>
                <strong className="text-amber-400 text-xs">R$ {salmaoResultados.custoKgLimpo.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Formulário de Entradas */}
            <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Entrada de Pesagem do Lote</span>
                <h3 className="text-base font-extrabold text-slate-900">Salmão Fresco Eviscerado</h3>
                <p className="text-[11px] text-slate-500">Benchmark técnico de excelência: 55% a 62%</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Peso Bruto (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={salmaoForm.pesoBruto}
                      onChange={(e) => setSalmaoForm({...salmaoForm, pesoBruto: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Custo Bruto (R$/kg) *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={salmaoForm.custoKgBruto}
                      onChange={(e) => setSalmaoForm({...salmaoForm, custoKgBruto: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-700 block mb-2">Desmembramento dos Subprodutos Limpos:</span>
                  
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between items-center text-[11px] font-semibold text-slate-600 mb-0.5">
                        <span>Filé Nobre Limpo (kg)</span>
                        <span className="font-mono text-amber-700 font-bold">
                          {salmaoForm.pesoBruto > 0 ? ((salmaoForm.fileNobre / salmaoForm.pesoBruto) * 100).toFixed(1) : 0}%
                        </span>
                      </div>
                      <input 
                        type="number" 
                        step="0.001"
                        value={salmaoForm.fileNobre}
                        onChange={(e) => setSalmaoForm({...salmaoForm, fileNobre: e.target.value})}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-[11px] font-semibold text-slate-600 mb-0.5">
                        <span>Barriga Nobre / Haramasu (kg)</span>
                        <span className="font-mono text-rose-700 font-bold">
                          {salmaoForm.pesoBruto > 0 ? ((salmaoForm.barrigaNobre / salmaoForm.pesoBruto) * 100).toFixed(1) : 0}%
                        </span>
                      </div>
                      <input 
                        type="number" 
                        step="0.001"
                        value={salmaoForm.barrigaNobre}
                        onChange={(e) => setSalmaoForm({...salmaoForm, barrigaNobre: e.target.value})}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-[11px] font-semibold text-slate-600 mb-0.5">
                        <span>Raspa de Espinha / Tartar (kg)</span>
                        <span className="font-mono text-purple-700 font-bold">
                          {salmaoForm.pesoBruto > 0 ? ((salmaoForm.raspaEspinha / salmaoForm.pesoBruto) * 100).toFixed(1) : 0}%
                        </span>
                      </div>
                      <input 
                        type="number" 
                        step="0.001"
                        value={salmaoForm.raspaEspinha}
                        onChange={(e) => setSalmaoForm({...salmaoForm, raspaEspinha: e.target.value})}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                      />
                    </div>
                  </div>
                </div>

                {/* Bloco Integrado de Perdas / Quebra de Carcaça */}
                <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                      <AlertTriangle size={13} className="text-rose-600" />
                      Carcaça, Cabeça e Espinhas:
                    </span>
                    <strong className="text-xs font-black text-rose-700">
                      {salmaoResultados.perdaCarcaca.toFixed(3)} kg ({salmaoForm.pesoBruto > 0 ? ((salmaoResultados.perdaCarcaca / salmaoForm.pesoBruto) * 100).toFixed(1) : 0}%)
                    </strong>
                  </div>
                  <div className="text-[11px] text-rose-800 flex justify-between font-medium">
                    <span>Prejuízo da quebra em carcaça:</span>
                    <strong className="font-bold">R$ {(salmaoResultados.perdaCarcaca * (parseFloat(salmaoForm.custoKgBruto) || 0)).toFixed(2)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleEnviarParaDescarte('Salmão Fresco (Carcaça/Espinhas)', salmaoResultados.perdaCarcaca, salmaoForm.custoKgBruto)}
                    className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  >
                    <Trash2 size={12} />
                    Lançar Perda no Módulo de Descarte
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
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
                <span className="text-xs font-bold text-slate-700 block">Composição do Peso Bruto ({salmaoForm.pesoBruto || 0} kg):</span>
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
                  <div 
                    style={{ width: `${salmaoForm.pesoBruto > 0 ? ((parseFloat(salmaoForm.fileNobre) || 0) / parseFloat(salmaoForm.pesoBruto)) * 100 : 0}%` }} 
                    className="bg-amber-500 transition-all" 
                    title={`Filé Nobre: ${salmaoForm.fileNobre || 0} kg`}
                  />
                  <div 
                    style={{ width: `${salmaoForm.pesoBruto > 0 ? ((parseFloat(salmaoForm.barrigaNobre) || 0) / parseFloat(salmaoForm.pesoBruto)) * 100 : 0}%` }} 
                    className="bg-rose-400 transition-all" 
                    title={`Barriga Haramasu: ${salmaoForm.barrigaNobre || 0} kg`}
                  />
                  <div 
                    style={{ width: `${salmaoForm.pesoBruto > 0 ? ((parseFloat(salmaoForm.raspaEspinha) || 0) / parseFloat(salmaoForm.pesoBruto)) * 100 : 0}%` }} 
                    className="bg-purple-400 transition-all" 
                    title={`Raspa de Espinha: ${salmaoForm.raspaEspinha || 0} kg`}
                  />
                  <div 
                    style={{ width: `${salmaoForm.pesoBruto > 0 ? ((salmaoResultados.perdaCarcaca || 0) / parseFloat(salmaoForm.pesoBruto)) * 100 : 0}%` }} 
                    className="bg-slate-300 transition-all" 
                    title={`Carcaça / Cabeça (Perda): ${(salmaoResultados.perdaCarcaca || 0).toFixed(3)} kg`}
                  />
                </div>

                <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 pt-1">
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Filé Nobre: {salmaoForm.pesoBruto > 0 ? (((parseFloat(salmaoForm.fileNobre) || 0) / parseFloat(salmaoForm.pesoBruto)) * 100).toFixed(1) : 0}%</span>
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Barriga: {salmaoForm.pesoBruto > 0 ? (((parseFloat(salmaoForm.barrigaNobre) || 0) / parseFloat(salmaoForm.pesoBruto)) * 100).toFixed(1) : 0}%</span>
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Raspa Espinha: {salmaoForm.pesoBruto > 0 ? (((parseFloat(salmaoForm.raspaEspinha) || 0) / parseFloat(salmaoForm.pesoBruto)) * 100).toFixed(1) : 0}%</span>
                  <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Carcaça (Perda): {salmaoForm.pesoBruto > 0 ? (((salmaoResultados.perdaCarcaca || 0) / parseFloat(salmaoForm.pesoBruto)) * 100).toFixed(1) : 0}%</span>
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
      </div>
    )}

      {/* ========================================================================= */}
      {/* 2. CALCULADORA: ATUM FRESCO */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'atum' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Resumo Executivo em Tempo Real (Mobile) */}
          <div className="lg:hidden p-3.5 bg-gradient-to-r from-blue-950 to-slate-900 text-white rounded-2xl shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-400 flex items-center gap-1">
                <Sparkles size={12} /> Resumo Operacional em Tempo Real
              </span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                atumResultados.status === 'excelente' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
                atumResultados.status === 'adequado' ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' :
                'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}>
                Rendimento: {atumResultados.rendimentoPercent}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/10">
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-slate-400 block font-semibold">Lombo Nobre</span>
                <strong className="text-white text-xs">{atumForm.lomboNobre} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-rose-300 block font-semibold">Perda Pele/Espinha</span>
                <strong className="text-rose-400 text-xs">{atumResultados.perdaPeleEspinha.toFixed(3)} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-sky-300 block font-semibold">Custo/kg Nobre</span>
                <strong className="text-sky-400 text-xs">R$ {atumResultados.custoKgLomboNobre.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Entrada de Pesagem do Lote</span>
                <h3 className="text-base font-extrabold text-slate-900">Atum Fresco (Corte em Lombo)</h3>
                <p className="text-[11px] text-slate-500">Benchmark técnico de excelência: 60% a 72%</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Peso Bruto (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={atumForm.pesoBruto}
                      onChange={(e) => setAtumForm({...atumForm, pesoBruto: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Custo Bruto (R$/kg) *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={atumForm.custoKgBruto}
                      onChange={(e) => setAtumForm({...atumForm, custoKgBruto: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Lombo Nobre Limpo (Akami/Sashimi) (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={atumForm.lomboNobre}
                      onChange={(e) => setAtumForm({...atumForm, lomboNobre: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Sangacho Aproveitável (Grelhados/Tartar) (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={atumForm.sangacho}
                      onChange={(e) => setAtumForm({...atumForm, sangacho: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                    />
                  </div>
                </div>

                {/* Bloco Integrado de Perdas de Atum */}
                <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                      <AlertTriangle size={13} className="text-rose-600" />
                      Pele, Sangacho Inaproveitável e Espinhas:
                    </span>
                    <strong className="text-xs font-black text-rose-700">
                      {atumResultados.perdaPeleEspinha.toFixed(3)} kg ({atumForm.pesoBruto > 0 ? ((atumResultados.perdaPeleEspinha / atumForm.pesoBruto) * 100).toFixed(1) : 0}%)
                    </strong>
                  </div>
                  <div className="text-[11px] text-rose-800 flex justify-between font-medium">
                    <span>Prejuízo da quebra não aproveitável:</span>
                    <strong className="font-bold">R$ {(atumResultados.perdaPeleEspinha * (parseFloat(atumForm.custoKgBruto) || 0)).toFixed(2)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleEnviarParaDescarte('Atum Fresco (Pele e Espinhas)', atumResultados.perdaPeleEspinha, atumForm.custoKgBruto)}
                    className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  >
                    <Trash2 size={12} />
                    Lançar Perda no Módulo de Descarte
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Fornecedor</label>
                    <input 
                      type="text" 
                      value={atumForm.fornecedor}
                      onChange={(e) => setAtumForm({...atumForm, fornecedor: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Lote / NF</label>
                    <input 
                      type="text" 
                      value={atumForm.lote}
                      onChange={(e) => setAtumForm({...atumForm, lote: e.target.value})}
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

                {/* Dica Operacional */}
                <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200 text-xs text-blue-950 space-y-1">
                  <strong className="font-bold flex items-center gap-1">
                    <ChefHat size={14} className="text-blue-700" /> Dica Operacional para Sangacho de Atum:
                  </strong>
                  <p className="leading-relaxed">
                    O sangacho possui mioglobina densa e oxida rapidamente. Se não for aproveitado no mesmo turno para pratos quentes (como grelhados, recheios de harumaki ou cozidos), deve ser descartado com registro imediato para evitar risco microbiológico e alteração sensorial.
                  </p>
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
        <div className="space-y-4 animate-fadeIn">
          {/* Resumo Executivo em Tempo Real (Mobile) */}
          <div className="lg:hidden p-3.5 bg-gradient-to-r from-rose-950 to-slate-900 text-white rounded-2xl shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-400 flex items-center gap-1">
                <Sparkles size={12} /> Resumo Operacional em Tempo Real
              </span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                mignonResultados.status === 'excelente' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
                mignonResultados.status === 'adequado' ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' :
                'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}>
                Rendimento: {mignonResultados.rendimentoTotalPercent}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/10">
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-slate-400 block font-semibold">Medalhões</span>
                <strong className="text-white text-xs">{mignonForm.medalhaoNobre} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-rose-300 block font-semibold">Sebo / Perda</span>
                <strong className="text-rose-400 text-xs">{mignonResultados.seboDescarte.toFixed(3)} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-rose-300 block font-semibold">Custo/kg Medalhão</span>
                <strong className="text-rose-400 text-xs">R$ {mignonResultados.custoKgMedalhao.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Entrada de Pesagem do Lote</span>
                <h3 className="text-base font-extrabold text-slate-900">Filé Mignon Bovino Resfriado</h3>
                <p className="text-[11px] text-slate-500">Benchmark técnico de excelência: 80% a 87%</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Peso Bruto (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={mignonForm.pesoBruto}
                      onChange={(e) => setMignonForm({...mignonForm, pesoBruto: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Custo Bruto (R$/kg) *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={mignonForm.custoKgBruto}
                      onChange={(e) => setMignonForm({...mignonForm, custoKgBruto: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-rose-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Medalhões Nobres (Tornedor/Chapa) (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={mignonForm.medalhaoNobre}
                      onChange={(e) => setMignonForm({...mignonForm, medalhaoNobre: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Cordão & Pontas (Iscas / Strogonoff) (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={mignonForm.cordaoPonta}
                      onChange={(e) => setMignonForm({...mignonForm, cordaoPonta: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                    />
                  </div>
                </div>

                {/* Bloco Integrado de Perdas de Mignon */}
                <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                      <AlertTriangle size={13} className="text-rose-600" />
                      Sebo, Membrana e Tecido Conjuntivo:
                    </span>
                    <strong className="text-xs font-black text-rose-700">
                      {mignonResultados.seboDescarte.toFixed(3)} kg ({mignonForm.pesoBruto > 0 ? ((mignonResultados.seboDescarte / mignonForm.pesoBruto) * 100).toFixed(1) : 0}%)
                    </strong>
                  </div>
                  <div className="text-[11px] text-rose-800 flex justify-between font-medium">
                    <span>Prejuízo da quebra em sebo:</span>
                    <strong className="font-bold">R$ {(mignonResultados.seboDescarte * (parseFloat(mignonForm.custoKgBruto) || 0)).toFixed(2)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleEnviarParaDescarte('Filé Mignon (Sebo e Aparas Descartadas)', mignonResultados.seboDescarte, mignonForm.custoKgBruto)}
                    className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  >
                    <Trash2 size={12} />
                    Lançar Perda no Módulo de Descarte
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Fornecedor</label>
                    <input 
                      type="text" 
                      value={mignonForm.fornecedor}
                      onChange={(e) => setMignonForm({...mignonForm, fornecedor: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Lote / NF</label>
                    <input 
                      type="text" 
                      value={mignonForm.lote}
                      onChange={(e) => setMignonForm({...mignonForm, lote: e.target.value})}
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

                {/* Dica Operacional */}
                <div className="p-3.5 bg-rose-50/70 rounded-xl border border-rose-200 text-xs text-rose-950 space-y-1">
                  <strong className="font-bold flex items-center gap-1">
                    <ChefHat size={14} className="text-rose-700" /> Dica Operacional de Aproveitamento do Cordão:
                  </strong>
                  <p className="leading-relaxed">
                    O cordão do filé mignon é excelente para iscas de carne, picadinho e estrogonofe. Separar rigorosamente os medalhões do cordão garante a padronização de gramatura dos pratos principais e eleva a margem de contribuição.
                  </p>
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
        <div className="space-y-4 animate-fadeIn">
          {/* Resumo Executivo em Tempo Real (Mobile) */}
          <div className="lg:hidden p-3.5 bg-gradient-to-r from-teal-950 to-slate-900 text-white rounded-2xl shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-teal-400 flex items-center gap-1">
                <Sparkles size={12} /> Auditoria Legal MAPA em Tempo Real
              </span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                camaraoResultados.conforme ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
                'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}>
                {camaraoResultados.percentualGlazeamento}% de Gelo ({camaraoResultados.conforme ? 'Conforme' : 'Irregular'})
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/10">
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-slate-400 block font-semibold">Peso Drenado</span>
                <strong className="text-white text-xs">{camaraoForm.pesoDescongeladoEscorrido} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-rose-300 block font-semibold">Gelo Perdido</span>
                <strong className="text-rose-400 text-xs">{camaraoResultados.perdaAguaGelo.toFixed(3)} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-teal-300 block font-semibold">Custo Real/kg</span>
                <strong className="text-teal-400 text-xs">R$ {camaraoResultados.custoRealKgCamarao.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Auditoria Legal de Pescados</span>
                <h3 className="text-base font-extrabold text-slate-900">Teste de Glazeamento (IN MAPA 23/19)</h3>
                <p className="text-[11px] text-slate-500">Limite legal máximo: 14,0% de água de degelo</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Peso Congelado (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={camaraoForm.pesoCongelado}
                      onChange={(e) => setCamaraoForm({...camaraoForm, pesoCongelado: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Preço Pacote (R$) *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={camaraoForm.precoPacote}
                      onChange={(e) => setCamaraoForm({...camaraoForm, precoPacote: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Peso Descongelado e Escorrido (kg) *</label>
                  <input 
                    type="number" 
                    step="0.001"
                    value={camaraoForm.pesoDescongeladoEscorrido}
                    onChange={(e) => setCamaraoForm({...camaraoForm, pesoDescongeladoEscorrido: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-teal-900 focus:border-teal-500"
                  />
                </div>

                {/* Bloco Integrado de Perdas em Água / Glazeamento */}
                <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                      <AlertTriangle size={13} className="text-rose-600" />
                      Água de Gelo Perdida (Degelo):
                    </span>
                    <strong className="text-xs font-black text-rose-700">
                      {camaraoResultados.perdaAguaGelo.toFixed(3)} kg ({camaraoResultados.percentualGlazeamento}%)
                    </strong>
                  </div>
                  <div className="text-[11px] text-rose-800 flex justify-between font-medium">
                    <span>Prejuízo pago por água líquida:</span>
                    <strong className="font-bold">
                      R$ {((camaraoResultados.perdaAguaGelo || 0) * ((parseFloat(camaraoForm.precoPacote) || 0) / (parseFloat(camaraoForm.pesoCongelado) || 1))).toFixed(2)}
                    </strong>
                  </div>
                  {!camaraoResultados.conforme && (
                    <button
                      type="button"
                      onClick={() => handleEnviarParaDescarte(
                        'Camarão Congelado (Excesso de Glazeamento/Água)', 
                        camaraoResultados.perdaAguaGelo || 0, 
                        ((parseFloat(camaraoForm.precoPacote) || 0) / (parseFloat(camaraoForm.pesoCongelado) || 1))
                      )}
                      className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold text-[11px] rounded-lg flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                    >
                      <Trash2 size={12} />
                      Lançar Glosa/Perda no Módulo de Descarte
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Fornecedor</label>
                    <input 
                      type="text" 
                      value={camaraoForm.fornecedor}
                      onChange={(e) => setCamaraoForm({...camaraoForm, fornecedor: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Lote / NF</label>
                    <input 
                      type="text" 
                      value={camaraoForm.lote}
                      onChange={(e) => setCamaraoForm({...camaraoForm, lote: e.target.value})}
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
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. CALCULADORA: POLVO (FATOR DE COCÇÃO - FCc) */}
      {/* ========================================================================= */}
      {proteinaAtiva === 'polvo' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Resumo Executivo em Tempo Real (Mobile) */}
          <div className="lg:hidden p-3.5 bg-gradient-to-r from-purple-950 to-slate-900 text-white rounded-2xl shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-400 flex items-center gap-1">
                <Sparkles size={12} /> Culinária Térmica em Tempo Real
              </span>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                polvoResultados.status === 'excelente' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' :
                polvoResultados.status === 'adequado' ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' :
                'bg-rose-500/20 text-rose-300 border border-rose-400/30'
              }`}>
                FCc: {polvoResultados.fatorCoccao}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/10">
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-slate-400 block font-semibold">Peso Cozido</span>
                <strong className="text-white text-xs">{polvoForm.pesoCozidoEscorrido} kg</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-rose-300 block font-semibold">Encolhimento</span>
                <strong className="text-rose-400 text-xs">{polvoResultados.perdaTermicaPercent}%</strong>
              </div>
              <div className="bg-white/5 p-2 rounded-xl">
                <span className="text-[9px] text-purple-300 block font-semibold">Custo/kg Cozido</span>
                <strong className="text-purple-400 text-xs">R$ {polvoResultados.custoKgCozido.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Culinária Térmica</span>
                <h3 className="text-base font-extrabold text-slate-900">Fator de Cocção do Polvo (FCc)</h3>
                <p className="text-[11px] text-slate-500">Benchmark técnico: FCc 0.45 a 0.55</p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Peso Crú Limpo (kg) *</label>
                    <input 
                      type="number" 
                      step="0.001"
                      value={polvoForm.pesoCruLimpo}
                      onChange={(e) => setPolvoForm({...polvoForm, pesoCruLimpo: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Custo Crú (R$/kg) *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={polvoForm.custoKgCru}
                      onChange={(e) => setPolvoForm({...polvoForm, custoKgCru: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Peso Cozido Escorrido (kg) *</label>
                  <input 
                    type="number" 
                    step="0.001"
                    value={polvoForm.pesoCozidoEscorrido}
                    onChange={(e) => setPolvoForm({...polvoForm, pesoCozidoEscorrido: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-indigo-950 focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Fornecedor</label>
                    <input 
                      type="text" 
                      value={polvoForm.fornecedor}
                      onChange={(e) => setPolvoForm({...polvoForm, fornecedor: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Lote / NF</label>
                    <input 
                      type="text" 
                      value={polvoForm.lote}
                      onChange={(e) => setPolvoForm({...polvoForm, lote: e.target.value})}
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

                {/* Dica Operacional */}
                <div className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-200 text-xs text-indigo-950 space-y-1">
                  <strong className="font-bold flex items-center gap-1">
                    <ChefHat size={14} className="text-indigo-700" /> Dica de Cocção de Polvo:
                  </strong>
                  <p className="leading-relaxed">
                    Mergulhar o polvo 3 vezes em água fervente antes do cozimento ("susto do polvo") enrijece a pele externa e retém o colágeno interno. Evitar fervura tumultuosa (manter em fogo baixo/simmering) para evitar perda de peso superior a 55%.
                  </p>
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

        {/* Mobile View: Cards Resumo */}
        <div className="md:hidden space-y-3">
          {historicoTestes.map((h) => (
            <div key={h.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{h.proteina}</span>
                <span className="badge-legal bg-emerald-100 text-emerald-800 text-[10px] font-bold">Conforme</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 text-[11px]">
                <span>Data: <strong className="text-slate-700">{h.data}</strong></span>
                <span>Lote: <strong className="font-mono text-slate-700">{h.lote}</strong></span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-200/60">
                <div className="bg-white p-2 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 block font-medium">Bruto</span>
                  <strong className="text-slate-800 text-xs">{h.pesoBruto}</strong>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-slate-400 block font-medium">Limpo/Cozido</span>
                  <strong className="text-slate-900 text-xs">{h.pesoLimpo}</strong>
                </div>
                <div className="bg-white p-2 rounded-lg border border-slate-100">
                  <span className="text-[10px] text-amber-700 block font-medium">Rendimento</span>
                  <strong className="text-amber-700 text-xs">{h.rendimento}</strong>
                </div>
              </div>
              <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-200/40">
                <span className="text-slate-500">Operador: {h.operador}</span>
                <span className="font-black text-slate-900">{h.custoEfetivoKg}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop View: Tabela */}
        <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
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
