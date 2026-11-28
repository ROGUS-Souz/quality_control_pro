import React, { useRef, useState } from 'react';
import {
  Thermometer,
  Droplets,
  ChefHat,
  ShieldCheck,
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  Eye
} from 'lucide-react';
import kitchenArt from '../../assets/kitchen-art.jpg';

const ESTACOES_SANITARIAS = [
  {
    id: 'lavagem',
    nome: 'Pia Dupla de Higienização de Panelas',
    pos: { x: 13, y: 53 },
    icone: Droplets,
    cor: 'bg-blue-600',
    status: 'POP-01 • Água 45°C',
    temp: '45.0°C',
    desc: 'Pia dupla inox profunda para desincrustação e desinfecção de utensílios pesados. Fluxo unidirecional para prevenir contaminação cruzada.'
  },
  {
    id: 'pre_preparo',
    nome: 'Ilha Central: Pré-Preparo de Hortifrúti',
    pos: { x: 42, y: 52 },
    icone: ChefHat,
    cor: 'bg-emerald-600',
    status: 'Cloração 150ppm',
    temp: '18.2°C',
    desc: 'Manipulação de vegetais crus em tábua plástica verde exclusiva. Imersão por 15 minutos em solução clorada de 100 a 250 ppm.'
  },
  {
    id: 'corte_frontal',
    nome: 'Bancada Frontal: Corte e Porcionamento Frio',
    pos: { x: 85, y: 73 },
    icone: CheckCircle2,
    cor: 'bg-teal-600',
    status: 'Mise en Place Imediato',
    temp: '16.5°C',
    desc: 'Porcionamento em bancada dedicada com faca higienizada e tábua exclusiva por grupo de alimentos.'
  },
  {
    id: 'fogao',
    nome: 'Linha Quente: PCC Térmico Caldeirão',
    pos: { x: 63, y: 44 },
    icone: Flame,
    cor: 'bg-amber-600',
    status: '84.5°C • Conforme',
    temp: '84.5°C',
    desc: 'Cocção sob coifa com exaustão contínua. Garantia sanitária de temperatura no centro geométrico superior a 74°C.'
  },
  {
    id: 'chapa',
    nome: 'Chapa de Cocção Rápida & Grelhados',
    pos: { x: 77, y: 51 },
    icone: Thermometer,
    cor: 'bg-orange-600',
    status: 'Chapa a 185°C',
    temp: '185.0°C',
    desc: 'Selamento térmico de proteínas com utensílios individuais para evitar contaminação cruzada e transferência de alérgenos.'
  },
  {
    id: 'empratamento',
    nome: 'Bancada de Empratamento & Passe',
    pos: { x: 43, y: 36 },
    icone: Sparkles,
    cor: 'bg-purple-600',
    status: 'Passe Ativo',
    temp: '65.0°C',
    desc: 'Finalização higiênica e liberação imediata para o salão sem retrocesso de fluxo (conforme item 4.1.4 da RDC 216/04).'
  },
  {
    id: 'refrigeradores',
    nome: 'Câmara Fria & Geladeiras Comerciais',
    pos: { x: 33, y: 31 },
    icone: Thermometer,
    cor: 'bg-cyan-600',
    status: '3.2°C • Conforme',
    temp: '3.2°C',
    desc: 'Câmaras de refrigeração para laticínios e pré-preparados mantidos abaixo de 4°C com registro diário em dois turnos.'
  }
];

/**
 * KitchenCanvas3D - Cozinha Industrial Interativa fiel à arte original
 * com parallax 3D suave por cursor e pinos de auditoria RDC 216/04.
 */
