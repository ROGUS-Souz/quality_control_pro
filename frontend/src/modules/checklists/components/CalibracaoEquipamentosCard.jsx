import React, { useState, useMemo } from 'react';
import { 
  Scale, 
  Thermometer, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Plus, 
  Calendar, 
  Clock, 
  UserCheck, 
  Camera, 
  FileCheck, 
  Printer, 
  ChevronRight, 
  X, 
  Award, 
  Sparkles,
  HelpCircle,
  ShieldCheck
} from 'lucide-react';
import EvidenceUploader from './EvidenceUploader';
import { useAuth } from '../../../context/AuthContext';

export default function CalibracaoEquipamentosCard({ className = "" }) {
  const { user, roleAtiva } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';

  const [instrumentos, setInstrumentos] = useState([
    {
      id: 1,
      tag: 'TERM-01',
      nome: 'Termômetro Espeto Digital Incoterm',
      tipo: 'termometro',
      setor: 'Cozinha Quente / Cocção & Buffet',
      metodoPadrao: 'Banho de Gelo (0,0°C) e Água Fervente (100,0°C)',
      tolerancia: '± 1.0°C',
      ultimaAfericao: '2026-11-10',
      proximaAfericao: '2026-12-10',
      desvioUltimo: '+0.2°C',
      status: 'calibrado',
      certificadoRbc: 'CERT-RBC-2026-8812',
      responsavel: 'Camila Nutricionista RT'
    },
    {
      id: 2,
      tag: 'TERM-02',
      nome: 'Termômetro Espeto Digital Testo 106',
      tipo: 'termometro',
      setor: 'Recepção de Mercadorias & Descongelamento',
      metodoPadrao: 'Banho de Gelo Triturado com Água (0,0°C)',
      tolerancia: '± 1.0°C',
      ultimaAfericao: '2026-11-05',
      proximaAfericao: '2026-12-05',
      desvioUltimo: '-0.1°C',
      status: 'calibrado',
      certificadoRbc: 'CERT-RBC-2026-7721',
      responsavel: 'Camila Nutricionista RT'
    },
    {
      id: 3,
      tag: 'BAL-01',
      nome: 'Balança de Bancada Digital Toledo Prix 15kg',
      tipo: 'balanca',
      setor: 'Açougue, Porcionamento & Sushi Bar',
      metodoPadrao: 'Peso Padrão Metrológico RBC 1,000 kg e 5,000 kg',
      tolerancia: '± 5.0 g',
      ultimaAfericao: '2026-10-28',
      proximaAfericao: '2026-11-28',
      desvioUltimo: '0.0 g',
      status: 'calibrado',
      certificadoRbc: 'LAUDO-IPEM-2026-44',
      responsavel: 'Carlos Eduardo Souza'
    },
    {
      id: 4,
      tag: 'BAL-02',
      nome: 'Balança Plataforma Industrial de Recebimento 150kg',
      tipo: 'balanca',
      setor: 'Docas / Entrada de Mercadorias',
      metodoPadrao: 'Pesos Padrão 10 kg e 20 kg',
      tolerancia: '± 20.0 g',
      ultimaAfericao: '2026-10-15',
      proximaAfericao: '2026-11-15',
      desvioUltimo: '+10.0 g',
      status: 'atencao', // vence em breve
      certificadoRbc: 'LAUDO-IPEM-2026-19',
      responsavel: 'João Pedro da Silva'
    }
  ]);

  const [filtroTipo, setFiltroTipo] = useState('todos'); // 'todos' | 'termometro' | 'balanca'
  const [modalAberto, setModalAberto] = useState(false);
  const [instrumentoSelecionado, setInstrumentoSelecionado] = useState(null);

  const [novoRegistro, setNovoRegistro] = useState({
    dataAfericao: new Date().toISOString().split('T')[0],
    metodo: 'gelo', // 'gelo' | 'ebulicao' | 'peso_padrao'
    valorPadrao: '0.0',
    valorLido: '0.0',
    toleranciaAdmitida: '1.0',
    resultado: 'aprovado',
    responsavel: user?.name || 'Responsável Técnico / Manipulador',
    observacao: '',
    fotoEvidencia: null
  });

  const desvioCalculado = useMemo(() => {
    const padrao = parseFloat(novoRegistro.valorPadrao) || 0;
    const lido = parseFloat(novoRegistro.valorLido) || 0;
    const diff = +(lido - padrao).toFixed(2);
    return diff;
  }, [novoRegistro.valorPadrao, novoRegistro.valorLido]);

  const dentroDaTolerancia = useMemo(() => {
    const tol = parseFloat(novoRegistro.toleranciaAdmitida) || 1.0;
    return Math.abs(desvioCalculado) <= tol;
  }, [desvioCalculado, novoRegistro.toleranciaAdmitida]);

  const instrumentosFiltrados = useMemo(() => {
    if (filtroTipo === 'todos') return instrumentos;
    return instrumentos.filter(i => i.tipo === filtroTipo);
  }, [instrumentos, filtroTipo]);

  const handleAbrirAfericao = (inst) => {
    setInstrumentoSelecionado(inst);
    const eTermometro = inst.tipo === 'termometro';
    setNovoRegistro({
      dataAfericao: new Date().toISOString().split('T')[0],
      metodo: eTermometro ? 'gelo' : 'peso_padrao',
      valorPadrao: eTermometro ? '0.0' : '1.000',
      valorLido: eTermometro ? '0.0' : '1.000',
      toleranciaAdmitida: eTermometro ? '1.0' : '0.005',
      resultado: 'aprovado',
      responsavel: user?.name || 'Responsável Técnico',
      observacao: '',
      fotoEvidencia: null
    });
    setModalAberto(true);
  };

  const handleSalvarAfericao = (e) => {
    e.preventDefault();
    if (!instrumentoSelecionado) return;

    const unidade = instrumentoSelecionado.tipo === 'termometro' ? '°C' : 'kg';
    const sinal = desvioCalculado > 0 ? '+' : '';
    const desvioFormatado = `${sinal}${desvioCalculado} ${unidade}`;

    // Atualiza próximo vencimento para 30 dias após
    const dataValida = novoRegistro.dataAfericao && !isNaN(new Date(novoRegistro.dataAfericao).getTime());
    const d = dataValida ? new Date(novoRegistro.dataAfericao) : new Date();
    d.setDate(d.getDate() + 30);
    const proxData = d.toISOString().split('T')[0];

    setInstrumentos(prev => prev.map(inst => {
      if (inst.id === instrumentoSelecionado.id) {
        return {
          ...inst,
          ultimaAfericao: novoRegistro.dataAfericao,
          proximaAfericao: proxData,
          desvioUltimo: desvioFormatado,
          status: dentroDaTolerancia ? 'calibrado' : 'descalibrado',
          responsavel: novoRegistro.responsavel
        };
      }
      return inst;
    }));

    setModalAberto(false);
    alert(`Aferição do instrumento ${instrumentoSelecionado.tag} registrada com sucesso no Dossiê Metrológico!`);
  };

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4 ${className}`}>
      {/* Cabeçalho do Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#b86e00] flex items-center justify-center shrink-0">
            <Scale size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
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
        <div className="flex items-center gap-2 self-start sm:self-auto">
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
            onClick={() => window.print()}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
            title="Imprimir Registro Metrológico para Fiscalização"
          >
            <Printer size={15} />
          </button>
        </div>
      </div>

      {/* Grid de Instrumentos Cadastrados */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {instrumentosFiltrados.map((inst) => {
          const isTermo = inst.tipo === 'termometro';
          const isAtrasado = inst.status === 'descalibrado';
          const isAtencao = inst.status === 'atencao';

          return (
            <div 
              key={inst.id}
              className={`p-4 rounded-xl border transition-all hover:shadow-xs space-y-3 ${
                isAtrasado 
                  ? 'bg-rose-50/40 border-rose-200' 
                  : isAtencao 
                    ? 'bg-amber-50/40 border-amber-200' 
                    : 'bg-[#faf8f5]/60 border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    isTermo ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {isTermo ? <Thermometer size={16} /> : <Scale size={16} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-black text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                        {inst.tag}
                      </span>
                      <span className="text-xs font-bold text-slate-900 leading-tight">
                        {inst.nome}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {inst.setor}
                    </p>
                  </div>
                </div>

                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${
                  inst.status === 'calibrado' 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                    : inst.status === 'atencao'
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}>
                  {inst.status === 'calibrado' ? '✓ Calibrado' : inst.status === 'atencao' ? '⚠️ Vence em Breve' : '⛔ Descalibrado'}
                </span>
              </div>

              {/* Parâmetros Metrológicos */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs bg-white p-2.5 rounded-xl border border-slate-100">
                <div>
                  <span className="text-[9px] text-slate-400 block font-semibold">Último Desvio</span>
                  <strong className={`font-mono text-xs ${inst.desvioUltimo.includes('+') || inst.desvioUltimo.includes('-') ? 'text-amber-700' : 'text-slate-900'}`}>
                    {inst.desvioUltimo}
                  </strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 block font-semibold">Tolerância Max</span>
                  <strong className="text-slate-700 text-xs font-medium">
                    {inst.tolerancia}
                  </strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 block font-semibold">Próxima Aferição</span>
                  <strong className="text-slate-900 text-xs font-bold">
                    {inst.proximaAfericao.split('-').reverse().join('/')}
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1">
                <span className="text-slate-500 truncate max-w-[170px]" title={inst.certificadoRbc}>
                  RBC: <strong className="font-mono text-slate-700">{inst.certificadoRbc}</strong>
                </span>

                <button
                  type="button"
                  onClick={() => handleAbrirAfericao(inst)}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] rounded-lg transition-transform active:scale-98 cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <Plus size={12} />
                  <span>Aferir Agora</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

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

      {/* MODAL INTERATIVO: REGISTRAR NOVA AFERIÇÃO */}
      {modalAberto && instrumentoSelecionado && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[94vh] overflow-y-auto">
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
                onClick={() => setModalAberto(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSalvarAfericao} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data da Aferição *</label>
                  <input 
                    type="date" 
                    value={novoRegistro.dataAfericao}
                    onChange={(e) => setNovoRegistro({...novoRegistro, dataAfericao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Método de Teste *</label>
                  <select
                    value={novoRegistro.metodo}
                    onChange={(e) => {
                      const m = e.target.value;
                      let vp = '0.0';
                      if (m === 'gelo') vp = '0.0';
                      else if (m === 'ebulicao') vp = '100.0';
                      else if (m === 'peso_padrao') vp = '1.000';
                      setNovoRegistro({
                        ...novoRegistro, 
                        metodo: m,
                        valorPadrao: vp
                      });
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold bg-white"
                  >
                    {instrumentoSelecionado.tipo === 'termometro' ? (
                      <>
                        <option value="gelo">Banho de Gelo (0,0°C)</option>
                        <option value="ebulicao">Água em Ebulição (100,0°C)</option>
                      </>
                    ) : (
                      <>
                        <option value="peso_padrao">Peso Padrão RBC (1,000 kg)</option>
                        <option value="peso_padrao_5">Peso Padrão RBC (5,000 kg)</option>
                        <option value="peso_padrao_10">Peso Padrão RBC (10,000 kg)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Valores Lido e Padrão */}
              <div className="grid grid-cols-2 gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Valor Padrão Referência ({instrumentoSelecionado.tipo === 'termometro' ? '°C' : 'kg'})
                  </label>
                  <input 
                    type="number" 
                    step="0.001"
                    value={novoRegistro.valorPadrao}
                    onChange={(e) => setNovoRegistro({...novoRegistro, valorPadrao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-700 bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Valor Lido no Instrumento ({instrumentoSelecionado.tipo === 'termometro' ? '°C' : 'kg'}) *
                  </label>
                  <input 
                    type="number" 
                    step="0.001"
                    value={novoRegistro.valorLido}
                    onChange={(e) => setNovoRegistro({...novoRegistro, valorLido: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-black text-slate-900 bg-white focus:border-amber-500"
                    required
                    autoFocus
                  />
                </div>
              </div>

              {/* Resultado do Teste em Tempo Real */}
              <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                dentroDaTolerancia 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950' 
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}>
                <div>
                  <span className="font-bold block">
                    Desvio Apurado: {desvioCalculado > 0 ? `+${desvioCalculado}` : desvioCalculado} {instrumentoSelecionado.tipo === 'termometro' ? '°C' : 'kg'}
                  </span>
                  <span className="text-[11px] opacity-80">
                    Tolerância máxima permitida: ±{novoRegistro.toleranciaAdmitida} {instrumentoSelecionado.tipo === 'termometro' ? '°C' : 'kg'}
                  </span>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase ${
                  dentroDaTolerancia ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}>
                  {dentroDaTolerancia ? '✓ Aprovado' : '⚠️ Fora do Padrão'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Responsável pela Aferição *</label>
                <input 
                  type="text" 
                  value={novoRegistro.responsavel}
                  onChange={(e) => setNovoRegistro({...novoRegistro, responsavel: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  required
                />
              </div>

              {/* Upload de Evidência / Foto */}
              <div className="pt-1">
                <EvidenceUploader 
                  label="Foto do Instrumento / Display durante o Teste"
                  currentPreview={novoRegistro.fotoEvidencia}
                  onImageSelected={(foto) => setNovoRegistro({...novoRegistro, fotoEvidencia: foto})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Observações Metrológicas</label>
                <textarea 
                  rows={2}
                  placeholder="Ex: Sensor higienizado com álcool 70% antes do mergulho; teste repetido 2 vezes com mesmo resultado."
                  value={novoRegistro.observacao}
                  onChange={(e) => setNovoRegistro({...novoRegistro, observacao: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none resize-none"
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
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs shadow-xs cursor-pointer active:scale-98 transition-transform flex items-center gap-1.5"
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