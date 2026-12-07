import React, { useState } from 'react';
import { Lock, CheckCircle2, AlertTriangle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ForcePasswordChangeModal() {
  const { user, completeForcedPasswordChange, logout } = useAuth();
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  if (!user?.mustChangePassword) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    if (novaSenha.length < 8) {
      setErro('A nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro('As senhas digitadas não conferem.');
      return;
    }

    setSalvando(true);
    try {
      await completeForcedPasswordChange(novaSenha);
      setNovaSenha('');
      setConfirmarSenha('');
    } catch (err) {
      setErro(err.message || 'Erro ao atualizar sua senha.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
          <div className="w-10 h-10 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0">
            <Lock size={18} />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#b86e00]">
              Segurança da Conta
            </span>
            <h2 className="text-base font-black">Troca Obrigatória de Senha</h2>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Olá, <strong>{user.name}</strong>. Você entrou com uma senha temporária. Por segurança, defina uma nova senha pessoal para liberar o acesso ao sistema.
        </p>

        {erro && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertTriangle size={14} />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nova Senha (mín. 8 caracteres) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Digite sua nova senha"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 outline-none focus:border-[#ff9d0a]"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Confirmar Nova Senha *</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              placeholder="Repita a nova senha"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 outline-none focus:border-[#ff9d0a]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={logout}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut size={13} />
              <span>Sair</span>
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="px-5 py-2.5 rounded-xl brand-gradient text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 size={14} />
              <span>{salvando ? 'Atualizando...' : 'Salvar Nova Senha'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