export default function KitchenCanvas3D({ className = '' }) {
  const sceneRef = useRef(null);
  const [estacaoAtiva, setEstacaoAtiva] = useState(null);

  const handleMouseMove = (e) => {
    const el = sceneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.transform = `perspective(1200px) rotateY(${(nx * 2.5).toFixed(2)}deg) rotateX(${(-ny * 2.0).toFixed(2)}deg) scale(1.03)`;
  };

  const handleMouseLeave = () => {
    const el = sceneRef.current;
    if (!el) return;
    el.style.transform = 'perspective(1200px) rotateY(0deg) rotateX(0deg) scale(1.01)';
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9.5] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/90 shadow-xl select-none group ${className}`}
    >
      {/* Cena Fiel à Arte Original com Parallax 3D */}
      <div
        ref={sceneRef}
        style={{ transform: 'perspective(1200px) rotateY(0deg) rotateX(0deg) scale(1.01)' }}
        className="relative w-full h-full transition-transform duration-200 ease-out will-change-transform"
      >
        <img
          src={kitchenArt}
          alt="Cozinha Industrial Operacional em conformidade com a RDC 216/04"
          className="w-full h-full object-cover object-center block"
        />

        {/* Pinos Interativos de Inspeção Sanitária RDC 216/04 */}
        {ESTACOES_SANITARIAS.map((est) => {
          const Icone = est.icone;
          const ativa = estacaoAtiva?.id === est.id;

          return (
            <div
              key={est.id}
              style={{ left: `${est.pos.x}%`, top: `${est.pos.y}%` }}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            >
              <button
                type="button"
                aria-label={`Inspecionar ${est.nome}`}
                onClick={() => setEstacaoAtiva(ativa ? null : est)}
                className={`touch-target relative flex items-center justify-center w-8 h-8 rounded-full shadow-lg transition-all duration-300 cursor-pointer ${
                  ativa
                    ? 'bg-amber-500 text-white scale-125 ring-4 ring-amber-300 shadow-amber-500/50'
                    : `${est.cor} text-white hover:scale-115 hover:ring-2 hover:ring-white active:scale-95`
                }`}
                title={`${est.nome} • Clique para inspecionar parâmetros`}
              >
                <Icone size={14} strokeWidth={2.4} />
                <span className="absolute -inset-1 rounded-full animate-ping opacity-30 bg-inherit pointer-events-none" />
              </button>

              {ativa && (
                <div className="absolute left-1/2 bottom-full mb-2 -translate-x-1/2 w-64 p-3.5 rounded-2xl bg-white/98 border border-slate-200 shadow-2xl z-30 text-left animate-fadeIn">
                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                    <span className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5 truncate">
                      <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
                      {est.nome}
                    </span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold shrink-0">
                      {est.temp}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium mb-2">
                    {est.desc}
                  </p>
                  <div className="flex items-center justify-between text-[9px] font-bold text-amber-950 bg-[#faf8f5] px-2 py-1 rounded-lg border border-[#ffefd6]">
                    <span>Padrão de Conformidade:</span>
                    <span className="text-emerald-700">{est.status}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Badges Superiores de Status Sanitário */}
      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 backdrop-blur-md shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-[11px] font-extrabold text-slate-900 tracking-wide">
            Cozinha Operacional 3D
          </span>
          <span className="text-[10px] text-amber-800 font-bold px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200">
            RDC 216/04
          </span>
        </div>
      </div>

      <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 flex items-center gap-2 pointer-events-none">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 backdrop-blur-md shadow-sm text-[11px] text-slate-600 font-semibold">
          <Clock size={12} className="text-[#b86e00]" />
          <span>7 Estações Monitoradas</span>
        </div>
      </div>

      {/* Legenda de Interação no Rodapé */}
      <div className="absolute bottom-2.5 inset-x-3 sm:inset-x-4 z-20 pointer-events-none flex items-center justify-between text-[10px] text-white/90 drop-shadow-md">
        <span className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 font-medium">
          <Eye size={12} className="text-amber-400" />
          <span>Mova o cursor para explorar • Clique nos pinos para auditar</span>
        </span>
      </div>
    </div>
  );
}
