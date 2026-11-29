import React, { useState, useEffect } from 'react';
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
  Lock,
  Menu,
  X,
  Sun,
  Moon,
  AlertTriangle,
  Mail,
  Copy,
  Download,
  Check,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { adminService } from '../../../services/adminService';

export default function AdminLayout() {
  const { user, roleAtiva, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('qc_admin_theme') || 'light');
  const [faturasVencidas, setFaturasVencidas] = useState([]);
  const [popupVencidoAberto, setPopupVencidoAberto] = useState(false);
  const [emailModalFatura, setEmailModalFatura] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const navigate = useNavigate();

  const isDark = themeMode === 'dark';

  useEffect(() => {
    localStorage.setItem('qc_admin_theme', themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (roleAtiva !== 'super_admin') return;
    let active = true;
    async function verificarCobrancaAutomatica() {
      try {
        await adminService.gerarFaturasMensaisAutomaticas();
        const vencidas = await adminService.getOverdueInvoices();
        if (active && vencidas.length > 0) {
          setFaturasVencidas(vencidas);
          setPopupVencidoAberto(true);
        }
      } catch (e) {
        console.warn('Verificação automática de faturas:', e.message);
      }
    }
    verificarCobrancaAutomatica();
    return () => {
      active = false;
    };
  }, [roleAtiva]);

  // Guarda de Segurança: Se não for Super Admin, bloqueia acesso e redireciona
  if (roleAtiva !== 'super_admin') {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = user?.name || 'Super Admin';
  const displayEmail = user?.email || '';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const menuItems = [
    { to: '/super-admin', label: 'Visão Geral (Executivo)', icon: LayoutDashboard, end: true },
    { to: '/super-admin/tenants', label: 'Empresas & CNPJs (Tenants)', icon: Building2 },
    { to: '/super-admin/planos', label: 'Planos & Módulos', icon: Layers },
    { to: '/super-admin/faturas', label: 'Faturas & Cobrança', icon: Receipt },
    { to: '/super-admin/telemetria', label: 'Telemetria & Previsão', icon: Activity },
    { to: '/super-admin/audit', label: 'Trilha de Auditoria', icon: ShieldAlert },
  ];

  const emailPreview = emailModalFatura ? adminService.buildOverdueEmailTemplate(emailModalFatura) : null;

  const handleCopyEmailHtml = () => {
    if (!emailPreview) return;
    navigator.clipboard.writeText(emailPreview.html);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleDownloadEmailHtml = () => {
    if (!emailPreview || !emailModalFatura) return;
    const blob = new Blob([emailPreview.html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cobranca_${emailModalFatura.numero_fatura || 'fatura'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderNav = (onItemClick) => (
    <nav className="space-y-1 pt-1">
      {menuItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isActive
                  ? isDark
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm'
                    : 'bg-[#ffefd6] text-[#b86e00] border border-[#ffce85] shadow-2xs'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
              }`
            }
          >
            <Icon size={16} />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div
      className={`${
        isDark ? 'bg-slate-950 text-slate-100' : 'admin-light bg-[#faf8f5] text-slate-900'
      } min-h-[100dvh] flex flex-col font-sans antialiased`}
    >
      {/* BARRA SUPERIOR EXECUTIVA */}
      <header
        className={`h-16 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md border-b ${
          isDark ? 'bg-slate-900/90 border-slate-800/80' : 'bg-white/95 border-slate-200/80'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Fechar menu administrativo' : 'Abrir menu administrativo'}
            className={`md:hidden p-2 rounded-xl border cursor-pointer ${
              isDark ? 'bg-slate-800 text-slate-200 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className="w-10 h-10 rounded-xl brand-gradient flex items-center justify-center text-white shadow-md shrink-0">
            <Crown size={20} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`font-black text-base tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                QualityControl <span className="text-[#ff9d0a]">Pro</span>
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border ${
                  isDark
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-[#ffefd6] text-[#b86e00] border-[#ffce85]'
                }`}
              >
                Super Admin Master
              </span>
            </div>
            <p className={`text-[11px] font-medium hidden sm:block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Console de Gestão Multi-Tenant • {displayName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {faturasVencidas.length > 0 && (
            <button
              type="button"
              onClick={() => setPopupVencidoAberto(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition-all cursor-pointer shadow-xs"
            >
              <AlertTriangle size={14} />
              <span>{faturasVencidas.length} Vencida(s)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
            title={isDark ? 'Alternar para Modo Claro (Identidade da Marca)' : 'Alternar para Modo Escuro'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isDark
                ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
                : 'bg-[#faf8f5] text-slate-700 border-slate-200 hover:bg-[#ffefd6]'
            }`}
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
            <span className="hidden sm:inline">{isDark ? 'Modo Claro' : 'Modo Escuro'}</span>
          </button>

          <div
            className={`hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border ${
              isDark ? 'bg-slate-800/60 border-slate-700/60 text-slate-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <Lock size={13} className={isDark ? 'text-emerald-400' : 'text-emerald-700'} />
            <span className="text-[11px] font-semibold">Isolamento LGPD Ativo</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isDark
                ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
            }`}
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* DRAWER MOBILE */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden border-b p-4 space-y-4 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          {renderNav(() => setMobileMenuOpen(false))}
        </div>
      )}

      {/* CORPO PRINCIPAL */}
      <div className="flex-1 flex overflow-hidden">
        <aside
          className={`w-64 border-r p-4 hidden md:flex flex-col justify-between shrink-0 ${
            isDark ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200/80'
          }`}
        >
          <div className="space-y-6">
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Administração Global
              </span>
              {renderNav(undefined)}
            </div>

            <div
              className={`p-3.5 rounded-2xl border text-[11px] space-y-2 ${
                isDark ? 'bg-slate-950/80 border-slate-800 text-slate-400' : 'bg-[#faf8f5] border-[#ffefd6] text-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[#b86e00] font-bold">
                <ShieldCheck size={14} />
                <span>LGPD & RDC 216/04</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Este console opera exclusivamente com métricas agregadas e faturamento, sem expor registros operacionais sigilosos das cozinhas.
              </p>
            </div>
          </div>

          <div
            className={`pt-4 border-t flex items-center gap-3 px-1 ${
              isDark ? 'border-slate-800/80' : 'border-slate-200'
            }`}
          >
            <div className="w-8 h-8 rounded-full brand-gradient text-white flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <div className="truncate">
              <p className={`text-xs font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{displayName}</p>
              <p className={`text-[10px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{displayEmail}</p>
            </div>
          </div>
        </aside>

        <main className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 ${isDark ? 'bg-slate-950' : 'bg-[#faf8f5]'}`}>
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet context={{ isDark, setEmailModalFatura }} />
          </div>
        </main>
      </div>

      {/* POP-UP DE BOLETO/FATURA VENCIDA */}
      {popupVencidoAberto && faturasVencidas.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-rose-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5 text-rose-700">
                <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-black">Alerta de Faturas Vencidas</h3>
                  <p className="text-[11px] text-slate-500">
                    {faturasVencidas.length} cobrança(s) vencida(s) exigem comunicação ao cliente
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopupVencidoAberto(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {faturasVencidas.map((fat) => (
                <div key={fat.id} className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      {fat.tenant?.nome_fantasia || fat.tenant?.razao_social || 'Cliente'}
                    </div>
                    <div className="text-[11px] text-rose-700 font-semibold">
                      {fat.numero_fatura} • Venc: {new Date(`${fat.data_vencimento}T12:00:00`).toLocaleDateString('pt-BR')} • R$ {Number(fat.valor_liquido || 0).toFixed(2)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPopupVencidoAberto(false);
                      setEmailModalFatura(fat);
                    }}
                    className="px-3 py-1.5 rounded-lg brand-gradient text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Mail size={13} />
                    <span>E-mail</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPopupVencidoAberto(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  setPopupVencidoAberto(false);
                  navigate('/super-admin/faturas');
                }}
                className="px-4 py-2 rounded-xl brand-gradient text-white text-xs font-bold cursor-pointer"
              >
                Ir para Faturas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE COMUNICAÇÃO VIA E-MAIL COM IDENTIDADE DA MARCA */}
      {emailModalFatura && emailPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Mail size={18} className="text-[#b86e00]" />
                <div>
                  <h3 className="text-sm font-black">Comunicação Oficial de Cobrança</h3>
                  <p className="text-[11px] text-slate-500">Para: {emailModalFatura.tenant?.contato_email || 'E-mail não cadastrado'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalFatura(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-xs bg-[#faf8f5] p-2.5 rounded-xl border border-[#ffefd6]">
              <strong>Assunto:</strong> {emailPreview.subject}
            </div>

            <iframe
              title="Pré-visualização de e-mail da marca"
              srcDoc={emailPreview.html}
              className="w-full h-80 rounded-xl border border-slate-200 bg-[#faf8f5]"
            />

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleCopyEmailHtml}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {copiado ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copiado ? 'HTML Copiado!' : 'Copiar HTML'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadEmailHtml}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={14} />
                <span>Baixar .html</span>
              </button>
              <a
                href={`mailto:${encodeURIComponent(emailModalFatura.tenant?.contato_email || '')}?subject=${encodeURIComponent(emailPreview.subject)}&body=${encodeURIComponent(emailPreview.text)}`}
                className="px-4 py-2 rounded-xl brand-gradient text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Mail size={14} />
                <span>Abrir no Cliente de E-mail</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
