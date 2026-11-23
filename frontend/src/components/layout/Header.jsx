import React, { useState } from 'react';
import { 
  Bell, 
  Calendar, 
  Store, 
  Menu, 
  X, 
  ShieldCheck, 
  User, 
  ChevronDown,
  ChefHat,
  Award,
  Building2,
  LogOut,
  Crown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Header({ onToggleSidebar, sidebarOpen }) {
  const { user, roleAtiva, alternarPerfil, perfisDisponiveis, activeRestaurant, logout } = useAuth();
  const [menuPerfilAberto, setMenuPerfilAberto] = useState(false);
  const navigate = useNavigate();

  const hoje = new Date().toLocaleDateString('pt-BR', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long' 
  });

  const trocarPerfil = (novoRole) => {
    alternarPerfil(novoRole);
    setMenuPerfilAberto(false);
    if (novoRole === 'super_admin') {
      navigate('/super-admin');
    } else if (novoRole === 'manipulador') {
      navigate('/checklists/equipamentos');
    } else if (novoRole === 'nutricionista') {
      navigate('/dashboard-qualidade');
    } else {
      navigate('/dashboard-gestao');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 shrink-0 h-16 bg-white/95 backdrop-blur-md border-b border-[#ffefd6] px-3 sm:px-6 md:px-8 flex items-center justify-between shadow-xs">
        {/* Botão de Alternar Menu Lateral + Data do Dia */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Fechar menu lateral" : "Abrir menu lateral"}
            className="p-2 sm:p-2.5 rounded-xl bg-[#ffefd6]/70 hover:bg-[#ffefd6] text-[#b86e00] border border-[#ffce85]/80 transition-all cursor-pointer flex items-center gap-2 shadow-2xs group"
          >
            {sidebarOpen ? (
              <X size={18} className="transition-transform group-hover:rotate-90 duration-200" />
            ) : (
              <Menu size={18} className="transition-transform group-hover:scale-105 duration-200" />
            )}
            <span className="hidden sm:inline text-xs font-bold text-amber-950">
              {sidebarOpen ? "Recolher" : "Menu"}
            </span>
          </button>

          <div className="hidden lg:flex items-center gap-2 text-slate-500 bg-[#faf8f5] border border-slate-200/60 px-3 py-1.5 rounded-xl text-xs font-medium">
            <Calendar size={14} className="text-[#b86e00]" />
            <span className="capitalize">{hoje}</span>
          </div>
        </div>

        {/* Seletor Rápido de Perfil (Role Switcher para MVP e Demonstração) + Loja + Ações */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* SELETOR INTERATIVO DE PERFIL (RBAC) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuPerfilAberto(!menuPerfilAberto)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${user?.badgeColor || ''}`}
              title="Alternar nível de acesso / perfil do usuário"
            >
              {roleAtiva === 'manipulador' && <ChefHat size={14} />}
              {roleAtiva === 'nutricionista' && <Award size={14} />}
              {roleAtiva === 'gestor' && <Building2 size={14} />}
              <span className="max-w-[110px] sm:max-w-none truncate">{user?.roleLabel || ''}</span>
              <ChevronDown size={13} className={`transition-transform ${menuPerfilAberto ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown de Perfis */}
            {menuPerfilAberto && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-2 border-b border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                    Níveis de Abstração do MVP
                  </span>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Selecione um perfil para simular a visão operacional específica:
                  </p>
                </div>

                <div className="mt-1 space-y-1">
                  {/* Super Admin Master */}
                  <button
                    type="button"
                    onClick={() => trocarPerfil('super_admin')}
                    className={`w-full text-left p-2.5 rounded-xl text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      roleAtiva === 'super_admin' ? 'bg-rose-50 text-rose-950 font-bold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-rose-100 text-rose-700 shrink-0 mt-0.5">
                      <Crown size={16} />
                    </div>
                    <div>
                      <div className="font-extrabold text-slate-900">Super Admin (Dono SaaS)</div>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        Console de Gestão: Multi-Tenants, Planos, Faturas e Telemetria LGPD.
                      </p>
                    </div>
                  </button>

                  {/* Gestor */}
                  <button
                    type="button"
                    onClick={() => trocarPerfil('gestor')}
                    className={`w-full text-left p-2.5 rounded-xl text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      roleAtiva === 'gestor' ? 'bg-purple-50 text-purple-950 font-bold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-purple-100 text-purple-700 shrink-0 mt-0.5">
                      <Building2 size={16} />
                    </div>
                    <div>
                      <div className="font-extrabold text-slate-900">Gestor do Contrato / Dono</div>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        CMV, custos, perdas de estoque, ranking de filiais e documentos.
                      </p>
                    </div>
                  </button>

                  {/* Nutricionista */}
                  <button
                    type="button"
                    onClick={() => trocarPerfil('nutricionista')}
                    className={`w-full text-left p-2.5 rounded-xl text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      roleAtiva === 'nutricionista' ? 'bg-emerald-50 text-emerald-950 font-bold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
                      <Award size={16} />
                    </div>
                    <div>
                      <div className="font-extrabold text-slate-900">Nutricionista / RT</div>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        Dash de qualidade sanitária RDC 216, alergênicos, laudos e ASOs.
                      </p>
                    </div>
                  </button>

                  {/* Manipulador */}
                  <button
                    type="button"
                    onClick={() => trocarPerfil('manipulador')}
                    className={`w-full text-left p-2.5 rounded-xl text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                      roleAtiva === 'manipulador' ? 'bg-amber-50 text-amber-950 font-bold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700 shrink-0 mt-0.5">
                      <ChefHat size={16} />
                    </div>
                    <div>
                      <div className="font-extrabold text-slate-900">Manipulador de Cozinha</div>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        Aferições diárias e recebimento (sem dados financeiros ou CMV).
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Selo da Unidade Ativa */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-amber-950 bg-[#ffefd6]/50 border border-[#ffce85]/60 px-3 py-1.5 rounded-xl">
            <Store size={14} className="text-[#b86e00]" />
            <span className="font-bold truncate max-w-[130px] lg:max-w-none">{activeRestaurant?.name}</span>
          </div>

          {/* Notificações / Alertas */}
          <button 
            title="Alertas e não-conformidades da vigilância sanitária"
            className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
          </button>

          {/* Trocar de Conta / Tela 3D Inicial */}
          <button 
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            title="Sair para a Tela Inicial 3D"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>
    </>
  );
}
