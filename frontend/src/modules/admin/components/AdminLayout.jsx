import React from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import { 
  Crown, 
  LayoutDashboard, 
  Building2, 
  Layers, 
  Receipt, 
  Activity, 
  ShieldAlert, 
  LogOut, 
  ShieldCheck, 
  ExternalLink,
  Lock
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export default function AdminLayout() {
  const { roleAtiva, logout } = useAuth();
  const navigate = useNavigate();

  // Guarda de Segurança: Se não for Super Admin, bloqueia acesso e redireciona
  if (roleAtiva !== 'super_admin') {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const menuItems = [
    {
      to: '/super-admin',
      label: 'Visão Geral (Executivo)',
      icon: LayoutDashboard,
      end: true
    },
    {
      to: '/super-admin/tenants',
      label: 'Empresas & CNPJs (Tenants)',
      icon: Building2
    },
    {
      to: '/super-admin/planos',
      label: 'Planos & Módulos',
      icon: Layers
    },
    {
      to: '/super-admin/faturas',
      label: 'Faturas & Cobrança',
      icon: Receipt
    },
    {
      to: '/super-admin/telemetria',
      label: 'Telemetria & Tráfego (LGPD)',
      icon: Activity
    },
    {
      to: '/super-admin/audit',
      label: 'Trilha de Auditoria',
      icon: ShieldAlert
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* ========================================================================= */}
      {/* TOPO: BARRA SUPERIOR EXECUTIVA */}
      {/* ========================================================================= */}
      <header className="h-16 bg-slate-900/90 border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-rose-900/40">
            <Crown size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-base tracking-tight text-white">
                QualityControl <span className="text-amber-400">Pro</span>
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-md">
                Super Admin Master
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Console de Gestão de Plataforma Multi-Tenant • Rodrigo Gusmão
            </p>
          </div>
        </div>

        {/* Status LGPD & Ações Rápidas */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-800/60 border border-slate-700/60 rounded-xl text-xs text-slate-300">
            <Lock size={13} className="text-emerald-400" />
            <span className="text-[11px] font-semibold">Isolamento Operacional Ativo (Zero Content Inspection)</span>
          </div>

          <button
            onClick={() => navigate('/dashboard-qualidade')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
            title="Abrir ambiente de restaurante para teste"
          >
            <span>Ver App Restaurante</span>
            <ExternalLink size={13} />
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Desconectar</span>
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* CORPO PRINCIPAL COM SIDEBAR E ÁREA DE CONTEÚDO */}
      {/* ========================================================================= */}
      <div className="flex-1 flex overflow-hidden">
        {/* SIDEBAR NAVEGAÇÃO MASTER */}
        <aside className="w-64 bg-slate-900/60 border-r border-slate-800/80 p-4 flex flex-col justify-between shrink-0 hidden md:flex">
          <div className="space-y-6">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3">
                Administração Global
              </span>
              <nav className="space-y-1 pt-1">
                {menuItems.map(item => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 shadow-sm shadow-rose-950/50'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                        }`
                      }
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Aviso de Isolamento Sanitário / LGPD */}
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-[11px] space-y-2">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <ShieldCheck size={14} />
                <span>LGPD & RDC 216/04</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Este console opera exclusivamente com métricas agregadas. O Super Admin não acessa fotografias operacionais ou registros sigilosos de manipulação dos restaurantes.
              </p>
            </div>
          </div>

          {/* Rodapé Usuário */}
          <div className="pt-4 border-t border-slate-800/80 flex items-center gap-3 px-1">
            <div className="w-8 h-8 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-300 flex items-center justify-center font-bold text-xs">
              RG
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-slate-200 truncate">Rodrigo Gusmão</p>
              <p className="text-[10px] text-slate-400 truncate">rodrigoggusmao@gmail.com</p>
            </div>
          </div>
        </aside>

        {/* ÁREA DE CONTEÚDO SCROLLÁVEL */}
        <main className="flex-1 overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
