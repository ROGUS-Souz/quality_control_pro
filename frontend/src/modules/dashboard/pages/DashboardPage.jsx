import React from 'react';
import { 
  ClipboardCheck, 
  AlertTriangle, 
  Boxes, 
  TrendingUp, 
  ArrowUpRight, 
  CheckCircle2, 
  Clock, 
  FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const stats = [
    { label: 'Checklists Hoje', value: '4 / 6', sub: '2 pendentes para a tarde', icon: ClipboardCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Não-Conformidades', value: '1', sub: 'Freezer 02 (+1.5°C acima)', icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Itens em Estoque Baixo', value: '3 itens', sub: 'Abaixo do ponto de reposição', icon: Boxes, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'CMV Médio Atual', value: '31.4%', sub: 'Dentro da meta (< 32%)', icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Banner de Boas-Vindas */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">Operação & Segurança Sanitária</span>
          <h2 className="text-2xl font-bold mt-1">Visão Geral 360 do Restaurante</h2>
          <p className="text-sm text-slate-300 mt-1">
            Status operacional, checklists de rotina e controle de estoque centralizados.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link 
            to="/checklists/equipamentos" 
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            Aferir Equipamentos <ArrowUpRight size={14} />
          </Link>
          <Link 
            to="/relatorios" 
            className="px-4 py-2 bg-slate-700/80 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            Emitir PDF do Dia <FileText size={14} />
          </Link>
        </div>
      </div>

      {/* Grid de Métricas Rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-start gap-4">
              <div className={`p-3 rounded-lg ${item.bg} ${item.color}`}>
                <Icon size={22} />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <h3 className="text-xl font-bold text-slate-800 mt-0.5">{item.value}</h3>
                <p className="text-[11px] text-slate-400 mt-1">{item.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Seção Central: Ações Rápidas de Checklists Sanitários */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Checklists da Rotina */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Rotinas de Qualidade & Vigilância</h3>
              <p className="text-xs text-slate-500">Obrigações sanitárias e auditoria da data de hoje</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
              Hoje
            </span>
          </div>

          <div className="space-y-3">
            <Link 
              to="/checklists/equipamentos"
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-md">
                  <Clock size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 group-hover:text-emerald-700">Temperatura de Equipamentos</h4>
                  <p className="text-xs text-slate-500">Câmaras frias, freezers, geladeiras e balcões térmicos</p>
                </div>
              </div>
              <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded">Pendente Tarde</span>
            </Link>

            <Link 
              to="/checklists/higienizacao"
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-md">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 group-hover:text-emerald-700">Recebimento de Hortifrúti e Insumos</h4>
                  <p className="text-xs text-slate-500">Inspeção de fornecedores, lotes, aspecto sensorial e fotos</p>
                </div>
              </div>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Concluído Manhã</span>
            </Link>

            <Link 
              to="/checklists/oleo"
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-50 text-orange-600 rounded-md">
                  <Clock size={16} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 group-hover:text-emerald-700">Qualidade do Óleo de Fritura</h4>
                  <p className="text-xs text-slate-500">Fita de fita teste, ponto de fumaça e troca periódica</p>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">Aguardando</span>
            </Link>
          </div>
        </div>

        {/* Card 2: Alertas de Auditoria e Documentos */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Pastas de Alvarás & Laudos</h3>
            <p className="text-xs text-slate-500 mb-4">Documentação exigida pela fiscalização</p>

            <div className="space-y-3">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Alvará Sanitário</span>
                  <span className="text-emerald-600">Válido</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Expira em 180 dias</p>
              </div>

              <div className="p-3 bg-amber-50/60 rounded-lg border border-amber-200">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
                  <span>Dedetização & Pragas</span>
                  <span className="text-amber-600">Atenção</span>
                </div>
                <p className="text-[11px] text-amber-700 mt-1">Vence em 12 dias (Renovar laudo)</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Potabilidade da Água</span>
                  <span className="text-emerald-600">Em dia</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Laudo semestral anexado</p>
              </div>
            </div>
          </div>

          <Link 
            to="/documentos"
            className="mt-4 w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-center rounded-lg text-xs font-semibold transition-colors block"
          >
            Gerenciar Pasta de Documentos
          </Link>
        </div>
      </div>
    </div>
  );
}
