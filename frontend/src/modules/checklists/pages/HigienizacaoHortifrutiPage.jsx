import React, { useState, useEffect } from 'react';
import { 
  Apple, 
  Save, 
  Calendar, 
  BookOpen, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Sparkles 
} from 'lucide-react';
import EvidenceUploader from '../components/EvidenceUploader';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { supabase } from '../../../services/supabase';
import { getDataLocalYYYYMMDD, isValidUuid, sanitizeText } from '../../../utils/security';

const getHoraAtualHHMM = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function HigienizacaoHortifrutiPage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const isManipulador = roleAtiva === 'manipulador';
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const [feedback, setFeedback] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [currentDate] = useState(new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }));

  // Parâmetros da Solução Química Sanitizante
  const [principioAtivo, setPrincipioAtivo] = useState('Hipoclorito de Sódio');
  const [produtoComercial, setProdutoComercial] = useState('Pastilha Clorada Clor-in');
  const [tempoMinutos, setTempoMinutos] = useState(15); // Minutos preconizados pelo produto químico
  const [diluicao, setDiluicao] = useState('2.5 g/L (100 a 250 ppm)');
  const [qtdHortifruti, setQtdHortifruti] = useState(3);

  useEffect(() => {
    const horaAgora = getHoraAtualHHMM();
    const respPadrao = user?.name || '';
    setAlimentos((prev) =>
      prev.map((al) => ({
        ...al,
        horaInicio: al.horaInicio || horaAgora,
        horaFim: al.horaFim || somarMinutos(al.horaInicio || horaAgora, tempoMinutos),
        responsavel: al.responsavel || respPadrao,
      }))
    );
  }, [user?.name, tempoMinutos]);

  // Helper para somar minutos a um horário no formato "HH:MM"
  const somarMinutos = (horaStr, minutosParaSomar) => {
    if (!horaStr || !horaStr.includes(':')) return '';
    const [h, m] = horaStr.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return '';
    const mins = parseInt(minutosParaSomar, 10);
    const validMins = isNaN(mins) || mins <= 0 ? 15 : mins;
    const date = new Date();
    date.setHours(h, m + validMins, 0, 0);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  // Alimentos Sanitizados
  const [alimentos, setAlimentos] = useState([
    {
      id: 1,
      nomeHortifruti: '',
      horaInicio: '',
      horaFim: '',
      statusMedida: 'Pendente',
      descricaoMedida: '',
      responsavel: '',
      fotoRegistro: null
    },
    {
      id: 2,
      nomeHortifruti: '',
      horaInicio: '',
      horaFim: '',
      statusMedida: 'Pendente',
      descricaoMedida: '',
      responsavel: '',
      fotoRegistro: null
    },
    {
      id: 3,
      nomeHortifruti: '',
      horaInicio: '',
      horaFim: '',
      statusMedida: 'Pendente',
      descricaoMedida: '',
      responsavel: '',
      fotoRegistro: null
    }
  ]);

  // Se o usuário alterar o tempo de imersão do produto químico no header, recalcula o fim dos itens
  const handleTempoMinutosChange = (novoTempo) => {
    const minVal = parseInt(novoTempo, 10) || 0;
    setTempoMinutos(minVal);
    const atualizados = alimentos.map(item => ({
      ...item,
      horaFim: item.horaInicio ? somarMinutos(item.horaInicio, minVal) : item.horaFim
    }));
    setAlimentos(atualizados);
  };

  const handleQtdChange = (novaQtd) => {
    const qtd = parseInt(novaQtd);
    setQtdHortifruti(qtd);
    
    if (qtd > alimentos.length) {
      const novos = [...alimentos];
      const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      for (let i = alimentos.length; i < qtd; i++) {
        novos.push({
          id: Date.now() + i,
          nomeHortifruti: '',
          horaInicio: nowStr,
          horaFim: somarMinutos(nowStr, tempoMinutos),
          statusMedida: 'Conforme',
          descricaoMedida: '',
          responsavel: '',
          fotoRegistro: null
        });
      }
      setAlimentos(novos);
    } else if (qtd < alimentos.length) {
      setAlimentos(alimentos.slice(0, qtd));
    }
  };

  const updateAlimento = (index, field, value) => {
    const updated = [...alimentos];
    updated[index][field] = value;

    // Se a hora inicial for alterada, calcula automaticamente a hora final com base no tempo definido pelo produto
    if (field === 'horaInicio') {
      updated[index].horaFim = somarMinutos(value, tempoMinutos);
    }

    setAlimentos(updated);
  };

  const handleSalvar = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSalvando(true);
    try {
      const hoje = getDataLocalYYYYMMDD();
      const rows = alimentos
        .filter((al) => (al.nomeHortifruti || al.nome || '').trim() !== '')
        .map((al) => ({
          restaurante_id: restauranteId,
          data: hoje,
          principio_ativo: sanitizeText(principioAtivo),
          produto_comercial: sanitizeText(produtoComercial),
          tempo_contato_min: parseInt(tempoMinutos, 10) || 15,
          concentracao_ppm: sanitizeText(diluicao),
          responsavel_solucao: sanitizeText(al.responsavel || user?.name || 'Operador'),
          nome_alimento: sanitizeText(al.nomeHortifruti || al.nome),
          hora_inicio: al.horaInicio || null,
          hora_termino: al.horaFim || null,
          status_medida: al.statusMedida || 'Conforme',
          medida_corretiva: sanitizeText(al.descricaoMedida || al.medidaCorretiva || ''),
          foto_url: al.fotoRegistro || null,
        }));

      if (rows.length === 0) {
        const errMsg = 'Informe o nome de ao menos um alimento antes de salvar.';
        setFeedback({ type: 'error', text: errMsg });
        toast.error(errMsg);
        setSalvando(false);
        return;
      }

      if (isValidUuid(restauranteId)) {
        const { error } = await supabase.from('higienizacao_hortifruti').insert(rows);
        if (error) throw error;
      }

      const okMsg = `Registro de sanitização de hortifrúti salvo (${rows.length} item(ns) com ${principioAtivo}).`;
      setFeedback({ type: 'success', text: okMsg });
      toast.success(okMsg);
    } catch (err) {
      const errMsg = `Erro ao salvar sanitização: ${err.message}`;
      setFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Topo Minimalista */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Controle de Sanitização de Crús • RDC 216 & VISA-RIO
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Higienização & Sanitização de Hortifruti
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro diário de imersão clorada, tempo de contato e evidência fotográfica
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-[#faf8f5] px-3.5 py-1.5 rounded-xl border border-slate-200 self-start md:self-auto">
          <Calendar size={14} className="text-[#b86e00]" />
          <span className="capitalize">{currentDate}</span>
        </div>
      </div>

      {/* Caixa de Referência Regulatória Explícita */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#b86e00]">
          <BookOpen size={16} />
          <span>Base Regulatória e Parâmetros Químicos:</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-amber-950/90 leading-relaxed">
          <div className="p-2 bg-white/70 rounded-lg border border-amber-100">
            <strong>Portaria S/IVISA-RIO Nº 002/2020 (Art. 10):</strong> Vegetais consumidos crus devem sofrer lavagem criteriosa folha a folha e <strong>imersão em solução clorada de 100 a 250 ppm</strong> de cloro ativo por no mínimo <strong>15 minutos</strong>, seguida de enxágue em água potável.
          </div>
          <div className="p-2 bg-white/70 rounded-lg border border-amber-100">
            <strong>RDC ANVISA Nº 216/2004 (Item 4.8.8):</strong> Saneantes utilizados na higienização devem ser obrigatoriamente registrados no Ministério da Saúde/ANVISA e obedecer às instruções de diluição do fabricante.
          </div>
        </div>
      </div>

      {/* Lista de Alimentos e Parâmetros Químicos dentro do Form */}
      <form onSubmit={handleSalvar} className="space-y-4">
      <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <Sparkles size={16} className="text-[#ff9d0a]" />
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Parâmetros da Solução Química Ativa (Lote do Dia)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Princípio Ativo *</label>
            <input 
              type="text" 
              required
              value={principioAtivo}
              onChange={(e) => setPrincipioAtivo(e.target.value)}
              placeholder="Ex: Hipoclorito de Sódio"
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-[#faf8f5] font-semibold text-slate-800 outline-none focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Produto Comercial *</label>
            <input 
              type="text" 
              required
              value={produtoComercial}
              onChange={(e) => setProdutoComercial(e.target.value)}
              placeholder="Ex: Pastilha Clorada Clor-in"
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-[#faf8f5] font-semibold text-slate-800 outline-none focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tempo de Contato (min) *</label>
            <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-[#faf8f5] focus-within:bg-white focus-within:border-[#ff9d0a]">
              <Clock size={13} className="text-[#b86e00]" />
              <input 
                type="number" 
                min="1"
                max="60"
                required
                value={tempoMinutos}
                onChange={(e) => handleTempoMinutosChange(e.target.value)}
                className="w-full text-xs font-bold text-[#b86e00] outline-none bg-transparent"
              />
              <span className="text-[11px] font-semibold text-slate-500">minutos</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">Definido pelo rótulo</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Diluição / ppm *</label>
            <input 
              type="text" 
              required
              value={diluicao}
              onChange={(e) => setDiluicao(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-[#faf8f5] font-semibold text-slate-800 outline-none focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Qtd. Itens *</label>
            <select 
              value={qtdHortifruti}
              onChange={(e) => handleQtdChange(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-bold text-[#b86e00] outline-none cursor-pointer"
            >
              {Array.from({ length: 21 }, (_, i) => (
                <option key={i} value={i}>{i} alimentos</option>
              ))}
            </select>
          </div>
        </div>
      </div>

        {alimentos.map((alimento, index) => {
          const naoConforme = alimento.statusMedida === 'Não Conforme';
          const pendente = alimento.statusMedida === 'Pendente' || !alimento.statusMedida;

          return (
            <div 
              key={alimento.id}
              className={`bg-white rounded-2xl border p-5 shadow-2xs space-y-4 transition-all ${
                naoConforme ? 'border-rose-300 ring-2 ring-rose-100/80 bg-rose-50/10' : 'border-slate-200/90'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="w-6 h-6 rounded-lg bg-[#b86e00] text-white flex items-center justify-center font-bold text-[11px]">
                  {index + 1}
                </span>

                <span className={`badge-legal ${
                  naoConforme
                    ? 'bg-rose-100 text-rose-700'
                    : pendente
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {naoConforme ? <><AlertTriangle size={12} /> Desvio</> : pendente ? <><Clock size={12} /> Pendente</> : <><CheckCircle2 size={12} /> Conforme</>}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Hortifruti *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Alface, Tomate..."
                    value={alimento.nomeHortifruti}
                    onChange={(e) => updateAlimento(index, 'nomeHortifruti', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none focus:border-[#ff9d0a] bg-white font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Início da Imersão *</label>
                  <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                    <Clock size={13} className="text-slate-400 shrink-0" />
                    <input 
                      type="time" 
                      required
                      value={alimento.horaInicio || ''}
                      onChange={(e) => updateAlimento(index, 'horaInicio', e.target.value)}
                      className="w-full text-xs font-semibold text-slate-700 outline-none bg-transparent"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Entrada no cloro</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fim da Imersão *</label>
                  <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                    <Clock size={13} className="text-[#b86e00] shrink-0" />
                    <input 
                      type="time" 
                      required
                      value={alimento.horaFim || ''}
                      onChange={(e) => updateAlimento(index, 'horaFim', e.target.value)}
                      className="w-full text-xs font-bold text-[#b86e00] outline-none bg-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status / Medida *</label>
                  <select 
                    required
                    value={alimento.statusMedida === 'Pendente' ? '' : alimento.statusMedida}
                    onChange={(e) => updateAlimento(index, 'statusMedida', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold outline-none cursor-pointer"
                  >
                    <option value="">Selecione...</option>
                    <option value="Conforme">Conforme (Tempo & Diluição Ok)</option>
                    <option value="Não Conforme">Não Conforme (Desvio)</option>
                  </select>
                </div>
              </div>

              {/* Responsável e Medida Corretiva se houver */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsável pela Sanitização *</label>
                  <input 
                    type="text" 
                    required
                    readOnly={isManipulador}
                    placeholder="Nome de quem realizou a higienização"
                    value={alimento.responsavel || user?.name || ''}
                    onChange={(e) => updateAlimento(index, 'responsavel', e.target.value)}
                    className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg font-medium text-slate-700 outline-none ${isManipulador ? 'bg-slate-100 cursor-not-allowed' : 'bg-white'}`}
                  />
                </div>

                {naoConforme && (
                  <div>
                    <label className="block text-xs font-bold text-rose-800 mb-1">Medida Corretiva Obrigatória *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Descreva a medida tomada (ex: descartado, refeita a imersão)..."
                      value={alimento.descricaoMedida}
                      onChange={(e) => updateAlimento(index, 'descricaoMedida', e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-rose-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <EvidenceUploader 
                  label="Registro Fotográfico da Cuba de Sanitização *"
                  currentPreview={alimento.fotoRegistro}
                  restauranteId={restauranteId}
                  categoria="hortifruti"
                  onImageSelected={(foto) => updateAlimento(index, 'fotoRegistro', foto)}
                />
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

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={15} /> Salvar Registro Sanitário de Hortifruti
          </button>
        </div>
      </form>
    </div>
  );
}
