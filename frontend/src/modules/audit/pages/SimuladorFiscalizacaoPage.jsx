import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Camera, 
  Printer, 
  Save, 
  RotateCcw, 
  FileText, 
  Building2, 
  Calendar, 
  UserCheck, 
  Sparkles, 
  ChevronRight, 
  Clock, 
  Award, 
  Layers, 
  Eye, 
  FileCheck,
  ChevronDown
} from 'lucide-react';
import EvidenceUploader from '../../checklists/components/EvidenceUploader';
import { useAuth } from '../../../context/AuthContext';
import { supabase } from '../../../services/supabase';

export default function SimuladorFiscalizacaoPage() {
  const { user, activeRestaurant } = useAuth();
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const [dataAuditoria] = useState(new Date().toISOString().split('T')[0]);
  const [auditorNome, setAuditorNome] = useState(user?.name || 'Nutricionista RT / Auditor de Qualidade');
  const [setorAtivo, setSetorAtivo] = useState('todos'); // 'todos' | 'recepcao' | 'armazenamento' | 'preparo' | 'manipuladores' | 'residuos' | 'documentacao'
  const [confirmandoReset, setConfirmandoReset] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // 21 Itens Oficiais da RDC 216/04 e Roteiro Oficial VISA-RIO
  const [itens, setItens] = useState([
    // SETOR 1: RECEPÇÃO E DOCAS
    {
      id: 1,
      setor: 'recepcao',
      setorNome: '1. Recepção de Matérias-Primas',
      codigo: 'REC-01',
      titulo: 'Higiene do Veículo de Transporte e Fornecedores',
      criterio: 'Veículo de entrega limpo, sem odores estranhos, vetores ou transporte conjunto de produtos tóxicos/químicos.',
      baseLegal: 'RDC 216/04 Item 4.1.2',
      peso: 2, // 4: Imprescindível, 2: Necessário, 1: Recomendável
      status: null, // 'C' | 'NC' | 'NA' | null
      observacao: '',
      foto: null
    },
    {
      id: 2,
      setor: 'recepcao',
      setorNome: '1. Recepção de Matérias-Primas',
      codigo: 'REC-02',
      titulo: 'Temperatura no Ato do Recebimento (Cadeia do Frio)',
      criterio: 'Pescados resfriados a 0°C - 2°C (com gelo), carnes resfriadas ≤ 4°C e congelados ≤ -18°C conferidos e registrados.',
      baseLegal: 'RDC 216/04 Item 4.1.3 & Portaria CVS 5/13',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 3,
      setor: 'recepcao',
      setorNome: '1. Recepção de Matérias-Primas',
      codigo: 'REC-03',
      titulo: 'Integridade de Embalagens e Registro SIF/SIM/SIE',
      criterio: 'Alimentos de origem animal com selo de inspeção federal/estadual/municipal oficial. Embalagens íntegras, sem amassados, estufamentos ou ferrugem.',
      baseLegal: 'RDC 216/04 Item 4.1.4',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },

    // SETOR 2: ARMAZENAMENTO E CÂMARAS FRIGORÍFICAS
    {
      id: 4,
      setor: 'armazenamento',
      setorNome: '2. Armazenamento e Câmaras Frias',
      codigo: 'ARM-01',
      titulo: 'Separação e Prevenção de Contaminação Cruzada',
      criterio: 'Alimentos prontos para consumo nas prateleiras superiores; crus e carnes nas prateleiras inferiores. Separação rigorosa de aves, bovinos e pescados.',
      baseLegal: 'RDC 216/04 Item 4.2.3',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 5,
      setor: 'armazenamento',
      setorNome: '2. Armazenamento e Câmaras Frias',
      codigo: 'ARM-02',
      titulo: 'Afastamento do Piso, Paredes e Teto',
      criterio: 'Alimentos sobre estrados/paletes plásticos laváveis a ≥ 15 cm do piso, afastados das paredes para permitir circulação do ar e higienização.',
      baseLegal: 'RDC 216/04 Item 4.1.5',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 6,
      setor: 'armazenamento',
      setorNome: '2. Armazenamento e Câmaras Frias',
      codigo: 'ARM-03',
      titulo: 'Rotulagem Secundária e Controle de Validade (FEFO)',
      criterio: 'Todos os alimentos abertos ou fracionados identificados com etiqueta legível contendo nome do produto, data de abertura, nova data de validade e responsável.',
      baseLegal: 'RDC 216/04 Item 4.1.7',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 7,
      setor: 'armazenamento',
      setorNome: '2. Armazenamento e Câmaras Frias',
      codigo: 'ARM-04',
      titulo: 'Termostatos, Calibração e Higiene das Câmaras/Freezers',
      criterio: 'Termômetros calibrados, ausência de gelo excessivo ou condensação sobre os alimentos, vedação de borracha das portas em perfeito estado.',
      baseLegal: 'RDC 216/04 Item 4.3.2',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },

    // SETOR 3: PRÉ-PREPARO E COCÇÃO
    {
      id: 8,
      setor: 'preparo',
      setorNome: '3. Pré-Preparo e Cocção Térmica',
      codigo: 'COC-01',
      titulo: 'Temperatura Interna de Cocção Segura (PCC)',
      criterio: 'O tratamento térmico deve assegurar que todas as partes do alimento atinjam a temperatura mínima de 70°C (ou 65°C por 15 min / 74°C instantâneo).',
      baseLegal: 'RDC 216/04 Item 4.8.7',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 9,
      setor: 'preparo',
      setorNome: '3. Pré-Preparo e Cocção Térmica',
      codigo: 'COC-02',
      titulo: 'Higienização de Hortifrúti e Desinfecção Clorada',
      criterio: 'Vegetais consumidos crus lavados folha a folha e imersos em solução clorada de 100 a 200 ppm por 15 minutos, seguida de enxágue em água potável.',
      baseLegal: 'RDC 216/04 Item 4.8.6',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 10,
      setor: 'preparo',
      setorNome: '3. Pré-Preparo e Cocção Térmica',
      codigo: 'COC-03',
      titulo: 'Controle de Qualidade do Óleo e Gordura de Fritura',
      criterio: 'Óleo aquecido a no máximo 180°C. Substituição imediata quando houver alteração evidente de cor, odor, fumaça precoce ou compostos polares totais > 25%.',
      baseLegal: 'RDC 216/04 Item 4.8.9',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 11,
      setor: 'preparo',
      setorNome: '3. Pré-Preparo e Cocção Térmica',
      codigo: 'COC-04',
      titulo: 'Bancadas de Inox, Tábuas de Corte e Utensílios',
      criterio: 'Bancadas lisas e impermeáveis em aço inox. Tábuas de corte de polietileno em bom estado (sem ranhuras profundas) e diferenciadas por cor.',
      baseLegal: 'RDC 216/04 Item 4.1.15',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },

    // SETOR 4: HIGIENE DOS MANIPULADORES
    {
      id: 12,
      setor: 'manipuladores',
      setorNome: '4. Higiene dos Manipuladores',
      codigo: 'MAN-01',
      titulo: 'Uniformes, Toucas e Calçados Fechados',
      criterio: 'Uniformes limpos, de cor clara, trocados diariamente. Cabelos totalmente cobertos por touca. Calçados fechados e antiderrapantes.',
      baseLegal: 'RDC 216/04 Item 4.6.3',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 13,
      setor: 'manipuladores',
      setorNome: '4. Higiene dos Manipuladores',
      codigo: 'MAN-02',
      titulo: 'Ausência de Adornos, Maquiagem Excessiva e Unhas Curtas',
      criterio: 'Proibido o uso de anéis, alianças, pulseiras, relógios, brincos, piercing e colares. Unhas curtas, limpas e sem esmalte.',
      baseLegal: 'RDC 216/04 Item 4.6.4',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 14,
      setor: 'manipuladores',
      setorNome: '4. Higiene dos Manipuladores',
      codigo: 'MAN-03',
      titulo: 'Lavatório Exclusivo de Mãos na Cozinha',
      criterio: 'Lavatório exclusivo dotado de sabonete líquido inodoro e antisséptico, papel toalha descartável não reciclado e lixeira acionada por pedal.',
      baseLegal: 'RDC 216/04 Item 4.1.13',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 15,
      setor: 'manipuladores',
      setorNome: '4. Higiene dos Manipuladores',
      codigo: 'MAN-04',
      titulo: 'Atestados de Saúde Ocupacional (ASO) Vigentes',
      criterio: 'Todos os manipuladores de alimentos com ASO anual em dia contendo exames de coprocultura, coproparasitológico e hemograma.',
      baseLegal: 'RDC 216/04 Item 4.6.1',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },

    // SETOR 5: RESÍDUOS, DML E PRAGAS
    {
      id: 16,
      setor: 'residuos',
      setorNome: '5. Resíduos, DML e Pragas',
      codigo: 'RES-01',
      titulo: 'Lixeiras Acionadas por Pedal e Área Externa de Resíduos',
      criterio: 'Lixeiras com tampa acionada por pedal (sem contato manual) revestidas com sacos plásticos. Abrigo de lixo externo fechado e isolado.',
      baseLegal: 'RDC 216/04 Item 4.5.1',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 17,
      setor: 'residuos',
      setorNome: '5. Resíduos, DML e Pragas',
      codigo: 'RES-02',
      titulo: 'Armazenamento de Produtos Químicos no DML',
      criterio: 'Saneantes guardados em local isolado (DML fechado), identificados nas embalagens originais e registrados/notificados na ANVISA.',
      baseLegal: 'RDC 216/04 Item 4.4.4',
      peso: 2,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 18,
      setor: 'residuos',
      setorNome: '5. Resíduos, DML e Pragas',
      codigo: 'RES-03',
      titulo: 'Controle Integrado de Vetores e Pragas Urbanas',
      criterio: 'Certificado de dedetização/desratização mensal ou semestral com empresa especializada credenciada pelo INEA/VISA. Ausência de focos ou fezes.',
      baseLegal: 'RDC 216/04 Item 4.3.1',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },

    // SETOR 6: DOCUMENTAÇÃO E POPS
    {
      id: 19,
      setor: 'documentacao',
      setorNome: '6. Documentação e POPs',
      codigo: 'DOC-01',
      titulo: 'Manual de Boas Práticas e POPs 01 a 06 Impressos',
      criterio: 'Manual de Boas Práticas atualizado e Procedimentos Operacionais Padronizados (POPs 1 a 6) vigentes, assinados pela RT e acessíveis.',
      baseLegal: 'RDC 216/04 Item 4.11',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 20,
      setor: 'documentacao',
      setorNome: '6. Documentação e POPs',
      codigo: 'DOC-02',
      titulo: 'Limpeza Semestral de Caixa d\'Água e Laudo de Potabilidade',
      criterio: 'Certificado de higienização semestral do reservatório d\'água acompanhado de laudo de análise microbiológica de potabilidade da água.',
      baseLegal: 'RDC 216/04 Item 4.4.1',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    },
    {
      id: 21,
      setor: 'documentacao',
      setorNome: '6. Documentação e POPs',
      codigo: 'DOC-03',
      titulo: 'Alvará Sanitário e Certificado do Corpo de Bombeiros',
      criterio: 'Licença Sanitária de Funcionamento (VISA-RIO) vigente e Certificado de Conformidade do Corpo de Bombeiros afixados em local visível.',
      baseLegal: 'Legislação Municipal & Estadual',
      peso: 4,
      status: null,
      observacao: '',
      foto: null
    }
  ]);

  // Atualizar avaliação de um item
  const handleAtualizarStatus = (id, novoStatus) => {
    setItens(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, status: novoStatus };
      }
      return item;
    }));
  };

  const handleAtualizarObservacao = (id, obs) => {
    setItens(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, observacao: obs };
      }
      return item;
    }));
  };

  const handleAtualizarFoto = (id, foto) => {
    setItens(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, foto };
      }
      return item;
    }));
  };

  // Cálculo do Score e Índice de Conformidade Sanitária
  const metricasAuditoria = useMemo(() => {
    let pontosPossiveis = 0;
    let pontosObtidos = 0;
    let totalC = 0;
    let totalNC = 0;
    let totalNA = 0;
    let totalPendentes = 0;

    itens.forEach(item => {
      if (item.status === 'NA') {
        totalNA++;
      } else {
        pontosPossiveis += item.peso;
        if (item.status === 'C') {
          pontosObtidos += item.peso;
          totalC++;
        } else if (item.status === 'NC') {
          totalNC++;
        } else {
          totalPendentes++;
        }
      }
    });

    const percentual = pontosPossiveis > 0 ? +((pontosObtidos / pontosPossiveis) * 100).toFixed(1) : 0;

    let risco = 'muito_baixo';
    let classificacao = '🏆 Padrão Ouro (Risco Muito Baixo)';
    let corBorda = 'border-emerald-500';
    let corTexto = 'text-emerald-700';
    let badgeBg = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    let recomendacaoFiscal = 'Estabelecimento em excelente conformidade com a RDC 216/04. Apto para fiscalização sem risco de autuações.';

    if (totalPendentes === itens.length) {
      risco = 'pendente';
      classificacao = 'Aguardando Avaliação';
      corBorda = 'border-slate-300';
      corTexto = 'text-slate-700';
      badgeBg = 'bg-slate-100 text-slate-700 border-slate-300';
      recomendacaoFiscal = 'Inicie a autoinspeção marcando cada item como Conforme (C), Não Conforme (NC) ou Não Aplicável (NA).';
    } else if (percentual < 60) {
      risco = 'alto';
      classificacao = '🔴 Risco Sanitário Alto / Crítico';
      corBorda = 'border-rose-500';
      corTexto = 'text-rose-700';
      badgeBg = 'bg-rose-100 text-rose-800 border-rose-300';
      recomendacaoFiscal = 'Alerta máximo! Presença de não conformidades graves. Risco iminente de autuação, descarte compulsório de mercadoria ou interdição sanitária.';
    } else if (percentual < 80) {
      risco = 'medio';
      classificacao = '🟠 Risco Sanitário Médio (Notificação)';
      corBorda = 'border-amber-500';
      corTexto = 'text-amber-700';
      badgeBg = 'bg-amber-100 text-amber-800 border-amber-300';
      recomendacaoFiscal = 'Atenção. O fiscal emitirá Notificação Sanitária com prazo de adequação entre 15 e 30 dias para sanar os itens pendentes.';
    } else if (percentual < 92) {
      risco = 'baixo';
      classificacao = '🟡 Risco Sanitário Baixo (Apto com Recomendações)';
      corBorda = 'border-blue-500';
      corTexto = 'text-blue-700';
      badgeBg = 'bg-blue-100 text-blue-800 border-blue-300';
      recomendacaoFiscal = 'Operação apta na vistoria sanitária. Pequenos ajustes de rotulagem ou infraestrutura recomendados.';
    }

    return {
      pontosPossiveis,
      pontosObtidos,
      percentual,
      totalC,
      totalNC,
      totalNA,
      totalPendentes,
      risco,
      classificacao,
      corBorda,
      corTexto,
      badgeBg,
      recomendacaoFiscal
    };
  }, [itens]);

  const itensFiltrados = useMemo(() => {
    if (setorAtivo === 'todos') return itens;
    return itens.filter(i => i.setor === setorAtivo);
  }, [itens, setorAtivo]);

  const handleResetar = () => {
    setItens(prev => prev.map(item => ({ ...item, status: null, observacao: '', foto: null })));
    setConfirmandoReset(false);
    setFeedback({ type: 'success', text: 'Simulação reiniciada. Todos os itens voltaram para pendente.' });
  };

  const handleSalvarAuditoria = async () => {
    setFeedback(null);
    setSalvando(true);
    try {
      if (restauranteId) {
        const { error } = await supabase.from('auditorias_sanitarias').insert({
          restaurante_id: restauranteId,
          pontuacao: metricasAuditoria.percentual,
          total_itens: itens.length,
          conformes: metricasAuditoria.totalC,
          nao_conformes: metricasAuditoria.totalNC,
          auditor: auditorNome,
          respostas: itens.map(({ id, codigo, status, observacao, foto }) => ({ id, codigo, status, observacao, foto }))
        });
        if (error) throw error;
      }
      setFeedback({ type: 'success', text: `Auditoria salva com sucesso (${metricasAuditoria.percentual}% de conformidade).` });
    } catch (err) {
      setFeedback({ type: 'error', text: `Falha ao salvar auditoria: ${err.message}` });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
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
      {/* Banner Principal do Módulo de Fiscalização */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert size={14} /> Auditoria Sanitária Simulada
              </span>
              <span className="text-slate-300 text-xs">• RDC 216/04 & VISA-RIO</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Roteiro de Simulação de Fiscalização Sanitária
            </h1>
            <p className="text-slate-300 text-xs max-w-2xl leading-relaxed">
              Realize uma autoinspeção rigorosa seguindo o roteiro dos fiscais da Vigilância Sanitária (VISA / ANVISA), registre evidências fotográficas em cada ponto crítico e antecipe qualquer não conformidade antes da fiscalização presencial.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            {confirmandoReset ? (
              <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/20">
                <span className="text-[11px] font-bold text-amber-200">Confirmar reset?</span>
                <button
                  type="button"
                  onClick={handleResetar}
                  className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                >
                  Sim
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmandoReset(false)}
                  className="px-2 py-1 bg-white/15 hover:bg-white/25 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmandoReset(true)}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border border-white/15"
              >
                <RotateCcw size={14} /> Reiniciar
              </button>
            )}
            <button
              type="button"
              onClick={handleSalvarAuditoria}
              disabled={salvando}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-slate-950 rounded-xl text-xs font-extrabold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} /> {salvando ? 'Salvando...' : 'Salvar Auditoria'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-extrabold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={14} /> Imprimir Laudo Oficial
            </button>
          </div>
        </div>
      </div>

      {/* Painel Executivo do Score da Auditoria */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center font-black text-lg shadow-sm">
              {metricasAuditoria.percentual}%
            </div>
            <div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider border ${metricasAuditoria.badgeBg}`}>
                {metricasAuditoria.classificacao}
              </span>
              <p className="text-xs text-slate-500 mt-1">
                Pontuação Metrológica: <strong className="text-slate-900">{metricasAuditoria.pontosObtidos}</strong> de {metricasAuditoria.pontosPossiveis} pontos ponderados
              </p>
            </div>
          </div>

          {/* Cards Rápidos de Status */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-[10px] text-emerald-800 font-bold block">Conformes</span>
              <strong className="text-emerald-700 text-base font-black">{metricasAuditoria.totalC}</strong>
            </div>
            <div className="p-2 bg-rose-50 rounded-xl border border-rose-200">
              <span className="text-[10px] text-rose-800 font-bold block">Não Conformes</span>
              <strong className="text-rose-700 text-base font-black">{metricasAuditoria.totalNC}</strong>
            </div>
            <div className="p-2 bg-slate-100 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-600 font-bold block">Não Aplicáveis</span>
              <strong className="text-slate-700 text-base font-black">{metricasAuditoria.totalNA}</strong>
            </div>
            <div className="p-2 bg-amber-50 rounded-xl border border-amber-200">
              <span className="text-[10px] text-amber-800 font-bold block">Pendentes</span>
              <strong className="text-amber-700 text-base font-black">{metricasAuditoria.totalPendentes}</strong>
            </div>
          </div>
        </div>

        {/* Parecer Técnico e Recomendação do Auditor */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3 text-xs leading-relaxed">
          <ShieldCheck size={18} className="text-[#b86e00] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <strong className="font-extrabold text-slate-900">Parecer Técnico da Simulação:</strong>
            <p className="text-slate-600">{metricasAuditoria.recomendacaoFiscal}</p>
          </div>
        </div>
      </div>

      {/* Navegação por Áreas / Setores da Cozinha */}
      <div className="flex gap-2 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'todos', label: 'Todos os Setores (21)' },
          { id: 'recepcao', label: '1. Recepção & Docas' },
          { id: 'armazenamento', label: '2. Armazenamento & Câmaras' },
          { id: 'preparo', label: '3. Pré-Preparo & Cocção' },
          { id: 'manipuladores', label: '4. Manipuladores & ASO' },
          { id: 'residuos', label: '5. Resíduos & DML' },
          { id: 'documentacao', label: '6. Documentação & POPs' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setSetorAtivo(tab.id)}
            className={`px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
              setorAtivo === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista de Itens Auditados */}
      <div className="space-y-4">
        {itensFiltrados.map((item) => {
          const isNC = item.status === 'NC';
          const isC = item.status === 'C';
          const isNA = item.status === 'NA';

          return (
            <div 
              key={item.id}
              className={`bg-white rounded-2xl border p-5 transition-all shadow-2xs space-y-3.5 ${
                isNC 
                  ? 'border-rose-300 ring-2 ring-rose-100 bg-rose-50/20' 
                  : isC 
                    ? 'border-slate-200 hover:border-slate-300' 
                    : 'border-slate-200 bg-slate-50/40 opacity-80'
              }`}
            >
              {/* Topo do Item: Código, Título, Base Legal e Peso */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {item.codigo}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {item.setorNome}
                    </span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      item.peso === 4 
                        ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                        : item.peso === 2 
                          ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                          : 'bg-slate-100 text-slate-700'
                    }`}>
                      {item.peso === 4 ? '⭐ Imprescindível (Peso 4)' : item.peso === 2 ? 'Necessário (Peso 2)' : 'Recomendável (Peso 1)'}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {item.titulo}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed max-w-4xl">
                    {item.criterio}
                  </p>

                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded inline-block">
                    Base Legal: {item.baseLegal}
                  </span>
                </div>

                {/* Seletor de Avaliação (Conforme / Não Conforme / Não Aplicável) */}
                <div className="flex items-center gap-1.5 shrink-0 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleAtualizarStatus(item.id, 'C')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                      isC 
                        ? 'bg-emerald-600 text-white shadow-2xs' 
                        : 'text-slate-600 hover:text-emerald-700'
                    }`}
                  >
                    <CheckCircle2 size={13} />
                    <span>Conforme</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAtualizarStatus(item.id, 'NC')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                      isNC 
                        ? 'bg-rose-600 text-white shadow-2xs' 
                        : 'text-slate-600 hover:text-rose-700'
                    }`}
                  >
                    <XCircle size={13} />
                    <span>Não Conforme</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAtualizarStatus(item.id, 'NA')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isNA 
                        ? 'bg-slate-700 text-white' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    N/A
                  </button>
                </div>
              </div>

              {/* Se Não Conforme: Bloco de Alerta e Ação Corretiva Imediata */}
              {isNC && (
                <div className="p-3.5 bg-rose-50/80 rounded-xl border border-rose-200 space-y-2">
                  <div className="flex items-center gap-2 text-rose-950 font-bold text-xs">
                    <AlertTriangle size={15} className="text-rose-600" />
                    <span>Ação Corretiva Obrigatória & Evidência da Não Conformidade</span>
                  </div>
                  <input
                    type="text"
                    placeholder="Descreva a não conformidade e a ação corretiva imediata. Ex: Alimento sem etiqueta descartado; termostato ajustado."
                    value={item.observacao}
                    onChange={(e) => handleAtualizarObservacao(item.id, e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-rose-300 rounded-lg outline-none bg-white font-medium text-slate-900 focus:border-rose-500"
                  />
                </div>
              )}

              {/* Upload de Evidência Fotográfica do Item */}
              <div className="pt-2 border-t border-slate-100">
                <EvidenceUploader
                  label={`Foto de Evidência do Item (${item.codigo})`}
                  currentPreview={item.foto}
                  restauranteId={restauranteId}
                  categoria="auditoria"
                  onImageSelected={(foto) => handleAtualizarFoto(item.id, foto)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}