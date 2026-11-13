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
  Building2, 
  CheckCircle2, 
  Sparkles, 
  Award,
  ChefHat,
  TrendingUp,
  Scale
} from 'lucide-react';
import KitchenCanvas3D from '../components/3d/KitchenCanvas3D';
import { useAuth, PERFIS_SISTEMA, RESTAURANTES_REDE } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { roleAtiva, alternarPerfil, activeRestaurant, alternarRestaurante, login } = useAuth();

  const [email, setEmail] = useState(PERFIS_SISTEMA[roleAtiva]?.email || 'mariana.nutri@qualidadealimentos.com.br');
  const [senha, setSenha] = useState('••••••••••••');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrar, setLembrar] = useState(true);
  const [carregando, setCarregando] = useState(false);

  const perfilAtual = PERFIS_SISTEMA[roleAtiva] || PERFIS_SISTEMA.nutricionista;

  const handleSelecionarPerfil = (chavePerfil) => {
    alternarPerfil(chavePerfil);
    setEmail(PERFIS_SISTEMA[chavePerfil]?.email || '');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setCarregando(true);

    setTimeout(() => {
      login(perfilAtual, 'token-demo-jwt-2026');
      setCarregando(false);
      navigate(perfilAtual.initialRoute || '/dashboard-qualidade');
    }, 450);
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex flex-col lg:flex-row relative overflow-hidden font-sans select-none">
      {/* ========================================================================= */}
      {/* LADO DIREITO / BACKGROUND: CENA 3D DA COZINHA PROFISSIONAL (THREE.JS) */}
      {/* ========================================================================= */}
      <div className="absolute inset-0 lg:static lg:w-7/12 xl:w-2/3 h-full z-0 order-2">
        <KitchenCanvas3D />

        {/* Gradiente de Fusão para que o texto e card tenham legibilidade absoluta */}
        <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-slate-950 via-slate-950/70 to-transparent pointer-events-none" />

        {/* Badges Flutuantes sobre a Cena 3D */}
        <div className="hidden lg:flex flex-col gap-3 absolute top-8 right-8 z-10 pointer-events-none animate-fadeIn">
          <div className="bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 text-white shadow-xl flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">Cozinha Monitorada</span>
              <strong className="text-xs text-emerald-300 font-extrabold">Câmara Fria: 1.4°C • Conforme</strong>
            </div>
          </div>

          <div className="bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 text-white shadow-xl flex items-center gap-2.5">
            <ShieldCheck size={16} className="text-amber-400" />
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">Vigilância Sanitária</span>
              <strong className="text-xs text-amber-300 font-extrabold">RDC 216/04 & VISA-RIO</strong>
            </div>
          </div>
        </div>

        {/* Rodapé Flutuante na Cena 3D */}
        <div className="hidden lg:flex items-center justify-between absolute bottom-6 right-8 left-auto z-10 text-[11px] text-slate-400/80 pointer-events-none">
          <span>Ambiente 3D Renderizado em Tempo Real com Three.js (60 FPS)</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LADO ESQUERDO: CARD DE AUTENTICAÇÃO E SELEÇÃO DE PERFIL */}
      {/* ========================================================================= */}
      <div className="relative z-10 w-full lg:w-5/12 xl:w-1/3 min-h-screen flex items-center justify-center p-4 sm:p-8 lg:p-10 order-1 bg-slate-950/80 lg:bg-slate-950 backdrop-blur-md lg:backdrop-blur-none border-r border-white/10">
        <div className="w-full max-w-md space-y-5 my-auto">
          {/* Header da Marca */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl brand-gradient flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                <ClipboardCheck size={26} strokeWidth={2.4} />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tight text-white leading-tight">
                  QualityControl <span className="text-amber-400">Pro</span>
                </h1>
                <p className="text-xs text-amber-400/90 font-bold">
                  Food Safety & Quality Management
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 pt-1">
              Plataforma para Nutricionistas RT, Gestores de Restaurante e Chefes de Cozinha.
            </p>
          </div>

          {/* Alternador Rápido de Perfil (MVP Switcher) */}
          <div className="p-3 bg-slate-900/90 rounded-2xl border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={12} className="text-amber-400" />
                Selecione o Perfil de Demonstração:
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'nutricionista', label: 'Nutri (RT)', icon: Award, cor: 'text-emerald-400' },
                { id: 'gestor', label: 'Gestor', icon: TrendingUp, cor: 'text-purple-400' },
                { id: 'manipulador', label: 'Cozinha', icon: ChefHat, cor: 'text-amber-400' },
              ].map(item => {
                const Icone = item.icon;
                const ativo = roleAtiva === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelecionarPerfil(item.id)}
                    className={`py-2 px-1.5 rounded-xl text-xs font-black transition-all flex flex-col items-center justify-center gap-1 cursor-pointer border ${
                      ativo 
                        ? 'bg-white text-slate-950 border-white shadow-md' 
                        : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icone size={14} className={ativo ? 'text-slate-950' : item.cor} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[10px] text-slate-400 leading-tight pt-1">
              {perfilAtual.descricao}
            </p>
          </div>

          {/* Formulário de Login */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Seletor de Unidade */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                <Building2 size={13} className="text-amber-400" /> Unidade Operacional
              </label>
              <select
                value={activeRestaurant?.id}
                onChange={(e) => alternarRestaurante(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-xl text-xs font-bold text-white outline-none focus:border-amber-400 transition-colors"
              >
                {RESTAURANTES_REDE.map(r => (
                  <option key={r.id} value={r.id} className="bg-slate-900 text-white">
                    {r.name} ({r.cidade})
                  </option>
                ))}
              </select>
            </div>

            {/* Email / Usuário */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                <Mail size={13} className="text-amber-400" /> E-mail Profissional
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu.email@restaurante.com"
                  required
                  className="w-full pl-3 pr-3 py-2.5 bg-slate-900 border border-white/15 rounded-xl text-xs font-medium text-white outline-none focus:border-amber-400 transition-colors placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Senha */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                  <Lock size={13} className="text-amber-400" /> Senha de Acesso
                </label>
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); alert("Instruções de redefinição enviadas para o e-mail cadastrado."); }}
                  className="text-[10px] font-semibold text-amber-400 hover:underline"
                >
                  Esqueceu a senha?
                </a>
              </div>
              <div className="relative">
                <input
                  type={mostrarSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                  className="w-full pl-3 pr-10 py-2.5 bg-slate-900 border border-white/15 rounded-xl text-xs font-medium text-white outline-none focus:border-amber-400 transition-colors placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {mostrarSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Lembrar e termos */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 text-[11px]">
                <input
                  type="checkbox"
                  checked={lembrar}
                  onChange={(e) => setLembrar(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                />
                <span>Permanecer conectado</span>
              </label>
            </div>

            {/* Botão de Entrar */}
            <button
              type="submit"
              disabled={carregando}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-98 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2"
            >
              {carregando ? (
                <span>Autenticando sessão sanitária...</span>
              ) : (
                <>
                  <span>Acessar {perfilAtual.roleLabel.split(' ')[0]}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Selos Sanitários Oficiais no Rodapé */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck size={12} className="text-emerald-400" /> RDC 216/04 ANVISA
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-blue-400" /> Criptografia SSL
            </span>
            <span>v2.4 Pro</span>
          </div>
        </div>
      </div>
    </div>
  );
}