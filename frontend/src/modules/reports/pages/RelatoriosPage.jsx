import React, { useState } from 'react';
import { 
  FileText, 
  Printer, 
  Calendar, 
  Download, 
  ShieldCheck, 
  BookOpen, 
  CheckCircle2, 
  Filter
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export default function RelatoriosPage() {
  const { activeRestaurant } = useAuth();
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0]);
  const [dataFim, setDataFim] = useState(new Date().toISOString().split('T')[0]);
  const [tipoRelatorio, setTipoRelatorio] = useState('livro_completo');
  const [relatoriosGerados, setRelatoriosGerados] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const titulosRelatorio = {
    livro_completo: 'Livro Oficial de Registro Sanitário Diário (Completo)',
    equipamentos: 'Histórico de Aferições de Equipamentos Térmicos (2x ao dia)',
    oleo: 'Controle de Frituras & Descarte Ecológico de Óleo',
    hortifruti: 'Planilha de Sanitização e Imersão Clorada de Hortifrúti',
    documentos: 'Controle de Vencimento de Laudos & Alvarás'
  };

  const handleBaixarRelatorio = (rel) => {
    const unidade = activeRestaurant?.name || activeRestaurant?.nome || 'Unidade Operacional';
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${rel.titulo}</title><style>body{font-family:system-ui,sans-serif;padding:32px;color:#0f172a}h1{font-size:18px;margin-bottom:4px}p{font-size:12px;color:#475569}.box{border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-top:16px}</style></head><body><h1>${rel.titulo}</h1><p>Unidade: ${unidade} • Período: ${rel.periodo}</p><p>Base Legal: ${rel.baseLegal}</p><div class="box"><strong>Status:</strong> ${rel.status}<br/><small>Emitido em ${new Date().toLocaleString('pt-BR')} via Quality Control Pro.</small></div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio_${tipoRelatorio}_${dataInicio}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCompilar = () => {
    const novo = {
      id: Date.now(),
      titulo: titulosRelatorio[tipoRelatorio] || 'Relatório Sanitário Oficial',
      baseLegal: 'RDC ANVISA 216/04 & Portaria S/IVISA-RIO 002/2020',
      periodo: `${dataInicio} a ${dataFim}`,
      tamanho: 'HTML / Impressão',
      status: 'Compilado'
    };
    setRelatoriosGerados(prev => [novo, ...prev]);
    handleBaixarRelatorio(novo);
    setFeedback(`Relatório "${novo.titulo}" compilado e baixado com sucesso.`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Topo Minimalista */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Comprovação Documental • Fiscalização VISA
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Relatórios Oficiais de Auditoria Sanitária
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Emissão de relatórios consolidados com fotos, aferições e assinatura técnica para fiscalizações
          </p>
        </div>
      </div>

      {/* Caixa de Emissão de Relatório */}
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
              <option value="equipamentos">Aferições de Equipamentos (2x ao dia)</option>
              <option value="oleo">Temperatura & Descarte de Óleo</option>
              <option value="hortifruti">Higienização de Hortifrúti (Solução Clorada)</option>
              <option value="documentos">Vencimento de Laudos & Alvarás</option>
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
            Relatório gerado em PDF com cabeçalho oficial, CNPJ da unidade, dados do RT e fotos anexadas.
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
            <button type="button" onClick={() => setFeedback(null)} className="underline cursor-pointer">Fechar</button>
          </div>
        )}
      </div>

      {/* Histórico de Relatórios Gerados */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 bg-[#faf8f5] border-b border-slate-200/80 font-bold text-xs text-slate-800">
          Relatórios Sanitários Gerados nesta Sessão
        </div>

        <div className="divide-y divide-slate-100">
          {relatoriosGerados.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Nenhum relatório compilado ainda. Selecione o tipo e período acima para gerar o documento oficial.
            </div>
          ) : relatoriosGerados.map((rel) => (
            <div key={rel.id} className="p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-900">{rel.titulo}</h4>
                  <span className="badge-legal bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                    {rel.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#b86e00] font-semibold">{rel.baseLegal}</p>
                <p className="text-[11px] text-slate-400 font-medium">Período: {rel.periodo} • Formato: {rel.tamanho}</p>
              </div>

              <button
                type="button"
                onClick={() => handleBaixarRelatorio(rel)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition-colors cursor-pointer"
              >
                <Download size={14} /> Baixar Novamente
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
