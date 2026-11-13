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
      {/* LADO ESQUERDO: CARD DE AUTENTICAÇÃO E SELEÇÃO DE PERFIL */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-[440px] xl:w-[470px] min-h-screen flex items-center justify-center p-5 sm:p-7 lg:p-8 bg-slate-950 lg:bg-slate-900/95 border-b lg:border-b-0 lg:border-r border-slate-800/80 backdrop-blur-xl z-20 shrink-0 shadow-2xl">
        <div className="w-full max-w-sm space-y-4 my-auto">
          {/* Header da Marca */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl brand-gradient flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                <ClipboardCheck size={24} strokeWidth={2.4} />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tight text-white leading-tight">
                  QualityControl <span className="text-amber-400">Pro</span>
                </h1>
                <p className="text-[11px] text-amber-400/90 font-bold uppercase tracking-wider">
                  Food Safety & Quality Management
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              Plataforma de gestão sanitária, boas práticas e auditoria em tempo real.
            </p>
          </div>

          {/* Alternador Rápido de Perfil (MVP Switcher) */}
          <div className="p-3 bg-slate-950/80 rounded-2xl border border-white/10 space-y-2">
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
                    className={`py-2 px-1 rounded-xl text-xs font-black transition-all flex flex-col items-center justify-center gap-1 cursor-pointer border ${
                      ativo 
                        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md scale-102' 
                        : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icone size={14} className={ativo ? 'text-slate-950' : item.cor} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[10px] text-slate-400 leading-tight pt-0.5">
              {perfilAtual.descricao}
            </p>
          </div>

          {/* Formulário de Login */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Seletor de Unidade */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                <Building2 size={13} className="text-amber-400" /> Unidade Operacional
              </label>
              <select
                value={activeRestaurant?.id}
                onChange={(e) => alternarRestaurante(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-white/15 rounded-xl text-xs font-bold text-white outline-none focus:border-amber-400 transition-colors"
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
                  className="w-full pl-3 pr-3 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-xs font-medium text-white outline-none focus:border-amber-400 transition-colors placeholder:text-slate-500"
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
                  className="w-full pl-3 pr-10 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-xs font-medium text-white outline-none focus:border-amber-400 transition-colors placeholder:text-slate-500"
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
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-98 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-1"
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
          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck size={12} className="text-emerald-400" /> RDC 216/04 ANVISA
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-blue-400" /> Criptografia SSL
            </span>
            <span>v2.5 Pro</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CENTRO-DIREITO: CENA 3D DA COZINHA PROFISSIONAL (THREE.JS) */}
      {/* ========================================================================= */}
      <div className="flex-1 relative flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden bg-slate-950">
        
        {/* Glow de Iluminação Quente de Fundo */}
        <div className="absolute w-[500px] h-[500px] rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

        {/* Container Centralizado com a Cozinha 3D em Movimento */}
        <div className="w-full max-w-4xl relative z-10 flex flex-col items-center">
          <KitchenCanvas3D className="w-full shadow-2xl ring-1 ring-white/10" />

          {/* Dica visual interativa sob a imagem */}
          <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Mova o cursor para navegar em 3D
            </span>
            <span>•</span>
            <span>Clique nos pinos para auditar as estações</span>
          </div>
        </div>

      </div>

    </div>
  );
}
