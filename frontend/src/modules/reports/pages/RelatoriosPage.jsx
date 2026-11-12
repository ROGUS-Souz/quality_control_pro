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

export default function RelatoriosPage() {
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0]);
  const [dataFim, setDataFim] = useState(new Date().toISOString().split('T')[0]);
  const [tipoRelatorio, setTipoRelatorio] = useState('livro_completo');

  const relatoriosGerados = [
    { 
      id: 1, 
      titulo: 'Livro Oficial de Registro Sanitário Diário (Completo)', 
      baseLegal: 'RDC 216/04 e Portaria S/IVISA-RIO 002/2020', 
      periodo: '08/10/2026', 
      tamanho: '1.4 MB',
      status: 'Auditado'
    },
    { 
      id: 2, 
      titulo: 'Histórico Mensal de Equipamentos Térmicos (2 Aferições/dia)', 
      baseLegal: 'Portaria 002/20 (Art. 12) & RDC 216 (Item 4.8)', 
      periodo: '01/10/2026 a 08/10/2026', 
      tamanho: '920 KB',
      status: 'Conforme'
    },
    { 
      id: 3, 
      titulo: 'Controle de Frituras & Descarte Ecológico de Óleo', 
      baseLegal: 'RDC 216 (Item 4.8.14) & Lei Estadual RJ 5.630/09', 
      periodo: 'Setembro / 2026', 
      tamanho: '1.8 MB',
      status: 'Certificado'
    },
    { 
      id: 4, 
      titulo: 'Planilha Mensal de Sanitização e Imersão Clorada de Hortifrúti', 
      baseLegal: 'Portaria S/IVISA-RIO 002/2020 (Art. 10)', 
      periodo: 'Setembro / 2026', 
      tamanho: '2.1 MB',
      status: 'Conforme'
    }
  ];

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

          <button 
            type="button"
            className="w-full sm:w-auto px-6 py-2.5 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer size={15} /> Compilar e Baixar PDF Oficial
          </button>
        </div>
      </div>

      {/* Histórico de Relatórios Gerados */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-4 bg-[#faf8f5] border-b border-slate-200/80 font-bold text-xs text-slate-800">
          Relatórios Sanitários Recentes Prontos para Auditoria
        </div>

        <div className="divide-y divide-slate-100">
          {relatoriosGerados.map((rel) => (
            <div key={rel.id} className="p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-900">{rel.titulo}</h4>
                  <span className="badge-legal bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                    {rel.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#b86e00] font-semibold">{rel.baseLegal}</p>
                <p className="text-[11px] text-slate-400 font-medium">Período: {rel.periodo} • Tamanho: {rel.tamanho}</p>
              </div>

              <button className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition-colors cursor-pointer">
                <Download size={14} /> Download PDF
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
