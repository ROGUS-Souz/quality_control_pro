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
  AlertCircle,
} from 'lucide-react';
import KitchenCanvas3D from '../components/3d/KitchenCanvas3D';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../services/supabase';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erroLogin, setErroLogin] = useState('');
  const [infoReset, setInfoReset] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroLogin('');
    setInfoReset('');
    setCarregando(true);

    try {
      const res = await login(email, senha);
      setCarregando(false);

      if (res?.success) {
        toast.success('Sistema aberto com sucesso! Bem-vindo.');
        navigate(res.initialRoute || '/');
      } else {
        const msg = res?.error || 'E-mail ou senha incorretos. Verifique seus dados de acesso.';
        setErroLogin(msg);
        toast.error(msg);
      }
    } catch {
      setCarregando(false);
      const msg = 'Erro ao conectar com o servidor. Tente novamente em alguns instantes.';
      setErroLogin(msg);
      toast.error(msg);
    }
  };

  const handleEsqueciSenha = async (e) => {
    e.preventDefault();
    setErroLogin('');
    setInfoReset('');

    const emailLimpo = email.trim().toLowerCase();
    if (!emailLimpo) {
      setErroLogin('Digite seu e-mail acima para receber as instruções de redefinição de senha.');
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(emailLimpo, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) {
        setErroLogin('Não foi possível enviar o e-mail de redefinição. Contate o administrador da unidade.');
      } else {
        setInfoReset('Se o e-mail estiver cadastrado, enviamos um link de redefinição para sua caixa de entrada.');
      }
    } catch {
      setErroLogin('Falha ao solicitar redefinição de senha.');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#faf8f5] flex flex-col lg:flex-row relative overflow-hidden font-sans select-none text-slate-800">
      {/* Iluminação suave e calorosa de fundo */}
      <div className="absolute top-0 right-1/4 w-[650px] h-[650px] bg-gradient-to-br from-[#ffefd6]/60 via-[#ffdead]/25 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-[500px] h-[500px] bg-gradient-to-tr from-[#ffce85]/20 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* LADO ESQUERDO: CARD DE AUTENTICAÇÃO DE PRODUÇÃO */}
      <div className="w-full lg:w-[460px] xl:w-[490px] min-h-[100dvh] flex items-center justify-center p-6 sm:p-8 lg:p-10 bg-white/95 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-[#ffefd6] shadow-xl z-20 shrink-0">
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

          {erroLogin && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-semibold flex items-start gap-2.5 shadow-2xs"
            >
              <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-snug">{erroLogin}</div>
            </div>
          )}

          {infoReset && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold flex items-start gap-2.5 shadow-2xs"
            >
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
              <div className="leading-snug">{infoReset}</div>
            </div>
          )}

          {/* Formulário de Login de Produção */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Mail size={14} className="text-[#b86e00]" /> E-mail de Acesso
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@restaurante.com"
                required
                autoComplete="email"
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 outline-none focus:border-[#ff9d0a] focus:ring-2 focus:ring-[#ff9d0a]/20 shadow-2xs transition-all placeholder:text-slate-400"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="login-password" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Lock size={14} className="text-[#b86e00]" /> Senha
                </label>
                <button
                  type="button"
                  onClick={handleEsqueciSenha}
                  className="text-[11px] font-bold text-[#b86e00] hover:underline cursor-pointer"
                >
                  Esqueceu a senha?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={mostrarSenha ? 'text' : 'password'}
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
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={mostrarSenha ? 'Ocultar senha' : 'Ver senha'}
                >
                  {mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="w-full py-3.5 brand-gradient hover:opacity-95 active:scale-[0.98] text-white font-extrabold text-sm rounded-xl shadow-lg shadow-amber-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2"
            >
              {carregando ? (
                <span>Validando acesso...</span>
              ) : (
                <>
                  <span>Entrar na Plataforma</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Selo de Conformidade e Segurança */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} className="text-emerald-600" /> Criptografia & LGPD
            </span>
            <span className="flex items-center gap-1 font-medium text-slate-600">
              <CheckCircle2 size={13} className="text-[#b86e00]" /> RDC 216/04 & VISA-RIO
            </span>
          </div>
        </div>
      </div>

      {/* LADO DIREITO: CENÁRIO 3D INTERATIVO DA COZINHA INDUSTRIAL */}
      <div className="hidden lg:flex flex-1 min-h-[100dvh] relative flex-col justify-between p-6 lg:p-8 bg-gradient-to-br from-[#faf8f5] to-[#ffefd6]/30">
        <div className="flex items-center justify-between z-10 pointer-events-none">
          <div className="bg-white/90 backdrop-blur-md border border-[#ffce85] px-4 py-2 rounded-2xl shadow-sm flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-extrabold text-slate-800">Cozinha Industrial Digital</span>
            <span className="text-[11px] text-slate-500 font-medium border-l border-slate-200 pl-2">
              Inspeção em Tempo Real
            </span>
          </div>

          <div className="bg-white/90 backdrop-blur-md border border-slate-200 px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-600 shadow-xs">
            Arraste e clique nos pontos da cozinha para explorar
          </div>
        </div>

        <div className="flex-1 relative my-3">
          <KitchenCanvas3D />
        </div>

        <div className="grid grid-cols-3 gap-3 z-10 pointer-events-none">
          <div className="bg-white/85 backdrop-blur-md p-3 rounded-2xl border border-[#ffefd6] shadow-2xs">
            <span className="text-[10px] font-extrabold text-[#b86e00] uppercase tracking-wider block">
              Cadeia de Frio & Quente
            </span>
            <p className="text-xs font-bold text-slate-800 mt-0.5">Monitoramento Térmico Contínuo</p>
          </div>
          <div className="bg-white/85 backdrop-blur-md p-3 rounded-2xl border border-[#ffefd6] shadow-2xs">
            <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider block">
              Dossiê & Rastreabilidade
            </span>
            <p className="text-xs font-bold text-slate-800 mt-0.5">Laudos, ASOs, Óleo & Estoque FEFO</p>
          </div>
          <div className="bg-white/85 backdrop-blur-md p-3 rounded-2xl border border-[#ffefd6] shadow-2xs">
            <span className="text-[10px] font-extrabold text-purple-700 uppercase tracking-wider block">
              Gestão de Custos (CMV)
            </span>
            <p className="text-xs font-bold text-slate-800 mt-0.5">Fichas Técnicas & Controle de Perdas</p>
          </div>
        </div>
      </div>
    </div>
  );
}
