import React, { useState, useEffect } from 'react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Presentation, 
  AlertTriangle, 
  ShieldCheck, 
  TrendingUp, 
  DollarSign, 
  Users, 
  Server, 
  CheckCircle2, 
  FileText, 
  Scale, 
  Sparkles, 
  Building2, 
  Clock, 
  PieChart as PieChartIcon,
  Maximize2,
  Minimize2,
  Info,
  Download
} from 'lucide-react';

export default function RoadShowModal({ aberto, aoFechar }) {
  const [slideAtual, setSlideAtual] = useState(1);
  const [modoApresentador, setModoApresentador] = useState(false); // Toggle para ver o script de fala
  const [telaCheia, setTelaCheia] = useState(false);

  // Navegação por teclado (Setas Esquerda / Direita e ESC)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!aberto) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setSlideAtual(prev => Math.min(prev + 1, 4));
      } else if (e.key === 'ArrowLeft') {
        setSlideAtual(prev => Math.max(prev - 1, 1));
      } else if (e.key === 'Escape') {
        aoFechar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto animate-fadeIn">
      <div className={`bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden transition-all duration-300 ${
        telaCheia ? 'w-full h-full max-w-none rounded-none' : 'w-full max-w-5xl max-h-[92vh]'
      }`}>
        
        {/* Barra Superior de Controle do Road Show */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff9d0a] to-[#b86e00] flex items-center justify-center text-white font-black shadow-sm">
              <Presentation size={17} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black tracking-tight text-white uppercase">Control Quality Pro</h2>
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-500/30">
                  Pitch Deck Investidores
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Road Show Executivo em 4 Atos • Rodada Pre-Seed / Seed</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Download do PPTX Oficial */}
            <a
              href="/Apresentacao_Roadshow_Control_Quality_Pro.pptx"
              download="Apresentacao_Roadshow_Control_Quality_Pro.pptx"
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
              title="Baixar arquivo oficial da apresentação em PowerPoint (.pptx)"
            >
              <Download size={13} />
              <span className="hidden sm:inline">Baixar .PPTX</span>
            </a>

            {/* Toggle de Notas do Apresentador (Script de Fala) */}
            <button
              type="button"
              onClick={() => setModoApresentador(!modoApresentador)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                modoApresentador 
                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm' 
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
              title="Exibir roteiro de fala para o investidor"
            >
              <FileText size={13} />
              <span className="hidden sm:inline">{modoApresentador ? 'Ocultar Script' : 'Roteiro de Fala'}</span>
            </button>

            {/* Toggle Tela Cheia */}
            <button
              type="button"
              onClick={() => setTelaCheia(!telaCheia)}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              title={telaCheia ? "Sair da Tela Cheia" : "Tela Cheia"}
            >
              {telaCheia ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            {/* Fechar */}
            <button
              type="button"
              onClick={aoFechar}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              title="Fechar apresentação"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Indicador de Progresso dos 4 Slides */}
        <div className="bg-slate-100 px-6 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-600">
            <span>Slide {slideAtual} de 4</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-900 font-extrabold truncate">
              {slideAtual === 1 && "1. O Problema — O Caos Invisível do Food Service"}
              {slideAtual === 2 && "2. A Solução — Control Quality Pro All-in-One"}
              {slideAtual === 3 && "3. Modelo de Negócio, Usuários & Precificação"}
              {slideAtual === 4 && "4. Métricas de Custo, Margem de Lucro & Unit Economics"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setSlideAtual(num)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  slideAtual === num ? 'w-8 bg-[#b86e00]' : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                }`}
                title={`Ir para Slide ${num}`}
              />
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CORPO PRINCIPAL DO SLIDE */}
        {/* ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-[#faf8f5]">

          {/* ========================================================================= */}
          {/* SLIDE 1: O PROBLEMA */}
          {/* ========================================================================= */}
          {slideAtual === 1 && (
            <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
              <div>
                <span className="badge-legal bg-rose-50 text-rose-800 border border-rose-200 font-black">
                  ATO 1 • O PROBLEMA DE MERCADO
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 tracking-tight">
                  O Caos Invisível das Cozinhas Profissionais & A Sangria das Margens
                </h1>
                <p className="text-sm text-slate-600 mt-1 font-medium">
                  Mais de 50% dos restaurantes fecham em até 2 anos no Brasil. O motivo não é a comida: é o vazamento de margem e as multas sanitárias.
                </p>
              </div>

              {/* Estatísticas de Mercado */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Tamanho do Mercado (Brasil)</span>
                  <div className="text-2xl font-black text-slate-900 mt-1">1,2 Milhão</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Estabelecimentos de alimentação fora do lar (R$ 340 bi/ano).</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs bg-rose-50/20">
                  <span className="text-[10px] font-black uppercase text-rose-600 tracking-wider">Operação Analógica</span>
                  <div className="text-2xl font-black text-rose-700 mt-1">92%</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Ainda operam com pranchetas de papel, planilhas avulsas e WhatsApp.</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs bg-amber-50/20">
                  <span className="text-[10px] font-black uppercase text-amber-700 tracking-wider">Vazamento Médio de Lucro</span>
                  <div className="text-2xl font-black text-[#b86e00] mt-1">5% a 12%</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Da margem bruta perdida em CMV desregulado e aparas sem controle.</p>
                </div>
              </div>

              {/* As 3 Dores Críticas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 space-y-2.5 shadow-2xs">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                    <AlertTriangle size={20} />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">1. Terror Sanitário & Multas</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Legislação pesada (RDC 216/04, CVS 5/13, IVISA-Rio). Pranchetas de papel forjadas no dia da fiscalização. Multas de R$ 2.000 a R$ 75.000 e risco iminente de interdição.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 space-y-2.5 shadow-2xs">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#b86e00] flex items-center justify-center font-bold">
                    <DollarSign size={20} />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">2. Sangria de CMV no "Olhômetro"</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Fichas técnicas desatualizadas no Excel. Desconhecimento do Fator de Correção (FC) e perda em aparas. O dono vende prato achando que lucra, mas a margem está no vermelho.
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 space-y-2.5 shadow-2xs">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Scale size={20} />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900">3. Risco Jurídico de Alérgenos</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Novas regras severas da ANVISA (RDC 727/22 e Lupa IN 75/20). Erros na declaração de glúten e lactose geram processos civis, danos morais e perda imediata de reputação.
                  </p>
                </div>
              </div>

              {/* Frase de Impacto */}
              <div className="p-4 bg-slate-900 text-white rounded-2xl border border-slate-800 text-center">
                <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-200">
                  <span className="text-amber-400 font-black">Conclusão de Mercado:</span> "O restaurante médio brasileiro é uma indústria de manufatura de alta perecibilidade, operando com ferramentas do século passado. A dor é diária, urgente e custa milhares de reais por mês."
                </p>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* SLIDE 2: A SOLUÇÃO */}
          {/* ========================================================================= */}
          {slideAtual === 2 && (
            <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
              <div>
                <span className="badge-legal bg-emerald-50 text-emerald-800 border border-emerald-200 font-black">
                  ATO 2 • A SOLUÇÃO INTEGRADA
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 tracking-tight">
                  Control Quality Pro: O Sistema Operacional All-in-One
                </h1>
                <p className="text-sm text-slate-600 mt-1 font-medium">
                  Não é só um checklist, nem só uma ficha técnica. É a primeira plataforma que une o chão da cozinha ao financeiro da diretoria.
                </p>
              </div>

              {/* 3 Pilares Tecnológicos */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-black">
                      1
                    </span>
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded">
                      Chão de Cozinha
                    </span>
                  </div>
                  <h3 className="font-black text-sm text-slate-900">APPCC / HACCP Digital</h3>
                  <ul className="text-xs text-slate-600 space-y-1.5 font-medium">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>Aferição Térmica com Foto:</strong> Registro auditável com horário, termômetro e medidas corretivas.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>Óleo & MTR/CDF (INEA):</strong> Controle de saturação, bombona e rastreio de resíduos.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>Hortifrúti & Cloro:</strong> Timer ativo de imersão de 15 min (100-200 ppm).</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-xl bg-amber-50 text-[#b86e00] flex items-center justify-center font-black">
                      2
                    </span>
                    <span className="text-[10px] font-bold bg-amber-100 text-[#b86e00] px-2 py-0.5 rounded">
                      Engenharia de Menu
                    </span>
                  </div>
                  <h3 className="font-black text-sm text-slate-900">Bases Científicas & CMV</h3>
                  <ul className="text-xs text-slate-600 space-y-1.5 font-medium">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-[#b86e00] shrink-0 mt-0.5" />
                      <span><strong>Bases TACO/TBCA Integradas:</strong> Centenas de insumos com composição nutricional oficial.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-[#b86e00] shrink-0 mt-0.5" />
                      <span><strong>Cálculo Automático de CMV:</strong> Peso Bruto, Peso Líquido, FC e custo proporcional seguro.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-[#b86e00] shrink-0 mt-0.5" />
                      <span><strong>Trava Legal de Glúten:</strong> Bloqueia rótulo incorreto e emite etiquetas com Lupa ANVISA.</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-black">
                      3
                    </span>
                    <span className="text-[10px] font-bold bg-blue-100 text-blue-900 px-2 py-0.5 rounded">
                      Auditoria Blindada
                    </span>
                  </div>
                  <h3 className="font-black text-sm text-slate-900">Dossiê Sanitário Contínuo</h3>
                  <ul className="text-xs text-slate-600 space-y-1.5 font-medium">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>Relatório em 1 Clique:</strong> Compilação cronológica pronta para o fiscal com fotos e horários.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>Retenção de até 3 Anos:</strong> Laudos de água, pragas, coifa e alvarás semestrais e anuais.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>Até 250+ ASOs:</strong> Gestão nominal de manipuladores com histórico médico ocupacional.</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Proposta de Valor / ROI para o Cliente */}
              <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">Retorno sobre o Investimento (ROI) Imediato</span>
                  <h4 className="text-base font-black text-slate-900">O software se paga no primeiro mês de uso</h4>
                  <p className="text-xs text-slate-500">
                    A recuperação de 3% a 5% de desperdício em uma cozinha de R$ 100k de faturamento gera R$ 4.000/mês de economia líquida.
                  </p>
                </div>
                <div className="text-right shrink-0 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                  <span className="text-xs font-bold text-slate-600 block">Assinatura Média:</span>
                  <span className="text-xl font-black text-emerald-800">R$ 180 / mês</span>
                  <span className="text-[10px] font-extrabold text-emerald-600 block">ROI de mais de 20x</span>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* SLIDE 3: MODELO DE NEGÓCIO, USUÁRIOS & PRECIFICAÇÃO */}
          {/* ========================================================================= */}
          {slideAtual === 3 && (
            <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
              <div>
                <span className="badge-legal bg-blue-50 text-blue-800 border border-blue-200 font-black">
                  ATO 3 • MODELO DE NEGÓCIO & MONETIZAÇÃO
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 tracking-tight">
                  Perfis de Usuários (RBAC) & Estratégia de Preço
                </h1>
                <p className="text-sm text-slate-600 mt-1 font-medium">
                  Arquitetura desenhada para a realidade do restaurante, com canais de tração de baixo custo de aquisição.
                </p>
              </div>

              {/* 3 Níveis de Usuário (RBAC) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold"><Users size={16} /></span>
                    <strong className="text-xs text-slate-900">1. Manipulador / Chão</strong>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Interface ultrassimplificada para celular/tablet. Apenas registra aferições com fotos e timers. <strong>Zero acesso a dados financeiros ou custos.</strong>
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-amber-50 text-[#b86e00] font-bold"><ShieldCheck size={16} /></span>
                    <strong className="text-xs text-slate-900">2. Responsável Técnico (RT)</strong>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Nutricionista ou auditor técnico. Cadastra fichas, alérgenos, laudos e assina digitalmente os relatórios de auditoria da vigilância.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700 font-bold"><Building2 size={16} /></span>
                    <strong className="text-xs text-slate-900">3. Gestor / Franqueador</strong>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Acesso total à saúde financeira e operacional. Painel executivo de risco sanitário, evolução de CMV e comparativo entre filiais.
                  </p>
                </div>
              </div>

              {/* Tabela de Planos e Preços */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 bg-[#faf8f5] border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Matriz de Planos Recorrentes (SaaS B2B)</h4>
                    <p className="text-[11px] text-slate-500">Ticket Médio Consolidado (ARPU): R$ 180 / mês</p>
                  </div>
                  <span className="text-[10px] font-extrabold bg-[#ffefd6] text-[#b86e00] px-2.5 py-1 rounded-full border border-[#ffce85]">
                    Cobrança Mensal & Anual (-15%)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 text-center">
                  <div className="p-4 space-y-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">Essencial</span>
                    <div className="text-xl font-black text-slate-900">R$ 97<span className="text-xs font-normal text-slate-400">/mês</span></div>
                    <p className="text-[10px] text-slate-500">Checklists diários, fotos de termômetro e relatório mensal básico.</p>
                  </div>

                  <div className="p-4 space-y-2 bg-amber-50/40 relative">
                    <span className="absolute top-2 right-2 text-[8px] font-black bg-[#b86e00] text-white px-1.5 py-0.2 rounded">MAIS POPULAR</span>
                    <span className="text-[10px] font-black uppercase text-[#b86e00]">Pro Food Safety</span>
                    <div className="text-xl font-black text-[#b86e00]">R$ 167<span className="text-xs font-normal text-slate-400">/mês</span></div>
                    <p className="text-[10px] text-slate-600">Tudo do Essencial + Validade PVPS, Dossiê de Laudos (3 anos) e ASOs.</p>
                  </div>

                  <div className="p-4 space-y-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">Total Chef</span>
                    <div className="text-xl font-black text-slate-900">R$ 247<span className="text-xs font-normal text-slate-400">/mês</span></div>
                    <p className="text-[10px] text-slate-500">Tudo do Pro + Fichas Técnicas TACO/TBCA, CMV e Rótulo ANVISA.</p>
                  </div>

                  <div className="p-4 space-y-2 bg-slate-900 text-white">
                    <span className="text-[10px] font-black uppercase text-amber-400">Redes & Franquias</span>
                    <div className="text-xl font-black text-white">R$ 390<span className="text-xs font-normal text-slate-400">/loja</span></div>
                    <p className="text-[10px] text-slate-300">Auditoria multi-lojas, bloqueio de cardápio e SLA prioritário.</p>
                  </div>
                </div>
              </div>

              {/* Canal de Aquisição B2B2B */}
              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-200 flex items-start gap-3">
                <span className="p-2 rounded-xl bg-blue-100 text-blue-800 shrink-0 font-bold"><Sparkles size={18} /></span>
                <div className="space-y-0.5 text-xs">
                  <strong className="text-blue-950 font-black block">O Segredo de Escala: Canal de Consultorias B2B2B</strong>
                  <p className="text-slate-600 leading-relaxed">
                    Parcerias com nutricionistas autônomas e consultorias sanitárias (R$ 149 a R$ 389/mês). O consultor leva o sistema para seus 5 a 15 restaurantes clientes para auditar a distância. <strong>Nosso CAC cai para patamares abaixo de R$ 350.</strong>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* SLIDE 4: MÉTRICAS DE CUSTO, MARGEM & UNIT ECONOMICS */}
          {/* ========================================================================= */}
          {slideAtual === 4 && (
            <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
              <div>
                <span className="badge-legal bg-emerald-50 text-emerald-800 border border-emerald-200 font-black">
                  ATO 4 • CUSTOS DE MANUTENÇÃO & MARGEM DE LUCRO
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 tracking-tight">
                  Métricas Operacionais & Margem Superior a 87%
                </h1>
                <p className="text-sm text-slate-600 mt-1 font-medium">
                  Arquitetura Serverless "Zero-Dollar Cloud" inicial com escalabilidade elástica e alta geração de caixa.
                </p>
              </div>

              {/* Arquitetura Cloud Zero Dollar */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                    <Server size={14} className="text-[#b86e00]" />
                    Infraestrutura Moderna: Cloudflare & Supabase
                  </span>
                  <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    Custo Fixo Inicial: R$ 0,00
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 bg-[#faf8f5] rounded-xl border border-slate-200">
                    <strong className="text-slate-900 block text-[11px]">Cloudflare Pages</strong>
                    <span className="text-[10px] text-slate-500">Hosting SPA global grátis, SSL automático, latência &lt; 15ms.</span>
                  </div>
                  <div className="p-2.5 bg-[#faf8f5] rounded-xl border border-slate-200">
                    <strong className="text-slate-900 block text-[11px]">Cloudflare R2</strong>
                    <span className="text-[10px] text-slate-500">10GB grátis para fotos e PDFs. <strong>ZERO taxa de saída (zero egress).</strong></span>
                  </div>
                  <div className="p-2.5 bg-[#faf8f5] rounded-xl border border-slate-200">
                    <strong className="text-slate-900 block text-[11px]">Cloudflare Workers</strong>
                    <span className="text-[10px] text-slate-500">100.000 requisições/dia grátis. Serverless instantâneo.</span>
                  </div>
                  <div className="p-2.5 bg-[#faf8f5] rounded-xl border border-slate-200">
                    <strong className="text-slate-900 block text-[11px]">Supabase PostgreSQL</strong>
                    <span className="text-[10px] text-slate-500">500MB grátis, Auth p/ 50k usuários e RLS multi-tenant nativo.</span>
                  </div>
                </div>
              </div>

              {/* Tabela de Projeção Financeira e Margens */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-[#faf8f5] text-slate-700 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Escala de Clientes</th>
                      <th className="py-2.5 px-3">Receita Mensal (MRR)</th>
                      <th className="py-2.5 px-3">Receita Anual (ARR)</th>
                      <th className="py-2.5 px-3 text-right">Custo Cloud / Servidor</th>
                      <th className="py-2.5 px-3 text-right">Margem Líquida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white font-medium">
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">50 Restaurantes</td>
                      <td className="py-2.5 px-3 text-emerald-700 font-bold">R$ 9.500</td>
                      <td className="py-2.5 px-3 text-slate-600">R$ 114.000</td>
                      <td className="py-2.5 px-3 text-right text-slate-500 font-mono">~R$ 150 / mês</td>
                      <td className="py-2.5 px-3 text-right font-black text-emerald-800">98,4%</td>
                    </tr>
                    <tr className="bg-amber-50/20">
                      <td className="py-2.5 px-3 font-bold text-slate-900">200 Restaurantes</td>
                      <td className="py-2.5 px-3 text-emerald-700 font-bold">R$ 38.000</td>
                      <td className="py-2.5 px-3 text-slate-600">R$ 456.000</td>
                      <td className="py-2.5 px-3 text-right text-slate-500 font-mono">~R$ 450 / mês</td>
                      <td className="py-2.5 px-3 text-right font-black text-emerald-800">95,2%</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">500 Restaurantes</td>
                      <td className="py-2.5 px-3 text-emerald-700 font-bold">R$ 95.000</td>
                      <td className="py-2.5 px-3 text-slate-600">R$ 1.140.000</td>
                      <td className="py-2.5 px-3 text-right text-slate-500 font-mono">~R$ 1.200 / mês</td>
                      <td className="py-2.5 px-3 text-right font-black text-emerald-800">89,8%</td>
                    </tr>
                    <tr className="bg-slate-900 text-white font-bold">
                      <td className="py-3 px-3 font-black text-amber-400">1.000 Restaurantes</td>
                      <td className="py-3 px-3 text-emerald-400 font-black">R$ 195.000</td>
                      <td className="py-3 px-3 text-white font-black">R$ 2.340.000</td>
                      <td className="py-3 px-3 text-right text-slate-300 font-mono">~R$ 2.800 / mês</td>
                      <td className="py-3 px-3 text-right font-black text-emerald-400">87,7%</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Indicadores de Unit Economics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-white p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">LTV Médio (24m)</span>
                  <strong className="text-base font-black text-slate-900">R$ 4.008</strong>
                </div>

                <div className="bg-white p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">CAC Médio</span>
                  <strong className="text-base font-black text-slate-900">R$ 350</strong>
                </div>

                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                  <span className="text-[10px] font-black text-emerald-800 uppercase block">LTV / CAC</span>
                  <strong className="text-base font-black text-emerald-900">11,4x</strong>
                  <span className="text-[9px] text-emerald-600 block">(Benchmark &gt; 3x)</span>
                </div>

                <div className="bg-white p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Payback do CAC</span>
                  <strong className="text-base font-black text-slate-900">2,1 Meses</strong>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* PAINEL INFERIOR RETRÁTIL: ROTEIRO DE FALA DO APRESENTADOR (PITCH SCRIPT) */}
        {/* ========================================================================= */}
        {modoApresentador && (
          <div className="p-4 bg-amber-50/90 border-t border-amber-200 space-y-1.5 shrink-0 max-h-48 overflow-y-auto animate-fadeIn">
            <div className="flex items-center gap-1.5 font-bold text-xs text-amber-950">
              <Info size={14} className="text-[#b86e00]" />
              <span>Roteiro Sugerido de Apresentação (Pitch Script - Slide {slideAtual}):</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-sans italic">
              {slideAtual === 1 && (
                "\"Mais de 50% dos restaurantes no Brasil quebram antes de completar 2 anos. O motivo quase nunca é a comida. Eles morrem por duas hemorragias invisíveis: o desperdício de 5% a 12% da margem por calcularem custos no 'olhômetro' e o terror da vigilância sanitária com multas de até 75 mil reais por falta de controle de temperaturas e laudos. 92% das cozinhas ainda usam papel e WhatsApp. Viemos digitalizar e blindar esse mercado.\""
              )}
              {slideAtual === 2 && (
                "\"O Control Quality Pro é o primeiro ecossistema que conecta o chão da cozinha ao financeiro. Automatizamos as aferições térmicas com foto obrigatória e rastreio de óleo/MTR. Integramos nativamente as tabelas oficiais TACO e TBCA da Unicamp e USP, gerando CMV matemático no centavo e rótulos blindados contra erros de glúten. E geramos em 1 clique o dossiê mensal completo pronto para o fiscal. O software se paga com ROI de 20x no primeiro mês.\""
              )}
              {slideAtual === 3 && (
                "\"Temos três perfis de usuários cirurgicamente pensados: o cozinheiro, que só vê botões grandes e fotos; o nutricionista técnico, que audita e homologa laudos; e o dono, que acompanha o dashboard de CMV e risco sanitário. Nossos planos vão de R$ 97 a R$ 247/mês, com ticket médio de R$ 180. E nosso segredo de crescimento é o canal B2B2B: nutricionistas parceiras adotam o sistema para auditar até 10 clientes a distância, derrubando nosso CAC para menos de R$ 350.\""
              )}
              {slideAtual === 4 && (
                "\"Construímos o Control Quality Pro sobre uma infraestrutura serverless moderna via Cloudflare e Supabase, com custo fixo inicial de R$ 0,00. Mesmo com 200 restaurantes faturando R$ 38 mil por mês, nosso custo direto de nuvem é inferior a R$ 500, entregando margens operacionais acima de 95%. Nosso LTV/CAC é de 11,4 vezes com payback de 2 meses. Com apenas 1.000 restaurantes — menos de 0,1% do mercado brasileiro —, atingimos R$ 2,34 milhões de ARR com 87% de margem EBITDA.\""
              )}
            </p>
          </div>
        )}

        {/* Rodapé Fixo com Botões de Navegação Anterior / Próximo */}
        <div className="bg-white px-5 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setSlideAtual(prev => Math.max(prev - 1, 1))}
            disabled={slideAtual === 1}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              slideAtual === 1 
                ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <ChevronLeft size={15} /> Anterior
          </button>

          <div className="text-center">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">
              Ato {slideAtual} de 4
            </span>
            <span className="text-[10px] text-slate-400">Navegue pelas setas do teclado (← / →)</span>
          </div>

          <button
            type="button"
            onClick={() => setSlideAtual(prev => Math.min(prev + 1, 4))}
            disabled={slideAtual === 4}
            className={`px-5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              slideAtual === 4 
                ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400' 
                : 'brand-gradient hover:opacity-95 text-white shadow-2xs'
            }`}
          >
            Próximo <ChevronRight size={15} />
          </button>
        </div>

      </div>
    </div>
  );
}