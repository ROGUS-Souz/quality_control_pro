import React, { useState } from 'react';
import { 
  Thermometer, 
  Save, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2,
  Clock,
  BookOpen,
  UserCheck
} from 'lucide-react';
import EvidenceUploader from '../components/EvidenceUploader';
import CalibracaoEquipamentosCard from '../components/CalibracaoEquipamentosCard';

export default function EquipamentosChecklistPage() {
  const [currentDate] = useState(new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }));

  const [quantidade, setQuantidade] = useState(3);

  const [equipamentos, setEquipamentos] = useState([
    { 
      id: 1, 
      nome: 'Câmara Fria de Carnes & Aves', 
      tipo: 'Refrigerado', 
      temp1: '3.0', 
      hora1: '08:30',
      responsavel1: 'João Silva',
      status1: 'Conforme',
      medidaCorretiva1: '',
      foto1: null,
      temp2: '3.5', 
      hora2: '16:00',
      responsavel2: 'Carlos Souza',
      status2: 'Conforme',
      medidaCorretiva2: '',
      foto2: null
    },
    { 
      id: 2, 
      nome: 'Geladeira de Laticínios e Sobremesas', 
      tipo: 'Refrigerado', 
      temp1: '3.8', 
      hora1: '08:30',
      responsavel1: 'João Silva',
      status1: 'Conforme',
      medidaCorretiva1: '',
      foto1: null,
      temp2: '4.0', 
      hora2: '16:00',
      responsavel2: 'Carlos Souza',
      status2: 'Conforme',
      medidaCorretiva2: '',
      foto2: null
    },
    { 
      id: 3, 
      nome: 'Freezer Vertical de Alimentos Congelados', 
      tipo: 'Congelado', 
      temp1: '-19.0', 
      hora1: '08:30',
      responsavel1: 'João Silva',
      status1: 'Conforme',
      medidaCorretiva1: '',
      foto1: null,
      temp2: '-18.5', 
      hora2: '16:00',
      responsavel2: 'Carlos Souza',
      status2: 'Conforme',
      medidaCorretiva2: '',
      foto2: null
    }
  ]);

  const handleQtdChange = (novaQtd) => {
    const qtd = parseInt(novaQtd);
    setQuantidade(qtd);

    if (qtd > equipamentos.length) {
      const novos = [...equipamentos];
      for (let i = equipamentos.length; i < qtd; i++) {
        novos.push({
          id: Date.now() + i,
          nome: '',
          tipo: 'Refrigerado',
          temp1: '',
          hora1: '08:30',
          responsavel1: '',
          status1: 'Conforme',
          medidaCorretiva1: '',
          foto1: null,
          temp2: '',
          hora2: '16:00',
          responsavel2: '',
          status2: 'Conforme',
          medidaCorretiva2: '',
          foto2: null
        });
      }
      setEquipamentos(novos);
    } else if (qtd < equipamentos.length) {
      setEquipamentos(equipamentos.slice(0, qtd));
    }
  };

  const updateEquipamento = (index, field, value) => {
    const updated = [...equipamentos];
    updated[index][field] = value;

    const item = updated[index];
    const tipo = item.tipo;

    // Regras Sanitárias Exatas:
    // Refrigerado em geral: até 4.0°C
    // Congelados: <= -18.0°C
    const validarTemp = (tempVal) => {
      const t = parseFloat(tempVal);
      if (isNaN(t)) return 'Conforme';
      if (tipo === 'Refrigerado') return t <= 4.0 ? 'Conforme' : 'Não Conforme';
      if (tipo === 'Congelado') return t <= -18.0 ? 'Conforme' : 'Não Conforme';
      return 'Conforme';
    };

    if (field === 'temp1' || field === 'tipo') {
      item.status1 = validarTemp(item.temp1);
    }
    if (field === 'temp2' || field === 'tipo') {
      item.status2 = validarTemp(item.temp2);
    }

    setEquipamentos(updated);
  };

  const handleSalvar = (e) => {
    e.preventDefault();
    console.log("Checklist Equipamentos salvo:", { equipamentos });
    alert("Registro de temperatura de equipamentos salvo com sucesso!");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Topo */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Controle Diário de Frio • 2 Aferições Obrigatórias
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Temperatura de Equipamentos (Frio)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitoramento de câmaras frias, geladeiras e freezers (Abertura e Fechamento)
          </p>
        </div>

        <div className="flex items-center gap-2.5 bg-[#faf8f5] border border-slate-200 px-3.5 py-1.5 rounded-xl self-start md:self-auto">
          <label htmlFor="equipCount" className="text-xs font-semibold text-slate-700">
            Equipamentos hoje:
          </label>
          <select 
            id="equipCount"
            value={quantidade}
            onChange={(e) => handleQtdChange(e.target.value)}
            className="text-xs font-bold text-[#b86e00] bg-white border border-slate-200 px-2 py-1 rounded-lg outline-none cursor-pointer"
          >
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n} equipamentos</option>
            ))}
          </select>
        </div>
      </div>

      {/* Caixa Regulatória com Limites Críticos */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#b86e00]">
          <BookOpen size={16} />
          <span>Critérios Regulatórios Oficiais (Portaria S/IVISA-RIO Nº 002/2020 & RDC 216/2004):</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-amber-950/90 leading-relaxed">
          <div className="p-2.5 bg-white/70 rounded-lg border border-amber-100">
            <strong>Refrigerados em Geral:</strong> Temperatura máxima tolerada de <strong>4°C</strong> (Portaria 002/2020 Art. 12).
          </div>
          <div className="p-2.5 bg-white/70 rounded-lg border border-amber-100">
            <strong>Congelados:</strong> Temperatura máxima permitida de <strong>-18°C ou inferior</strong> (RDC 216 Item 4.8.15).
          </div>
        </div>
      </div>

      {/* Formulário dos Cards */}
      <form onSubmit={handleSalvar} className="space-y-4">
        {equipamentos.map((item, index) => {
          const alerta1 = item.status1 === 'Não Conforme';
          const alerta2 = item.status2 === 'Não Conforme';
          const alertaGeral = alerta1 || alerta2;

          return (
            <div 
              key={item.id}
              className={`bg-white rounded-2xl border transition-all p-5 space-y-4 shadow-2xs ${
                alertaGeral 
                  ? 'border-rose-300 ring-2 ring-rose-100/80 bg-rose-50/10' 
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              {/* Header do Equipamento: Nome e Tipo (Apenas 2 tipos: Refrigerado ou Congelado) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 flex-1 max-w-md">
                  <span className="w-6 h-6 rounded-lg bg-[#b86e00] text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                    {index + 1}
                  </span>
                  <input 
                    type="text" 
                    required
                    placeholder="Nome do Equipamento (Ex: Geladeira de Carnes)"
                    value={item.nome}
                    onChange={(e) => updateEquipamento(index, 'nome', e.target.value)}
                    className="w-full text-sm font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 border-0 focus:ring-0 p-0 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <select 
                    value={item.tipo}
                    onChange={(e) => updateEquipamento(index, 'tipo', e.target.value)}
                    className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg outline-none cursor-pointer"
                  >
                    <option value="Refrigerado">Refrigerado (até 4.0°C)</option>
                    <option value="Congelado">Congelado (≤ -18.0°C)</option>
                  </select>

                  <span className={`badge-legal ${
                    alertaGeral ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {alertaGeral ? <><AlertTriangle size={12} /> Desvio</> : <><CheckCircle2 size={12} /> Conforme</>}
                  </span>
                </div>
              </div>

              {/* Grid das 2 Aferições */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1ª AFERIÇÃO */}
                <div className={`p-4 rounded-xl border space-y-3 ${alerta1 ? 'bg-rose-50/20 border-rose-200' : 'bg-[#faf8f5] border-slate-200/80'}`}>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 text-[#b86e00]">
                      <Clock size={14} /> 1ª Aferição (Manhã / Abertura)
                    </span>
                    <input 
                      type="time" 
                      value={item.hora1} 
                      onChange={(e) => updateEquipamento(index, 'hora1', e.target.value)}
                      className="bg-transparent text-xs font-semibold text-slate-600 outline-none" 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Temperatura (°C) *</label>
                      <div className="relative">
                        <input 
                          type="number" 
                          step="0.1" 
                          required
                          placeholder="Ex: 3.5"
                          value={item.temp1}
                          onChange={(e) => updateEquipamento(index, 'temp1', e.target.value)}
                          className={`w-full px-3 py-1.5 text-xs font-bold border rounded-lg outline-none bg-white ${
                            alerta1 ? 'border-rose-400 text-rose-800' : 'border-slate-300'
                          }`}
                        />
                        <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 font-semibold">°C</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Responsável *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Nome de quem aferiu"
                        value={item.responsavel1}
                        onChange={(e) => updateEquipamento(index, 'responsavel1', e.target.value)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-medium"
                      />
                    </div>
                  </div>

                  {/* Campo de Medida Corretiva da 1ª Aferição */}
                  <div className="space-y-1">
                    <label className={`block text-[11px] font-bold ${alerta1 ? 'text-rose-800' : 'text-slate-700'}`}>
                      Medida Corretiva (1ª Aferição) {alerta1 && '*'}
                    </label>
                    <input 
                      type="text"
                      required={alerta1}
                      placeholder={alerta1 ? "Obrigatório: Descreva a ação tomada (ex: termostato ajustado, itens remanejados)..." : "Observações ou medida tomada (opcional caso conforme)..."}
                      value={item.medidaCorretiva1}
                      onChange={(e) => updateEquipamento(index, 'medidaCorretiva1', e.target.value)}
                      className={`w-full text-xs px-3 py-1.5 border rounded-lg outline-none bg-white font-medium ${
                        alerta1 ? 'border-rose-300 focus:ring-2 focus:ring-rose-200' : 'border-slate-200 focus:border-[#ff9d0a]'
                      }`}
                    />
                  </div>

                  <div>
                    <EvidenceUploader 
                      label="Foto do Termostato (1ª Aferição)"
                      currentPreview={item.foto1?.previewUrl}
                      onImageSelected={(foto) => updateEquipamento(index, 'foto1', foto)}
                    />
                  </div>
                </div>

                {/* 2ª AFERIÇÃO */}
                <div className={`p-4 rounded-xl border space-y-3 ${alerta2 ? 'bg-rose-50/20 border-rose-200' : 'bg-[#faf8f5] border-slate-200/80'}`}>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5 text-[#b86e00]">
                      <Clock size={14} /> 2ª Aferição (Tarde / Fechamento)
                    </span>
                    <input 
                      type="time" 
                      value={item.hora2} 
                      onChange={(e) => updateEquipamento(index, 'hora2', e.target.value)}
                      className="bg-transparent text-xs font-semibold text-slate-600 outline-none" 
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Temperatura (°C) *</label>
                      <div className="relative">
                        <input 
                          type="number" 
                          step="0.1" 
                          required
                          placeholder="Ex: 3.8"
                          value={item.temp2}
                          onChange={(e) => updateEquipamento(index, 'temp2', e.target.value)}
                          className={`w-full px-3 py-1.5 text-xs font-bold border rounded-lg outline-none bg-white ${
                            alerta2 ? 'border-rose-400 text-rose-800' : 'border-slate-300'
                          }`}
                        />
                        <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 font-semibold">°C</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Responsável *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Nome de quem aferiu"
                        value={item.responsavel2}
                        onChange={(e) => updateEquipamento(index, 'responsavel2', e.target.value)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-medium"
                      />
                    </div>
                  </div>

                  {/* Campo de Medida Corretiva da 2ª Aferição */}
                  <div className="space-y-1">
                    <label className={`block text-[11px] font-bold ${alerta2 ? 'text-rose-800' : 'text-slate-700'}`}>
                      Medida Corretiva (2ª Aferição) {alerta2 && '*'}
                    </label>
                    <input 
                      type="text"
                      required={alerta2}
                      placeholder={alerta2 ? "Obrigatório: Descreva a ação tomada (ex: chamado técnico aberto, alimentos descartados)..." : "Observações ou medida tomada (opcional caso conforme)..."}
                      value={item.medidaCorretiva2}
                      onChange={(e) => updateEquipamento(index, 'medidaCorretiva2', e.target.value)}
                      className={`w-full text-xs px-3 py-1.5 border rounded-lg outline-none bg-white font-medium ${
                        alerta2 ? 'border-rose-300 focus:ring-2 focus:ring-rose-200' : 'border-slate-200 focus:border-[#ff9d0a]'
                      }`}
                    />
                  </div>

                  <div>
                    <EvidenceUploader 
                      label="Foto do Termostato (2ª Aferição)"
                      currentPreview={item.foto2?.previewUrl}
                      onImageSelected={(foto) => updateEquipamento(index, 'foto2', foto)}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Rodapé */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-xs text-slate-400 font-medium">
            Data do Registro: <strong className="text-slate-700 capitalize">{currentDate}</strong>
          </span>

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={15} /> Salvar Registro de Equipamentos
          </button>
        </div>
      </form>

      {/* Card Oficial de Calibração Metrológica */}
      <CalibracaoEquipamentosCard />
    </div>
  );
}
