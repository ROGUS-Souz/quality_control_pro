import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Save, 
  Calendar, 
  BookOpen, 
  AlertTriangle, 
  CheckCircle2, 
  Clock,
  Truck,
  FileCheck,
  Check,
  Plus,
  Trash2,
  Droplet,
  ExternalLink,
  ShieldAlert,
  Settings,
  Layers,
  ChevronRight,
  UploadCloud,
  FileText,
  UserCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EvidenceUploader from '../components/EvidenceUploader';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { supabase } from '../../../services/supabase';
import { assinarFotosEvidencia, getDataLocalYYYYMMDD, isValidUuid, sanitizeText, uploadDocumentFile } from '../../../utils/security';

const getHoraAtualHHMM = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function OleoChecklistPage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const isManipulador = roleAtiva === 'manipulador';
  const isNutri = roleAtiva === 'nutricionista';
  const isGestor = roleAtiva === 'gestor';
  const canEditFritadeiras = isNutri || isGestor;
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const [feedback, setFeedback] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [mtrModalFeedback, setMtrModalFeedback] = useState(null);
  const [enviandoMtrPdf, setEnviandoMtrPdf] = useState(false);
  const [cdfModalMtrId, setCdfModalMtrId] = useState(null);
  const [cdfNumeroInput, setCdfNumeroInput] = useState('');

  const [currentDate] = useState(new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }));

  // =========================================================================
  // 1. CONFIGURAÇÃO DA BOMBONA DE DESCARTE DA UNIDADE
  // =========================================================================
  const [capacidadeBombona, setCapacidadeBombona] = useState(100); // 50, 60, 100, 150, 200 Litros
  const [volumeBombonaBase, setVolumeBombonaBase] = useState(0.0); // Litros acumulados de dias anteriores

  // =========================================================================
  // 1.1 EMPRESAS PARCEIRAS DE COLETA (COLETORES HOMOLOGADOS & DESTINATÁRIOS)
  // Cadastrados pelo nutricionista/gestor para facilitar a emissão do MTR
  // =========================================================================
  const [coletoresHomologados, setColetoresHomologados] = useState([]);
  const [destinatariosFinaisHomologados, setDestinatariosFinaisHomologados] = useState([]);

  const [modalParceirosAberto, setModalParceirosAberto] = useState(false);
  const [abaModalParceiros, setAbaModalParceiros] = useState('lista'); // 'lista' | 'novo'
  const [novoParceiroTipo, setNovoParceiroTipo] = useState('coletor'); // 'coletor' | 'destinatario'
  const [formNovoParceiro, setFormNovoParceiro] = useState({
    nomeFantasia: '',
    cnpj: '',
    licencaAmbiental: '',
    veiculoTransporte: '',
    placa: '',
    motorista: ''
  });

  // Modal para registrar coleta externa com MTR emitido no INEA
  const [modalColetaAberto, setModalColetaAberto] = useState(false);
  const [dadosColeta, setDadosColeta] = useState({
    numeroMTR: '',
    dataColeta: new Date().toISOString().split('T')[0],
    coletorId: '',
    transportador: '',
    cnpjTransportador: '',
    licencaInea: '',
    veiculoTransporte: '',
    placa: '',
    motorista: '',
    destinatarioId: '',
    destinatarioFinal: '',
    cnpjDestinatario: '',
    licencaDestinatario: '',
    volumeColetado: 0.0,
    responsavelAcompanhamento: user?.name || 'Manipulador Operacional',
    arquivoMTR: null,
    arquivoMTRUrl: '',
  });

  // =========================================================================
  // 2. ACOMPANHAMENTO DE MTRs (EMITIDOS NO INEA) E PRAZO DE CDF (45 DIAS)
  // =========================================================================
  const [historicoMTRs, setHistoricoMTRs] = useState([]);

  useEffect(() => {
    let ativo = true;
    const carregarDadosOleo = async () => {
      if (!restauranteId) return;
      const [{ data: parceiros }, { data: mtrs }] = await Promise.all([
        supabase.from('parceiros_coleta_oleo').select('*').eq('restaurante_id', restauranteId),
        supabase.from('mtr_coletas').select('*').eq('restaurante_id', restauranteId).order('created_at', { ascending: false })
      ]);
      if (!ativo) return;
      if (parceiros) {
        const coletores = parceiros.filter(p => p.tipo === 'coletor').map(p => ({
          id: p.id,
          nomeFantasia: p.nome_fantasia,
          cnpj: p.cnpj || '',
          licencaAmbiental: p.licenca_ambiental || '',
          veiculoTransporte: p.veiculo_transporte || '',
          placa: p.placa || '',
          motorista: p.motorista || ''
        }));
        const dests = parceiros.filter(p => p.tipo === 'destinatario').map(p => ({
          id: p.id,
          nomeFantasia: p.nome_fantasia,
          cnpj: p.cnpj || '',
          licencaAmbiental: p.licenca_ambiental || ''
        }));
        setColetoresHomologados(coletores);
        setDestinatariosFinaisHomologados(dests);
        if (coletores[0] || dests[0]) {
          setDadosColeta(prev => ({
            ...prev,
            coletorId: coletores[0]?.id ? String(coletores[0].id) : '',
            transportador: coletores[0]?.nomeFantasia || '',
            cnpjTransportador: coletores[0]?.cnpj || '',
            licencaInea: coletores[0]?.licencaAmbiental || '',
            veiculoTransporte: coletores[0]?.veiculoTransporte || '',
            placa: coletores[0]?.placa || '',
            motorista: coletores[0]?.motorista || '',
            destinatarioId: dests[0]?.id ? String(dests[0].id) : '',
            destinatarioFinal: dests[0]?.nomeFantasia || '',
            cnpjDestinatario: dests[0]?.cnpj || '',
            licencaDestinatario: dests[0]?.licencaAmbiental || ''
          }));
        }
      }
      if (mtrs) {
        setHistoricoMTRs(mtrs.map(m => {
          const dataCol = m.data_coleta ? new Date(m.data_coleta) : new Date();
          const limite = new Date(dataCol);
          limite.setDate(limite.getDate() + 45);
          const diasRestantes = Math.max(0, Math.ceil((limite - new Date()) / (1000 * 60 * 60 * 24)));
          return {
            id: m.numero_mtr,
            dbId: m.id,
            dataColeta: m.data_coleta,
            volumeLitros: Number(m.volume_litros) || 0,
            transportador: m.transportador || '',
            licencaInea: m.licenca_inea || '',
            veiculo: `${m.veiculo_transporte || 'Veículo Homologado'} (Placa ${m.placa || '-'} • Motorista: ${m.motorista || '-'})`,
            destinatarioFinal: m.destinatario_final || '',
            responsavelAcompanhamento: m.responsavel || 'Operador',
            arquivoMTR: m.comprovante_url || 'mtr_registrado.pdf',
            statusCDF: m.comprovante_url && m.comprovante_url.startsWith('CDF:') ? 'concluido' : 'pendente',
            numeroCDF: m.comprovante_url && m.comprovante_url.startsWith('CDF:') ? m.comprovante_url.replace('CDF:', '') : '',
            dataCDF: '',
            prazoLimiteCDF: limite.toISOString().split('T')[0],
            diasRestantesCDF: diasRestantes,
            arquivoCDF: null
          };
        }));
      }
    };
    carregarDadosOleo();
    return () => { ativo = false; };
  }, [restauranteId]);

  // =========================================================================
  // 3. FRITADEIRAS: 2 AFERIÇÕES NO DIA (ALMOÇO E JANTAR) + 1 AÇÃO NO FECHAMENTO
  // =========================================================================
  const [blocos, setBlocos] = useState([
    {
      id: 1,
      equipamento: 'Fritadeira 01',
      local: 'Cozinha Quente',
      capacidadeCubaLitros: 18,
      // 1ª Aferição (Almoço / 1º Turno)
      afericao1: {
        hora: '',
        temperatura: '',
        status: 'Pendente',
        medidaCorretiva: '',
        responsavel: '',
        foto: null
      },
      // 2ª Aferição (Jantar / 2º Turno)
      afericao2: {
        hora: '',
        temperatura: '',
        status: 'Pendente',
        medidaCorretiva: '',
        responsavel: '',
        foto: null
      },
      // Ação única realizada ao dia (Encerramento)
      acaoDiaria: '',
      volumeDescarte: '',
      responsavelAcao: '',
      despejadoNaBombona: false
    },
    {
      id: 2,
      equipamento: 'Fritadeira 02',
      local: 'Cozinha Quente',
      capacidadeCubaLitros: 20,
      // 1ª Aferição (Almoço / 1º Turno)
      afericao1: {
        hora: '',
        temperatura: '',
        status: 'Pendente',
        medidaCorretiva: '',
        responsavel: '',
        foto: null
      },
      // 2ª Aferição (Jantar / 2º Turno)
      afericao2: {
        hora: '',
        temperatura: '',
        status: 'Pendente',
        medidaCorretiva: '',
        responsavel: '',
        foto: null
      },
      // Ação única realizada ao dia (Encerramento)
      acaoDiaria: '',
      volumeDescarte: '',
      responsavelAcao: '',
      despejadoNaBombona: false
    }
  ]);

  useEffect(() => {
    let ativo = true;
    async function carregarFritadeirasUnidade() {
      if (!isValidUuid(restauranteId)) return;
      try {
        const hoje = getDataLocalYYYYMMDD();
        const [cfgRes, oleoRes] = await Promise.all([
          supabase.rpc('obter_config_equipamentos_unidade', { p_restaurante_id: restauranteId }),
          supabase
            .from('oleo_fritura')
            .select('*')
            .eq('restaurante_id', restauranteId)
            .eq('data', hoje)
            .order('created_at', { ascending: true }),
        ]);

        if (!ativo) return;

        const horaAgora = getHoraAtualHHMM();
        const respPadrao = user?.name || '';
        const registrosHoje = await assinarFotosEvidencia(Array.isArray(oleoRes?.data) ? oleoRes.data : []);
        if (!ativo) return;

        const aplicarRegistrosHoje = (lista) =>
          lista.map((b) => {
            const nomeNorm = (b.equipamento || '').trim().toLowerCase();
            const reg1 = registrosHoje.find(
              (r) => (r.fritadeira || '').trim().toLowerCase() === nomeNorm && String(r.turno || '').includes('1º')
            );
            const reg2 = registrosHoje.find(
              (r) => (r.fritadeira || '').trim().toLowerCase() === nomeNorm && String(r.turno || '').includes('2º')
            );
            const next = { ...b, afericao1: { ...b.afericao1 }, afericao2: { ...b.afericao2 } };
            if (reg1) {
              const t1 = Number(reg1.temperatura);
              next.afericao1 = {
                ...next.afericao1,
                hora: reg1.created_at
                  ? new Date(reg1.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                  : horaAgora,
                temperatura: String(reg1.temperatura ?? ''),
                status: !isNaN(t1) && t1 > 180 ? 'Não Conforme' : 'Conforme',
                responsavel: reg1.responsavel || respPadrao,
                foto: reg1.foto_url || null,
                registrado: true,
              };
              if (reg1.acao_tomada && !next.acaoDiaria) next.acaoDiaria = reg1.acao_tomada;
            }
            if (reg2) {
              const t2 = Number(reg2.temperatura);
              next.afericao2 = {
                ...next.afericao2,
                hora: reg2.created_at
                  ? new Date(reg2.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
                  : horaAgora,
                temperatura: String(reg2.temperatura ?? ''),
                status: !isNaN(t2) && t2 > 180 ? 'Não Conforme' : 'Conforme',
                responsavel: reg2.responsavel || respPadrao,
                foto: reg2.foto_url || null,
                registrado: true,
              };
              if (reg2.acao_tomada && !next.acaoDiaria) next.acaoDiaria = reg2.acao_tomada;
            }
            return next;
          });

        if (!cfgRes.error && cfgRes.data?.oleo && Array.isArray(cfgRes.data.oleo) && cfgRes.data.oleo.length > 0) {
          const blocosSalvos = cfgRes.data.oleo.map((cfg, idx) => ({
            id: cfg.id || idx + 1,
            equipamento: cfg.nome || `Fritadeira ${String(idx + 1).padStart(2, '0')}`,
            local: cfg.local || '',
            capacidadeCubaLitros: Number(cfg.capacidadeCubaLitros) || 18,
            afericao1: { hora: horaAgora, temperatura: '', status: 'Pendente', medidaCorretiva: '', responsavel: respPadrao, foto: null, registrado: false },
            afericao2: { hora: horaAgora, temperatura: '', status: 'Pendente', medidaCorretiva: '', responsavel: respPadrao, foto: null, registrado: false },
            acaoDiaria: '',
            volumeDescarte: '',
            responsavelAcao: respPadrao,
            despejadoNaBombona: false,
          }));
          setBlocos(aplicarRegistrosHoje(blocosSalvos));
        } else if (registrosHoje.length > 0) {
          setBlocos((prev) => aplicarRegistrosHoje(prev));
        }
      } catch {
        // fallback padrão
      }
    }
    carregarFritadeirasUnidade();
    return () => { ativo = false; };
  }, [restauranteId]);

  const handleAlterarQtdFritadeiras = (novaQtd) => {
    const qtd = Math.max(1, Math.min(12, parseInt(novaQtd, 10) || 1));
    if (qtd > blocos.length) {
      const novos = [...blocos];
      const horaAgora = getHoraAtualHHMM();
      const respPadrao = user?.name || '';
      for (let i = blocos.length; i < qtd; i++) {
        novos.push({
          id: Date.now() + i,
          equipamento: `Fritadeira ${String(i + 1).padStart(2, '0')}`,
          local: 'Cozinha Quente',
          capacidadeCubaLitros: 18,
          afericao1: { hora: horaAgora, temperatura: '', status: 'Pendente', medidaCorretiva: '', responsavel: respPadrao, foto: null },
          afericao2: { hora: horaAgora, temperatura: '', status: 'Pendente', medidaCorretiva: '', responsavel: respPadrao, foto: null },
          acaoDiaria: '',
          volumeDescarte: '',
          responsavelAcao: respPadrao,
          despejadoNaBombona: false,
        });
      }
      setBlocos(novos);
    } else {
      setBlocos(blocos.slice(0, qtd));
    }
  };

  const handleSalvarConfigFritadeiras = async () => {
    if (!canEditFritadeiras || !isValidUuid(restauranteId)) return;
    setSalvandoFritadeiras(true);
    setFeedback(null);
    try {
      const oleoConfig = blocos.map((b, idx) => ({
        id: b.id || idx + 1,
        nome: sanitizeText(b.equipamento || `Fritadeira ${idx + 1}`),
        local: sanitizeText(b.local || ''),
        capacidadeCubaLitros: Number(b.capacidadeCubaLitros) || 18,
      }));
      const { error } = await supabase.rpc('salvar_config_equipamentos_unidade', {
        p_restaurante_id: restauranteId,
        p_config: { oleo: oleoConfig },
      });
      if (error) throw error;
      setEditandoFritadeiras(false);
      const okMsg = `Configuração fixa de ${oleoConfig.length} fritadeira(s) salva para a unidade!`;
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = `Erro ao salvar fritadeiras: ${err.message}`;
      setFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSalvandoFritadeiras(false);
    }
  };

  // Atualizar dados de aferição (1 ou 2)
  const updateAfericao = (blocoIndex, afericaoKey, field, value) => {
    const updated = [...blocos];
    updated[blocoIndex][afericaoKey][field] = value;

    // Se temperatura > 180°C, vira Não Conforme
    if (field === 'temperatura') {
      const tempNum = parseFloat(value);
      if (!isNaN(tempNum)) {
        if (tempNum > 180.0) {
          updated[blocoIndex][afericaoKey].status = 'Não Conforme';
        } else if (updated[blocoIndex][afericaoKey].status === 'Não Conforme' && tempNum <= 180.0) {
          updated[blocoIndex][afericaoKey].status = 'Conforme';
        }
      }
    }

    setBlocos(updated);
  };

  // Atualizar ação diária consolidada
  const updateAcaoDiaria = (blocoIndex, field, value) => {
    const updated = [...blocos];
    updated[blocoIndex][field] = value;

    if (field === 'acaoDiaria' && value === 'Descarte') {
      if (!updated[blocoIndex].volumeDescarte) {
        updated[blocoIndex].volumeDescarte = updated[blocoIndex].capacidadeCubaLitros.toString();
      }
    }

    setBlocos(updated);
  };

  // Cálculo automático do volume de descarte de hoje e do nível total da bombona
  const volumeDescartesHoje = blocos.reduce((total, b) => {
    if (b.acaoDiaria === 'Descarte') {
      return total + (parseFloat(b.volumeDescarte) || 0);
    }
    return total;
  }, 0);

  const volumeBombonaAtual = volumeBombonaBase + volumeDescartesHoje;

  useEffect(() => {
    const horaAgora = getHoraAtualHHMM();
    const respPadrao = user?.name || '';
    setBlocos((prev) =>
      prev.map((b) => ({
        ...b,
        afericao1: {
          ...b.afericao1,
          hora: b.afericao1.hora || horaAgora,
          responsavel: b.afericao1.responsavel || respPadrao,
        },
        afericao2: {
          ...b.afericao2,
          hora: b.afericao2.hora || horaAgora,
          responsavel: b.afericao2.responsavel || respPadrao,
        },
        responsavelAcao: b.responsavelAcao || respPadrao,
      }))
    );
  }, [user?.name]);

  const handleUploadMtrOriginal = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMtrModalFeedback(null);
    setEnviandoMtrPdf(true);
    try {
      const uploaded = await uploadDocumentFile(file, restauranteId, 'documentos');
      setDadosColeta((prev) => ({
        ...prev,
        arquivoMTR: uploaded.fileName,
        arquivoMTRUrl: uploaded.signedUrl || '',
      }));
      toast.success('MTR original enviado com sucesso!');
    } catch (err) {
      const errMsg = err.message || 'Falha ao enviar o PDF do MTR.';
      setMtrModalFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setEnviandoMtrPdf(false);
    }
  };

  // Salvar registro de coleta externa com MTR
  const handleConfirmarColetaMTR = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setMtrModalFeedback(null);
    if (!dadosColeta.numeroMTR?.trim()) {
      setMtrModalFeedback({ type: 'error', text: 'Informe o número do MTR gerado no sistema do INEA.' });
      return;
    }

    const volColetado = parseFloat(dadosColeta.volumeColetado) || volumeBombonaAtual;
    const dataColetaObj = new Date(dadosColeta.dataColeta);
    const dataLimiteCDF = new Date(dataColetaObj);
    dataLimiteCDF.setDate(dataLimiteCDF.getDate() + 45);

    try {
      let dbId = null;
      if (isValidUuid(restauranteId)) {
        const { data, error } = await supabase.from('mtr_coletas').insert({
          restaurante_id: restauranteId,
          numero_mtr: dadosColeta.numeroMTR.trim(),
          data_coleta: dadosColeta.dataColeta,
          volume_litros: volColetado,
          transportador: dadosColeta.transportador || 'Coletor Homologado',
          cnpj_transportador: dadosColeta.cnpjTransportador || '',
          licenca_inea: dadosColeta.licencaInea || '',
          veiculo_transporte: dadosColeta.veiculoTransporte || '',
          placa: dadosColeta.placa || '',
          motorista: dadosColeta.motorista || '',
          destinatario_final: `${dadosColeta.destinatarioFinal || 'Destinador Final'} (${dadosColeta.licencaDestinatario || '-'})`,
          responsavel: dadosColeta.responsavelAcompanhamento || user?.name || 'Manipulador Operacional',
          comprovante_url: dadosColeta.arquivoMTRUrl || dadosColeta.arquivoMTR || null,
        }).select('id').single();
        if (error) throw error;
        dbId = data?.id || null;
      }

      const novoRegistro = {
        id: dadosColeta.numeroMTR.trim(),
        dbId,
        dataColeta: dadosColeta.dataColeta,
        volumeLitros: volColetado,
        transportador: dadosColeta.transportador || 'Coletor Homologado',
        licencaInea: dadosColeta.licencaInea || '',
        veiculo: `${dadosColeta.veiculoTransporte || 'Veículo Homologado'} (Placa ${dadosColeta.placa || '-'} • Motorista: ${dadosColeta.motorista || '-'})`,
        destinatarioFinal: `${dadosColeta.destinatarioFinal || 'Destinador Final'} (${dadosColeta.licencaDestinatario || '-'})`,
        responsavelAcompanhamento: dadosColeta.responsavelAcompanhamento || user?.name || 'Manipulador Operacional',
        arquivoMTR: dadosColeta.arquivoMTR || 'mtr_registrado.pdf',
        arquivoMTRUrl: dadosColeta.arquivoMTRUrl || '',
        statusCDF: 'pendente',
        numeroCDF: '',
        dataCDF: '',
        prazoLimiteCDF: dataLimiteCDF.toISOString().split('T')[0],
        diasRestantesCDF: 45,
        arquivoCDF: null
      };

      setHistoricoMTRs(prev => [novoRegistro, ...prev]);
      setVolumeBombonaBase(0);
      setBlocos(prev => prev.map(b => b.acaoDiaria === 'Descarte' ? { ...b, volumeDescarte: '' } : b));
      setModalColetaAberto(false);
      setFeedback({ type: 'success', text: `Coleta registrada com sucesso! MTR ${novoRegistro.id} (${volColetado} L) adicionado à lista.` });
    } catch (err) {
      setMtrModalFeedback({ type: 'error', text: `Erro ao registrar coleta MTR: ${err.message}` });
      setFeedback({ type: 'error', text: `Erro ao registrar coleta MTR: ${err.message}` });
    }
  };

  // Anexar CDF a um MTR existente (via modal inline)
  const handleConfirmarCDF = async (e) => {
    e.preventDefault();
    const numero = cdfNumeroInput.trim();
    if (!numero || !cdfModalMtrId) return;

    try {
      const target = historicoMTRs.find(m => m.id === cdfModalMtrId);
      if (restauranteId && target?.dbId) {
        const { error } = await supabase
          .from('mtr_coletas')
          .update({ comprovante_url: `CDF:${numero}` })
          .eq('id', target.dbId);
        if (error) throw error;
      }

      setHistoricoMTRs(prev => prev.map((item) =>
        item.id === cdfModalMtrId
          ? {
              ...item,
              statusCDF: 'concluido',
              numeroCDF: numero,
              dataCDF: new Date().toISOString().split('T')[0],
              arquivoCDF: 'cdf_anexado_comprovante.pdf'
            }
          : item
      ));
      setCdfModalMtrId(null);
      setCdfNumeroInput('');
      const cdfMsg = `CDF ${numero} vinculado ao MTR com sucesso.`;
      setFeedback({ type: 'success', text: cdfMsg });
      toast.success(cdfMsg);
    } catch (err) {
      const errMsg = `Erro ao vincular CDF: ${err.message}`;
      setFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    }
  };

  const handleSalvarTudo = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSalvando(true);
    try {
      const hoje = getDataLocalYYYYMMDD();
      const rows = [];
      const gravados = new Set();
      blocos.forEach((b, idx) => {
        if (!b.afericao1.registrado && b.afericao1.temperatura !== '' && !isNaN(parseFloat(b.afericao1.temperatura))) {
          rows.push({
            restaurante_id: restauranteId,
            data: hoje,
            turno: '1º Turno (Almoço)',
            fritadeira: b.equipamento,
            temperatura: parseFloat(b.afericao1.temperatura),
            acao_tomada: b.acaoDiaria || null,
            litros_descartados: b.acaoDiaria === 'Descarte' ? (parseFloat(b.volumeDescarte) || 0) : 0,
            foto_url: b.afericao1.foto || null,
            responsavel: b.afericao1.responsavel || user?.name || 'Operador'
          });
          gravados.add(`${idx}-1`);
        }
        if (!b.afericao2.registrado && b.afericao2.temperatura !== '' && !isNaN(parseFloat(b.afericao2.temperatura))) {
          rows.push({
            restaurante_id: restauranteId,
            data: hoje,
            turno: '2º Turno (Jantar)',
            fritadeira: b.equipamento,
            temperatura: parseFloat(b.afericao2.temperatura),
            acao_tomada: b.acaoDiaria || null,
            litros_descartados: 0,
            foto_url: b.afericao2.foto || null,
            responsavel: b.afericao2.responsavel || user?.name || 'Operador'
          });
          gravados.add(`${idx}-2`);
        }
      });

      if (rows.length === 0) {
        const emptyMsg = 'Preencha a temperatura de ao menos um turno pendente antes de salvar.';
        setFeedback({ type: 'error', text: emptyMsg });
        toast.error(emptyMsg);
        setSalvando(false);
        return;
      }

      if (restauranteId) {
        const { error } = await supabase.from('oleo_fritura').insert(rows);
        if (error) throw error;
      }
      setBlocos((prev) =>
        prev.map((b, idx) => ({
          ...b,
          afericao1: { ...b.afericao1, registrado: b.afericao1.registrado || gravados.has(`${idx}-1`) },
          afericao2: { ...b.afericao2, registrado: b.afericao2.registrado || gravados.has(`${idx}-2`) },
        }))
      );
      const okMsg = 'Monitoramento diário de temperatura do óleo e ações de encerramento salvos com sucesso.';
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = `Falha ao salvar monitoramento do óleo: ${err.message}`;
      setFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSalvando(false);
    }
  };

  // Cálculos da Bombona
  const porcentagemOcupada = Math.min(100, Math.round((volumeBombonaAtual / capacidadeBombona) * 100));
  const litrosRestantes = Math.max(0, capacidadeBombona - volumeBombonaAtual);

  const getStatusBombona = () => {
    if (porcentagemOcupada >= 90) {
      return {
        label: 'CRÍTICA - Capacidade Máxima Próxima',
        corBadge: 'bg-rose-100 text-rose-800 border-rose-300',
        alertaCor: 'border-rose-400 bg-rose-50/70',
        texto: 'Capacidade quase esgotada! Acione imediatamente a empresa coletora licenciada para evitar transbordamento e infração sanitária.'
      };
    }
    if (porcentagemOcupada >= 70) {
      return {
        label: 'ALERTA - Agendar Coleta',
        corBadge: 'bg-amber-100 text-amber-800 border-amber-300',
        alertaCor: 'border-amber-300 bg-amber-50/60',
        texto: 'Bombona atingiu mais de 70% de capacidade. Recomendado agendar a coleta preventiva junto à transportadora credenciada no INEA.'
      };
    }
    return {
      label: 'CAPACIDADE NORMAL',
      corBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      alertaCor: 'border-emerald-200 bg-emerald-50/40',
      texto: 'Nível seguro de armazenamento. O óleo descartado é acumulado até atingir volume operacional para retirada.'
    };
  };

  const statusBombona = getStatusBombona();

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Topo do Módulo */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Controle Térmico (2x ao dia) & Custódia de MTR / CDF (INEA / SINIR)
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Temperatura e Gestão de Óleo de Fritura
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            2 aferições obrigatórias de temperatura por dia, 1 ação diária no encerramento e acúmulo em bombona para descarte
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-[#faf8f5] px-3.5 py-1.5 rounded-xl border border-slate-200 self-start md:self-auto">
          <Calendar size={14} className="text-[#b86e00]" />
          <span className="capitalize">{currentDate}</span>
        </div>
      </div>

      {/* Caixa de Referência Regulatória */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#b86e00]">
          <BookOpen size={16} />
          <span>Diretrizes Sanitárias e Ambientais Obrigatórias:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-amber-950/90 leading-relaxed">
          <div className="p-2.5 bg-white/80 rounded-lg border border-amber-100">
            <strong>RDC 216/2004 & CVS 5/13:</strong> Aferição térmica de <strong>2x ao dia</strong> (almoço e jantar). Temperatura máxima: <strong>180°C</strong>. Acima desse limite ocorrem polimerização e substâncias tóxicas (acroleína).
          </div>
          <div className="p-2.5 bg-white/80 rounded-lg border border-amber-100">
            <strong>Portaria S/IVISA-RIO 002/20:</strong> Ação realizada <strong>1x ao dia</strong> (filtragem ou descarte no fechamento). Descarte obrigatório em caso de odor rançoso, fumaça ou alteração visual.
          </div>
          <div className="p-2.5 bg-white/80 rounded-lg border border-amber-100">
            <strong>INEA / Lei 9.605/98:</strong> O óleo é acumulado na bombona até volume comercial. A coleta exige <strong>MTR emitido no site do INEA</strong> e <strong>CDF emitido pelo destinador em até 45 dias</strong>.
          </div>
        </div>
      </div>

      {/* =========================================================================
          WIDGET EXCLUSIVO: MINI BOMBONA DE DESCARTE DA UNIDADE
      ========================================================================= */}
      <div className={`p-5 rounded-2xl border ${statusBombona.alertaCor} shadow-2xs space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#b86e00] text-white flex items-center justify-center shadow-xs">
              <Droplet size={20} className="fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Bombona de Descarte de Óleo da Unidade
                </h3>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${statusBombona.corBadge}`}>
                  {statusBombona.label}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Armazenamento intermediário na área de resíduos até atingir volume para coleta
              </p>
            </div>
          </div>

          {/* Configuração de Capacidade e Ação de Coleta */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {isManipulador ? (
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                <Droplet size={13} className="text-[#b86e00]" />
                <span className="text-[11px] text-slate-600 font-medium">Capacidade:</span>
                <span className="font-extrabold text-slate-900">{capacidadeBombona} L</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                <Settings size={13} className="text-slate-400" />
                <span className="text-[11px] text-slate-600 font-medium">Capacidade:</span>
                <select
                  value={capacidadeBombona}
                  onChange={(e) => setCapacidadeBombona(Number(e.target.value))}
                  className="font-bold text-slate-800 outline-none bg-transparent cursor-pointer"
                  title="Configuração de capacidade permitida apenas para Nutricionista ou Gestor"
                >
                  <option value={50}>50 L</option>
                  <option value={60}>60 L</option>
                  <option value={100}>100 L</option>
                  <option value={150}>150 L</option>
                  <option value={200}>200 L</option>
                </select>
              </div>
            )}

            {!isManipulador && (
              <button
                type="button"
                onClick={() => setModalParceirosAberto(true)}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                title="Cadastrar empresas parceiras de coleta homologadas e destinatários finais"
              >
                <UserCheck size={13} className="text-[#b86e00]" />
                <span>Coletores Homologados</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setDadosColeta(prev => ({ 
                  ...prev, 
                  volumeColetado: volumeBombonaAtual,
                  responsavelAcompanhamento: user?.name || (isManipulador ? 'Manipulador de Cozinha' : 'Nutricionista RT')
                }));
                setModalColetaAberto(true);
              }}
              className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 bg-[#b86e00] hover:bg-[#995b00] active:scale-98 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Truck size={14} /> <span>Registrar Coleta & MTR</span>
            </button>
          </div>
        </div>

        {/* Visual da Bombona Enchendo + Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Bombona Gráfica */}
          <div className="md:col-span-4 flex items-center justify-center p-3 bg-white/70 rounded-xl border border-amber-200/50">
            <div className="flex items-center gap-5">
              {/* Ilustração SVG de Bombona Industrial */}
              <div className="relative w-24 h-36 flex flex-col items-center">
                {/* Tampa e Bocal da Bombona */}
                <div className="w-8 h-3 bg-slate-700 rounded-t-sm shadow-xs border-b border-slate-800" />
                <div className="w-12 h-2.5 bg-slate-600 rounded-sm" />

                {/* Corpo Cilíndrico da Bombona */}
                <div className="relative w-24 h-30 bg-slate-800 rounded-2xl overflow-hidden border-2 border-slate-700 shadow-md flex flex-col justify-end">
                  {/* Estrias Horizontais Industriais */}
                  <div className="absolute inset-0 pointer-events-none flex flex-col justify-between py-2.5 opacity-25">
                    <div className="w-full h-0.5 bg-white" />
                    <div className="w-full h-0.5 bg-white" />
                    <div className="w-full h-0.5 bg-white" />
                    <div className="w-full h-0.5 bg-white" />
                  </div>

                  {/* Nível do Líquido (Óleo Âmbar Dourado com Animação) */}
                  <div 
                    className="w-full transition-all duration-700 ease-out bg-gradient-to-t from-amber-600 via-amber-500 to-amber-400 relative"
                    style={{ height: `${porcentagemOcupada}%` }}
                  >
                    {/* Superfície do Líquido */}
                    <div className="w-full h-1.5 bg-amber-300 opacity-80" />
                  </div>

                  {/* Texto do Percentual Sobreposto */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-black text-white drop-shadow-md">
                      {porcentagemOcupada}%
                    </span>
                  </div>
                </div>

                {/* Base da Bombona */}
                <div className="w-20 h-1.5 bg-slate-700 rounded-b-md" />
              </div>

              {/* Indicadores Numéricos */}
              <div className="space-y-1.5">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Volume Atual</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900">{volumeBombonaAtual.toFixed(1)}</span>
                    <span className="text-xs font-bold text-slate-600">/ {capacidadeBombona} L</span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Espaço Restante</span>
                  <span className="text-xs font-bold text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-md inline-block">
                    Faltam {litrosRestantes.toFixed(1)} L
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Orientações e Regras de Operação */}
          <div className="md:col-span-8 space-y-2 text-xs text-slate-700 leading-relaxed">
            <p className="font-semibold text-slate-800">
              {statusBombona.texto}
            </p>
            <div className="p-3 bg-white/90 rounded-xl border border-amber-200 text-[11px] space-y-1.5">
              <div className="flex items-start gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-700 shrink-0 mt-0.5" />
                <span><strong>Descarte Diário:</strong> O óleo retirado das fritadeiras é despejado nesta bombona ao final do expediente. Não é necessário emitir MTR para cada descarte de 10L ou 20L.</span>
              </div>
              <div className="flex items-start gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-700 shrink-0 mt-0.5" />
                <span><strong>Acompanhamento INEA:</strong> Ao atingir a capacidade, a empresa coletora retira a bombona, emite o MTR no portal do INEA e nós registramos aqui o número e o anexo para contagem do prazo do CDF.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          LISTA DE FRITADEIRAS: 2 AFERIÇÕES NO DIA + 1 AÇÃO NO FECHAMENTO
      ========================================================================= */}
      <form onSubmit={handleSalvarTudo} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-black text-slate-900">Pontos de Fritura / Óleo da Unidade: {blocos.length}</span>
            <p className="text-[11px] text-slate-500">
              {canEditFritadeiras
                ? 'Como Nutricionista/Gestor, você define os nomes, locais e quantidade fixa de fritadeiras.'
                : 'Lista fixa configurada pelo Nutricionista/Gestor da unidade.'}
            </p>
          </div>
          {canEditFritadeiras && (
            <Link
              to="/equipamentos-unidade"
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#b86e00] border border-amber-200 text-xs font-bold flex items-center gap-1.5"
            >
              <Settings size={13} />
              <span>Alterar em Painéis &gt; Equipamentos</span>
            </Link>
          )}
        </div>

        {blocos.map((bloco, index) => {
          const temp1Num = parseFloat(bloco.afericao1.temperatura);
          const temp2Num = parseFloat(bloco.afericao2.temperatura);
          const naoConforme1 = temp1Num > 180 || bloco.afericao1.status === 'Não Conforme';
          const naoConforme2 = temp2Num > 180 || bloco.afericao2.status === 'Não Conforme';
          const isDescarte = bloco.acaoDiaria === 'Descarte';

          return (
            <div 
              key={bloco.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4"
            >
              {/* Cabeçalho do Equipamento */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 flex-1">
                  <span className="w-6 h-6 rounded-lg bg-[#b86e00] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">
                      {bloco.equipamento}
                      {bloco.local && <span className="ml-2 text-xs font-medium text-slate-500">• Local: {bloco.local}</span>}
                    </h3>
                    <span className="text-[10px] text-slate-400">Capacidade da cuba: {bloco.capacidadeCubaLitros} Litros</span>
                  </div>
                </div>
                <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
                  2 Aferições Diárias Obrigatórias
                </span>
              </div>

              {/* GRID DAS 2 AFERIÇÕES DIÁRIAS (TURNO 1 E TURNO 2) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1ª AFERIÇÃO: ALMOÇO / 1º TURNO */}
                <div className={`p-4 rounded-xl border space-y-3 transition-all ${
                  bloco.afericao1.registrado
                    ? 'bg-slate-100/90 border-slate-300 opacity-85'
                    : naoConforme1
                    ? 'bg-rose-50/20 border-rose-300'
                    : 'bg-[#faf8f5] border-slate-200/70'
                }`}>
                  {bloco.afericao1.registrado && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="shrink-0" />
                      <span>Já registrado hoje por {bloco.afericao1.responsavel || 'Operador'} ({bloco.afericao1.hora || '--:--'})</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 text-[#b86e00]">
                      <Clock size={13} /> 1ª Aferição (Almoço / 1º Turno)
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${naoConforme1 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {naoConforme1 ? 'Não Conforme (> 180°C)' : 'Conforme'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Horário</label>
                      <input 
                        type="time" 
                        disabled={Boolean(bloco.afericao1.registrado)}
                        value={bloco.afericao1.hora}
                        onChange={(e) => updateAfericao(index, 'afericao1', 'hora', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg outline-none bg-white disabled:bg-slate-100 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Temperatura (°C)</label>
                      <input 
                        type="number" 
                        step="0.1" 
                        disabled={Boolean(bloco.afericao1.registrado)}
                        placeholder="Ex: 174.0"
                        value={bloco.afericao1.temperatura}
                        onChange={(e) => updateAfericao(index, 'afericao1', 'temperatura', e.target.value)}
                        className={`w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg outline-none bg-white disabled:bg-slate-100 ${
                          naoConforme1 ? 'border-rose-400 text-rose-800' : 'border-slate-300'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Status / Parecer</label>
                    <select 
                      disabled={Boolean(bloco.afericao1.registrado)}
                      value={bloco.afericao1.status}
                      onChange={(e) => updateAfericao(index, 'afericao1', 'status', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 font-semibold outline-none"
                    >
                      <option value="Conforme">Conforme (≤ 180°C, sem odor estranho)</option>
                      <option value="Não Conforme">Não Conforme (&gt; 180°C ou fumaça densa)</option>
                    </select>
                  </div>

                  {naoConforme1 && (
                    <div className="space-y-1 p-2 bg-rose-50 rounded-lg border border-rose-200">
                      <label className="block text-[10px] font-bold text-rose-800">
                        Medida Corretiva Obrigatória *
                      </label>
                      <input 
                        type="text" 
                        required={!bloco.afericao1.registrado}
                        disabled={Boolean(bloco.afericao1.registrado)}
                        placeholder="Ex: Regulagem do termostato e resfriamento..."
                        value={bloco.afericao1.medidaCorretiva}
                        onChange={(e) => updateAfericao(index, 'afericao1', 'medidaCorretiva', e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-rose-300 rounded bg-white disabled:bg-slate-100 outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Responsável</label>
                    <input 
                      type="text" 
                      disabled={Boolean(bloco.afericao1.registrado)}
                      readOnly={isManipulador}
                      placeholder="Nome do operador"
                      value={bloco.afericao1.responsavel}
                      onChange={(e) => updateAfericao(index, 'afericao1', 'responsavel', e.target.value)}
                      className={`w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg ${isManipulador || bloco.afericao1.registrado ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white'}`}
                    />
                  </div>

                  <EvidenceUploader 
                    label="Foto do Termômetro (1º Turno)"
                    currentPreview={bloco.afericao1.foto}
                    restauranteId={restauranteId}
                    categoria="oleo"
                    disabled={Boolean(bloco.afericao1.registrado)}
                    onImageSelected={(foto) => updateAfericao(index, 'afericao1', 'foto', foto)}
                  />
                </div>

                {/* 2ª AFERIÇÃO: JANTAR / 2º TURNO */}
                <div className={`p-4 rounded-xl border space-y-3 transition-all ${
                  bloco.afericao2.registrado
                    ? 'bg-slate-100/90 border-slate-300 opacity-85'
                    : naoConforme2
                    ? 'bg-rose-50/20 border-rose-300'
                    : 'bg-[#faf8f5] border-slate-200/70'
                }`}>
                  {bloco.afericao2.registrado && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="shrink-0" />
                      <span>Já registrado hoje por {bloco.afericao2.responsavel || 'Operador'} ({bloco.afericao2.hora || '--:--'})</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 text-[#b86e00]">
                      <Clock size={13} /> 2ª Aferição (Jantar / 2º Turno)
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${naoConforme2 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {naoConforme2 ? 'Não Conforme (> 180°C)' : 'Conforme'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Horário</label>
                      <input 
                        type="time" 
                        disabled={Boolean(bloco.afericao2.registrado)}
                        value={bloco.afericao2.hora}
                        onChange={(e) => updateAfericao(index, 'afericao2', 'hora', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg outline-none bg-white disabled:bg-slate-100 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Temperatura (°C)</label>
                      <input 
                        type="number" 
                        step="0.1" 
                        disabled={Boolean(bloco.afericao2.registrado)}
                        placeholder="Ex: 176.0"
                        value={bloco.afericao2.temperatura}
                        onChange={(e) => updateAfericao(index, 'afericao2', 'temperatura', e.target.value)}
                        className={`w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg outline-none bg-white disabled:bg-slate-100 ${
                          naoConforme2 ? 'border-rose-400 text-rose-800' : 'border-slate-300'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Status / Parecer</label>
                    <select 
                      disabled={Boolean(bloco.afericao2.registrado)}
                      value={bloco.afericao2.status}
                      onChange={(e) => updateAfericao(index, 'afericao2', 'status', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 font-semibold outline-none"
                    >
                      <option value="Conforme">Conforme (≤ 180°C, sem odor estranho)</option>
                      <option value="Não Conforme">Não Conforme (&gt; 180°C ou fumaça densa)</option>
                    </select>
                  </div>

                  {naoConforme2 && (
                    <div className="space-y-1 p-2 bg-rose-50 rounded-lg border border-rose-200">
                      <label className="block text-[10px] font-bold text-rose-800">
                        Medida Corretiva Obrigatória *
                      </label>
                      <input 
                        type="text" 
                        required={!bloco.afericao2.registrado}
                        disabled={Boolean(bloco.afericao2.registrado)}
                        placeholder="Ex: Filtragem imediata ou descarte antecipado..."
                        value={bloco.afericao2.medidaCorretiva}
                        onChange={(e) => updateAfericao(index, 'afericao2', 'medidaCorretiva', e.target.value)}
                        className="w-full px-2 py-1 text-xs border border-rose-300 rounded bg-white disabled:bg-slate-100 outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Responsável</label>
                    <input 
                      type="text" 
                      disabled={Boolean(bloco.afericao2.registrado)}
                      readOnly={isManipulador}
                      placeholder="Nome do operador"
                      value={bloco.afericao2.responsavel}
                      onChange={(e) => updateAfericao(index, 'afericao2', 'responsavel', e.target.value)}
                      className={`w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg ${isManipulador || bloco.afericao2.registrado ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white'}`}
                    />
                  </div>

                  <EvidenceUploader 
                    label="Foto do Termômetro (2º Turno)"
                    currentPreview={bloco.afericao2.foto}
                    restauranteId={restauranteId}
                    categoria="oleo"
                    disabled={Boolean(bloco.afericao2.registrado)}
                    onImageSelected={(foto) => updateAfericao(index, 'afericao2', 'foto', foto)}
                  />
                </div>
              </div>

              {/* AÇÃO REALIZADA 1X AO DIA (NO ENCERRAMENTO) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 uppercase tracking-wide">
                    <Flame size={14} className="text-[#b86e00]" />
                    <span>Ação Diária Consolidada (Encerramento do Expediente - 1x ao dia)</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">Portaria S/IVISA-RIO 002/20</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Ação Executada *</label>
                    <select
                      required
                      value={bloco.acaoDiaria}
                      onChange={(e) => updateAcaoDiaria(index, 'acaoDiaria', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-bold text-[#b86e00] outline-none cursor-pointer"
                    >
                      <option value="">Selecione a ação...</option>
                      <option value="Filtragem">Filtragem Diária Mecânica</option>
                      <option value="Descarte">Troca / Descarte Total do Óleo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Responsável pela Ação *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Nome do encarregado"
                      value={bloco.responsavelAcao}
                      onChange={(e) => updateAcaoDiaria(index, 'responsavelAcao', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  {/* Se for descarte, solicita o volume e direciona diretamente para a bombona */}
                  {isDescarte ? (
                    <div>
                      <label className="block text-[11px] font-bold text-amber-950 mb-1">
                        Volume Descartado (Litros) *
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <input 
                            type="number" 
                            step="0.5" 
                            required
                            placeholder="Ex: 20"
                            value={bloco.volumeDescarte}
                            onChange={(e) => updateAcaoDiaria(index, 'volumeDescarte', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-bold border border-amber-300 rounded-lg bg-white text-slate-900 outline-none pr-7"
                          />
                          <span className="absolute right-2.5 top-1.5 text-xs font-bold text-amber-800">L</span>
                        </div>

                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shrink-0">
                          <CheckCircle2 size={13} className="text-emerald-700" />
                          Na Bombona ({bloco.volumeDescarte || 0} L)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 bg-white rounded-lg border border-slate-200 text-[11px] text-slate-500 flex items-center gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                      <span>Óleo filtrado e apto para operação do dia seguinte.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* =========================================================================
            MÓDULO DE ACOMPANHAMENTO DO MTR (SISTEMA INEA) & CDF (45 DIAS)
        ========================================================================= */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <Truck size={17} className="text-[#b86e00]" />
                <h4 className="text-sm font-extrabold text-slate-900">
                  Acompanhamento de MTRs (Emitidos no INEA) e CDFs
                </h4>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Custódia e controle dos manifestos oficiais do INEA/SINIR e cobrança do prazo de 45 dias para emissão do CDF
              </p>
            </div>

            <div className="flex items-center gap-2">
              <a 
                href="https://mtr.inea.rj.gov.br" 
                target="_blank" 
                rel="noreferrer"
                className="text-xs font-bold text-slate-600 hover:text-[#b86e00] flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 transition-all"
              >
                <ExternalLink size={12} /> Acessar Portal MTR-Rio (INEA)
              </a>

              <button
                type="button"
                onClick={() => {
                  setDadosColeta(prev => ({ ...prev, volumeColetado: volumeBombonaAtual }));
                  setModalColetaAberto(true);
                }}
                className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Cadastrar Coleta Realizada
              </button>
            </div>
          </div>

          {/* Tabela de Manifestos em Acompanhamento */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="py-2.5 px-3">Nº MTR (INEA)</th>
                  <th className="py-2.5 px-3">Data Coleta</th>
                  <th className="py-2.5 px-3">Volume</th>
                  <th className="py-2.5 px-3">Coletor Homologado & Veículo</th>
                  <th className="py-2.5 px-3">Destinatário Final</th>
                  <th className="py-2.5 px-3">Acompanhamento</th>
                  <th className="py-2.5 px-3">Status CDF (45 dias)</th>
                  <th className="py-2.5 px-3 text-right">Ação / Arquivos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historicoMTRs.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-all">
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <FileText size={13} className="text-[#b86e00]" />
                        <span>{item.id}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{item.dataColeta}</td>
                    <td className="py-2.5 px-3 font-bold text-amber-950">{item.volumeLitros} L</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      <span className="font-bold">{item.transportador}</span>
                      <span className="block text-[10px] text-slate-500">{item.veiculo}</span>
                      <span className="block text-[9px] text-slate-400">Licença: {item.licencaInea}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      <span className="font-medium text-xs">{item.destinatarioFinal}</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold text-slate-700">
                        {item.responsavelAcompanhamento}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      {item.statusCDF === 'concluido' ? (
                        <span className="badge-legal bg-emerald-50 text-emerald-800 border-emerald-200 flex items-center gap-1 w-fit">
                          <CheckCircle2 size={12} /> CDF: {item.numeroCDF}
                        </span>
                      ) : (
                        <div className="space-y-0.5">
                          <span className={`badge-legal flex items-center gap-1 w-fit ${
                            item.diasRestantesCDF <= 10 ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}>
                            <Clock size={12} /> Aguardando CDF ({item.diasRestantesCDF} dias)
                          </span>
                          <span className="text-[10px] text-slate-400 block">Limite: {item.prazoLimiteCDF}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {item.statusCDF === 'pendente' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCdfNumeroInput('');
                            setCdfModalMtrId(item.id);
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] rounded border border-slate-300 transition-all cursor-pointer"
                        >
                          Anexar CDF
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-700 font-bold flex items-center justify-end gap-1">
                          <Check size={12} /> Arquivado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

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

        {/* Botão de Salvar Diário */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex justify-end">
          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-6 py-2.5 brand-gradient hover:opacity-95 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={15} /> {salvando ? 'Salvando...' : 'Salvar Monitoramento Diário do Óleo (2 Turnos)'}
          </button>
        </div>
      </form>

      {/* =========================================================================
          MODAL 1: REGISTRAR COLETA COM MTR EMITIDO NO INEA (FACILITADO)
      ========================================================================= */}
      {modalColetaAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Truck size={18} className="text-[#b86e00]" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  Registrar Coleta de Óleo & MTR (Facilitado)
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setModalColetaAberto(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Selecione os parceiros homologados cadastrados pelo nutricionista. Os dados de CNPJ, Licença Ambiental e Veículo são preenchidos automaticamente.
            </p>

            <form onSubmit={handleConfirmarColetaMTR} className="space-y-3.5">
              {/* 1. SELEÇÃO DO COLETOR HOMOLOGADO */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  1. Empresa Coletora Homologada *
                </label>
                <select
                  value={dadosColeta.coletorId}
                  onChange={(e) => {
                    const cId = e.target.value;
                    const coletorSel = coletoresHomologados.find(c => String(c.id) === String(cId));
                    if (coletorSel) {
                      setDadosColeta(prev => ({
                        ...prev,
                        coletorId: cId,
                        transportador: coletorSel.nomeFantasia,
                        cnpjTransportador: coletorSel.cnpj,
                        licencaInea: coletorSel.licencaAmbiental,
                        veiculoTransporte: coletorSel.veiculoTransporte,
                        placa: coletorSel.placa,
                        motorista: coletorSel.motorista
                      }));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800 bg-white cursor-pointer"
                >
                  {coletoresHomologados.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.nomeFantasia} (CNPJ: {c.cnpj})
                    </option>
                  ))}
                </select>

                {/* Card de visualização do veículo cadastrado da transportadora */}
                <div className="mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Licença Ambiental:</span>
                    <strong className="text-slate-800">{dadosColeta.licencaInea}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Veículo / Tipo:</span>
                    <strong className="text-slate-800">{dadosColeta.veiculoTransporte}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Placa do Veículo:</span>
                    <strong className="text-slate-800">{dadosColeta.placa}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Motorista Cadastrado:</span>
                    <strong className="text-slate-800">{dadosColeta.motorista}</strong>
                  </div>
                </div>
              </div>

              {/* 2. SELEÇÃO DO DESTINATÁRIO FINAL HOMOLOGADO */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  2. Destinatário Final Homologado (Sem veículo) *
                </label>
                <select
                  value={dadosColeta.destinatarioId}
                  onChange={(e) => {
                    const dId = e.target.value;
                    const destSel = destinatariosFinaisHomologados.find(d => String(d.id) === String(dId));
                    if (destSel) {
                      setDadosColeta(prev => ({
                        ...prev,
                        destinatarioId: dId,
                        destinatarioFinal: destSel.nomeFantasia,
                        cnpjDestinatario: destSel.cnpj,
                        licencaDestinatario: destSel.licencaAmbiental
                      }));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800 bg-white cursor-pointer"
                >
                  {destinatariosFinaisHomologados.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.nomeFantasia} (CNPJ: {d.cnpj})
                    </option>
                  ))}
                </select>
                <span className="block text-[10px] text-slate-400 mt-0.5">
                  Licença Destinatário: {dadosColeta.licencaDestinatario}
                </span>
              </div>

              {/* 3. NÚMERO DO MTR */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  3. Número do MTR emitido no INEA / SINIR *
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: MTR-INEA-2026-10492"
                  value={dadosColeta.numeroMTR}
                  onChange={(e) => setDadosColeta({ ...dadosColeta, numeroMTR: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900 focus:border-[#b86e00]"
                />
              </div>

              {/* 4. DADOS DA COLETA (DATA E VOLUME) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Data da Coleta *
                  </label>
                  <input 
                    type="date" 
                    required
                    value={dadosColeta.dataColeta}
                    onChange={(e) => setDadosColeta({ ...dadosColeta, dataColeta: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Volume Coletado (Litros) *
                  </label>
                  <input 
                    type="number" 
                    step="1"
                    required
                    value={dadosColeta.volumeColetado}
                    onChange={(e) => setDadosColeta({ ...dadosColeta, volumeColetado: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-amber-950"
                  />
                </div>
              </div>

              {/* 5. QUEM ACOMPANHOU A COLETA (MANIPULADOR OU NUTRICIONISTA) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Responsável pelo Acompanhamento da Coleta *
                </label>
                <input 
                  type="text" 
                  required
                  readOnly={isManipulador}
                  placeholder="Ex: Carlos Souza (Manipulador) ou Juliana RT"
                  value={dadosColeta.responsavelAcompanhamento}
                  onChange={(e) => setDadosColeta({ ...dadosColeta, responsavelAcompanhamento: e.target.value })}
                  className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none text-slate-800 ${isManipulador ? 'bg-slate-100 cursor-not-allowed' : ''}`}
                />
              </div>

              {/* 6. UPLOAD DO PDF ORIGINAL DO MTR EMITIDO */}
              <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-2">
                <label className="block text-xs font-bold text-slate-800">
                  Anexar MTR Emitido Original (PDF ou Foto)
                </label>
                <input
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  onChange={handleUploadMtrOriginal}
                  disabled={enviandoMtrPdf}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-100 file:text-[#b86e00] cursor-pointer"
                />
                {enviandoMtrPdf && <p className="text-[11px] font-bold text-[#b86e00]">Enviando MTR...</p>}
                {dadosColeta.arquivoMTR && !enviandoMtrPdf && (
                  <p className="text-[11px] font-bold text-emerald-700">✓ Anexo pronto: {dadosColeta.arquivoMTR}</p>
                )}
              </div>

              {mtrModalFeedback && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {mtrModalFeedback.text}
                </div>
              )}

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900">
                <strong>Prazo Legal do CDF:</strong> A partir desta data, o destinador final homologado tem até <strong>45 dias</strong> para emitir o Certificado de Destinação Final (CDF). O sistema esvaziará a bombona e iniciará o acompanhamento.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalColetaAberto(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#b86e00] hover:bg-[#995b00] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} /> Confirmar Coleta & Esvaziar Bombona
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: CADASTRO DE PARCEIROS HOMOLOGADOS (NUTRICIONISTA / GESTOR)
      ========================================================================= */}
      {modalParceirosAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck size={18} className="text-[#b86e00]" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  Empresas Parceiras Homologadas (Coleta & Destino)
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setModalParceirosAberto(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Gerencie os coletores e destinatários homologados para que o manipulador ou o nutricionista possam lançar os MTRs sem redigitar dados cadastrais.
            </p>

            {/* Abas: Lista de Empresas vs Novo Cadastro */}
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setAbaModalParceiros('lista')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  abaModalParceiros === 'lista' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Empresas Cadastradas ({coletoresHomologados.length + destinatariosFinaisHomologados.length})
              </button>
              <button
                type="button"
                onClick={() => setAbaModalParceiros('novo')}
                className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                  abaModalParceiros === 'novo' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                + Cadastrar Nova Empresa
              </button>
            </div>

            {abaModalParceiros === 'lista' ? (
              <div className="space-y-4">
                {/* 1. Coletores Homologados */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Truck size={14} className="text-[#b86e00]" />
                      Coletores Homologados (Transportadores com Veículo)
                    </span>
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md">
                      {coletoresHomologados.length} cadastrados
                    </span>
                  </div>

                  <div className="space-y-2">
                    {coletoresHomologados.map((col) => (
                      <div key={col.id} className="p-3 bg-slate-50 border border-slate-200/90 rounded-xl space-y-1.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-slate-900 block">{col.nomeFantasia}</span>
                            <span className="text-[11px] text-slate-500 font-mono">CNPJ: {col.cnpj}</span>
                          </div>
                          {coletoresHomologados.length > 0 && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (restauranteId) {
                                  await supabase.from('parceiros_coleta_oleo').delete().eq('id', col.id);
                                }
                                setColetoresHomologados(prev => prev.filter(c => c.id !== col.id));
                                setFeedback({ type: 'success', text: `Coletor "${col.nomeFantasia}" removido.` });
                              }}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer transition-colors"
                              title="Remover Coletor"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 space-y-0.5 border-t border-slate-200/60 pt-1.5">
                          <div><strong className="text-slate-700">Licença Ambiental:</strong> {col.licencaAmbiental}</div>
                          <div><strong className="text-slate-700">Veículo:</strong> {col.veiculoTransporte} • <strong className="text-slate-700">Placa:</strong> {col.placa} • <strong className="text-slate-700">Motorista:</strong> {col.motorista}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Destinatários Finais Homologados */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <FileCheck size={14} className="text-emerald-700" />
                      Destinatários Finais Homologados (Sem Veículo de Transporte)
                    </span>
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md">
                      {destinatariosFinaisHomologados.length} cadastrados
                    </span>
                  </div>

                  <div className="space-y-2">
                    {destinatariosFinaisHomologados.map((dest) => (
                      <div key={dest.id} className="p-3 bg-slate-50 border border-slate-200/90 rounded-xl space-y-1.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-slate-900 block">{dest.nomeFantasia}</span>
                            <span className="text-[11px] text-slate-500 font-mono">CNPJ: {dest.cnpj}</span>
                          </div>
                          {destinatariosFinaisHomologados.length > 0 && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (restauranteId) {
                                  await supabase.from('parceiros_coleta_oleo').delete().eq('id', dest.id);
                                }
                                setDestinatariosFinaisHomologados(prev => prev.filter(d => d.id !== dest.id));
                                setFeedback({ type: 'success', text: `Destinatário "${dest.nomeFantasia}" removido.` });
                              }}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer transition-colors"
                              title="Remover Destinatário Final"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 border-t border-slate-200/60 pt-1.5 flex justify-between items-center">
                          <div><strong className="text-slate-700">Licença Ambiental:</strong> {dest.licencaAmbiental}</div>
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded font-bold">Disposição / Refino Final</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalParceirosAberto(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbaModalParceiros('novo')}
                    className="px-4 py-2 brand-gradient text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus size={14} /> Cadastrar Nova Empresa
                  </button>
                </div>
              </div>
            ) : (
              /* Formulário de Cadastro */
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!formNovoParceiro.nomeFantasia || !formNovoParceiro.cnpj) {
                  setFeedback({ type: 'error', text: 'Informe Nome Fantasia e CNPJ da empresa.' });
                  return;
                }
                let insertedId = Date.now();
                if (restauranteId) {
                  const { data, error } = await supabase.from('parceiros_coleta_oleo').insert({
                    restaurante_id: restauranteId,
                    tipo: novoParceiroTipo,
                    nome_fantasia: formNovoParceiro.nomeFantasia,
                    cnpj: formNovoParceiro.cnpj,
                    licenca_ambiental: formNovoParceiro.licencaAmbiental || 'Licença Ambiental em dia',
                    veiculo_transporte: novoParceiroTipo === 'coletor' ? (formNovoParceiro.veiculoTransporte || 'Caminhão Baú Coletor') : null,
                    placa: novoParceiroTipo === 'coletor' ? (formNovoParceiro.placa || 'Sem placa') : null,
                    motorista: novoParceiroTipo === 'coletor' ? (formNovoParceiro.motorista || 'Motorista Homologado') : null
                  }).select('id').single();
                  if (error) {
                    setFeedback({ type: 'error', text: `Erro ao cadastrar parceiro: ${error.message}` });
                    return;
                  }
                  if (data?.id) insertedId = data.id;
                }

                if (novoParceiroTipo === 'coletor') {
                  const novo = {
                    id: insertedId,
                    nomeFantasia: formNovoParceiro.nomeFantasia,
                    cnpj: formNovoParceiro.cnpj,
                    licencaAmbiental: formNovoParceiro.licencaAmbiental || 'Licença Ambiental em dia',
                    veiculoTransporte: formNovoParceiro.veiculoTransporte || 'Caminhão Baú Coletor',
                    placa: formNovoParceiro.placa || 'Sem placa',
                    motorista: formNovoParceiro.motorista || 'Motorista Homologado'
                  };
                  setColetoresHomologados(prev => [...prev, novo]);
                  setFeedback({ type: 'success', text: `Coletor "${novo.nomeFantasia}" cadastrado com sucesso.` });
                } else {
                  const novo = {
                    id: insertedId,
                    nomeFantasia: formNovoParceiro.nomeFantasia,
                    cnpj: formNovoParceiro.cnpj,
                    licencaAmbiental: formNovoParceiro.licencaAmbiental || 'Licença Ambiental de Operação'
                  };
                  setDestinatariosFinaisHomologados(prev => [...prev, novo]);
                  setFeedback({ type: 'success', text: `Destinatário "${novo.nomeFantasia}" cadastrado com sucesso.` });
                }
                setFormNovoParceiro({ nomeFantasia: '', cnpj: '', licencaAmbiental: '', veiculoTransporte: '', placa: '', motorista: '' });
                setAbaModalParceiros('lista');
              }} className="space-y-3">
                {/* Alternador de Tipo de Parceiro */}
                <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setNovoParceiroTipo('coletor')}
                    className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                      novoParceiroTipo === 'coletor' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Coletor Homologado (com Veículo)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNovoParceiroTipo('destinatario')}
                    className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                      novoParceiroTipo === 'destinatario' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Destinatário Final (sem Veículo)
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome Fantasia *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Rio Óleo Coleta & Reciclagem Ltda"
                    value={formNovoParceiro.nomeFantasia}
                    onChange={(e) => setFormNovoParceiro({ ...formNovoParceiro, nomeFantasia: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">CNPJ *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="00.000.000/0001-00"
                      value={formNovoParceiro.cnpj}
                      onChange={(e) => setFormNovoParceiro({ ...formNovoParceiro, cnpj: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Licença Ambiental *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ex: IN054921/2024 - INEA"
                      value={formNovoParceiro.licencaAmbiental}
                      onChange={(e) => setFormNovoParceiro({ ...formNovoParceiro, licencaAmbiental: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>
                </div>

                {/* Se for coletor, exige campos de veículo de transporte */}
                {novoParceiroTipo === 'coletor' && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    <span className="text-xs font-extrabold text-slate-800 block">
                      Veículo de Transporte Cadastrado (Coletor)
                    </span>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Tipo de Veículo *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: Caminhão VUC Baú / Utilitário Furgão"
                        value={formNovoParceiro.veiculoTransporte}
                        onChange={(e) => setFormNovoParceiro({ ...formNovoParceiro, veiculoTransporte: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Placa do Veículo *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="Ex: RIO-2A19"
                          value={formNovoParceiro.placa}
                          onChange={(e) => setFormNovoParceiro({ ...formNovoParceiro, placa: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white uppercase"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Nome do Motorista *</label>
                        <input 
                          type="text" 
                          required
                          placeholder="Ex: Sebastião Mendonça"
                          value={formNovoParceiro.motorista}
                          onChange={(e) => setFormNovoParceiro({ ...formNovoParceiro, motorista: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAbaModalParceiros('lista')}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                  >
                    Voltar para Lista
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 brand-gradient text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus size={14} /> Cadastrar Parceiro Homologado
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* =========================================================================
          MODAL 3: VINCULAR CDF AO MTR
      ========================================================================= */}
      {cdfModalMtrId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-sm">
                Vincular Certificado de Destinação Final (CDF)
              </h3>
              <button
                type="button"
                onClick={() => setCdfModalMtrId(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleConfirmarCDF} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Número do CDF (MTR {cdfModalMtrId}) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: CDF-2026-0941"
                  value={cdfNumeroInput}
                  onChange={(e) => setCdfNumeroInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCdfModalMtrId(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Confirmar CDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
