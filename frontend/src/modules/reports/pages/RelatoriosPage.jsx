import React, { useState, useEffect, useCallback } from 'react';
import {
  Printer,
  Download,
  ShieldCheck,
  BookOpen,
  RefreshCw,
  Thermometer,
  Utensils,
  Flame,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { supabase } from '../../../services/supabase';
import { assinarFotosEvidencia, getDataLocalYYYYMMDD, isValidUuid } from '../../../utils/security';

const MEDIDAS_BUFFET_MAP = {
  '1': '1 - Descartar',
  '2': '2 - Reposição (Validade máx: 1h Quentes / 2h Frios)',
  '3': '3 - Reaquecer (> 74°C)',
  '4': '4 - Produto Consumido Totalmente',
};

const formatarMedidaCorretivaBuffet = (valor) => {
  if (!valor) return '-';
  const key = String(valor).trim();
  return MEDIDAS_BUFFET_MAP[key] || key;
};

export default function RelatoriosPage() {
  const { user, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const hoje = getDataLocalYYYYMMDD();

  const [dataInicio, setDataInicio] = useState(hoje);
  const [dataFim, setDataFim] = useState(hoje);
  const [tipoRelatorio, setTipoRelatorio] = useState('livro_completo');
  const [carregando, setCarregando] = useState(false);
  const [dadosLivro, setDadosLivro] = useState({
    equipamentos: [],
    buffet: [],
    oleo: [],
    hortifruti: [],
    recebimentos: [],
    descartes: [],
  });
  const [relatoriosGerados, setRelatoriosGerados] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const titulosRelatorio = {
    livro_completo: 'Livro Oficial de Registro Sanitário Diário (Completo)',
    equipamentos: 'Histórico de Aferições de Equipamentos Térmicos (2x ao dia)',
    oleo: 'Controle de Frituras & Descarte Ecológico de Óleo',
    buffet: 'Exposição de Alimentos (Buffet / Pista)',
    hortifruti: 'Higienização & Sanitização de Hortifrúti',
    recebimentos: 'Controle de Recebimento de Mercadorias',
    descartes: 'Planilha de Descarte & Perdas',
  };

  const carregarRegistrosPeriodo = useCallback(async () => {
    if (!isValidUuid(restauranteId)) return;
    setCarregando(true);
    try {
      const inicioLocalISO = new Date(`${dataInicio}T00:00:00`).toISOString();
      const fimLocalISO = new Date(`${dataFim}T23:59:59.999`).toISOString();

      const [eqRes, bufRes, oleoRes, hortiRes, recRes, descRes] = await Promise.all([
        supabase
          .from('afericoes_equipamentos')
          .select('*')
          .eq('restaurante_id', restauranteId)
          .gte('created_at', inicioLocalISO)
          .lte('created_at', fimLocalISO)
          .order('created_at', { ascending: false }),
        supabase
          .from('afericoes_buffet')
          .select('*')
          .eq('restaurante_id', restauranteId)
          .gte('created_at', inicioLocalISO)
          .lte('created_at', fimLocalISO)
          .order('created_at', { ascending: false }),
        supabase
          .from('oleo_fritura')
          .select('*')
          .eq('restaurante_id', restauranteId)
          .gte('created_at', inicioLocalISO)
          .lte('created_at', fimLocalISO)
          .order('created_at', { ascending: false }),
        supabase
          .from('higienizacao_hortifruti')
          .select('*')
          .eq('restaurante_id', restauranteId)
          .gte('created_at', inicioLocalISO)
          .lte('created_at', fimLocalISO)
          .order('created_at', { ascending: false }),
        supabase
          .from('recebimentos_mercadorias')
          .select('*')
          .eq('restaurante_id', restauranteId)
          .gte('created_at', inicioLocalISO)
          .lte('created_at', fimLocalISO)
          .order('created_at', { ascending: false }),
        supabase
          .from('descartes_perdas')
          .select('*')
          .eq('restaurante_id', restauranteId)
          .gte('created_at', inicioLocalISO)
          .lte('created_at', fimLocalISO)
          .order('created_at', { ascending: false }),
      ]);

      const ttlRelatorio = 60 * 60 * 24 * 7;
      const [eqFotos, bufFotos, oleoFotos, hortiFotos, recFotos] = await Promise.all([
        assinarFotosEvidencia(eqRes.data || [], 'foto_url', ttlRelatorio),
        assinarFotosEvidencia(bufRes.data || [], 'foto_url', ttlRelatorio),
        assinarFotosEvidencia(oleoRes.data || [], 'foto_url', ttlRelatorio),
        assinarFotosEvidencia(hortiRes.data || [], 'foto_url', ttlRelatorio),
        assinarFotosEvidencia(recRes.data || [], 'foto_url', ttlRelatorio),
      ]);

      setDadosLivro({
        equipamentos: eqFotos,
        buffet: bufFotos,
        oleo: oleoFotos,
        hortifruti: hortiFotos,
        recebimentos: recFotos,
        descartes: descRes.data || [],
      });
    } catch (err) {
      console.error('Erro ao consultar Livro Sanitário:', err);
    } finally {
      setCarregando(false);
    }
  }, [restauranteId, dataInicio, dataFim]);

  useEffect(() => {
    carregarRegistrosPeriodo();
  }, [carregarRegistrosPeriodo]);

  const handleBaixarRelatorio = (rel) => {
    const unidade = activeRestaurant?.name || activeRestaurant?.nome || 'Unidade Operacional';
    const cnpj = activeRestaurant?.cnpj || '-';
    const { equipamentos, buffet, oleo, hortifruti = [], recebimentos = [], descartes } = dadosLivro;

    const linhasEq = equipamentos
      .map(
        (r) =>
          `<tr><td>${new Date(r.created_at).toLocaleString('pt-BR')}</td><td>${r.turno || '-'}</td><td>${r.nome_equipamento}</td><td>${r.tipo_equipamento || '-'}</td><td>${r.temperatura}°C</td><td>${r.conforme ? 'Conforme' : 'Desvio'}</td><td>${r.medida_corretiva || '-'}</td><td>${r.foto_url ? `<a href="${r.foto_url}" target="_blank"><img src="${r.foto_url}" style="max-width:72px;max-height:54px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;" /></a>` : '-'}</td><td>${r.responsavel || '-'}</td></tr>`
      )
      .join('');

    const linhasBuf = buffet
      .map(
        (r) =>
          `<tr><td>${r.data}</td><td>${r.hora_afericao || '-'}</td><td>${r.nome_equipamento || '-'}</td><td>${r.nome_alimento}</td><td>${r.temp_alimento ?? '-'}°C</td><td>${formatarMedidaCorretivaBuffet(r.medida_corretiva)}</td><td>${r.foto_url ? `<a href="${r.foto_url}" target="_blank"><img src="${r.foto_url}" style="max-width:72px;max-height:54px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;" /></a>` : '-'}</td><td>${r.responsavel || '-'}</td></tr>`
      )
      .join('');

    const linhasOleo = oleo
      .map(
        (r) =>
          `<tr><td>${r.data}</td><td>${r.turno || '-'}</td><td>${r.fritadeira}</td><td>${r.temperatura ?? '-'}°C</td><td>${r.acao_tomada || '-'}</td><td>${r.litros_descartados || 0} L</td><td>${r.foto_url ? `<a href="${r.foto_url}" target="_blank"><img src="${r.foto_url}" style="max-width:72px;max-height:54px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;" /></a>` : '-'}</td><td>${r.responsavel || '-'}</td></tr>`
      )
      .join('');

    const linhasHorti = hortifruti
      .map(
        (r) =>
          `<tr><td>${r.data}</td><td>${r.nome_alimento}</td><td>${r.hora_inicio || '-'} - ${r.hora_termino || '-'}</td><td>${r.principio_ativo || '-'} (${r.concentracao_ppm || '-'})</td><td>${r.status_medida || '-'}</td><td>${r.foto_url ? `<a href="${r.foto_url}" target="_blank"><img src="${r.foto_url}" style="max-width:72px;max-height:54px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;" /></a>` : '-'}</td><td>${r.responsavel_solucao || '-'}</td></tr>`
      )
      .join('');

    const linhasRec = recebimentos
      .map(
        (r) =>
          `<tr><td>${r.data}</td><td>${r.produto} (Lote: ${r.lote || '-'})</td><td>${r.fornecedor || '-'}</td><td>${r.sif || '-'}</td><td>${r.temperatura ?? '-'}°C</td><td>${r.status_conformidade || '-'}</td><td>${r.foto_url ? `<a href="${r.foto_url}" target="_blank"><img src="${r.foto_url}" style="max-width:72px;max-height:54px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;" /></a>` : '-'}</td><td>${r.responsavel || '-'}</td></tr>`
      )
      .join('');

    const linhasDesc = descartes
      .map(
        (r) =>
          `<tr><td>${r.data}</td><td>${r.item}</td><td>${r.quantidade} ${r.unidade || ''}</td><td>${r.motivo_descricao || '-'}</td><td>${r.responsavel || '-'}</td></tr>`
      )
      .join('');

    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${rel.titulo}</title><style>body{font-family:system-ui,sans-serif;padding:28px;color:#0f172a}h1{font-size:18px;margin-bottom:4px}h2{font-size:13px;margin:20px 0 6px;color:#b86e00}p{font-size:12px;color:#475569}table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:12px}th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}th{background:#faf8f5}</style></head><body><h1>${rel.titulo}</h1><p>Unidade: ${unidade} • CNPJ: ${cnpj} • Período: ${rel.periodo}</p><p>Base Legal: ${rel.baseLegal} • Emitido em ${new Date().toLocaleString('pt-BR')}</p>${
      tipoRelatorio === 'livro_completo' || tipoRelatorio === 'equipamentos'
        ? `<h2>Equipamentos Frios (${equipamentos.length})</h2><table><tr><th>Data/Hora</th><th>Turno</th><th>Equipamento</th><th>Tipo</th><th>Temp.</th><th>Status</th><th>Medida Corretiva</th><th>Foto</th><th>Responsável</th></tr>${linhasEq || '<tr><td colspan="9">Sem registros no período.</td></tr>'}</table>`
        : ''
    }${
      tipoRelatorio === 'livro_completo' || tipoRelatorio === 'buffet'
        ? `<h2>Exposição Buffet (${buffet.length})</h2><table><tr><th>Data</th><th>Hora</th><th>Pista/Equip.</th><th>Alimento</th><th>Temp.</th><th>Medida Corretiva</th><th>Foto</th><th>Responsável</th></tr>${linhasBuf || '<tr><td colspan="8">Sem registros no período.</td></tr>'}</table>`
        : ''
    }${
      tipoRelatorio === 'livro_completo' || tipoRelatorio === 'oleo'
        ? `<h2>Óleo de Fritura (${oleo.length})</h2><table><tr><th>Data</th><th>Turno</th><th>Fritadeira</th><th>Temp.</th><th>Ação</th><th>Descarte</th><th>Foto</th><th>Responsável</th></tr>${linhasOleo || '<tr><td colspan="8">Sem registros no período.</td></tr>'}</table>`
        : ''
    }${
      tipoRelatorio === 'livro_completo' || tipoRelatorio === 'hortifruti'
        ? `<h2>Higienização de Hortifrúti (${hortifruti.length})</h2><table><tr><th>Data</th><th>Alimento</th><th>Horário</th><th>Solução</th><th>Status</th><th>Foto</th><th>Responsável</th></tr>${linhasHorti || '<tr><td colspan="7">Sem registros no período.</td></tr>'}</table>`
        : ''
    }${
      tipoRelatorio === 'livro_completo' || tipoRelatorio === 'recebimentos'
        ? `<h2>Controle de Recebimento de Mercadorias (${recebimentos.length})</h2><table><tr><th>Data</th><th>Produto / Lote</th><th>Fornecedor</th><th>SIF</th><th>Temp.</th><th>Status</th><th>Foto</th><th>Responsável</th></tr>${linhasRec || '<tr><td colspan="8">Sem registros no período.</td></tr>'}</table>`
        : ''
    }${
      tipoRelatorio === 'livro_completo' || tipoRelatorio === 'descartes'
        ? `<h2>Descartes & Perdas (${descartes.length})</h2><table><tr><th>Data</th><th>Item</th><th>Qtd.</th><th>Motivo</th><th>Responsável</th></tr>${linhasDesc || '<tr><td colspan="5">Sem registros no período.</td></tr>'}</table>`
        : ''
    }</body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `livro_sanitario_${tipoRelatorio}_${dataInicio}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Download iniciado: ${a.download}`);
  };

  const handleCompilar = async () => {
    await carregarRegistrosPeriodo();
    const total =
      dadosLivro.equipamentos.length +
      dadosLivro.buffet.length +
      dadosLivro.oleo.length +
      (dadosLivro.hortifruti || []).length +
      (dadosLivro.recebimentos || []).length +
      dadosLivro.descartes.length;
    const novo = {
      id: Date.now(),
      titulo: titulosRelatorio[tipoRelatorio] || 'Relatório Sanitário Oficial',
      baseLegal: 'RDC ANVISA 216/04 & Portaria S/IVISA-RIO 002/2020',
      periodo: `${dataInicio} a ${dataFim}`,
      tamanho: `${total} registro(s)`,
      status: 'Compilado',
    };
    setRelatoriosGerados((prev) => [novo, ...prev]);
    handleBaixarRelatorio(novo);
    setFeedback(`Relatório "${novo.titulo}" compilado com ${total} registro(s) e baixado.`);
  };

  const totalGeral =
    dadosLivro.equipamentos.length +
    dadosLivro.buffet.length +
    dadosLivro.oleo.length +
    (dadosLivro.hortifruti || []).length +
    (dadosLivro.recebimentos || []).length +
    dadosLivro.descartes.length;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Comprovação Documental • Fiscalização VISA
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Livro Sanitário & Relatórios Oficiais
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Visualização em tempo real dos checklists salvos no período e compilação para fiscalização.
          </p>
        </div>
        <button
          type="button"
          onClick={carregarRegistrosPeriodo}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RefreshCw size={14} className={carregando ? 'animate-spin' : ''} />
          <span>Atualizar Registros</span>
        </button>
      </div>

      {/* Filtros e Emissão */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <BookOpen size={16} className="text-[#b86e00]" />
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Compilar Livro de Registros Sanitários
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Relatório *</label>
            <select
              value={tipoRelatorio}
              onChange={(e) => setTipoRelatorio(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white font-semibold outline-none cursor-pointer"
            >
              <option value="livro_completo">Livro Diário Completo (RDC 216 / VISA-RIO)</option>
              <option value="equipamentos">Aferições de Equipamentos Frios (2x ao dia)</option>
              <option value="buffet">Exposição de Alimentos (Buffet)</option>
              <option value="oleo">Temperatura & Descarte de Óleo</option>
              <option value="hortifruti">Higienização de Hortifrúti</option>
              <option value="recebimentos">Controle de Recebimento de Mercadorias</option>
              <option value="descartes">Descartes & Perdas</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Data Inicial *</label>
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white font-semibold outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Data Final *</label>
            <input
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white font-semibold outline-none"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
            <ShieldCheck size={16} className="text-[#b86e00]" />
            <span>{totalGeral} registro(s) encontrado(s) no período selecionado.</span>
          </p>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer size={15} /> Imprimir Página
            </button>
            <button
              type="button"
              onClick={handleCompilar}
              className="w-full sm:w-auto px-6 py-2.5 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download size={15} /> Compilar e Baixar Relatório
            </button>
          </div>
        </div>
        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)} className="underline cursor-pointer">
              Fechar
            </button>
          </div>
        )}
      </div>

      {/* Prévia ao vivo dos itens salvos no período */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-black text-slate-900">
            Registros Lançados no Período ({dataInicio} a {dataFim})
          </h3>
          <span className="text-xs font-bold text-[#b86e00]">{totalGeral} lançamento(s)</span>
        </div>

        {carregando ? (
          <div className="text-center py-6 text-xs text-slate-500">Carregando lançamentos do banco...</div>
        ) : totalGeral === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">
            Nenhum checklist ou descarte salvo neste período ainda.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {dadosLivro.equipamentos.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Thermometer size={14} className="text-sky-600" /> Equipamentos de Frio ({dadosLivro.equipamentos.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dadosLivro.equipamentos.map((r) => (
                    <div key={r.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                      <div className="flex items-center gap-2.5">
                        {r.foto_url && (
                          <a href={r.foto_url} target="_blank" rel="noopener noreferrer" title="Abrir foto ampliada">
                            <img
                              src={r.foto_url}
                              alt={r.nome_equipamento}
                              className="w-12 h-10 object-cover rounded-lg border border-slate-300 shrink-0"
                            />
                          </a>
                        )}
                        <div>
                          <strong>{r.nome_equipamento}</strong> ({r.turno || 'Turno'}) —{' '}
                          <span className="font-mono font-bold text-sky-800">{r.temperatura}°C</span>
                          {r.medida_corretiva && (
                            <span className="block text-[10px] text-slate-500">{r.medida_corretiva}</span>
                          )}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.conforme ? 'Conforme' : 'Desvio'} • {r.responsavel || '-'} •{' '}
                        {new Date(r.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dadosLivro.buffet.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Utensils size={14} className="text-amber-600" /> Exposição Buffet ({dadosLivro.buffet.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dadosLivro.buffet.map((r) => (
                    <div key={r.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                      <div className="flex items-center gap-2.5">
                        {r.foto_url && (
                          <a href={r.foto_url} target="_blank" rel="noopener noreferrer" title="Abrir foto da aferição">
                            <img
                              src={r.foto_url}
                              alt={r.nome_alimento}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          </a>
                        )}
                        <div>
                          <strong>{r.nome_alimento}</strong> ({r.nome_equipamento || 'Pista'}) —{' '}
                          <span className="font-mono font-bold text-amber-800">{r.temp_alimento ?? '-'}°C</span>
                          {r.medida_corretiva && (
                            <span className="ml-2 text-[11px] font-semibold text-slate-600">
                              • {formatarMedidaCorretivaBuffet(r.medida_corretiva)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.hora_afericao || '-'} • {r.responsavel || '-'} • {r.data}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dadosLivro.oleo.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Flame size={14} className="text-orange-600" /> Óleo de Fritura ({dadosLivro.oleo.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dadosLivro.oleo.map((r) => (
                    <div key={r.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                      <div className="flex items-center gap-2.5">
                        {r.foto_url && (
                          <a href={r.foto_url} target="_blank" rel="noopener noreferrer" title="Abrir foto do termômetro">
                            <img
                              src={r.foto_url}
                              alt={r.fritadeira}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          </a>
                        )}
                        <div>
                          <strong>{r.fritadeira}</strong> ({r.turno || '-'}) —{' '}
                          <span className="font-mono font-bold text-orange-800">{r.temperatura ?? '-'}°C</span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.acao_tomada || '-'} • {r.responsavel || '-'} • {r.data}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(dadosLivro.hortifruti || []).length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600" /> Higienização de Hortifrúti ({dadosLivro.hortifruti.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dadosLivro.hortifruti.map((r) => (
                    <div key={r.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                      <div className="flex items-center gap-2.5">
                        {r.foto_url && (
                          <a href={r.foto_url} target="_blank" rel="noopener noreferrer" title="Abrir foto da higienização">
                            <img src={r.foto_url} alt={r.nome_alimento} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                          </a>
                        )}
                        <div>
                          <strong>{r.nome_alimento}</strong> ({r.hora_inicio || '-'} – {r.hora_termino || '-'}) —{' '}
                          <span className="font-semibold text-emerald-800">{r.status_medida || 'Conforme'}</span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.responsavel_solucao || '-'} • {r.data}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(dadosLivro.recebimentos || []).length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-blue-600" /> Controle de Recebimento ({dadosLivro.recebimentos.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dadosLivro.recebimentos.map((r) => (
                    <div key={r.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                      <div className="flex items-center gap-2.5">
                        {r.foto_url && (
                          <a href={r.foto_url} target="_blank" rel="noopener noreferrer" title="Abrir foto do recebimento">
                            <img src={r.foto_url} alt={r.produto} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                          </a>
                        )}
                        <div>
                          <strong>{r.produto}</strong> ({r.fornecedor}) —{' '}
                          <span className="font-mono font-bold text-blue-800">{r.temperatura ?? '-'}°C</span> • Lote {r.lote}
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.status_conformidade} • {r.responsavel || '-'} • {r.data}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dadosLivro.descartes.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Trash2 size={14} className="text-rose-600" /> Descartes & Perdas ({dadosLivro.descartes.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {dadosLivro.descartes.map((r) => (
                    <div key={r.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
                      <div>
                        <strong>{r.item}</strong> ({r.quantidade} {r.unidade}) — {r.motivo_descricao || '-'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.responsavel || '-'} • {r.data}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Histórico de Relatórios Compilados */}
      {relatoriosGerados.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-4 bg-[#faf8f5] border-b border-slate-200/80 font-bold text-xs text-slate-800">
            Relatórios Compilados nesta Sessão
          </div>
          <div className="divide-y divide-slate-100">
            {relatoriosGerados.map((rel) => (
              <div key={rel.id} className="p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900">{rel.titulo}</h4>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Período: {rel.periodo} • {rel.tamanho}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleBaixarRelatorio(rel)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={14} /> Baixar Novamente
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
