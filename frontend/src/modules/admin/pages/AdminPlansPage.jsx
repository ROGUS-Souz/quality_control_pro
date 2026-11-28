import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  Check, 
  X, 
  Building2, 
  Users, 
  HardDrive, 
  ShieldCheck, 
  Sparkles, 
  ArrowRight,
  Info
} from 'lucide-react';
import { adminService, PLANOS_SISTEMA } from '../../../services/adminService';

export default function AdminPlansPage() {
  const [planos, setPlanos] = useState([]);
  const [telemetria, setTelemetria] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        const [pList, tel] = await Promise.all([
          adminService.getPlans(),
          adminService.getTelemetry()
        ]);
        setPlanos(pList);
        setTelemetria(tel);
      } catch (e) {
        console.error('Erro ao carregar planos:', e);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  const dp = telemetria?.distribuicaoPlanos || { essencial: 1, profissional: 1, premium: 0 };

  const todosModulos = [
    { key: 'temperaturas_equipamentos', label: 'Controle de Temperatura de Equipamentos (Quente & Frio)', categoria: 'Sanitário' },
    { key: 'oleo_fritura', label: 'Controle e Troca de Óleo de Fritura', categoria: 'Sanitário' },
    { key: 'higienizacao_hortifruti', label: 'Higienização e Cloração de Hortifrúti', categoria: 'Sanitário' },
    { key: 'documentacao', label: 'Dossiê Sanitário & Alvarás (ANVISA)', categoria: 'Sanitário' },
    { key: 'estoque_validade_recebimento', label: 'Planilha de Validade & Recebimento', categoria: 'Operação' },
    { key: 'rendimento_proteinas', label: 'Controle de Rendimento de Carnes/Proteínas', categoria: 'Custos' },
    { key: 'descartes_perdas', label: 'Gestão de Descartes & Perdas', categoria: 'Custos' },
    { key: 'cmv_gestao', label: 'Dashboard de CMV & Rentabilidade', categoria: 'Gestão' },
    { key: 'fichas_tecnicas', label: 'Fichas Técnicas Operacionais Completas', categoria: 'Cardápio' },
    { key: 'rotulagem_anvisa', label: 'Rotulagem ANVISA RDC 429/543', categoria: 'Regulatório' },
    { key: 'checklists_avancados', label: 'Checklists Sanitários Customizáveis', categoria: 'Sanitário' },
    { key: 'manual_boas_praticas_editavel', label: 'Manual de Boas Práticas Editável', categoria: 'Regulatório' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
          <Layers className="text-rose-400" size={22} />
          Planos Oficiais & Distribuição de Módulos
        </h1>
        <p className="text-xs text-slate-400">
          Estrutura comercial com cotas de lojas, operadores, storage em nuvem e permissões de módulos por CNPJ.
        </p>
      </div>

      {/* Cards dos 3 Planos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {planos.map((plano) => {
          const isProfissional = plano.slug === 'profissional';
          const isPremium = plano.slug === 'premium';
          const countTenants = dp[plano.slug] || 0;

          return (
            <div
              key={plano.id}
              className={`rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden transition-all ${
                isProfissional
                  ? 'bg-slate-900 border-2 border-amber-500/50 shadow-xl shadow-amber-950/20'
                  : isPremium
                  ? 'bg-slate-900 border-2 border-purple-500/50 shadow-xl shadow-purple-950/20'
                  : 'bg-slate-900/80 border border-slate-800'
              }`}
            >
              {isProfissional && (
                <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-amber-600 text-slate-950 text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                  Recomendado MVP
                </div>
              )}
              {isPremium && (
                <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-500 to-purple-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                  Enterprise
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${plano.badgeColor}`}>
                    {plano.slug}
                  </span>
                  <h2 className="text-lg font-black text-white mt-2">{plano.nome}</h2>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-white">R$ {plano.preco_mensal?.toFixed(2)}</span>
                    <span className="text-xs text-slate-400">/mês</span>
                  </div>
                  {plano.preco_loja_adicional > 0 && (
                    <p className="text-[11px] text-purple-400 font-medium mt-0.5">
                      + R$ {plano.preco_loja_adicional?.toFixed(2)} por loja adicional
                    </p>
                  )}
                </div>

                {/* Quotas & Limites */}
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <Building2 size={13} className="text-purple-400" /> Lojas Inclusas
                    </span>
                    <span className="font-bold text-white">
                      {plano.slug === 'premium' ? 'Mínimo de 5 Lojas' : `${plano.limite_lojas} Loja(s)`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <Users size={13} className="text-blue-400" /> Usuários / Operadores
                    </span>
                    <span className="font-bold text-white">
                      {plano.slug === 'premium' ? 'Ilimitados' : `${plano.limite_operadores} operadores + ${plano.limite_rts} RT`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <HardDrive size={13} className="text-emerald-400" /> Storage para Fotos
                    </span>
                    <span className="font-bold text-white">
                      {(plano.limite_storage_mb / 1024).toFixed(0)} GB em Nuvem
                    </span>
                  </div>
                </div>

                {/* Módulos do Plano */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Módulos Inclusos:
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {plano.modulos_labels?.map((label, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Status de Assinantes */}
              <div className="pt-4 border-t border-slate-800/80 mt-6 flex items-center justify-between text-xs text-slate-400">
                <span>Empresas Ativas:</span>
                <span className="font-bold text-white bg-slate-800 px-2.5 py-0.5 rounded-full">
                  {countTenants} restaurante(s)
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Matriz Completa de Comparação de Módulos */}
      <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800/80 space-y-4">
        <div>
          <h2 className="text-sm font-black text-white">Matriz Detalhada de Módulos do Sistema</h2>
          <p className="text-xs text-slate-400">
            Regras de liberação de telas e rotinas sanitárias para cada plano.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <tr>
                <th className="py-3 px-4">Módulo Funcional</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4 text-center">Plano Essencial</th>
                <th className="py-3 px-4 text-center">Plano Profissional</th>
                <th className="py-3 px-4 text-center">Plano Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {todosModulos.map(mod => {
                const planoEssencial = planos.find(p => p.slug === 'essencial') || PLANOS_SISTEMA[0];
                const planoProfissional = planos.find(p => p.slug === 'profissional') || PLANOS_SISTEMA[1];
                const planoPremium = planos.find(p => p.slug === 'premium') || PLANOS_SISTEMA[2];
                const temEssencial = (planoEssencial.modulos_inclusos || []).includes(mod.key);
                const temProfissional = (planoProfissional.modulos_inclusos || []).includes(mod.key);
                const temPremium = (planoPremium.modulos_inclusos || []).includes(mod.key);

                return (
                  <tr key={mod.key} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-white">{mod.label}</td>
                    <td className="py-3 px-4 text-slate-400">{mod.categoria}</td>
                    <td className="py-3 px-4 text-center">
                      {temEssencial ? (
                        <Check size={16} className="text-emerald-400 mx-auto" />
                      ) : (
                        <X size={15} className="text-slate-600 mx-auto" />
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {temProfissional ? (
                        <Check size={16} className="text-emerald-400 mx-auto" />
                      ) : (
                        <X size={15} className="text-slate-600 mx-auto" />
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {temPremium ? (
                        <Check size={16} className="text-purple-400 mx-auto" />
                      ) : (
                        <X size={15} className="text-slate-600 mx-auto" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
