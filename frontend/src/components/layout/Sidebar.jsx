import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  Thermometer,
  Flame,
  Apple,
  FileText,
  Boxes,
  UtensilsCrossed,
  FolderArchive,
  ChevronDown,
  Building2,
  LogOut,
  X,
  ShieldCheck,
  ShieldAlert,
  Utensils,
  TrendingUp,
  Award,
  Trash2,
  Scale,
  Truck,
  Calendar,
  ClipboardList,
  Sliders,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { user, roleAtiva, activeRestaurant, hasModule, logout } = useAuth();
  const { toast } = useToast();
  const [dashboardsOpen, setDashboardsOpen] = useState(true);
  const [checklistsOpen, setChecklistsOpen] = useState(true);
  const [gestaoOpen, setGestaoOpen] = useState(true);
  const [docsOpen, setDocsOpen] = useState(true);

  const subNavItemClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
      isActive
        ? 'bg-[#ff9d0a]/20 text-[#b86e00] font-bold border-l-4 border-[#ff9d0a] shadow-2xs'
        : 'text-amber-950/70 hover:bg-[#ffefd6]/80 hover:text-amber-950'
    }`;

  const isManipulador = roleAtiva === 'manipulador';
  const isNutri = roleAtiva === 'nutricionista';
  const isGestor = roleAtiva === 'gestor';

  const showDashboardGestao = isGestor && hasModule('cmv_gestao');
  const showDashboardQualidade = isNutri || isGestor;
  const showSimulador = (isNutri || isGestor) && hasModule('checklists_avancados');

  const handleSair = async () => {
    await logout();
    toast.info('Sessão encerrada com segurança.');
    onClose();
    navigate('/login');
  };

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-40 transition-opacity duration-300 ease-in-out ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-72 bg-white text-slate-800 flex flex-col border-r border-[#ffce85]/60 shadow-2xl
          transform transition-transform duration-300 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Header da Marca */}
        <div className="p-5 border-b border-[#ffefd6] flex items-center justify-between bg-gradient-to-br from-[#ffefd6]/70 via-white to-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl brand-gradient flex items-center justify-center text-white shadow-md">
              <ClipboardCheck size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-slate-900 leading-none">
                QualityControl <span className="text-[#b86e00]">Pro</span>
              </h1>
              <p className="text-[11px] text-[#b86e00] font-semibold mt-1">Gestão da Qualidade</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#ffefd6]/60 transition-colors cursor-pointer"
            title="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Informações da Unidade / Restaurante Ativo */}
        <div className="px-4 py-3 mx-3 my-3 bg-[#ffefd6]/50 rounded-2xl border border-[#ffce85]/60 flex items-center gap-2.5">
          <Building2 size={18} className="text-[#b86e00] shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-amber-950 truncate">
              {activeRestaurant?.name || 'Unidade Operacional'}
            </p>
            {activeRestaurant?.cnpj && (
              <p className="text-[10px] text-amber-800/80 font-medium truncate">{activeRestaurant.cnpj}</p>
            )}
          </div>
        </div>

        {/* Navegação por Módulos com RBAC + Plano SaaS */}
        <nav className="flex-1 px-3 py-2 space-y-2 overflow-y-auto">
          {!isManipulador && (showDashboardGestao || showDashboardQualidade || showSimulador) && (
            <div>
              <button
                type="button"
                onClick={() => setDashboardsOpen(!dashboardsOpen)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900/60 hover:text-[#b86e00] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <TrendingUp size={15} className="text-purple-600" />
                  Painéis & Dashboards
                </span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${dashboardsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {dashboardsOpen && (
                <div className="mt-1 pl-2 space-y-1">
                  {showDashboardGestao && (
                    <NavLink to="/dashboard-gestao" className={subNavItemClass} onClick={onClose}>
                      <TrendingUp size={16} className="text-purple-600" />
                      <span>Gestão & CMV (Financeiro)</span>
                    </NavLink>
                  )}

                  {showDashboardQualidade && (
                    <NavLink to="/dashboard-qualidade" className={subNavItemClass} onClick={onClose}>
                      <Award size={16} className="text-emerald-600" />
                      <span>Qualidade Sanitária (RT)</span>
                    </NavLink>
                  )}

                  {showSimulador && (
                    <NavLink to="/simulador-fiscalizacao" className={subNavItemClass} onClick={onClose}>
                      <ShieldAlert size={16} className="text-amber-500" />
                      <span>Simulador de Fiscalização</span>
                    </NavLink>
                  )}

                  {(isNutri || isGestor) && (
                    <NavLink to="/equipamentos-unidade" className={subNavItemClass} onClick={onClose}>
                      <Sliders size={16} className="text-sky-600" />
                      <span>Equipamentos</span>
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Seção 2: Rotinas Sanitárias & Checklists Diários */}
          <div className={!isManipulador ? 'pt-2 border-t border-[#ffefd6]' : ''}>
            <button
              type="button"
              onClick={() => setChecklistsOpen(!checklistsOpen)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900/60 hover:text-[#b86e00] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-[#ff9d0a]" />
                {isManipulador ? 'Checklists Operacionais' : 'Rotinas de Qualidade (RDC 216)'}
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${checklistsOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {checklistsOpen && (
              <div className="mt-1 pl-2 space-y-1">
                {hasModule('temperaturas_equipamentos') && (
                  <>
                    <NavLink to="/checklists/equipamentos" className={subNavItemClass} onClick={onClose}>
                      <Thermometer size={16} />
                      <span>Equipamentos de Frio (2x/dia)</span>
                    </NavLink>
                    <NavLink to="/checklists/equipamentos-quentes" className={subNavItemClass} onClick={onClose}>
                      <Utensils size={16} />
                      <span>Exposição de Alimentos (Buffet)</span>
                    </NavLink>
                  </>
                )}

                {hasModule('oleo_fritura') && (
                  <NavLink to="/checklists/oleo" className={subNavItemClass} onClick={onClose}>
                    <Flame size={16} />
                    <span>Temperatura do Óleo</span>
                  </NavLink>
                )}

                {hasModule('higienizacao_hortifruti') && (
                  <NavLink to="/checklists/higienizacao" className={subNavItemClass} onClick={onClose}>
                    <Apple size={16} />
                    <span>Higienização Hortifruti</span>
                  </NavLink>
                )}

                {!isManipulador && hasModule('descartes_perdas') && (
                  <NavLink to="/checklists/descarte" className={subNavItemClass} onClick={onClose}>
                    <Trash2 size={16} />
                    <span>Planilha de Descarte & Perdas</span>
                  </NavLink>
                )}

                {!isManipulador && hasModule('rendimento_proteinas') && (
                  <NavLink to="/rendimento-proteinas" className={subNavItemClass} onClick={onClose}>
                    <Scale size={16} />
                    <span>Rendimento de Proteínas</span>
                  </NavLink>
                )}

                {!isManipulador && (
                  <NavLink to="/relatorios" className={subNavItemClass} onClick={onClose}>
                    <FileText size={16} />
                    <span>Gerar Dossiê Sanitário (PDF)</span>
                  </NavLink>
                )}
              </div>
            )}
          </div>

          {/* Seção 3: Operação, Estoque e Fichas Técnicas */}
          <div className="pt-2 border-t border-[#ffefd6] space-y-1">
            <button
              type="button"
              onClick={() => setGestaoOpen(!gestaoOpen)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900/60 hover:text-[#b86e00] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Boxes size={16} className="text-[#ff9d0a]" />
                {isManipulador ? 'Estoque & Requisições' : 'Estoque, Custos & Cardápio'}
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${gestaoOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {gestaoOpen && (
              <div className="mt-1 pl-2 space-y-1">
                {hasModule('estoque_validade_recebimento') && !isManipulador && (
                  <>
                    <NavLink to="/estoque/recebimento" className={subNavItemClass} onClick={onClose}>
                      <Truck size={16} />
                      <span>Controle de Recebimento</span>
                    </NavLink>
                    <NavLink to="/estoque/validade" className={subNavItemClass} onClick={onClose}>
                      <Calendar size={16} />
                      <span>Planilha de Validade (PVPS)</span>
                    </NavLink>
                    <NavLink to="/estoque/insumos" className={subNavItemClass} onClick={onClose}>
                      <Boxes size={16} />
                      <span>Estoque de Insumos</span>
                    </NavLink>
                    <NavLink to="/estoque/requisicoes" className={subNavItemClass} onClick={onClose}>
                      <ClipboardList size={16} />
                      <span>Requisições da Cozinha</span>
                    </NavLink>
                  </>
                )}

                {hasModule('estoque_validade_recebimento') && isManipulador && (
                  <>
                    <NavLink to="/estoque/requisicoes" className={subNavItemClass} onClick={onClose}>
                      <ClipboardList size={16} />
                      <span>Minhas Requisições</span>
                    </NavLink>
                    <NavLink to="/estoque/validade" className={subNavItemClass} onClick={onClose}>
                      <Calendar size={16} />
                      <span>Planilha de Validade (PVPS)</span>
                    </NavLink>
                  </>
                )}

                {hasModule('fichas_tecnicas') && (
                  <NavLink to="/fichas-tecnicas" className={subNavItemClass} onClick={onClose}>
                    <UtensilsCrossed size={16} />
                    <span>
                      {isManipulador
                        ? 'Modo de Preparo & PCC'
                        : isNutri
                          ? 'Fichas Técnicas & Rotulagem'
                          : 'Fichas Técnicas & CMV'}
                    </span>
                  </NavLink>
                )}
              </div>
            )}
          </div>

          {/* Seção 4: Documentação (Alvarás, ASOs, MBPF) */}
          {hasModule('documentacao') && (
            <div className="pt-2 border-t border-[#ffefd6] space-y-1">
              <button
                type="button"
                onClick={() => setDocsOpen(!docsOpen)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-900/60 hover:text-[#b86e00] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FolderArchive size={16} className="text-[#ff9d0a]" />
                  Documentação
                </span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${docsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {docsOpen && (
                <div className="mt-1 pl-2 space-y-1">
                  <NavLink to="/documentos" className={subNavItemClass} onClick={onClose}>
                    <FolderArchive size={16} />
                    <span>{isManipulador ? 'Espelho Sanitário (Auditoria)' : 'Documentos & Alvarás'}</span>
                  </NavLink>
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Rodapé com Informação Regulatória */}
        <div className="p-3 mx-3 mb-2 bg-[#ffefd6]/40 rounded-xl border border-[#ffce85]/50 text-[11px] text-amber-950 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Sistema Online (VISA-RIO)</span>
          </div>
          <div className="flex items-center gap-2 text-amber-900/80 font-medium">
            <ShieldCheck size={13} className="text-[#b86e00]" />
            <span>RDC 216/04 + Port. 002/20</span>
          </div>
        </div>

        {/* Perfil do Usuário */}
        <div className="p-3 border-t border-[#ffefd6] flex items-center justify-between bg-white">
          <div className="min-w-0 flex-1 pr-2">
            <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded border ${user?.badgeColor}`}>
                {user?.roleLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSair}
            aria-label="Sair do sistema"
            title="Sair do sistema"
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
    </>
  );
}
