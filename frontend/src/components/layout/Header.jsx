import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, 
  Calendar, 
  Store, 
  Menu, 
  X, 
  ChefHat,
  Award,
  Building2,
  LogOut,
  Crown,
  User as UserIcon,
  ChevronDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Header({ onToggleSidebar, sidebarOpen }) {
  const { user, roleAtiva, activeRestaurant, logout } = useAuth();
  const { toast } = useToast();
  const [menuPerfilAberto, setMenuPerfilAberto] = useState(false);
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  const alertasOperacionais = [];

  const hoje = new Date().toLocaleDateString('pt-BR', { 
    weekday: 'long', 
    day: 'numeric', 
    month: 'long' 
  });

  // Fechar menus ao clicar fora
  useEffect(() => {
    function handleClickFora(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuPerfilAberto(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotificacoesAbertas(false);
      }
    }
    document.addEventListener('mousedown', handleClickFora);
    return () => document.removeEventListener('mousedown', handleClickFora);
  }, []);

  const handleLogout = async () => {
    setMenuPerfilAberto(false);
    await logout();
    toast.info('Sessão encerrada com segurança.');
    navigate('/login');
  };

  const iniciais = user?.name 
    ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() 
    : 'U';

  return (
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

      {/* Badges de Identificação do Usuário + Unidade + Ações de Sessão */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Selo da Unidade Ativa (para usuários operacionais) */}
        {activeRestaurant && roleAtiva !== 'super_admin' && (
          <div className="hidden sm:flex items-center gap-2 text-xs text-amber-950 bg-[#ffefd6]/60 border border-[#ffce85]/70 px-3 py-1.5 rounded-xl">
            <Store size={14} className="text-[#b86e00] shrink-0" />
            <span className="font-bold truncate max-w-[140px] lg:max-w-none">
              {activeRestaurant?.name || 'Unidade'}
            </span>
          </div>
        )}

        {/* Badge do Papel (RBAC) */}
        <div 
          className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold ${user?.badgeColor || 'bg-slate-100 text-slate-800 border-slate-200'}`}
        >
          {roleAtiva === 'super_admin' && <Crown size={14} className="text-rose-600" />}
          {roleAtiva === 'gestor' && <Building2 size={14} className="text-purple-600" />}
          {roleAtiva === 'nutricionista' && <Award size={14} className="text-emerald-600" />}
          {roleAtiva === 'manipulador' && <ChefHat size={14} className="text-amber-600" />}
          <span>{user?.roleLabel || 'Usuário'}</span>
        </div>

        {/* Notificações / Alertas */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotificacoesAbertas((prev) => !prev);
              setMenuPerfilAberto(false);
            }}
            title="Alertas e notificações do sistema"
            className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <Bell size={18} />
            {alertasOperacionais.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full" />
            )}
          </button>

          {notificacoesAbertas && (
            <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 text-xs max-w-[calc(100vw-1.5rem)]">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <span className="font-black text-slate-900">Alertas Sanitários</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {alertasOperacionais.length} pendente(s)
                </span>
              </div>

              {alertasOperacionais.length === 0 ? (
                <p className="text-slate-500 py-3 text-center">
                  Nenhuma notificação pendente no momento.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {alertasOperacionais.map((alerta) => (
                    <div key={alerta.id} className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                      {alerta.texto}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNotificacoesAbertas(false);
                    navigate('/documentos');
                  }}
                  className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                >
                  Ver Documentos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotificacoesAbertas(false);
                    navigate('/estoque/validade');
                  }}
                  className="flex-1 py-1.5 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-[11px] cursor-pointer"
                >
                  Validades (PVPS)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Menu do Usuário Autenticado */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuPerfilAberto(!menuPerfilAberto)}
            className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
            title="Opções do perfil"
          >
            <div className="w-8 h-8 rounded-lg bg-amber-950 text-[#ffb347] flex items-center justify-center font-bold text-xs shadow-xs">
              {iniciais}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-extrabold text-slate-900 leading-tight truncate max-w-[120px]">
                {user?.name || 'Usuário'}
              </p>
              <p className="text-[10px] text-slate-500 leading-tight truncate max-w-[120px]">
                {user?.email || ''}
              </p>
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform ${menuPerfilAberto ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown de Perfil & Logout */}
          {menuPerfilAberto && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-3 bg-slate-50 rounded-xl mb-1">
                <p className="text-xs font-extrabold text-slate-900 truncate">
                  {user?.name || 'Usuário Conectado'}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {user?.email}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                  {roleAtiva === 'super_admin' ? 'Super Admin' : user?.roleLabel || 'Operador'}
                </div>
              </div>

              {activeRestaurant && roleAtiva !== 'super_admin' && (
                <div className="px-3 py-2 text-xs text-slate-600 flex items-center gap-2 border-b border-slate-100 mb-1">
                  <Store size={14} className="text-[#b86e00] shrink-0" />
                  <span className="truncate font-medium">
                    {activeRestaurant.name || activeRestaurant.nome || 'Unidade Operacional'}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left p-2.5 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut size={16} />
                <span>Sair da Conta</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
