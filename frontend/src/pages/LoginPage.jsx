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
  Crown
} from 'lucide-react';
import KitchenCanvas3D from '../components/3d/KitchenCanvas3D';
import { useAuth, PERFIS_SISTEMA, RESTAURANTES_REDE } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { roleAtiva, alternarPerfil, activeRestaurant, alternarRestaurante, login } = useAuth();

  const [email, setEmail] = useState(
    roleAtiva === 'super_admin' ? 'rodrigoggusmao@gmail.com' : (PERFIS_SISTEMA[roleAtiva]?.email || 'mariana.nutri@qualidadealimentos.com.br')
  );
  const [senha, setSenha] = useState(roleAtiva === 'super_admin' ? 'Quality@Pro1217' : '••••••••••••');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrar, setLembrar] = useState(true);
  const [carregando, setCarregando] = useState(false);

  const perfilAtual = PERFIS_SISTEMA[roleAtiva] || PERFIS_SISTEMA.nutricionista;

  const handleSelecionarPerfil = (chavePerfil) => {
    alternarPerfil(chavePerfil);
    if (chavePerfil === 'super_admin') {
      setEmail('rodrigoggusmao@gmail.com');
      setSenha('Quality@Pro1217');
    } else {
      setEmail(PERFIS_SISTEMA[chavePerfil]?.email || '');
      setSenha('••••••••••••');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCarregando(true);

    try {
      const res = await login(email, senha);
      setCarregando(false);
      const isDono = res?.isSuperAdmin || roleAtiva === 'super_admin' || email.trim().toLowerCase() === 'rodrigoggusmao@gmail.com';
      if (isDono) {
        navigate('/super-admin');
      } else {
        navigate(perfilAtual.initialRoute || '/dashboard-qualidade');
      }
    } catch (err) {
      setCarregando(false);
      navigate(perfilAtual.initialRoute || '/dashboard-qualidade');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#faf8f5] flex flex-col lg:flex-row relative overflow-hidden font-sans select-none text-slate-800">
      
      {/* Elementos Suaves de Iluminação Quente da Marca no Fundo */}
      <div className="absolute top-0 right-1/4 w-[650px] h-[650px] bg-gradient-to-br from-[#ffefd6]/60 via-[#ffdead]/25 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-[500px] h-[500px] bg-gradient-to-tr from-[#ffce85]/20 via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* ========================================================================= */}
      {/* LADO ESQUERDO: CARD DE AUTENTICAÇÃO E SELEÇÃO DE PERFIL (PADRÃO EDITORIAL LEVE) */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-[460px] xl:w-[490px] min-h-screen flex items-center justify-center p-6 sm:p-8 lg:p-10 bg-white/95 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-[#ffefd6] shadow-xl z-20 shrink-0">
        <div className="w-full max-w-sm space-y-4 my-auto">
          {/* Header da Marca QualityControl Pro */}
          <div className="space-y-1.5">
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
            <p className="text-xs text-slate-500 leading-relaxed pt-0.5">
              Plataforma de gestão sanitária, conformidade RDC 216/04 e controle de qualidade em tempo real.
            </p>
          </div>

          {/* Alternador Rápido de Perfil (MVP Demo Switcher) */}
          <div className="p-3.5 bg-[#fffdfa] rounded-2xl border border-[#ffefd6] shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#ff9d0a]" />
                Selecione o Perfil de Demonstração:
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'nutricionista', label: 'Nutri (RT)', icon: Award, cor: 'text-emerald-700' },
                { id: 'gestor', label: 'Gestor', icon: TrendingUp, cor: 'text-purple-700' },
                { id: 'manipulador', label: 'Cozinha', icon: ChefHat, cor: 'text-[#b86e00]' },
                { id: 'super_admin', label: 'Dono SaaS', icon: Crown, cor: 'text-rose-700' },
              ].map(item => {
                const Icone = item.icon;
                const ativo = roleAtiva === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelecionarPerfil(item.id)}
                    className={`py-2 px-1 rounded-xl text-[11px] font-black transition-all flex flex-col items-center justify-center gap-1 cursor-pointer border ${
                      ativo 
                        ? item.id === 'super_admin'
                          ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white border-rose-500 shadow-md shadow-rose-500/20 scale-102'
                          : 'bg-gradient-to-r from-[#ff9d0a] to-[#b86e00] text-white border-amber-400 shadow-md shadow-amber-500/20 scale-102' 
                        : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:bg-[#fff9f0] hover:text-amber-950'
                    }`}
                  >
                    <Icone size={14} className={ativo ? 'text-white' : item.cor} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-600 leading-tight pt-0.5 font-medium">
              {perfilAtual.descricao}
            </p>
          </div>

          {/* Formulário de Login */}
          <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
            {/* Seletor de Unidade ou Console Master */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                {roleAtiva === 'super_admin' ? (
                  <Crown size={13} className="text-rose-600" />
                ) : (
                  <Building2 size={13} className="text-[#b86e00]" />
                )} 
                {roleAtiva === 'super_admin' ? 'Escopo Administrativo' : 'Unidade Operacional'}
              </label>

              {roleAtiva === 'super_admin' ? (
                <div className="p-2.5 bg-rose-50/80 border border-rose-200/90 rounded-xl flex items-center justify-between text-xs text-rose-950 font-bold shadow-2xs">
                  <span className="flex items-center gap-1.5 truncate">
                    <Crown size={14} className="text-rose-600 shrink-0" /> Console Master Multi-Tenant
                  </span>
                  <span className="text-[10px] bg-rose-200/80 text-rose-800 px-2 py-0.5 rounded-md font-mono shrink-0">
                    Isolamento LGPD
                  </span>
                </div>
              ) : (
                <select
                  value={activeRestaurant?.id}
                  onChange={(e) => alternarRestaurante(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#ff9d0a] focus:ring-2 focus:ring-[#ff9d0a]/20 shadow-2xs transition-all cursor-pointer"
                >
                  {RESTAURANTES_REDE.map(r => (
                    <option key={r.id} value={r.id} className="text-slate-900">
                      {r.name} ({r.cidade})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Email / Usuário */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Mail size={13} className="text-[#b86e00]" /> E-mail Profissional
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu.email@restaurante.com"
                  required
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-[#ff9d0a] focus:ring-2 focus:ring-[#ff9d0a]/20 shadow-2xs transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Senha */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <Lock size={13} className="text-[#b86e00]" /> Senha de Acesso
                </label>
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); alert("Instruções de redefinição enviadas para o e-mail cadastrado."); }}
                  className="text-[10px] font-bold text-[#b86e00] hover:underline"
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
                  className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-[#ff9d0a] focus:ring-2 focus:ring-[#ff9d0a]/20 shadow-2xs transition-all placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={mostrarSenha ? "Ocultar senha" : "Ver senha"}
                >
                  {mostrarSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Lembrar */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 text-[11px] font-medium">
                <input
                  type="checkbox"
                  checked={lembrar}
                  onChange={(e) => setLembrar(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-0 cursor-pointer"
                />
                <span>Permanecer conectado nesta estação</span>
              </label>
            </div>

            {/* Botão de Entrar */}
            <button
              type="submit"
              disabled={carregando}
              className={`w-full py-3.5 ${
                roleAtiva === 'super_admin'
                  ? 'bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 shadow-rose-600/25'
                  : 'brand-gradient shadow-amber-600/25'
              } hover:opacity-95 active:scale-[0.98] text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-1`}
            >
              {carregando ? (
                <span>Autenticando sessão segura...</span>
              ) : roleAtiva === 'super_admin' ? (
                <>
                  <Crown size={17} />
                  <span>Acessar Console Master (Super Admin)</span>
                  <ArrowRight size={16} />
                </>
              ) : (
                <>
                  <span>Acessar como {perfilAtual.roleLabel.split(' ')[0]}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Selos Sanitários Oficiais no Rodapé */}
          <div className="pt-3 border-t border-[#ffefd6] flex items-center justify-between text-[10px] text-slate-500 font-semibold">
            <span className="flex items-center gap-1 text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
              <ShieldCheck size={13} className="text-emerald-600" /> RDC 216/04 ANVISA
            </span>
            <span className="flex items-center gap-1 text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/60">
              <CheckCircle2 size={13} className="text-blue-600" /> Criptografia SSL
            </span>
            <span className="font-mono text-slate-400">v2.5 Pro</span>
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
              Clique nos pinos para auditar as estações sanitárias
            </span>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              RDC 216/04 & IVISA-Rio
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
