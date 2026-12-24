import React, { useState, useRef, useEffect } from 'react';
import {
  Save,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpen,
  RefreshCw,
  Check,
} from 'lucide-react';
import EvidenceUploader from '../components/EvidenceUploader';
import CalibracaoEquipamentosCard from '../components/CalibracaoEquipamentosCard';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { supabase } from '../../../services/supabase';
import { Link } from 'react-router-dom';
import { assinarFotosEvidencia, getDataLocalYYYYMMDD, isValidUuid, sanitizeText } from '../../../utils/security';

const getHoraAtualHHMM = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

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

/**
 * EquipamentosChecklistPage - Monitoramento de Temperatura de Frio (RDC 216/04)
 * Refatorado para Mobile-First, Touch Targets >= 44px, Persistência Supabase e Sanitização XSS.
 */
export default function EquipamentosChecklistPage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const isManipulador = roleAtiva === 'manipulador';
  const canEditConfig = roleAtiva === 'nutricionista' || roleAtiva === 'gestor';
  const restauranteId = user?.restaurantId || activeRestaurant?.id || null;

  const [currentDate] = useState(new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }));

  const [quantidade, setQuantidade] = useState(3);
  const [isSaving, setIsSaving] = useState(false);
  const [salvandoConfig, setSalvandoConfig] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const [equipamentos, setEquipamentos] = useState([
    { 
      id: 1, 
      nome: 'Câmara Fria de Carnes & Aves', 
      local: 'Cozinha 1º Andar',
      tipo: 'Refrigerado', 
      temp1: '', 
      hora1: '',
      responsavel1: '',
      status1: 'Pendente',
      medidaCorretiva1: '',
      foto1: null,
      temp2: '', 
      hora2: '',
      responsavel2: '',
      status2: 'Pendente',
      medidaCorretiva2: '',
      foto2: null
    },
    { 
      id: 2, 
      nome: 'Geladeira de Laticínios e Sobremesas', 
      local: 'Cozinha Fria',
      tipo: 'Refrigerado', 
      temp1: '', 
      hora1: '',
      responsavel1: '',
      status1: 'Pendente',
      medidaCorretiva1: '',
      foto1: null,
      temp2: '', 
      hora2: '',
      responsavel2: '',
      status2: 'Pendente',
      medidaCorretiva2: '',
      foto2: null
    },
    { 
      id: 3, 
      nome: 'Freezer Vertical de Alimentos Congelados', 
      local: 'Estoque Congelados',
      tipo: 'Congelado', 
      temp1: '', 
      hora1: '',
      responsavel1: '',
      status1: 'Pendente',
      medidaCorretiva1: '',
      foto1: null,
      temp2: '', 
      hora2: '',
      responsavel2: '',
      status2: 'Pendente',
      medidaCorretiva2: '',
      foto2: null
    }
  ]);

  useEffect(() => {
    let ativo = true;
    const extrairHoraEMedida = (texto, horaFallback) => {
      const m = String(texto || '').match(/^\[(\d{2}:\d{2})\]\s*(.*)$/);
      if (m) return { hora: m[1], medida: m[2] || '' };
      return { hora: horaFallback, medida: texto || '' };
    };

    async function carregarEquipamentosUnidade() {
      if (!isValidUuid(restauranteId)) return;
      const horaAgora = getHoraAtualHHMM();
      const respPadrao = user?.name || '';
      const hoje = getDataLocalYYYYMMDD();

      let baseLista = null;
      try {
        const { data, error } = await supabase.rpc('obter_config_equipamentos_unidade', {
          p_restaurante_id: restauranteId,
        });
        if (!error && data?.frios && Array.isArray(data.frios) && data.frios.length > 0) {
          baseLista = data.frios.map((cfg, idx) => ({
            id: cfg.id || idx + 1,
            nome: cfg.nome || '',
            local: cfg.local || '',
            tipo: cfg.tipo || 'Refrigerado',
            temp1: '',
            hora1: horaAgora,
            responsavel1: respPadrao,
            status1: 'Pendente',
            medidaCorretiva1: '',
            foto1: null,
            registrado1: false,
            temp2: '',
            hora2: horaAgora,
            responsavel2: respPadrao,
            status2: 'Pendente',
            medidaCorretiva2: '',
            foto2: null,
            registrado2: false,
          }));
        }
      } catch {
        // mantém padrão caso RPC ainda não exista
      }

      let registrosHoje = [];
      try {
        const { data: logsHoje } = await supabase
          .from('afericoes_equipamentos')
          .select('nome_equipamento, turno, temperatura, conforme, medida_corretiva, foto_url, responsavel, created_at')
          .eq('restaurante_id', restauranteId)
          .eq('tipo_equipamento', 'frio')
          .eq('data', hoje)
          .order('created_at', { ascending: true });
        if (Array.isArray(logsHoje)) registrosHoje = await assinarFotosEvidencia(logsHoje);
      } catch {
        // ignora falha de leitura de logs do dia
      }

      if (!ativo) return;

      const aplicarRegistrosDoDia = (listaAtual) =>
        listaAtual.map((eq) => {
          const nomeNorm = String(eq.nome || '').trim().toLowerCase();
          const regManha = registrosHoje.find(
            (r) => String(r.nome_equipamento || '').trim().toLowerCase() === nomeNorm && r.turno === 'manha'
          );
          const regTarde = registrosHoje.find(
            (r) => String(r.nome_equipamento || '').trim().toLowerCase() === nomeNorm && r.turno === 'tarde'
          );

          const next = { ...eq };
          if (regManha) {
            const { hora, medida } = extrairHoraEMedida(regManha.medida_corretiva, horaAgora);
            next.temp1 = regManha.temperatura !== null && regManha.temperatura !== undefined ? String(regManha.temperatura) : '';
            next.hora1 = hora;
            next.responsavel1 = regManha.responsavel || respPadrao;
            next.status1 = regManha.conforme ? 'Conforme' : 'Desvio Crítico';
            next.medidaCorretiva1 = medida;
            next.foto1 = regManha.foto_url || null;
            next.registrado1 = true;
          }
          if (regTarde) {
            const { hora, medida } = extrairHoraEMedida(regTarde.medida_corretiva, horaAgora);
            next.temp2 = regTarde.temperatura !== null && regTarde.temperatura !== undefined ? String(regTarde.temperatura) : '';
            next.hora2 = hora;
            next.responsavel2 = regTarde.responsavel || respPadrao;
            next.status2 = regTarde.conforme ? 'Conforme' : 'Desvio Crítico';
            next.medidaCorretiva2 = medida;
            next.foto2 = regTarde.foto_url || null;
            next.registrado2 = true;
          }
          return next;
        });

      if (baseLista) {
        const hidratada = aplicarRegistrosDoDia(baseLista);
        setEquipamentos(hidratada);
        setQuantidade(hidratada.length);
      } else if (registrosHoje.length > 0) {
        setEquipamentos((prev) => aplicarRegistrosDoDia(prev));
      }
    }
    carregarEquipamentosUnidade();
    return () => { ativo = false; };
  }, [restauranteId, user?.name]);

  const handleSalvarConfiguracaoUnidade = async () => {
    if (!canEditConfig || !isValidUuid(restauranteId)) return;
    setSalvandoConfig(true);
    setFeedback(null);
    try {
      const friosConfig = equipamentos.map((eq, idx) => ({
        id: eq.id || idx + 1,
        nome: sanitizeText(eq.nome || `Equipamento ${idx + 1}`),
        local: sanitizeText(eq.local || ''),
        tipo: eq.tipo || 'Refrigerado',
      }));
      const { error } = await supabase.rpc('salvar_config_equipamentos_unidade', {
        p_restaurante_id: restauranteId,
        p_config: { frios: friosConfig },
      });
      if (error) throw error;
      const msg = `Lista oficial de ${friosConfig.length} equipamento(s) frios salva para toda a unidade!`;
      setFeedback({ type: 'success', message: msg });
      toast.success(msg);
    } catch (err) {
      const msg = `Erro ao salvar configuração: ${err.message}`;
      setFeedback({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setSalvandoConfig(false);
    }
  };

  useEffect(() => {
    const horaAgora = getHoraAtualHHMM();
    const respPadrao = user?.name || '';
    setEquipamentos((prev) =>
      prev.map((eq) => ({
        ...eq,
        hora1: eq.hora1 || horaAgora,
        hora2: eq.hora2 || horaAgora,
        responsavel1: eq.responsavel1 || respPadrao,
        responsavel2: eq.responsavel2 || respPadrao,
      }))
    );
  }, [user?.name]);

  const handleQtdChange = (novaQtd) => {
    const qtd = parseInt(novaQtd, 10);
    setQuantidade(qtd);

    if (qtd > equipamentos.length) {
      const novos = [...equipamentos];
      for (let i = equipamentos.length; i < qtd; i++) {
        novos.push({
          id: Date.now() + i,
          nome: '',
          local: '',
          tipo: 'Refrigerado',
          temp1: '',
          hora1: '',
          responsavel1: user?.name || '',
          status1: 'Pendente',
          medidaCorretiva1: '',
          foto1: null,
          temp2: '',
          hora2: '',
          responsavel2: user?.name || '',
          status2: 'Pendente',
          medidaCorretiva2: '',
          foto2: null
        });
      }
      setEquipamentos(novos);
    } else {
      setEquipamentos(equipamentos.slice(0, qtd));
    }
  };

  const updateEquipamento = (index, field, value) => {
    const updated = [...equipamentos];
    const item = { ...updated[index], [field]: value };

    const validarTemp = (temp, tipo) => {
      if (temp === '' || temp === '-' || temp === null || temp === undefined) return 'Pendente';
      const val = parseFloat(temp);
      if (isNaN(val)) return 'Pendente';
      if (tipo === 'Congelado') {
        return val <= -18.0 ? 'Conforme' : 'Desvio Crítico';
      }
      return val <= 4.0 ? 'Conforme' : 'Desvio Crítico';
    };

    if (field === 'temp1' || field === 'tipo') {
      const novaTemp = field === 'temp1' ? value : item.temp1;
      item.status1 = validarTemp(novaTemp, item.tipo);
      if (field === 'temp1' && value !== '' && !item.hora1) {
        item.hora1 = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      }
      if (field === 'temp1' && value !== '' && !item.responsavel1) {
        item.responsavel1 = user?.name || '';
      }
    }
    if (field === 'temp2' || field === 'tipo') {
      const novaTemp = field === 'temp2' ? value : item.temp2;
      item.status2 = validarTemp(novaTemp, item.tipo);
      if (field === 'temp2' && value !== '' && !item.hora2) {
        item.hora2 = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      }
      if (field === 'temp2' && value !== '' && !item.responsavel2) {
        item.responsavel2 = user?.name || '';
      }
    }

    updated[index] = item;
    setEquipamentos(updated);
  };

  // Submissão Assíncrona Real para o Supabase (PostgreSQL) com RLS e Imutabilidade
  const handleSalvar = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    const restauranteId = user?.restaurantId || activeRestaurant?.id;
    if (!restauranteId) {
      setIsSaving(false);
      setFeedback({
        type: 'error',
        message: 'Unidade operacional não identificada. Faça login novamente.',
      });
      return;
    }

    const registrosParaInserir = [];
    const turnosSalvosAgora = [];

    equipamentos.forEach((eq, idx) => {
      if (!eq.registrado1 && eq.nome && eq.temp1 !== '' && !isNaN(parseFloat(eq.temp1))) {
        const notaHora1 = eq.hora1 ? `[${eq.hora1}] ` : '';
        registrosParaInserir.push({
          restaurante_id: restauranteId,
          data: getDataLocalYYYYMMDD(),
          turno: 'manha',
          tipo_equipamento: 'frio',
          nome_equipamento: sanitizeText(eq.nome),
          temperatura: parseFloat(eq.temp1),
          limite_padrao: eq.tipo === 'Congelado' ? '≤ -18.0°C' : '≤ 4.0°C',
          conforme: eq.status1 === 'Conforme',
          medida_corretiva: sanitizeText(`${notaHora1}${eq.medidaCorretiva1 || ''}`),
          foto_url: eq.foto1 || null,
          responsavel: sanitizeText(eq.responsavel1 || user?.name || 'Operador'),
        });
        turnosSalvosAgora.push({ idx, turno: 1 });
      }

      if (!eq.registrado2 && eq.nome && eq.temp2 !== '' && !isNaN(parseFloat(eq.temp2))) {
        const notaHora2 = eq.hora2 ? `[${eq.hora2}] ` : '';
        registrosParaInserir.push({
          restaurante_id: restauranteId,
          data: getDataLocalYYYYMMDD(),
          turno: 'tarde',
          tipo_equipamento: 'frio',
          nome_equipamento: sanitizeText(eq.nome),
          temperatura: parseFloat(eq.temp2),
          limite_padrao: eq.tipo === 'Congelado' ? '≤ -18.0°C' : '≤ 4.0°C',
          conforme: eq.status2 === 'Conforme',
          medida_corretiva: sanitizeText(`${notaHora2}${eq.medidaCorretiva2 || ''}`),
          foto_url: eq.foto2 || null,
          responsavel: sanitizeText(eq.responsavel2 || user?.name || 'Operador'),
        });
        turnosSalvosAgora.push({ idx, turno: 2 });
      }
    });

    try {
      if (registrosParaInserir.length === 0) {
        throw new Error('Preencha ao menos um turno pendente com temperatura válida (turnos já salvos hoje ficam bloqueados).');
      }

      const { error } = await supabase.from('afericoes_equipamentos').insert(registrosParaInserir);

      if (error) {
        throw new Error(`Falha ao gravar aferições no banco de dados: ${error.message}`);
      }

      setEquipamentos((prev) =>
        prev.map((eq, idx) => {
          const salvou1 = turnosSalvosAgora.some((t) => t.idx === idx && t.turno === 1);
          const salvou2 = turnosSalvosAgora.some((t) => t.idx === idx && t.turno === 2);
          return {
            ...eq,
            registrado1: eq.registrado1 || salvou1,
            registrado2: eq.registrado2 || salvou2,
          };
        })
      );

      setIsSaving(false);
      const okMsg = `${registrosParaInserir.length} aferição(ões) sanitária(s) gravada(s) com sucesso com carimbo de tempo oficial.`;
      setFeedback({ type: 'success', message: okMsg });
      toast.success(okMsg);

      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      setIsSaving(false);
      const errMsg = err.message || 'Erro ao salvar registros. Verifique a conexão com a internet.';
      setFeedback({ type: 'error', message: errMsg });
      toast.error(errMsg);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Banner de Feedback Visual */}
      {feedback && (
        <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 text-xs font-bold transition-all animate-in fade-in slide-in-from-top-2 ${
          feedback.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm' 
            : 'bg-rose-50 text-rose-800 border border-rose-200 shadow-sm'
        }`}>
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <Check size={18} className="text-emerald-600" /> : <AlertTriangle size={18} className="text-rose-600" />}
            <span>{feedback.message}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setFeedback(null)} 
            className="touch-target text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Topo do Módulo */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Controle Diário de Frio • 2 Aferições Obrigatórias
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tracking-tight">
            Temperatura de Equipamentos (Frio)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitoramento sanitário de câmaras frias, geladeiras e freezers (Manhã e Tarde)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-xl self-start md:self-auto text-xs font-bold text-slate-700">
          <span>{equipamentos.length} equipamento(s) fixos</span>
          {canEditConfig && (
            <Link
              to="/equipamentos-unidade"
              className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-[#b86e00] font-bold"
            >
              Alterar em Painéis &gt; Equipamentos
            </Link>
          )}
        </div>
      </div>

      {/* Caixa Regulatória com Limites Críticos RDC 216/04 */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#b86e00]">
          <BookOpen size={16} />
          <span>Diretriz Sanitária Oficial (ANVISA RDC 216/04 e Portaria CVS 5/13)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
          <div className="flex items-center gap-2 p-2 bg-white/70 rounded-xl border border-amber-200/50">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <span><strong>Refrigerados:</strong> Máximo de <strong>4.0°C</strong> (Câmaras e Geladeiras)</span>
          </div>
          <div className="flex items-center gap-2 p-2 bg-white/70 rounded-xl border border-amber-200/50">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
            <span><strong>Congelados:</strong> Mínimo de <strong>-18.0°C</strong> (Freezers Industriais)</span>
          </div>
        </div>
      </div>

      {/* Formulário com Lista de Equipamentos */}
      <form onSubmit={handleSalvar} className="space-y-4">
        {equipamentos.map((item, index) => {
          const alerta1 = item.status1 === 'Desvio Crítico';
          const alerta2 = item.status2 === 'Desvio Crítico';
          const alertaGeral = alerta1 || alerta2;
          const conformeGeral = !alertaGeral && (item.status1 === 'Conforme' || item.status2 === 'Conforme');

          return (
            <div 
              key={item.id}
              className={`bg-white rounded-2xl border transition-all p-5 space-y-4 shadow-2xs ${
                alertaGeral 
                  ? 'border-rose-300 ring-2 ring-rose-100/80 bg-rose-50/10' 
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              {/* Header do Equipamento */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                  <div className="flex items-center gap-2.5 flex-1">
                    <span className="w-7 h-7 rounded-xl bg-[#b86e00] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                      {index + 1}
                    </span>
                    {canEditConfig ? (
                      <input 
                        type="text" 
                        required
                        placeholder="Nome do Equipamento (Ex: Câmara Fria de Carnes 01)"
                        value={item.nome}
                        onChange={(e) => updateEquipamento(index, 'nome', e.target.value)}
                        className="touch-target w-full text-sm font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 border-b border-slate-200 focus:border-[#ff9d0a] pb-0.5 outline-none"
                      />
                    ) : (
                      <div className="text-sm font-bold text-slate-900">
                        {item.nome || `Equipamento ${index + 1}`}
                        {item.local && (
                          <span className="ml-2 text-xs font-semibold text-slate-500">
                            • Local: {item.local}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {canEditConfig && (
                    <input
                      type="text"
                      placeholder="Local (Ex: Cozinha 2º andar)"
                      value={item.local || ''}
                      onChange={(e) => updateEquipamento(index, 'local', e.target.value)}
                      className="text-xs font-medium text-slate-600 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-[#ff9d0a]"
                    />
                  )}
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {canEditConfig ? (
                    <select 
                      value={item.tipo}
                      onChange={(e) => updateEquipamento(index, 'tipo', e.target.value)}
                      className="touch-target text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl outline-none cursor-pointer"
                    >
                      <option value="Refrigerado">Refrigerado (≤ 4.0°C)</option>
                      <option value="Congelado">Congelado (≤ -18.0°C)</option>
                    </select>
                  ) : (
                    <span className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                      {item.tipo === 'Congelado' ? 'Congelado (≤ -18.0°C)' : 'Refrigerado (≤ 4.0°C)'}
                    </span>
                  )}

                  <span className={`badge-legal ${
                    alertaGeral 
                      ? 'bg-rose-100 text-rose-700 border border-rose-300' 
                      : conformeGeral 
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                      : 'bg-slate-100 text-slate-600 border border-slate-300'
                  }`}>
                    {alertaGeral && <><AlertTriangle size={12} /> Desvio Crítico</>}
                    {conformeGeral && <><CheckCircle2 size={12} /> Conforme</>}
                    {!alertaGeral && !conformeGeral && <><Clock size={12} /> Pendente</>}
                  </span>
                </div>
              </div>

              {/* Grid das 2 Aferições do Turno */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1ª AFERIÇÃO (MANHÃ) */}
                <div className={`p-4 rounded-2xl border space-y-3 transition-opacity ${
                  item.registrado1
                    ? 'bg-slate-100/90 border-slate-300/80 opacity-85'
                    : alerta1
                    ? 'bg-rose-50/20 border-rose-200'
                    : 'bg-[#faf8f5] border-slate-200/80'
                }`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 text-[#b86e00]">
                      <Clock size={14} /> 1ª Aferição (Abertura / Manhã)
                    </span>
                    <div className="flex items-center gap-2">
                      {item.registrado1 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold">
                          <CheckCircle2 size={11} /> Já registrado hoje por {item.responsavel1 || 'equipe'}
                        </span>
                      )}
                      <input 
                        type="time" 
                        disabled={Boolean(item.registrado1)}
                        value={item.hora1} 
                        onChange={(e) => updateEquipamento(index, 'hora1', e.target.value)}
                        className="touch-target bg-transparent text-xs font-bold text-slate-600 outline-none px-1 disabled:cursor-not-allowed" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Temperatura (°C)</label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={Boolean(item.registrado1)}
                          onClick={() => {
                            const atual = String(item.temp1 || '');
                            const invertida = atual.startsWith('-') ? atual.slice(1) : atual ? `-${atual}` : '-';
                            updateEquipamento(index, 'temp1', invertida);
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-xs font-black shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                            String(item.temp1 || '').startsWith('-')
                              ? 'bg-blue-600 text-white border-blue-700'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 cursor-pointer'
                          }`}
                          title="Alternar negativo / positivo (+/-)"
                        >
                          +/-
                        </button>
                        <div className="relative flex-1">
                          <input 
                            type="text"
                            inputMode="decimal"
                            disabled={Boolean(item.registrado1)}
                            placeholder={item.tipo === 'Congelado' ? 'Ex: -18.5' : 'Ex: 3.5'}
                            value={item.temp1}
                            onChange={(e) => {
                              updateEquipamento(index, 'temp1', sanitizarTempInput(e.target.value));
                            }}
                            className={`touch-target w-full pl-3 pr-8 py-2 text-sm font-black border rounded-xl outline-none disabled:bg-slate-200/70 disabled:text-slate-600 disabled:cursor-not-allowed ${
                              alerta1 ? 'border-rose-400 text-rose-800 bg-white' : 'border-slate-300 bg-white'
                            }`}
                          />
                          <span className="absolute right-2.5 top-2.5 text-xs text-slate-400 font-bold">°C</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Responsável {item.temp1 && !item.registrado1 ? '*' : ''}
                      </label>
                      <input 
                        type="text" 
                        required={Boolean(item.temp1) && !item.registrado1}
                        disabled={Boolean(item.registrado1)}
                        readOnly={isManipulador || Boolean(item.registrado1)}
                        placeholder="Nome do operador"
                        value={item.responsavel1}
                        onChange={(e) => updateEquipamento(index, 'responsavel1', e.target.value)}
                        className={`touch-target w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-medium ${
                          isManipulador || item.registrado1 ? 'bg-slate-200/70 text-slate-600 cursor-not-allowed' : 'bg-white'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Medida Corretiva se Desvio */}
                  <div className="space-y-1">
                    <label className={`block text-[11px] font-bold ${alerta1 ? 'text-rose-800' : 'text-slate-700'}`}>
                      Medida Corretiva {alerta1 && !item.registrado1 ? '(Obrigatória para Desvio *)' : '(Opcional)'}
                    </label>
                    <input 
                      type="text"
                      required={alerta1 && !item.registrado1}
                      disabled={Boolean(item.registrado1)}
                      placeholder={alerta1 ? "Ação imediata: termostato ajustado, produtos remanejados..." : "Observações adicionais..."}
                      value={item.medidaCorretiva1}
                      onChange={(e) => updateEquipamento(index, 'medidaCorretiva1', e.target.value)}
                      className={`touch-target w-full text-xs px-3 py-2 border rounded-xl outline-none font-medium disabled:bg-slate-200/70 disabled:text-slate-600 disabled:cursor-not-allowed ${
                        alerta1 ? 'border-rose-300 bg-white focus:ring-2 focus:ring-rose-200' : 'border-slate-200 bg-white focus:border-[#ff9d0a]'
                      }`}
                    />
                  </div>

                  {/* Foto de Evidência da 1ª Aferição */}
                  <EvidenceUploader
                    label="Foto do Termômetro / Display (1ª Aferição)"
                    currentPreview={item.foto1}
                    restauranteId={user?.restaurantId || activeRestaurant?.id}
                    categoria="frio-manha"
                    disabled={Boolean(item.registrado1)}
                    onImageSelected={(url) => updateEquipamento(index, 'foto1', url)}
                  />
                </div>

                {/* 2ª AFERIÇÃO (TARDE) */}
                <div className={`p-4 rounded-2xl border space-y-3 transition-opacity ${
                  item.registrado2
                    ? 'bg-slate-100/90 border-slate-300/80 opacity-85'
                    : alerta2
                    ? 'bg-rose-50/20 border-rose-200'
                    : 'bg-[#faf8f5] border-slate-200/80'
                }`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 text-[#b86e00]">
                      <Clock size={14} /> 2ª Aferição (Fechamento / Tarde)
                    </span>
                    <div className="flex items-center gap-2">
                      {item.registrado2 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold">
                          <CheckCircle2 size={11} /> Já registrado hoje por {item.responsavel2 || 'equipe'}
                        </span>
                      )}
                      <input 
                        type="time" 
                        disabled={Boolean(item.registrado2)}
                        value={item.hora2} 
                        onChange={(e) => updateEquipamento(index, 'hora2', e.target.value)}
                        className="touch-target bg-transparent text-xs font-bold text-slate-600 outline-none px-1 disabled:cursor-not-allowed" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Temperatura (°C)</label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={Boolean(item.registrado2)}
                          onClick={() => {
                            const atual = String(item.temp2 || '');
                            const invertida = atual.startsWith('-') ? atual.slice(1) : atual ? `-${atual}` : '-';
                            updateEquipamento(index, 'temp2', invertida);
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-xs font-black shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                            String(item.temp2 || '').startsWith('-')
                              ? 'bg-blue-600 text-white border-blue-700'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 cursor-pointer'
                          }`}
                          title="Alternar negativo / positivo (+/-)"
                        >
                          +/-
                        </button>
                        <div className="relative flex-1">
                          <input 
                            type="text"
                            inputMode="decimal"
                            disabled={Boolean(item.registrado2)}
                            placeholder={item.tipo === 'Congelado' ? 'Ex: -18.5' : 'Ex: 3.8'}
                            value={item.temp2}
                            onChange={(e) => {
                              updateEquipamento(index, 'temp2', sanitizarTempInput(e.target.value));
                            }}
                            className={`touch-target w-full pl-3 pr-8 py-2 text-sm font-black border rounded-xl outline-none disabled:bg-slate-200/70 disabled:text-slate-600 disabled:cursor-not-allowed ${
                              alerta2 ? 'border-rose-400 text-rose-800 bg-white' : 'border-slate-300 bg-white'
                            }`}
                          />
                          <span className="absolute right-2.5 top-2.5 text-xs text-slate-400 font-bold">°C</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Responsável {item.temp2 && !item.registrado2 ? '*' : ''}
                      </label>
                      <input 
                        type="text" 
                        required={Boolean(item.temp2) && !item.registrado2}
                        disabled={Boolean(item.registrado2)}
                        readOnly={isManipulador || Boolean(item.registrado2)}
                        placeholder="Nome do operador"
                        value={item.responsavel2}
                        onChange={(e) => updateEquipamento(index, 'responsavel2', e.target.value)}
                        className={`touch-target w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-medium ${
                          isManipulador || item.registrado2 ? 'bg-slate-200/70 text-slate-600 cursor-not-allowed' : 'bg-white'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className={`block text-[11px] font-bold ${alerta2 ? 'text-rose-800' : 'text-slate-700'}`}>
                      Medida Corretiva {alerta2 && !item.registrado2 ? '(Obrigatória para Desvio *)' : '(Opcional)'}
                    </label>
                    <input 
                      type="text"
                      required={alerta2 && !item.registrado2}
                      disabled={Boolean(item.registrado2)}
                      placeholder={alerta2 ? "Ação imediata: suporte técnico notificado..." : "Observações adicionais..."}
                      value={item.medidaCorretiva2}
                      onChange={(e) => updateEquipamento(index, 'medidaCorretiva2', e.target.value)}
                      className={`touch-target w-full text-xs px-3 py-2 border rounded-xl outline-none font-medium disabled:bg-slate-200/70 disabled:text-slate-600 disabled:cursor-not-allowed ${
                        alerta2 ? 'border-rose-300 bg-white focus:ring-2 focus:ring-rose-200' : 'border-slate-200 bg-white focus:border-[#ff9d0a]'
                      }`}
                    />
                  </div>

                  {/* Foto de Evidência da 2ª Aferição */}
                  <EvidenceUploader
                    label="Foto do Termômetro / Display (2ª Aferição)"
                    currentPreview={item.foto2}
                    restauranteId={user?.restaurantId || activeRestaurant?.id}
                    categoria="frio-tarde"
                    disabled={Boolean(item.registrado2)}
                    onImageSelected={(url) => updateEquipamento(index, 'foto2', url)}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Barra de Ação Inferior (Fixa / Sticky Mobile) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-xs text-slate-500 font-bold">
            Data Operacional: <strong className="text-slate-800 capitalize">{currentDate}</strong>
          </span>

          <button
            type="submit"
            disabled={isSaving}
            className="touch-target-lg w-full sm:w-auto px-8 py-3 brand-gradient hover:opacity-95 active:scale-98 text-white font-black rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            {isSaving ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Gravando no Banco Supabase...</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>Salvar Registros Sanitários Oficiais</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Card Oficial de Calibração Metrológica dos Termômetros e Balanças */}
      <CalibracaoEquipamentosCard />
    </div>
  );
}
