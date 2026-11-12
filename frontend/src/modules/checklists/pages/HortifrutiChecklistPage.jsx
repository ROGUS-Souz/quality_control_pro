import React, { useState } from 'react';
import { 
  Apple, 
  Plus, 
  Trash2, 
  Save, 
  Calendar, 
  Truck, 
  CheckCircle2, 
  AlertTriangle,
  Info
} from 'lucide-react';
import EvidenceUploader from '../components/EvidenceUploader';

export default function HortifrutiChecklistPage() {
  const [dataRecebimento, setDataRecebimento] = useState(new Date().toISOString().split('T')[0]);
  const [fornecedorGeral, setFornecedorGeral] = useState('');
  const [notaFiscal, setNotaFiscal] = useState('');

  const [itens, setItens] = useState([
    {
      id: 1,
      produto: 'Tomate Débora',
      fornecedor: 'Distribuidora Ceasa',
      lote: 'L-2409',
      temperatura: '8.5',
      aspecto: 'conforme', // 'conforme', 'nao-conforme'
      odor: 'conforme',
      cor: 'conforme',
      embalagem: 'conforme',
      status: 'conforme',
      acaoCorretiva: '',
      fotoEvidencia: null
    }
  ]);

  const adicionarItem = () => {
    setItens([
      ...itens,
      {
        id: Date.now(),
        produto: '',
        fornecedor: fornecedorGeral || '',
        lote: '',
        temperatura: '',
        aspecto: 'conforme',
        odor: 'conforme',
        cor: 'conforme',
        embalagem: 'conforme',
        status: 'conforme',
        acaoCorretiva: '',
        fotoEvidencia: null
      }
    ]);
  };

  const removerItem = (id) => {
    if (itens.length === 1) return;
    setItens(itens.filter(i => i.id !== id));
  };

  const updateItem = (index, field, value) => {
    const updated = [...itens];
    updated[index][field] = value;

    // Se algum critério sensorial for não-conforme, marca o item como não-conforme
    const i = updated[index];
    if (i.aspecto === 'nao-conforme' || i.odor === 'nao-conforme' || i.cor === 'nao-conforme' || i.embalagem === 'nao-conforme') {
      i.status = 'nao-conforme';
    } else {
      i.status = 'conforme';
    }

    setItens(updated);
  };

  const handleSalvar = (e) => {
    e.preventDefault();
    console.log("Recebimento de Hortifrúti:", {
      dataRecebimento,
      notaFiscal,
      itens
    });
    alert("Recebimento de hortifrúti registrado com sucesso!");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Topo do Módulo */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <Apple size={26} />
          </div>
          <div>
            <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Recebimento de Matéria-Prima</span>
            <h1 className="text-xl font-bold text-slate-800">Inspeção de Hortifrúti e Perecíveis</h1>
            <p className="text-xs text-slate-500">Controle de qualidade de vegetais, frutas e insumos na entrega</p>
          </div>
        </div>

        <button
          type="button"
          onClick={adicionarItem}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm self-start md:self-auto"
        >
          <Plus size={16} /> Adicionar Produto
        </button>
      </div>

      {/* Informações Gerais da Entrega */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Data da Entrega</label>
          <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2 text-xs">
            <Calendar size={14} className="text-slate-400" />
            <input 
              type="date" 
              value={dataRecebimento} 
              onChange={(e) => setDataRecebimento(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none w-full"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Fornecedor Principal</label>
          <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2 text-xs">
            <Truck size={14} className="text-slate-400" />
            <input 
              type="text" 
              placeholder="Ex: Distribuidora Ceasa" 
              value={fornecedorGeral} 
              onChange={(e) => setFornecedorGeral(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none w-full"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Nº Nota Fiscal / Romaneio</label>
          <input 
            type="text" 
            placeholder="Ex: NF 10452" 
            value={notaFiscal} 
            onChange={(e) => setNotaFiscal(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Lista de Itens Recebidos */}
      <form onSubmit={handleSalvar} className="space-y-4">
        {itens.map((item, index) => {
          const naoConforme = item.status === 'nao-conforme';

          return (
            <div 
              key={item.id} 
              className={`bg-white rounded-xl border p-5 transition-all shadow-xs space-y-4 ${
                naoConforme ? 'border-rose-300 ring-2 ring-rose-100 bg-rose-50/15' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                  Item #{index + 1}
                </span>

                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    naoConforme ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {naoConforme ? <><AlertTriangle size={12} /> Não-Conforme</> : <><CheckCircle2 size={12} /> Conforme</>}
                  </span>

                  {itens.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removerItem(item.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-md transition-colors"
                      title="Excluir item"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Dados do Produto */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Produto *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Ex: Tomate, Alface Americana..."
                    value={item.produto}
                    onChange={(e) => updateItem(index, 'produto', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs border border-slate-300 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Lote / Validade</label>
                  <input 
                    type="text" 
                    placeholder="Ex: L-098 / Val: 10/10"
                    value={item.lote}
                    onChange={(e) => updateItem(index, 'lote', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs border border-slate-300 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Temp. no Recebimento (°C)</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    placeholder="Ex: 7.0"
                    value={item.temperatura}
                    onChange={(e) => updateItem(index, 'temperatura', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs border border-slate-300 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Avaliação Sensorial ANVISA */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Aspecto Geral</label>
                  <select 
                    value={item.aspecto} 
                    onChange={(e) => updateItem(index, 'aspecto', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="conforme">Conforme (Fresco)</option>
                    <option value="nao-conforme">Não-Conforme (Avariado/Amassado)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Odor / Cheiro</label>
                  <select 
                    value={item.odor} 
                    onChange={(e) => updateItem(index, 'odor', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="conforme">Característico</option>
                    <option value="nao-conforme">Alterado / Azedo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Cor</label>
                  <select 
                    value={item.cor} 
                    onChange={(e) => updateItem(index, 'cor', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="conforme">Típica / Conforme</option>
                    <option value="nao-conforme">Escurecido / Manchas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Embalagem / Caixa</label>
                  <select 
                    value={item.embalagem} 
                    onChange={(e) => updateItem(index, 'embalagem', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="conforme">Íntegra / Limpa</option>
                    <option value="nao-conforme">Rasgada / Suja</option>
                  </select>
                </div>
              </div>

              {/* Se for não-conforme, ação corretiva e foto obrigatórias */}
              {naoConforme && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-rose-200">
                  <div>
                    <label className="block text-xs font-semibold text-rose-800 mb-1">
                      Medida Corretiva Tomada *
                    </label>
                    <textarea 
                      rows={3}
                      required
                      placeholder="Ex: Devolução parcial ao fornecedor, abate na nota fiscal..."
                      value={item.acaoCorretiva}
                      onChange={(e) => updateItem(index, 'acaoCorretiva', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-rose-300 bg-white focus:outline-none focus:ring-2 focus:ring-rose-200"
                    />
                  </div>

                  <div>
                    <EvidenceUploader 
                      label="Foto do Produto Avariado *"
                      currentPreview={item.fotoEvidencia?.previewUrl}
                      onImageSelected={(foto) => updateItem(index, 'fotoEvidencia', foto)}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <div className="bg-white p-4 rounded-xl border border-slate-200 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm shadow-sm transition-colors flex items-center gap-2"
          >
            <Save size={16} /> Salvar Recebimento & Histórico
          </button>
        </div>
      </form>
    </div>
  );
}
