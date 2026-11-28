import React, { useState, useMemo } from 'react';
import {
  Scale,
  Thermometer,
  Plus,
  Printer,
  X,
  FileCheck,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import EvidenceUploader from './EvidenceUploader';
import { useAuth } from '../../../context/AuthContext';

function adicionarDiasLocal(dataStr, dias) {
  const parts = (dataStr || '').split('-').map(Number);
  const base =
    parts.length === 3 && !parts.some(isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  base.setDate(base.getDate() + dias);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function CalibracaoEquipamentosCard({ className = '' }) {
  const { user, activeRestaurant } = useAuth();
  const restauranteId = user?.restaurantId || activeRestaurant?.id || null;

  const [instrumentos, setInstrumentos] = useState([]);
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [modalAberto, setModalAberto] = useState(false);
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [instrumentoSelecionado, setInstrumentoSelecionado] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [novoInstrumento, setNovoInstrumento] = useState({
    tag: '',
    nome: '',
    tipo: 'termometro',
    setor: '',
    tolerancia: '± 1.0°C',
    certificadoRbc: '',
  });

  const [novoRegistro, setNovoRegistro] = useState({
    dataAfericao: '',
    metodo: 'gelo',
    valorPadrao: '0.0',
    valorLido: '0.0',
    toleranciaAdmitida: '1.0',
    responsavel: '',
    observacao: '',
    fotoEvidencia: null,
  });

  const desvioCalculado = useMemo(() => {
    const padrao = parseFloat(novoRegistro.valorPadrao) || 0;
    const lido = parseFloat(novoRegistro.valorLido) || 0;
    return +(lido - padrao).toFixed(2);
  }, [novoRegistro.valorPadrao, novoRegistro.valorLido]);

  const dentroDaTolerancia = useMemo(() => {
    const tol = parseFloat(novoRegistro.toleranciaAdmitida) || 1.0;
    return Math.abs(desvioCalculado) <= tol;
  }, [desvioCalculado, novoRegistro.toleranciaAdmitida]);

  const instrumentosFiltrados = useMemo(() => {
    if (filtroTipo === 'todos') return instrumentos;
    return instrumentos.filter((i) => i.tipo === filtroTipo);
  }, [instrumentos, filtroTipo]);

  const handleCadastrarInstrumento = (e) => {
    e.preventDefault();
    if (!novoInstrumento.tag.trim() || !novoInstrumento.nome.trim()) return;

    const item = {
      id: Date.now(),
      tag: novoInstrumento.tag.trim().toUpperCase(),
      nome: novoInstrumento.nome.trim(),
      tipo: novoInstrumento.tipo,
      setor: novoInstrumento.setor.trim() || 'Cozinha Geral',
      tolerancia: novoInstrumento.tolerancia.trim() || (novoInstrumento.tipo === 'termometro' ? '± 1.0°C' : '± 5.0 g'),
      certificadoRbc: novoInstrumento.certificadoRbc.trim() || 'Pendente de anexo',
      ultimaAfericao: '',
      proximaAfericao: '',
      desvioUltimo: 'Pendente',
      status: 'pendente',
      responsavel: user?.name || '',
    };

    setInstrumentos((prev) => [item, ...prev]);
    setNovoInstrumento({
      tag: '',
      nome: '',
      tipo: 'termometro',
      setor: '',
      tolerancia: '± 1.0°C',
      certificadoRbc: '',
    });
    setModalNovoAberto(false);
    setFeedback(`Instrumento ${item.tag} cadastrado para controle metrológico.`);
  };

  const handleAbrirAfericao = (inst) => {
    setInstrumentoSelecionado(inst);
    const eTermometro = inst.tipo === 'termometro';
    const hojeLocal = adicionarDiasLocal('', 0);
    setNovoRegistro({
      dataAfericao: hojeLocal,
      metodo: eTermometro ? 'gelo' : 'peso_padrao',
      valorPadrao: eTermometro ? '0.0' : '1.000',
      valorLido: eTermometro ? '0.0' : '1.000',
      toleranciaAdmitida: eTermometro ? '1.0' : '0.005',
      responsavel: user?.name || '',
      observacao: '',
      fotoEvidencia: null,
    });
    setModalAberto(true);
  };

  const handleSalvarAfericao = (e) => {
    e.preventDefault();
    if (!instrumentoSelecionado) return;

    const unidade = instrumentoSelecionado.tipo === 'termometro' ? '°C' : 'kg';
    const sinal = desvioCalculado > 0 ? '+' : '';
    const desvioFormatado = `${sinal}${desvioCalculado} ${unidade}`;
    const proxData = adicionarDiasLocal(novoRegistro.dataAfericao, 30);

    setInstrumentos((prev) =>
      prev.map((inst) => {
        if (inst.id === instrumentoSelecionado.id) {
          return {
            ...inst,
            ultimaAfericao: novoRegistro.dataAfericao,
            proximaAfericao: proxData,
            desvioUltimo: desvioFormatado,
            status: dentroDaTolerancia ? 'calibrado' : 'descalibrado',
            responsavel: novoRegistro.responsavel,
            ultimaObservacao: novoRegistro.observacao,
            ultimaFoto: novoRegistro.fotoEvidencia,
          };
        }
        return inst;
      })
    );

    setModalAberto(false);
    setFeedback(`Aferição do instrumento ${instrumentoSelecionado.tag} registrada no Dossiê Metrológico.`);
  };

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4 ${className}`}>
      {feedback && (
        <div
          role="status"
          className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            {feedback}
          </span>
          <button type="button" aria-label="Fechar aviso" onClick={() => setFeedback(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Cabeçalho do Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#b86e00] flex items-center justify-center shrink-0">
            <Scale size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                Registro de Calibração & Aferição Metrológica
              </h3>
              <span className="badge-legal bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                RDC 216/04 • POP 06
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Controle obrigatório de precisão de termômetros de espeto e balanças de recebimento/porção
            </p>
          </div>
        </div>

        {/* Filtros e Ação */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold text-slate-600">
            <button
              type="button"
              onClick={() => setFiltroTipo('todos')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                filtroTipo === 'todos' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900'
              }`}
            >
              Todos ({instrumentos.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroTipo('termometro')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                filtroTipo === 'termometro' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900'
              }`}
            >
              <Thermometer size={12} /> Termômetros
            </button>
            <button
              type="button"
              onClick={() => setFiltroTipo('balanca')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                filtroTipo === 'balanca' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900'
              }`}
            >
              <Scale size={12} /> Balanças
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalNovoAberto(true)}
            className="px-3 py-1.5 bg-amber-950 hover:bg-amber-900 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus size={14} /> Novo Instrumento
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Imprimir Registro Metrológico"
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
            title="Imprimir Registro Metrológico para Fiscalização"
          >
            <Printer size={15} />
          </button>
        </div>
      </div>

      {/* Empty State ou Grid de Instrumentos Cadastrados */}
      {instrumentosFiltrados.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-[#faf8f5] text-center space-y-2.5">
          <p className="text-xs font-bold text-slate-700">
            Nenhum instrumento metrológico cadastrado nesta unidade ainda.
          </p>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">
            Cadastre os termômetros de espeto e balanças da cozinha para acompanhar desvios e certificados RBC/INMETRO.
          </p>
          <button
            type="button"
            onClick={() => setModalNovoAberto(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer hover:bg-slate-800"
          >
            <Plus size={14} /> Cadastrar Primeiro Instrumento
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {instrumentosFiltrados.map((inst) => {
            const isTermo = inst.tipo === 'termometro';
            const isAtrasado = inst.status === 'descalibrado';
            const isPendente = inst.status === 'pendente';

            return (
              <div
                key={inst.id}
                className={`p-4 rounded-xl border transition-all hover:shadow-xs space-y-3 ${
                  isAtrasado
                    ? 'bg-rose-50/40 border-rose-200'
                    : isPendente
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-[#faf8f5]/60 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        isTermo ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isTermo ? <Thermometer size={16} /> : <Scale size={16} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                          {inst.tag}
                        </span>
                        <span className="text-xs font-bold text-slate-900 leading-tight">{inst.nome}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{inst.setor}</p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${
                      inst.status === 'calibrado'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : inst.status === 'pendente'
                          ? 'bg-slate-100 text-slate-700 border border-slate-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {inst.status === 'calibrado'
                      ? '✓ Calibrado'
                      : inst.status === 'pendente'
                        ? 'Pendente'
                        : 'Fora do Padrão'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white p-2.5 rounded-xl border border-slate-100 tabular-nums">
                  <div>
                    <span className="text-[9px] text-slate-500 block font-semibold">Último Desvio</span>
                    <strong className="font-mono text-xs text-slate-900">{inst.desvioUltimo}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block font-semibold">Tolerância Max</span>
                    <strong className="text-slate-700 text-xs font-medium">{inst.tolerancia}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 block font-semibold">Próxima Aferição</span>
                    <strong className="text-slate-900 text-xs font-bold">
                      {inst.proximaAfericao ? inst.proximaAfericao.split('-').reverse().join('/') : '—'}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span className="text-slate-500 truncate" title={inst.certificadoRbc}>
                    RBC: <strong className="font-mono text-slate-700">{inst.certificadoRbc}</strong>
                  </span>

                  <button
                    type="button"
                    onClick={() => handleAbrirAfericao(inst)}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] rounded-lg transition-transform active:scale-[0.98] cursor-pointer flex items-center gap-1 shadow-2xs"
                  >
                    <Plus size={12} />
                    <span>Aferir Agora</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dica Sanitária ANVISA */}
      <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldCheck size={16} className="text-[#b86e00] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <strong className="font-bold">Obrigatoriedade Sanitária (RDC 216/04 Item 4.3.2):</strong>
          <p className="text-[11px] leading-relaxed text-amber-900">
            Os instrumentos e equipamentos de medição de temperatura (termômetros) e peso (balanças) devem ser submetidos à calibração periódica por empresa acreditada na RBC/INMETRO e aferidos rotineiramente pelo estabelecimento com registro documentado.
          </p>
        </div>
      </div>

      {/* MODAL NOVO INSTRUMENTO */}
      {modalNovoAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cadastrar Novo Instrumento Metrológico"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900">Cadastrar Instrumento Metrológico</h3>
              <button
                type="button"
                aria-label="Fechar modal"
                onClick={() => setModalNovoAberto(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCadastrarInstrumento} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">TAG / Código *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: TERM-01"
                    value={novoInstrumento.tag}
                    onChange={(e) => setNovoInstrumento({ ...novoInstrumento, tag: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo *</label>
                  <select
                    value={novoInstrumento.tipo}
                    onChange={(e) =>
                      setNovoInstrumento({
                        ...novoInstrumento,
                        tipo: e.target.value,
                        tolerancia: e.target.value === 'termometro' ? '± 1.0°C' : '± 5.0 g',
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                  >
                    <option value="termometro">Termômetro</option>
                    <option value="balanca">Balança</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nome / Modelo do Equipamento *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Termômetro Espeto Digital"
                  value={novoInstrumento.nome}
                  onChange={(e) => setNovoInstrumento({ ...novoInstrumento, nome: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Setor</label>
                  <input
                    type="text"
                    placeholder="Ex: Cozinha Quente"
                    value={novoInstrumento.setor}
                    onChange={(e) => setNovoInstrumento({ ...novoInstrumento, setor: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Certificado RBC/IPEM</label>
                  <input
                    type="text"
                    placeholder="Número do certificado"
                    value={novoInstrumento.certificadoRbc}
                    onChange={(e) => setNovoInstrumento({ ...novoInstrumento, certificadoRbc: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalNovoAberto(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold cursor-pointer"
                >
                  Cadastrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR NOVA AFERIÇÃO */}
      {modalAberto && instrumentoSelecionado && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Aferição Metrológica: ${instrumentoSelecionado.tag}`}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[94dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-[#b86e00] flex items-center justify-center">
                  {instrumentoSelecionado.tipo === 'termometro' ? <Thermometer size={16} /> : <Scale size={16} />}
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Aferição Metrológica: {instrumentoSelecionado.tag}
                  </h3>
                  <p className="text-[11px] text-slate-500">{instrumentoSelecionado.nome}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar modal de aferição"
                onClick={() => setModalAberto(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSalvarAfericao} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Data da Aferição *</label>
                  <input
                    type="date"
                    required
                    value={novoRegistro.dataAfericao}
                    onChange={(e) => setNovoRegistro({ ...novoRegistro, dataAfericao: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Método Padrão *</label>
                  <select
                    value={novoRegistro.metodo}
                    onChange={(e) => setNovoRegistro({ ...novoRegistro, metodo: e.target.value })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white outline-none"
                  >
                    <option value="gelo">Banho de Gelo (0,0°C)</option>
                    <option value="ebulicao">Água Fervente (100,0°C)</option>
                    <option value="peso_padrao">Peso Padrão RBC</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Valor Padrão</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={novoRegistro.valorPadrao}
                    onChange={(e) => setNovoRegistro({ ...novoRegistro, valorPadrao: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Valor Lido *</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={novoRegistro.valorLido}
                    onChange={(e) => setNovoRegistro({ ...novoRegistro, valorLido: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tolerância</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={novoRegistro.toleranciaAdmitida}
                    onChange={(e) => setNovoRegistro({ ...novoRegistro, toleranciaAdmitida: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between font-bold tabular-nums ${
                  dentroDaTolerancia
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <span>Desvio Calculado: {desvioCalculado > 0 ? `+${desvioCalculado}` : desvioCalculado}</span>
                <span>{dentroDaTolerancia ? 'Aprovado' : 'Fora do Padrão'}</span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Responsável pela Aferição *</label>
                <input
                  type="text"
                  value={novoRegistro.responsavel}
                  onChange={(e) => setNovoRegistro({ ...novoRegistro, responsavel: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg outline-none"
                  required
                />
              </div>

              <div className="pt-1">
                <EvidenceUploader
                  label="Foto do Instrumento / Display durante o Teste"
                  currentPreview={novoRegistro.fotoEvidencia}
                  restauranteId={restauranteId}
                  categoria="calibracao"
                  onImageSelected={(foto) => setNovoRegistro({ ...novoRegistro, fotoEvidencia: foto })}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Observações Metrológicas</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Sensor higienizado com álcool 70% antes do teste."
                  value={novoRegistro.observacao}
                  onChange={(e) => setNovoRegistro({ ...novoRegistro, observacao: e.target.value })}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg outline-none resize-none"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <FileCheck size={14} /> Salvar no Dossiê
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
