import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ClipboardCheck, 
  ShieldCheck, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle
} from 'lucide-react';
import KitchenCanvas3D from '../components/3d/KitchenCanvas3D';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrar, setLembrar] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [erroLogin, setErroLogin] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroLogin('');
    setCarregando(true);

    try {
      const res = await login(email, senha);
      setCarregando(false);

      if (res?.success) {
        if (res.isSuperAdmin || email.trim().toLowerCase() === 'rodrigoggusmao@gmail.com') {
          navigate('/super-admin');
        } else {
          navigate(res.initialRoute || '/dashboard-qualidade');
        }
      } else {
        setErroLogin(res?.error || 'E-mail ou senha incorretos. Verifique seus dados de acesso.');
      }
    } catch (_err) {
      setCarregando(false);
      setErroLogin('Erro ao conectar com o servidor. Tente novamente em alguns instantes.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#faf8f5] flex flex-col lg:flex-row relative overflow-hidden font-sans select-none text-slate-800">
      
      {/* Iluminação suave e calorosa de fundo */}
      <div className="absolute top-0 right-1/4 w-[650px] h-[650px] bg-gradient-to-br from-[#ffefd6]/60 via-[#ffdead]/25 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-[500px] h-[500px] bg-gradient-to-tr from-[#ffce85]/20 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* ========================================================================= */}
      {/* LADO ESQUERDO: CARD DE AUTENTICAÇÃO LIMPO E PROFISSIONAL (PRODUÇÃO REAL) */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-[460px] xl:w-[490px] min-h-screen flex items-center justify-center p-6 sm:p-8 lg:p-10 bg-white/95 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-[#ffefd6] shadow-xl z-20 shrink-0">
        <div className="w-full max-w-sm space-y-6 my-auto">
          
          {/* Header da Marca QualityControl Pro */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl brand-gradient flex items-center justify-center text-white shadow-md shadow-amber-500/25">
                <ClipboardCheck size={26} strokeWidth={2.4} />
              </div>
              <div>
                <h1 className="font-extrabold text-xl tracking-tight text-slate-900 leading-tight">
                  QualityControl <span className="text-[#b86e00]">Pro</span>
                </h1>
                <p className="text-[11px] text-[#b86e00] font-bold uppercase tracking-wider">
                  Food Safety & Quality Management
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed pt-1">
              Plataforma de controle de qualidade, segurança dos alimentos e conformidade sanitária (ANVISA RDC 216/04).
            </p>
          </div>

          {/* Mensagem de Erro de Autenticação */}
          {erroLogin && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-semibold flex items-start gap-2.5 shadow-2xs animate-in fade-in duration-200">
              <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-snug">{erroLogin}</div>
            </div>
          )}

          {/* Formulário de Login de Produção */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* E-mail Profissional */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Mail size={14} className="text-[#b86e00]" /> E-mail de Acesso
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@restaurante.com"
                required
                autoComplete="email"
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-[#ff9d0a] focus:ring-2 focus:ring-[#ff9d0a]/20 shadow-2xs transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Senha */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Lock size={14} className="text-[#b86e00]" /> Senha
                </label>
                <a 
                  href="#" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    alert("Para redefinir sua senha, solicite ao Administrador do seu restaurante ou contate o suporte técnico."); 
                  }}
                  className="text-[11px] font-bold text-[#b86e00] hover:underline"
                >
                  Esqueceu a senha?
                </a>
              </div>
              <div className="relative">
                <input
                  type={mostrarSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Sua senha de acesso"
                  required
                  autoComplete="current-password"
                  className="w-full pl-3.5 pr-10 py-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-[#ff9d0a] focus:ring-2 focus:ring-[#ff9d0a]/20 shadow-2xs transition-all placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={mostrarSenha ? "Ocultar senha" : "Ver senha"}
                >
                  {mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Manter Conectado */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 text-[11px] font-medium">
                <input
                  type="checkbox"
                  checked={lembrar}
                  onChange={(e) => setLembrar(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-0 cursor-pointer"
                />
                <span>Lembrar minhas credenciais</span>
              </label>
            </div>

            {/* Botão de Entrar */}
            <button
              type="submit"
              disabled={carregando}
              className="w-full py-3.5 brand-gradient hover:opacity-95 active:scale-[0.98] text-white font-extrabold text-sm rounded-xl shadow-lg shadow-amber-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2"
            >
              {carregando ? (
                <span>Validando acesso...</span>
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Rodapé com Informações Oficiais e Selos */}
          <div className="pt-4 border-t border-[#ffefd6] space-y-3">
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
              <span className="flex items-center gap-1 text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                <ShieldCheck size={13} className="text-emerald-600" /> ANVISA RDC 216/04
              </span>
              <span className="flex items-center gap-1 text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/60">
                <CheckCircle2 size={13} className="text-blue-600" /> SSL 256-bit
              </span>
              <span className="font-mono text-slate-400">v2.5 Pro</span>
            </div>

            <p className="text-[11px] text-slate-600 text-center leading-tight">
              Acesso restrito a manipuladores, responsáveis técnicos e gestores autorizados.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CENTRO-DIREITO: CENA 3D DA COZINHA PROFISSIONAL (THREE.JS) EM CARD ELEVADO */}
      {/* ========================================================================= */}
      <div className="flex-1 relative flex items-center justify-center p-4 sm:p-6 lg:p-10 overflow-hidden bg-gradient-to-br from-[#faf8f5] via-[#fdfbf7] to-[#f6f1e8]">
        
        {/* Card Elevado com a Cozinha Industrial 3D Interativa */}
        <div className="w-full max-w-4xl relative z-10 flex flex-col items-center bg-white p-3 sm:p-4 rounded-3xl border border-[#ffefd6] shadow-xl shadow-amber-950/5">
          <KitchenCanvas3D className="w-full rounded-2xl overflow-hidden shadow-inner border border-slate-200/80" />

          {/* Dica visual interativa sob a cozinha */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-[11px] text-slate-500 pt-3.5 pb-1">
            <span className="flex items-center gap-1.5 font-bold text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Mova o cursor para navegar em 3D
            </span>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <span className="font-medium text-slate-600">
              Auditoria de estações sanitárias
            </span>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              Padrão RDC 216/04
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
