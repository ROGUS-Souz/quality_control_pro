import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Snowflake,
  Save, 
  Calendar, 
  BookOpen, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Trash2,
  Info,
  Ban,
  Check,
  ShieldAlert
} from 'lucide-react';
import { supabase } from '../../../services/supabase';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { getDataLocalYYYYMMDD } from '../../../utils/security';
import EvidenceUploader from '../components/EvidenceUploader';

const LEGENDA_MEDIDAS = [
  { cod: '1', desc: '1 - Descartar' },
  { cod: '2', desc: '2 - Reposição (Validade máx: 1h a partir do horário para Quentes / 2h para Frios)' },
  { cod: '3', desc: '3 - Reaquecer (> 74°C)' },
  { cod: '4', desc: '4 - Produto Consumido Totalmente' }
];

const adicionarHorasHHMM = (horaStr, horasAdicionais) => {
  if (!horaStr || !horaStr.includes(':')) return '';
  const [h, m] = horaStr.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return '';
  const novaHora = (h + horasAdicionais) % 24;
  return `${String(novaHora).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const calcularValidadeReposicao = (horaStr, tipoExposicao) => {
  const horasAdicionais = tipoExposicao === 'quente' ? 1 : 2;
  return adicionarHorasHHMM(horaStr, horasAdicionais);
};

// Regras RJ (IVISA-RIO 002/2020 & RDC 216/04):
// Quente: >= 60°C -> +6h | < 60°C -> +1h
// Frio:   <= 10°C -> +4h | > 10°C e <= 21°C -> +2h | > 21°C -> +0h (imediato)
const calcularValidadeExposicao = (horaStr, tempAlimento, tipoExposicao) => {
  if (!horaStr || !horaStr.includes(':')) return '';
  const t = parseFloat(tempAlimento);
  if (isNaN(t)) return '';
  if (tipoExposicao === 'quente') {
    return adicionarHorasHHMM(horaStr, t >= 60.0 ? 6 : 1);
  }
  if (t <= 10.0) return adicionarHorasHHMM(horaStr, 4);
  if (t <= 21.0) return adicionarHorasHHMM(horaStr, 2);
  return adicionarHorasHHMM(horaStr, 0);
};

// Retorna a menor validade (mais restritiva) relativa à hora de referência
const clampValidadeFinal = (primeiraValidade, novaValidade, horaRef) => {
  if (!primeiraValidade) return novaValidade;
  if (!novaValidade) return primeiraValidade;
  const toMin = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const ref = horaRef && horaRef.includes(':') ? toMin(horaRef) : 0;
  const delta = (hhmm) => (toMin(hhmm) - ref + 1440) % 1440;
  return delta(novaValidade) < delta(primeiraValidade) ? novaValidade : primeiraValidade;
};

const sanitizarTempInput = (raw) => {
  let v = String(raw ?? '').replace(',', '.').replace(/[^0-9.-]/g, '');
  const isNeg = v.startsWith('-');
  v = v.replace(/-/g, '');
  const dotIdx = v.indexOf('.');
  if (dotIdx !== -1) {
    v = v.slice(0, dotIdx + 1) + v.slice(dotIdx + 1).replace(/\./g, '');
  }
  return isNeg ? `-${v}` : v;
};

const getHoraAtualHHMM = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function EquipamentosQuentesPage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const isManipulador = roleAtiva === 'manipulador';
  const canDeleteBuffetItems = roleAtiva === 'nutricionista' || roleAtiva === 'gestor';
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [currentDate] = useState(new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }));

  const [qtdEquipamentos, setQtdEquipamentos] = useState(2);

  useEffect(() => {
    const horaAgora = getHoraAtualHHMM();
    const respPadrao = user?.name || '';
    setEquipamentos((prev) =>
      prev.map((eq) => ({
        ...eq,
        alimentos: eq.alimentos.map((al) => ({
          ...al,
          horaInicio: al.horaInicio || horaAgora,
          afericoes: al.afericoes.map((af) => ({
            ...af,
            hora: af.hora || horaAgora,
            responsavel: af.responsavel || respPadrao,
          })),
        })),
      }))
    );
  }, [user?.name]);

  // Cada equipamento possui tipo (Quente ou Frio), nome, temperatura do equipamento e seus alimentos com aferições dinâmicas
  const [equipamentos, setEquipamentos] = useState([
    {
      id: 1,
      tipoExposicao: 'quente', // 'quente' ou 'frio'
      nomeEquipamento: '',
      tempEquipamento: '', // Temperatura da água do banho-maria / pista
      alimentos: [
        {
          id: 1,
          nome: '',
          horaInicio: '',
          afericoes: [
            { id: 1, hora: '', tempEquip: '', tempAlimento: '', validade: '', medidaCorretiva: '', responsavel: '', foto: null }
          ]
        }
      ]
    },
    {
      id: 2,
      tipoExposicao: 'frio', // Pista refrigerada
      nomeEquipamento: '',
      tempEquipamento: '', // Temperatura da pista refrigerada
      alimentos: [
        {
          id: 1,
          nome: '',
          horaInicio: '',
          afericoes: [
            { id: 1, hora: '', tempEquip: '', tempAlimento: '', validade: '', medidaCorretiva: '', responsavel: '', foto: null }
          ]
        }
      ]
    }
  ]);

  // Regra crítica: se alguma aferição foi marcada como '1 - Descartar', alimento foi descartado e não aceita mais aferições
  const isAlimentoDescartado = (alimento) => {
    return alimento.afericoes.some(af => af.medidaCorretiva === '1');
  };

  const handleQtdChange = (novaQtd) => {
    const qtd = parseInt(novaQtd, 10);
    if (!canDeleteBuffetItems && qtd < equipamentos.length) {
      setFeedback({
        type: 'error',
        text: 'Manipuladores não podem excluir equipamentos após adicionados na exposição. Apenas Nutricionista ou Gestor.',
      });
      return;
    }
    setQtdEquipamentos(qtd);

    if (qtd > equipamentos.length) {
      const novos = [...equipamentos];
      for (let i = equipamentos.length; i < qtd; i++) {
        novos.push({
          id: Date.now() + i,
          tipoExposicao: 'quente',
          nomeEquipamento: `Equipamento de Exposição 0${i + 1}`,
          tempEquipamento: '',
          alimentos: [
            {
              id: Date.now() + 100 + i,
              nome: '',
              horaInicio: '',
              afericoes: [
                { id: Date.now(), hora: '', tempEquip: '', tempAlimento: '', validade: '', medidaCorretiva: '', responsavel: '', foto: null }
              ]
            }
          ]
        });
      }
      setEquipamentos(novos);
    } else if (qtd < equipamentos.length) {
      setEquipamentos(equipamentos.slice(0, qtd));
    }
  };

  const adicionarAlimento = (equipIndex) => {
    const updated = [...equipamentos];
    const defaultTemp = updated[equipIndex].tempEquipamento;
    const isQuente = updated[equipIndex].tipoExposicao === 'quente';
    
    updated[equipIndex].alimentos.push({
      id: Date.now(),
      nome: '',
      horaInicio: '',
      afericoes: [
        {
          id: Date.now() + 1,
          hora: '',
          tempEquip: defaultTemp || '',
          tempAlimento: '',
          validade: '',
          medidaCorretiva: '',
          responsavel: '',
          foto: null
        }
      ]
    });
    setEquipamentos(updated);
  };

  const removerAlimento = (equipIndex, alimentoId) => {
    const updated = [...equipamentos];
    if (updated[equipIndex].alimentos.length === 1) {
      alert("Cada equipamento deve manter no mínimo 1 alimento monitorado.");
      return;
    }
    updated[equipIndex].alimentos = updated[equipIndex].alimentos.filter(a => a.id !== alimentoId);
    setEquipamentos(updated);
  };

  // Adicionar uma nova aferição ao alimento de acordo com a necessidade (máx 8 aferições)
  const adicionarAfericao = (equipIndex, alimIndex) => {
    const updated = [...equipamentos];
    const equip = updated[equipIndex];
    const alimento = equip.alimentos[alimIndex];

    if (isAlimentoDescartado(alimento)) {
      alert("Atenção: Este alimento recebeu medida de descarte sanitário (1 - Descartar). Conforme o POP-05 e a legislação sanitária, o produto foi recolhido do buffet e não aceita novas aferições.");
      return;
    }

    if (alimento.afericoes.length >= 8) {
      alert("Limite máximo de 8 aferições atingido para este alimento.");
      return;
    }

    // Calcula próxima hora (+1h da última registrada)
    let proximaHora = '';
    const ultimasAfericoes = alimento.afericoes;
    if (ultimasAfericoes.length > 0) {
      const ultima = ultimasAfericoes[ultimasAfericoes.length - 1];
      if (ultima.hora && ultima.hora.includes(':')) {
        const [h, m] = ultima.hora.split(':').map(Number);
        const nextH = (h + 1) % 24;
        proximaHora = `${String(nextH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      }
    }
    if (!proximaHora) {
      proximaHora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }

    const ultimoResponsavel = ultimasAfericoes.length > 0 ? ultimasAfericoes[ultimasAfericoes.length - 1].responsavel : (user?.name || '');
    const primeiraValidade = ultimasAfericoes.length > 0 ? ultimasAfericoes[0].validade : '';

    // Na adição de nova aferição (#2+), NÃO replicar temperatura anterior do equipamento nem do alimento
    const novaAfericao = {
      id: Date.now(),
      hora: proximaHora,
      tempEquip: '',
      tempAlimento: '',
      validade: primeiraValidade,
      medidaCorretiva: '',
      responsavel: ultimoResponsavel,
      foto: null
    };

    setEquipamentos(prev => prev.map((eq, eIdx) =>
      eIdx !== equipIndex
        ? eq
        : {
            ...eq,
            alimentos: eq.alimentos.map((al, aIdx) =>
              aIdx !== alimIndex ? al : { ...al, afericoes: [...al.afericoes, novaAfericao] }
            )
          }
    ));
  };

  // Remover a última aferição se adicionada por engano
  const removerUltimaAfericao = (equipIndex, alimIndex, afericaoIndex) => {
    const alimento = equipamentos[equipIndex]?.alimentos[alimIndex];
    if (!alimento || alimento.afericoes.length <= 1) {
      setFeedback({ type: 'error', text: 'Cada alimento deve ter no mínimo uma aferição registrada.' });
      return;
    }
    setEquipamentos(prev => prev.map((eq, eIdx) =>
      eIdx !== equipIndex
        ? eq
        : {
            ...eq,
            alimentos: eq.alimentos.map((al, aIdx) =>
              aIdx !== alimIndex
                ? al
                : { ...al, afericoes: al.afericoes.filter((_, idx) => idx !== afericaoIndex) }
            )
          }
    ));
  };

  const updateAfericao = (equipIndex, alimentoIndex, afericaoIndex, field, value) => {
    setEquipamentos(prev => prev.map((eq, eIdx) => {
      if (eIdx !== equipIndex) return eq;

      const deveReplicarParaEquip =
        field === 'tempEquip' &&
        afericaoIndex === 0 &&
        (eq.tempEquipamento === '' || alimentoIndex === 0);

      const nextEqTemp = deveReplicarParaEquip ? value : eq.tempEquipamento;

      return {
        ...eq,
        tempEquipamento: nextEqTemp,
        alimentos: eq.alimentos.map((al, aIdx) => {
          // Se o usuário preencheu a 1ª aferição do card antes do cabeçalho, replica para outros 1os cards ainda vazios
          if (aIdx !== alimentoIndex) {
            if (deveReplicarParaEquip && al.afericoes[0] && al.afericoes[0].tempEquip === '') {
              return {
                ...al,
                afericoes: al.afericoes.map((af, idx) => (idx === 0 ? { ...af, tempEquip: value } : af)),
              };
            }
            return al;
          }

          const primeiraValidadeBase = al.afericoes[0]?.validade || '';

          return {
            ...al,
            afericoes: al.afericoes.map((af, afIdx) => {
              if (afIdx !== afericaoIndex) return af;
              const item = { ...af, [field]: value };

              if (field === 'tempAlimento' || field === 'hora') {
                const tempAlimAtual = field === 'tempAlimento' ? value : item.tempAlimento;
                const horaAtual = field === 'hora' ? value : item.hora;
                const t = parseFloat(tempAlimAtual);

                if (!isNaN(t)) {
                  if (eq.tipoExposicao === 'quente') {
                    if (t < 60.0 && !item.medidaCorretiva) item.medidaCorretiva = '3';
                    else if (t >= 60.0 && item.medidaCorretiva === '3') item.medidaCorretiva = '';
                  } else {
                    if (t > 21.0 && !item.medidaCorretiva) {
                      item.medidaCorretiva = '1';
                    } else if (t > 10.0 && t <= 21.0 && !item.medidaCorretiva) {
                      item.medidaCorretiva = '2';
                    } else if (t <= 10.0 && item.medidaCorretiva === '2') {
                      item.medidaCorretiva = '';
                    }
                  }

                  const validadeCalc = calcularValidadeExposicao(horaAtual, tempAlimAtual, eq.tipoExposicao);
                  if (validadeCalc) {
                    item.validade =
                      afIdx === 0
                        ? validadeCalc
                        : clampValidadeFinal(primeiraValidadeBase, validadeCalc, horaAtual);
                  }
                }
              }

              if (field === 'medidaCorretiva' && value === '2') {
                const validadeRep = calcularValidadeReposicao(item.hora, eq.tipoExposicao);
                if (validadeRep) item.validade = validadeRep;
              }
              return item;
            })
          };
        })
      };
    }));
  };

  const updateNomeAlimento = (equipIndex, alimentoIndex, nome) => {
    setEquipamentos(prev => prev.map((eq, eIdx) =>
      eIdx !== equipIndex
        ? eq
        : {
            ...eq,
            alimentos: eq.alimentos.map((al, aIdx) => (aIdx !== alimentoIndex ? al : { ...al, nome }))
          }
    ));
  };

  const updateEquipHeader = (equipIndex, field, value) => {
    setEquipamentos(prev => prev.map((eq, eIdx) => {
      if (eIdx !== equipIndex) return eq;
      const nextEq = { ...eq, [field]: value };

      // Replicar temperatura do equipamento SOMENTE para a 1ª aferição (afIdx === 0)
      if (field === 'tempEquipamento') {
        nextEq.alimentos = eq.alimentos.map(alimento => ({
          ...alimento,
          afericoes: alimento.afericoes.map((af, afIdx) =>
            afIdx === 0 ? { ...af, tempEquip: value } : af
          )
        }));
      }

      if (field === 'tipoExposicao') {
        nextEq.alimentos = eq.alimentos.map(alimento => {
          const primeiraVal = alimento.afericoes[0]
            ? calcularValidadeExposicao(alimento.afericoes[0].hora, alimento.afericoes[0].tempAlimento, value) || alimento.afericoes[0].validade
            : '';
          return {
            ...alimento,
            afericoes: alimento.afericoes.map((af, afIdx) => {
              if (af.medidaCorretiva === '2') {
                return { ...af, validade: calcularValidadeReposicao(af.hora, value) };
              }
              const calc = calcularValidadeExposicao(af.hora, af.tempAlimento, value);
              if (calc) {
                return {
                  ...af,
                  validade: afIdx === 0 ? calc : clampValidadeFinal(primeiraVal, calc, af.hora),
                };
              }
              return af;
            })
          };
        });
      }
      return nextEq;
    }));
  };

  const handleSalvar = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSalvando(true);
    try {
      const hoje = getDataLocalYYYYMMDD();
      const rows = [];
      equipamentos.forEach((eq) => {
        eq.alimentos.forEach((al) => {
          al.afericoes.forEach((af) => {
            if (al.nome && af.tempAlimento !== '' && !isNaN(parseFloat(af.tempAlimento))) {
              const medidaObj = LEGENDA_MEDIDAS.find((m) => m.cod === String(af.medidaCorretiva || '').trim());
              const medidaCompleta = medidaObj ? medidaObj.desc : (af.medidaCorretiva || null);
              rows.push({
                restaurante_id: restauranteId,
                data: hoje,
                nome_equipamento: eq.nomeEquipamento,
                tipo_exposicao: eq.tipoExposicao,
                nome_alimento: al.nome,
                hora_afericao: af.hora || null,
                temp_alimento: parseFloat(af.tempAlimento),
                validade_limite: af.validade || null,
                medida_corretiva: medidaCompleta,
                foto_url: af.foto || null,
                responsavel: af.responsavel || user?.name || 'Operador'
              });
            }
          });
        });
      });

      if (rows.length === 0) {
        const errMsg = 'Preencha ao menos um alimento e sua temperatura antes de salvar.';
        setFeedback({ type: 'error', text: errMsg });
        toast.error(errMsg);
        setSalvando(false);
        return;
      }

      if (restauranteId) {
        const { error } = await supabase.from('afericoes_buffet').insert(rows);
        if (error) throw error;
      }
      const okMsg = `Planilha de Exposição salva com sucesso (${rows.length} aferição(ões) registradas).`;
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = `Falha ao salvar no Supabase: ${err.message}`;
      setFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Topo com Identificação Regulatória */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Monitoramento de Linha de Servir • RDC 216/04 & IVISA-RIO 002/20
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Exposição de Alimentos (Buffet / Pista)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Aferições dinâmicas expandidas conforme a necessidade. Se a medida corretiva for descarte, novas aferições são bloqueadas.
          </p>
        </div>

        <div className="flex items-center gap-2.5 bg-[#faf8f5] border border-slate-200 px-3.5 py-1.5 rounded-xl self-start md:self-auto">
          <label htmlFor="equipCount" className="text-xs font-semibold text-slate-700">
            Equipamentos em exposição hoje:
          </label>
          <select 
            id="equipCount"
            value={qtdEquipamentos}
            onChange={(e) => handleQtdChange(e.target.value)}
            className="text-xs font-bold text-[#b86e00] bg-white border border-slate-200 px-2 py-1 rounded-lg outline-none cursor-pointer"
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n} equipamentos</option>
            ))}
          </select>
        </div>
      </div>

      {/* Caixa de Referência Regulatória */}
      <div className="p-4.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#b86e00]">
            <BookOpen size={16} />
            <span>Critérios Oficiais de Tempo x Temperatura na Exposição:</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-amber-200">
            RDC 216/2004 (Item 4.8.15) & Portaria S/IVISA-RIO Nº 002/2020 (Art. 12 e 15)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* Card Quentes */}
          <div className="p-3.5 bg-white rounded-xl border border-amber-200/90 shadow-2xs space-y-2">
            <div className="flex items-center justify-between border-b border-amber-100 pb-1.5">
              <span className="flex items-center gap-1.5 font-bold text-amber-900">
                <Flame size={15} className="text-amber-600" />
                Exposição a Quente (Balcão Térmico / Banho-Maria / Estufa)
              </span>
              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                Equipamento &ge; 65°C
              </span>
            </div>
            <div className="space-y-1.5 text-slate-700 text-[11px]">
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                <p>
                  <strong className="text-slate-900">Alimento a 60°C ou superior:</strong> permitido tempo máximo de até <strong>6 horas</strong> de distribuição contínua.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <p>
                  <strong className="text-rose-700">Alimento abaixo de 60°C:</strong> permitido tempo máximo de apenas <strong>1 hora</strong> (obrigatório reaquecer a &gt; 74°C ou descartar).
                </p>
              </div>
            </div>
          </div>

          {/* Card Frios */}
          <div className="p-3.5 bg-white rounded-xl border border-blue-200/90 shadow-2xs space-y-2">
            <div className="flex items-center justify-between border-b border-blue-100 pb-1.5">
              <span className="flex items-center gap-1.5 font-bold text-blue-900">
                <Snowflake size={15} className="text-blue-600" />
                Exposição a Frio (Pista Fria / Saladas / Sobremesas / Sushi)
              </span>
              <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                Equipamento &le; 4°C
              </span>
            </div>
            <div className="space-y-1.5 text-slate-700 text-[11px]">
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                <p>
                  <strong className="text-slate-900">Alimento abaixo de 10°C:</strong> permitido tempo máximo de até <strong>4 horas</strong> de distribuição contínua.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 mt-1 shrink-0" />
                <p>
                  <strong className="text-amber-800">Alimento entre 10°C e 21°C:</strong> permitido tempo máximo de até <strong>2 horas</strong> (repor ou resfriar imediatamente).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Formulário com Cards dos Equipamentos */}
      <form onSubmit={handleSalvar} className="space-y-6">
        {equipamentos.map((equip, equipIdx) => {
          const isQuente = equip.tipoExposicao === 'quente';

          return (
            <div 
              key={equip.id} 
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4"
            >
              {/* Header do Equipamento */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-white shadow-2xs ${
                    isQuente ? 'bg-[#b86e00]' : 'bg-blue-600'
                  }`}>
                    0{equipIdx + 1}
                  </span>
                  <input 
                    type="text"
                    required
                    placeholder="Nome do Equipamento (Ex: Balcão Térmico 01)"
                    value={equip.nomeEquipamento}
                    onChange={(e) => updateEquipHeader(equipIdx, 'nomeEquipamento', e.target.value)}
                    className="w-full text-sm font-bold text-slate-800 border-0 focus:ring-0 p-0 outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Seletor Quente vs Frio */}
                  <div className="flex bg-[#faf8f5] p-1 rounded-xl border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => updateEquipHeader(equipIdx, 'tipoExposicao', 'quente')}
                      className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        isQuente ? 'bg-amber-100 text-[#b86e00] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Flame size={13} /> Quente
                    </button>
                    <button
                      type="button"
                      onClick={() => updateEquipHeader(equipIdx, 'tipoExposicao', 'frio')}
                      className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        !isQuente ? 'bg-blue-100 text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Snowflake size={13} /> Frio
                    </button>
                  </div>

                  {/* Temperatura do Equipamento */}
                  <div className="flex items-center gap-1.5 bg-[#faf8f5] border border-slate-200 px-3 py-1 rounded-xl text-xs">
                    <span className="text-slate-500 font-medium">Temperatura do Equipamento:</span>
                    <input 
                      type="text"
                      inputMode="decimal"
                      placeholder="°C"
                      value={equip.tempEquipamento}
                      onChange={(e) => updateEquipHeader(equipIdx, 'tempEquipamento', sanitizarTempInput(e.target.value))}
                      className="w-16 font-bold text-[#b86e00] bg-transparent outline-none text-right"
                    />
                    <span className="font-semibold text-slate-400">°C</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => adicionarAlimento(equipIdx)}
                    className="px-3 py-1.5 bg-[#ffefd6] hover:bg-[#ffe5be] text-[#b86e00] font-bold rounded-xl text-xs flex items-center gap-1 transition-colors cursor-pointer border border-[#ffce85]"
                  >
                    <Plus size={14} /> Novo Alimento
                  </button>
                </div>
              </div>

              {/* Lista dos Alimentos do Equipamento com Aferições Expansíveis */}
              <div className="space-y-4">
                {equip.alimentos.map((alimento, alimIdx) => {
                  const descartado = isAlimentoDescartado(alimento);

                  return (
                    <div 
                      key={alimento.id}
                      className={`rounded-xl border p-4 transition-all space-y-3 ${
                        descartado 
                          ? 'border-rose-300 bg-rose-50/25 ring-1 ring-rose-200' 
                          : 'border-slate-200/90 bg-white hover:border-slate-300'
                      }`}
                    >
                      {/* Topo do Alimento */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                            Alimento #{alimIdx + 1}
                          </span>
                          <input 
                            type="text" 
                            required
                            placeholder="Nome do alimento (Ex: Arroz Branco, Salmão Grelhado...)"
                            value={alimento.nome}
                            onChange={(e) => updateNomeAlimento(equipIdx, alimIdx, e.target.value)}
                            className="font-bold text-slate-800 text-xs sm:text-sm border-b border-slate-200 focus:border-[#ff9d0a] outline-none px-1 py-0.5 min-w-[220px]"
                          />
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock size={12} className="text-slate-400" />
                            <span>Início Exposição:</span>
                            <input 
                              type="time" 
                              value={alimento.horaInicio}
                              onChange={(e) => {
                                const updated = [...equipamentos];
                                updated[equipIdx].alimentos[alimIdx].horaInicio = e.target.value;
                                setEquipamentos(updated);
                              }}
                              className="text-xs font-bold text-slate-800 bg-[#faf8f5] border border-slate-200 rounded px-1.5 py-0.5 outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto">
                          {descartado ? (
                            <span className="badge-legal bg-rose-100 text-rose-800 border border-rose-300 font-black flex items-center gap-1">
                              <ShieldAlert size={12} /> Alimento Descartado (POP-05)
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                              {alimento.afericoes.length} {alimento.afericoes.length === 1 ? 'aferição' : 'aferições'}
                            </span>
                          )}

                          {canDeleteBuffetItems && (
                            <button 
                              type="button"
                              onClick={() => removerAlimento(equipIdx, alimento.id)}
                              className="text-slate-300 hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                              title="Remover alimento"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Aviso de Descarte Sanitário se Aplicável */}
                      {descartado && (
                        <div className="p-2.5 rounded-lg bg-rose-100/70 border border-rose-300 text-xs text-rose-900 flex items-center gap-2 font-medium">
                          <Ban size={15} className="text-rose-700 shrink-0" />
                          <span>
                            <strong>Medida Corretiva de Descarte Aplicada:</strong> O alimento foi retirado imediatamente de distribuição por não conformidade térmica. <strong>Novas aferições bloqueadas</strong> para este lote.
                          </span>
                        </div>
                      )}

                      {/* Grade de Aferições Dinâmicas */}
                      <div className="flex gap-3 overflow-x-auto pb-3 pt-1 items-start">
                        {alimento.afericoes.map((af, afIdx) => {
                          const tempNum = parseFloat(af.tempAlimento);
                          const desvio = isQuente 
                            ? (!isNaN(tempNum) && tempNum < 60.0)
                            : (!isNaN(tempNum) && tempNum > 10.0);
                          const isDescarteAqui = af.medidaCorretiva === '1';

                          return (
                            <div 
                              key={af.id || afIdx}
                              className={`w-[240px] shrink-0 p-3.5 rounded-2xl border space-y-3 text-xs transition-all shadow-2xs ${
                                isDescarteAqui
                                  ? 'bg-rose-50/70 border-rose-400 ring-2 ring-rose-200'
                                  : desvio 
                                  ? 'bg-rose-50/30 border-rose-300' 
                                  : 'bg-[#faf8f5] border-slate-200/90'
                              }`}
                            >
                              {/* Header da Aferição */}
                              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                                <span className="font-extrabold text-xs uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
                                  <Clock size={13} className="text-[#b86e00]" /> Aferição #{afIdx + 1}
                                </span>
                                
                                {canDeleteBuffetItems && alimento.afericoes.length > 1 && !descartado && (
                                  <button
                                    type="button"
                                    onClick={() => removerUltimaAfericao(equipIdx, alimIdx, afIdx)}
                                    className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-0.5 rounded"
                                    title="Excluir esta aferição"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>

                              {/* 1. EM CIMA: HORÁRIO E VALIDADE LADO A LADO */}
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] uppercase tracking-wider text-slate-600 font-bold mb-0.5">
                                    Horário *
                                  </label>
                                  <input 
                                    type="time" 
                                    required
                                    value={af.hora}
                                    onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'hora', e.target.value)}
                                    className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg px-2 py-1.5 outline-none focus:border-[#b86e00]"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] uppercase tracking-wider text-slate-600 font-bold mb-0.5">
                                    Validade *
                                  </label>
                                  <input 
                                    type="time" 
                                    required
                                    value={af.validade}
                                    onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'validade', e.target.value)}
                                    className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg px-2 py-1.5 outline-none focus:border-[#b86e00]"
                                  />
                                </div>
                              </div>

                              {/* 2. EMBAIXO: TEMPERATURA DO EQUIPAMENTO */}
                              <div>
                                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                                  Temperatura do Equipamento *
                                </label>
                                <div className="flex items-center gap-1">
                                  {!isQuente && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const atual = String(af.tempEquip || '');
                                        const inv = atual.startsWith('-') ? atual.slice(1) : atual ? `-${atual}` : '-';
                                        updateAfericao(equipIdx, alimIdx, afIdx, 'tempEquip', inv);
                                      }}
                                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-black cursor-pointer shrink-0 ${
                                        String(af.tempEquip || '').startsWith('-')
                                          ? 'bg-blue-600 text-white border-blue-700'
                                          : 'bg-slate-100 text-slate-700 border-slate-300'
                                      }`}
                                      title="Alternar negativo / positivo (+/-)"
                                    >
                                      +/-
                                    </button>
                                  )}
                                  <div className="relative flex-1">
                                    <input 
                                      type="text"
                                      inputMode="decimal"
                                      required
                                      placeholder={isQuente ? "Ex: 72.0" : "Ex: 3.5"}
                                      value={af.tempEquip}
                                      onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'tempEquip', sanitizarTempInput(e.target.value))}
                                      className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg pl-2.5 pr-8 py-1.5 outline-none focus:border-[#b86e00]"
                                    />
                                    <span className="absolute right-2.5 top-1.5 text-xs font-bold text-slate-400">°C</span>
                                  </div>
                                </div>
                              </div>

                              {/* 3. EMBAIXO: TEMPERATURA DO ALIMENTO */}
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="text-[10px] font-bold text-[#b86e00]">
                                    Temperatura do Alimento *
                                  </label>
                                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                                    af.tempAlimento === '' || isNaN(tempNum)
                                      ? 'bg-slate-100 text-slate-600'
                                      : desvio
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {af.tempAlimento === '' || isNaN(tempNum) ? 'Pendente' : desvio ? 'Não Conforme' : 'Conforme'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  {!isQuente && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const atual = String(af.tempAlimento || '');
                                        const inv = atual.startsWith('-') ? atual.slice(1) : atual ? `-${atual}` : '-';
                                        updateAfericao(equipIdx, alimIdx, afIdx, 'tempAlimento', inv);
                                      }}
                                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-black cursor-pointer shrink-0 ${
                                        String(af.tempAlimento || '').startsWith('-')
                                          ? 'bg-blue-600 text-white border-blue-700'
                                          : 'bg-slate-100 text-slate-700 border-slate-300'
                                      }`}
                                      title="Alternar negativo / positivo (+/-)"
                                    >
                                      +/-
                                    </button>
                                  )}
                                  <div className="relative flex-1">
                                    <input 
                                      type="text"
                                      inputMode="decimal"
                                      required
                                      placeholder={isQuente ? "≥ 60.0" : "≤ 10.0"}
                                      value={af.tempAlimento}
                                      onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'tempAlimento', sanitizarTempInput(e.target.value))}
                                      className={`w-full text-xs font-black rounded-lg pl-2.5 pr-8 py-1.5 border outline-none ${
                                        desvio ? 'border-rose-400 text-rose-800 bg-rose-50/50' : 'border-slate-300 bg-white text-slate-900 focus:border-[#b86e00]'
                                      }`}
                                    />
                                    <span className="absolute right-2.5 top-1.5 text-xs font-bold text-slate-400">°C</span>
                                  </div>
                                </div>
                              </div>

                              {/* MEDIDA CORRETIVA */}
                              <div>
                                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                                  Medida Corretiva
                                </label>
                                <select 
                                  value={af.medidaCorretiva}
                                  onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'medidaCorretiva', e.target.value)}
                                  className={`w-full text-xs rounded-lg border px-2 py-1.5 bg-white font-semibold outline-none cursor-pointer ${
                                    isDescarteAqui 
                                      ? 'border-rose-400 text-rose-800 font-bold bg-rose-50' 
                                      : desvio 
                                      ? 'border-amber-300 text-amber-900 font-bold' 
                                      : 'border-slate-300 text-slate-700'
                                  }`}
                                >
                                  <option value="">Nenhuma / Parâmetro Normal</option>
                                  <option value="1">1 - Descartar Alimento</option>
                                  <option value="2">2 - Reposição (Validade: 1h Quente / 2h Frio do horário)</option>
                                  <option value="3">3 - Reaquecer (&gt; 74°C)</option>
                                  <option value="4">4 - Consumido Totalmente</option>
                                </select>
                              </div>

                              {/* CAMPO CONDICIONAL DE QUANTIDADE E UNIDADE (SE MEDIDA = 1 - DESCARTAR) */}
                              {isDescarteAqui && (
                                <div className="p-2.5 bg-rose-100/70 border border-rose-300 rounded-xl space-y-1.5">
                                  <label className="block text-[10px] font-black text-rose-900 uppercase tracking-wide">
                                    Quantidade Descartada *
                                  </label>
                                  <div className="flex items-center gap-1.5">
                                    <input 
                                      type="number" 
                                      step="0.1" 
                                      required
                                      placeholder="Ex: 2.5" 
                                      value={af.quantidadeDescarte || ''} 
                                      onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'quantidadeDescarte', e.target.value)} 
                                      className="w-full text-xs font-black border border-rose-300 rounded-lg px-2.5 py-1.5 bg-white text-rose-900 outline-none" 
                                    />
                                    <select 
                                      value={af.unidadeDescarte || 'Kg'} 
                                      onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'unidadeDescarte', e.target.value)} 
                                      className="text-xs font-extrabold border border-rose-300 rounded-lg px-2.5 py-1.5 bg-white text-rose-900 outline-none cursor-pointer shrink-0"
                                    >
                                      <option value="Kg">Kg</option>
                                      <option value="L">L</option>
                                      <option value="Und">Und</option>
                                    </select>
                                  </div>
                                </div>
                              )}

                              {/* 4. EMBAIXO: RESPONSÁVEL */}
                              <div>
                                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                                  Responsável *
                                </label>
                                <input 
                                  type="text"
                                  required
                                  readOnly={isManipulador}
                                  placeholder="Nome do operador"
                                  value={af.responsavel || user?.name || ''}
                                  onChange={(e) => updateAfericao(equipIdx, alimIdx, afIdx, 'responsavel', e.target.value)}
                                  className={`w-full text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 outline-none font-medium placeholder:text-slate-400 focus:border-[#b86e00] ${isManipulador ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white text-slate-800'}`}
                                />
                              </div>

                              {/* 5. EMBAIXO: FOTO DO TERMÔMETRO */}
                              <div className="pt-1.5 border-t border-slate-200">
                                <EvidenceUploader
                                  label="Foto do Termômetro"
                                  currentPreview={af.foto}
                                  restauranteId={restauranteId}
                                  categoria="buffet"
                                  onImageSelected={(url) => updateAfericao(equipIdx, alimIdx, afIdx, 'foto', url)}
                                />
                              </div>
                            </div>
                          );
                        })}

                        {/* Botão de Adicionar Nova Aferição (Bloqueado se Descartado) */}
                        {descartado ? (
                          <div className="w-[200px] shrink-0 p-4 rounded-2xl border border-dashed border-rose-300 bg-rose-50/50 flex flex-col items-center justify-center text-center text-rose-800 space-y-1.5 self-stretch">
                            <Ban size={22} className="text-rose-500" />
                            <span className="text-xs font-black uppercase">Alimento Descartado</span>
                            <span className="text-[10px] text-rose-600 leading-tight">Novas aferições bloqueadas conforme POP-05</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => adicionarAfericao(equipIdx, alimIdx)}
                            className="w-[160px] shrink-0 p-4 rounded-2xl border border-dashed border-amber-300 bg-amber-50/30 hover:bg-amber-50 text-[#b86e00] flex flex-col items-center justify-center text-center transition-all cursor-pointer self-stretch space-y-2 group shadow-2xs"
                          >
                            <div className="w-8 h-8 rounded-full bg-[#ffefd6] border border-[#ffce85] flex items-center justify-center text-[#b86e00] group-hover:scale-110 transition-transform">
                              <Plus size={16} />
                            </div>
                            <span className="text-xs font-bold leading-tight">
                              + Aferição #{alimento.afericoes.length + 1}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">Expandir horário</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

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

        {/* Rodapé e Botão de Salvar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-xs text-slate-500">
            <span className="font-bold text-slate-700 block">Legenda de Medidas Corretivas (Planilha de Exposição de Alimentos):</span>
            <div className="flex flex-wrap gap-2 text-[11px]">
              {LEGENDA_MEDIDAS.map(m => (
                <span key={m.cod} className="bg-[#faf8f5] px-2 py-0.5 rounded border border-slate-200 text-slate-700 font-medium">
                  {m.desc}
                </span>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-6 py-2.5 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs hover:opacity-95 disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Save size={15} />
            {salvando ? 'Salvando...' : 'Salvar Registros de Exposição'}
          </button>
        </div>
      </form>
    </div>
  );
}
