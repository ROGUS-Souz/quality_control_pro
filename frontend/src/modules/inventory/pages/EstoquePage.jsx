import React, { useState } from 'react';
import { 
  Boxes, 
  Plus, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Thermometer, 
  Truck, 
  FileCheck, 
  Calendar, 
  Layers, 
  ShieldCheck, 
  BookOpen, 
  Filter, 
  ArrowDownRight, 
  ArrowUpRight, 
  History, 
  Sparkles, 
  ArrowUpDown, 
  Tag, 
  AlertCircle,
  Eye,
  EyeOff,
  Send,
  Check,
  PackageCheck,
  ClipboardList,
  RotateCcw,
  Receipt
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export default function EstoquePage() {
  const { user, roleAtiva } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';

  const [abaAtiva, setAbaAtiva] = useState(isManipulador ? 'requisicoes' : 'recebimento'); // 'recebimento' | 'validade' | 'estoque' | 'requisicoes' | 'movimentacoes'
  const [busca, setBusca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todos');
  const [filtroValidade, setFiltroValidade] = useState('todos'); // 'todos' | 'vencidos' | 'urgentes' | 'noprazo'
  const [ordemValidade, setOrdemValidade] = useState('urgente_primeiro'); // 'urgente_primeiro' | 'distante_primeiro'

  // Data atual de referência para os cálculos sanitários
  const hoje = new Date();

  // Helper para calcular dias restantes até a validade (sem mutar variáveis e resiliente a falhas)
  const calcularDiasRestantes = (dataValidadeStr) => {
    if (!dataValidadeStr) return 0;
    try {
      const parts = dataValidadeStr.includes('-') ? dataValidadeStr.split('-') : dataValidadeStr.split('/');
      if (parts.length < 3) return 0;
      const ano = Number(parts[0].length === 4 ? parts[0] : parts[2]);
      const mes = Number(parts[1]);
      const dia = Number(parts[0].length === 4 ? parts[2] : parts[0]);
      const dataVal = new Date(ano, mes - 1, dia);
      if (isNaN(dataVal.getTime())) return 0;
      const agora = new Date();
      agora.setHours(0, 0, 0, 0);
      const diffTime = dataVal.getTime() - agora.getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 0;
    } catch (e) {
      return 0;
    }
  };

  // 1. SALDO DE INSUMOS & ESTOQUE (Todos os itens possuem lote e validade obrigatória)
  const [insumosEstoque, setInsumosEstoque] = useState([
    { 
      id: 1, 
      nome: 'Filé Mignon Bovino Peça', 
      categoria: 'carnes', 
      unidade: 'KG', 
      estoqueAtual: 14.5, 
      estoqueMinimo: 10.0, 
      custoUnitario: 58.90, 
      lote: 'LT-884920', 
      validadeLote: '2026-10-18', // Vencendo em breve
      localArmazenamento: 'Câmara Frigorífica de Carnes (-1°C a 3°C)'
    },
    { 
      id: 2, 
      nome: 'Salmão Fresco Eviscerado', 
      categoria: 'pescados', 
      unidade: 'KG', 
      estoqueAtual: 6.8, 
      estoqueMinimo: 5.0, 
      custoUnitario: 68.00, 
      lote: 'PESC-9912', 
      validadeLote: '2026-10-16', // Urgente
      localArmazenamento: 'Geladeira de Pescados (com gelo 0°C a 2°C)'
    },
    { 
      id: 3, 
      nome: 'Queijo Muçarela Barra', 
      categoria: 'laticinios', 
      unidade: 'KG', 
      estoqueAtual: 3.2, 
      estoqueMinimo: 8.0, 
      custoUnitario: 34.50, 
      lote: 'LT-77112', 
      validadeLote: '2026-12-15', 
      localArmazenamento: 'Câmara de Laticínios (2°C a 4°C)'
    },
    { 
      id: 4, 
      nome: 'Tomate Italiano para Salada', 
      categoria: 'hortifruti', 
      unidade: 'KG', 
      estoqueAtual: 22.0, 
      estoqueMinimo: 15.0, 
      custoUnitario: 6.80, 
      lote: 'HORT-332', 
      validadeLote: '2026-10-19', 
      localArmazenamento: 'Geladeira de Hortifrúti (8°C a 10°C)'
    },
    { 
      id: 5, 
      nome: 'Óleo de Algodão para Fritura', 
      categoria: 'mercearia', 
      unidade: 'L', 
      estoqueAtual: 4.0, 
      estoqueMinimo: 10.0, 
      custoUnitario: 12.40, 
      lote: 'OL-6610', 
      validadeLote: '2026-12-30', 
      localArmazenamento: 'Estoque Seco / Despensa Climatizada'
    },
    { 
      id: 6, 
      nome: 'Creme de Leite Fresco Pasteurizado', 
      categoria: 'laticinios', 
      unidade: 'L', 
      estoqueAtual: 8.0, 
      estoqueMinimo: 5.0, 
      custoUnitario: 24.00, 
      lote: 'LT-9921', 
      validadeLote: '2026-10-14', // Vence Hoje!
      localArmazenamento: 'Câmara de Laticínios (2°C a 4°C)'
    },
    { 
      id: 7, 
      nome: 'Arroz Parboilizado Tipo 1 (Fardo 5kg)', 
      categoria: 'mercearia', 
      unidade: 'KG', 
      estoqueAtual: 45.0, 
      estoqueMinimo: 30.0, 
      custoUnitario: 5.80, 
      lote: 'LT-ARZ-104', 
      validadeLote: '2027-02-28', 
      localArmazenamento: 'Estoque Seco / Estrados a 20cm do chão'
    },
    { 
      id: 8, 
      nome: 'Farinha de Trigo Especial', 
      categoria: 'mercearia', 
      unidade: 'KG', 
      estoqueAtual: 20.0, 
      estoqueMinimo: 25.0, 
      custoUnitario: 4.50, 
      lote: 'LT-FAR-88', 
      validadeLote: '2026-10-12', // Vencido!
      localArmazenamento: 'Estoque Seco / Prateleiras laváveis'
    },
    { 
      id: 9, 
      nome: 'Peito de Frango Desossado e Resfriado', 
      categoria: 'carnes', 
      unidade: 'KG', 
      estoqueAtual: 18.0, 
      estoqueMinimo: 12.0, 
      custoUnitario: 21.50, 
      lote: 'LT-FRG-551', 
      validadeLote: '2026-10-24', // 10 dias restantes -> Urgente (8 a 15 dias)
      localArmazenamento: 'Câmara Frigorífica de Aves (0°C a 2°C)'
    },
    { 
      id: 10, 
      nome: 'Manteiga Extra sem Sal (Bloco 5kg)', 
      categoria: 'laticinios', 
      unidade: 'KG', 
      estoqueAtual: 10.0, 
      estoqueMinimo: 5.0, 
      custoUnitario: 42.00, 
      lote: 'LT-MAN-902', 
      validadeLote: '2026-10-27', // 13 dias restantes -> Urgente (8 a 15 dias)
      localArmazenamento: 'Câmara de Laticínios (2°C a 4°C)'
    }
  ]);

  // 2. HISTÓRICO DE ENTRADAS E SAÍDAS (Movimentações de Insumos)
  const [movimentacoes, setMovimentacoes] = useState([
    {
      id: 1,
      data: '2026-10-14 10:15',
      insumoNome: 'Filé Mignon Bovino Peça',
      tipo: 'saida', // 'entrada' | 'saida'
      quantidade: 5.0,
      unidade: 'KG',
      motivo: 'Requisição para Produção (Ficha Técnica Medalhão)',
      responsavel: 'Marcos Cozinheiro'
    },
    {
      id: 2,
      data: '2026-10-14 09:30',
      insumoNome: 'Salmão Fresco Eviscerado',
      tipo: 'entrada',
      quantidade: 6.8,
      unidade: 'KG',
      motivo: 'Recebimento de Mercadoria - NF 44812 (Pescados Guanabara)',
      responsavel: 'João Silva'
    },
    {
      id: 3,
      data: '2026-10-13 16:45',
      insumoNome: 'Óleo de Algodão para Fritura',
      tipo: 'saida',
      quantidade: 16.0,
      unidade: 'L',
      motivo: 'Carga das Fritadeiras Elétricas da Cozinha Quente',
      responsavel: 'Carlos Souza'
    },
    {
      id: 4,
      data: '2026-10-13 08:20',
      insumoNome: 'Farinha de Trigo Especial',
      tipo: 'saida',
      quantidade: 2.0,
      unidade: 'KG',
      motivo: 'Descarte por Avaria de Embalagem / Umidade',
      responsavel: 'João Silva'
    }
  ]);

  // 3. REGISTROS DE RECEBIMENTO DE MATÉRIAS-PRIMAS
  const [recebimentos, setRecebimentos] = useState([
    {
      id: 1,
      dataRecebimento: '2026-10-14',
      produto: 'Filé Mignon Bovino Resfriado (Peça)',
      fornecedor: 'Friboi Alimentos / JBS S/A',
      sif: 'SIF 4507',
      temperatura: '3.2', // Máx 4°C
      dataValidade: '2026-10-18',
      condicaoEmbalagem: '1 - Íntegra',
      statusConformidade: 'Conforme',
      medidaCorretiva: '',
      responsavel: 'João Silva',
      lote: 'LT-884920'
    },
    {
      id: 2,
      produto: 'Salmão Fresco Eviscerado',
      dataRecebimento: '2026-10-14',
      fornecedor: 'Pescados Guanabara Distribuidora',
      sif: 'SIM 102/RJ',
      temperatura: '1.8', // Pescados até 2°C com gelo
      dataValidade: '2026-10-16',
      condicaoEmbalagem: '1 - Íntegra',
      statusConformidade: 'Conforme',
      medidaCorretiva: '',
      responsavel: 'João Silva',
      lote: 'PESC-9912'
    },
    {
      id: 3,
      produto: 'Queijo Muçarela Barra Fatiada',
      dataRecebimento: '2026-10-13',
      fornecedor: 'Laticínios Bela Vista (Piracanjuba)',
      sif: 'SIF 0034',
      temperatura: '8.5', // Acima de 4°C (Desvio)
      dataValidade: '2026-12-15',
      condicaoEmbalagem: '2 - Rasgada, amassada ou furada',
      statusConformidade: 'Não Conforme',
      medidaCorretiva: 'Devolução imediata no ato da entrega (temperatura e embalagem não conformes)',
      responsavel: 'Carlos Souza',
      lote: 'LT-77112'
    },
    {
      id: 4,
      produto: 'Hambúrguer Bovino Congelado (Caixa 36 un)',
      dataRecebimento: '2026-10-13',
      fornecedor: 'Wessel Carnes Nobres',
      sif: 'SIF 1205',
      temperatura: '-19.2', // <= -18°C
      dataValidade: '2027-04-10',
      condicaoEmbalagem: '1 - Íntegra',
      statusConformidade: 'Conforme',
      medidaCorretiva: '',
      responsavel: 'Carlos Souza',
      lote: 'HMB-5542'
    }
  ]);

  // Modais
  const [mostrarModalRecebimento, setMostrarModalRecebimento] = useState(false);
  const [mostrarModalInsumo, setMostrarModalInsumo] = useState(false);
  const [mostrarModalMovimentacao, setMostrarModalMovimentacao] = useState(false);
  const [mostrarModalNovaRequisicao, setMostrarModalNovaRequisicao] = useState(false);

  // 4. REQUISIÇÕES INTERNAS DA COZINHA (Workflow Rastreável: Pendente -> Despachado -> Recebido na Cozinha)
  const [requisicoes, setRequisicoes] = useState([
    {
      id: 1,
      numero: 'REQ-2026-0042',
      dataHora: '2026-10-14 10:30',
      solicitante: 'Carlos Eduardo (Cozinheiro)',
      setorDestino: 'Cozinha Quente',
      observacoes: 'Produção do almoço - Fichas Técnicas',
      status: 'pendente', // 'pendente' | 'despachado' | 'recebido'
      itens: [
        { insumoId: 1, nome: 'Filé Mignon Bovino Peça', quantidade: 4.5, unidade: 'KG', loteSugerido: 'LT-884920' },
        { insumoId: 4, nome: 'Tomate Italiano para Salada', quantidade: 6.0, unidade: 'KG', loteSugerido: 'HORT-332' }
      ],
      despachadoPor: '',
      dataDespacho: '',
      recebidoPor: '',
      dataRecebimentoCozinha: ''
    },
    {
      id: 2,
      numero: 'REQ-2026-0041',
      dataHora: '2026-10-14 09:15',
      solicitante: 'Mariana Souza (Sushiwoman)',
      setorDestino: 'Sushi Bar',
      observacoes: 'Mise en place de sushis e sashimis',
      status: 'despachado',
      itens: [
        { insumoId: 2, nome: 'Salmão Fresco Eviscerado', quantidade: 3.5, unidade: 'KG', loteSugerido: 'PESC-9912' }
      ],
      despachadoPor: 'João Silva (Estoquista)',
      dataDespacho: '2026-10-14 09:40',
      recebidoPor: '',
      dataRecebimentoCozinha: ''
    },
    {
      id: 3,
      numero: 'REQ-2026-0039',
      dataHora: '2026-10-13 15:20',
      solicitante: 'Carlos Eduardo (Cozinheiro)',
      setorDestino: 'Frituras / Cozinha Quente',
      observacoes: 'Troca de carga das fritadeiras',
      status: 'recebido',
      itens: [
        { insumoId: 5, nome: 'Óleo de Algodão para Fritura', quantidade: 8.0, unidade: 'L', loteSugerido: 'OL-6610' }
      ],
      despachadoPor: 'João Silva (Estoquista)',
      dataDespacho: '2026-10-13 15:35',
      recebidoPor: 'Carlos Eduardo',
      dataRecebimentoCozinha: '2026-10-13 15:45'
    }
  ]);

  // Estados dos formulários dos modais
  const [novoRecebimento, setNovoRecebimento] = useState({
    produto: '',
    fornecedor: '',
    numeroNF: '',
    valorTotalNF: '',
    quantidadeRecebida: '',
    unidade: 'KG',
    sif: 'SIF ',
    temperatura: '',
    dataValidade: '',
    lote: '',
    condicaoEmbalagem: '1 - Íntegra',
    statusConformidade: 'Conforme',
    medidaCorretiva: '',
    responsavel: user?.name || 'Estoquista Conferente'
  });

  // Cadastro base de insumo: SEM lote ou validade (lote só existe no recebimento)
  const [novoInsumo, setNovoInsumo] = useState({
    nome: '',
    categoria: 'carnes',
    unidade: 'KG',
    estoqueMinimo: '',
    custoReferencia: '',
    localArmazenamento: 'Estoque Seco / Despensa Climatizada'
  });

  const [novaMovimentacao, setNovaMovimentacao] = useState({
    insumoId: '',
    tipo: 'saida', // 'entrada' | 'saida'
    quantidade: '',
    motivo: '',
    responsavel: ''
  });

  const [novaRequisicao, setNovaRequisicao] = useState({
    solicitante: user?.name || (isManipulador ? 'Manipulador de Cozinha' : 'Cozinheiro Chefe'),
    setorDestino: 'Cozinha Quente',
    observacoes: '',
    itens: [{ insumoId: '', quantidade: '' }]
  });

  // Métricas de Estoque & Validade
  const valorTotalEstoque = insumosEstoque.reduce((acc, item) => {
    const qtd = Number(item.estoqueAtual) || 0;
    const custo = Number(item.custoUnitario) || 0;
    return acc + (qtd * custo);
  }, 0);
  const itensAbaixoMinimo = insumosEstoque.filter(i => i.estoqueAtual <= i.estoqueMinimo).length;
  
  // Regras de Validade Sanitária: Crítico = até 7 dias, Urgentes = 8 a 15 dias
  const itensVencidos = insumosEstoque.filter(i => calcularDiasRestantes(i.validadeLote) < 0).length;
  const itensCriticos = insumosEstoque.filter(i => {
    const d = calcularDiasRestantes(i.validadeLote);
    return d >= 0 && d <= 7;
  }).length;
  const itensUrgentes = insumosEstoque.filter(i => {
    const d = calcularDiasRestantes(i.validadeLote);
    return d > 7 && d <= 15;
  }).length;
  const itensNoPrazo = insumosEstoque.filter(i => calcularDiasRestantes(i.validadeLote) > 15).length;

  // Lógica de Salvar Novo Recebimento (com cálculo automático de custo: valorTotalNF / quantidadeRecebida)
  const handleSalvarNovoRecebimento = (e) => {
    e.preventDefault();
    if (!novoRecebimento.lote || !novoRecebimento.dataValidade) {
      alert('O número do lote e a data de validade são estritamente obrigatórios no recebimento físico de mercadorias.');
      return;
    }

    const qtd = parseFloat(novoRecebimento.quantidadeRecebida) || 0;
    const valTotalNF = parseFloat(novoRecebimento.valorTotalNF) || 0;
    const custoUnitarioCalculado = (qtd > 0 && valTotalNF > 0) ? parseFloat((valTotalNF / qtd).toFixed(2)) : 0;

    const dataHoje = new Date().toISOString().split('T')[0];
    const rec = {
      ...novoRecebimento,
      id: Date.now(),
      dataRecebimento: dataHoje,
      custoUnitario: custoUnitarioCalculado
    };
    setRecebimentos([rec, ...recebimentos]);

    // INTEGRAÇÃO AUTOMÁTICA: Se for Conforme, entra imediatamente no estoque e na planilha de validade
    if (novoRecebimento.statusConformidade === 'Conforme') {
      if (qtd > 0) {
        const indexExistente = insumosEstoque.findIndex(i => i.nome.toLowerCase() === novoRecebimento.produto.toLowerCase());
        if (indexExistente >= 0) {
          const atualizados = [...insumosEstoque];
          atualizados[indexExistente] = {
            ...atualizados[indexExistente],
            estoqueAtual: parseFloat((atualizados[indexExistente].estoqueAtual + qtd).toFixed(2)),
            custoUnitario: custoUnitarioCalculado > 0 ? custoUnitarioCalculado : atualizados[indexExistente].custoUnitario,
            lote: novoRecebimento.lote,
            validadeLote: novoRecebimento.dataValidade
          };
          setInsumosEstoque(atualizados);
        } else {
          // Cadastra o item derivado da entrega
          const novoItemEstoque = {
            id: Date.now(),
            nome: novoRecebimento.produto,
            categoria: 'mercearia',
            unidade: novoRecebimento.unidade || 'KG',
            estoqueAtual: qtd,
            estoqueMinimo: Math.ceil(qtd * 0.3),
            custoUnitario: custoUnitarioCalculado > 0 ? custoUnitarioCalculado : 25.00,
            lote: novoRecebimento.lote,
            validadeLote: novoRecebimento.dataValidade,
            localArmazenamento: 'Área de Estocagem Adequada'
          };
          setInsumosEstoque([novoItemEstoque, ...insumosEstoque]);
        }

        // Registra a movimentação de Entrada
        const movEntrada = {
          id: Date.now() + 1,
          data: `${dataHoje} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
          insumoNome: novoRecebimento.produto,
          tipo: 'entrada',
          quantidade: qtd,
          unidade: novoRecebimento.unidade || 'KG',
          motivo: `Recebimento Conforme - NF ${novoRecebimento.numeroNF || 'S/N'} (${novoRecebimento.fornecedor}) • Custo R$ ${custoUnitarioCalculado.toFixed(2)}/${novoRecebimento.unidade}`,
          responsavel: novoRecebimento.responsavel
        };
        setMovimentacoes([movEntrada, ...movimentacoes]);
      }
    }

    setMostrarModalRecebimento(false);
    setNovoRecebimento({
      produto: '',
      fornecedor: '',
      numeroNF: '',
      valorTotalNF: '',
      quantidadeRecebida: '',
      unidade: 'KG',
      sif: 'SIF ',
      temperatura: '',
      dataValidade: '',
      lote: '',
      condicaoEmbalagem: '1 - Íntegra',
      statusConformidade: 'Conforme',
      medidaCorretiva: '',
      responsavel: user?.name || 'Estoquista Conferente'
    });
    alert(`Recebimento registrado com sucesso! O custo unitário calculado (R$ ${custoUnitarioCalculado.toFixed(2)}/${novoRecebimento.unidade}) e o lote foram vinculados ao estoque.`);
  };

  // Cadastrar Novo Insumo no Catálogo Base (Sem lote/validade - parâmetros de compra e ficha técnica)
  const handleSalvarNovoInsumo = (e) => {
    e.preventDefault();
    if (!novoInsumo.nome.trim()) {
      alert('Informe o nome do insumo.');
      return;
    }

    const item = {
      id: Date.now(),
      nome: novoInsumo.nome,
      categoria: novoInsumo.categoria,
      unidade: novoInsumo.unidade,
      estoqueAtual: 0, // Saldo inicial 0 (alimentado fisicamente pelo recebimento)
      estoqueMinimo: parseFloat(novoInsumo.estoqueMinimo) || 5.0,
      custoUnitario: parseFloat(novoInsumo.custoReferencia) || 0,
      lote: 'Aguardando Lote de Entrada',
      validadeLote: '2027-12-31',
      localArmazenamento: novoInsumo.localArmazenamento
    };

    setInsumosEstoque([item, ...insumosEstoque]);
    setMostrarModalInsumo(false);
    setNovoInsumo({
      nome: '',
      categoria: 'carnes',
      unidade: 'KG',
      estoqueMinimo: '',
      custoReferencia: '',
      localArmazenamento: 'Estoque Seco / Despensa Climatizada'
    });
    alert('Insumo cadastrado no catálogo base! O lote e a validade serão atribuídos na conferência de recebimento da nota fiscal.');
  };

  // Funções do Workflow Cozinha <-> Estoque (Requisições)
  const handleCriarRequisicao = (e) => {
    e.preventDefault();
    const itensValidos = novaRequisicao.itens
      .filter(item => item.insumoId && parseFloat(item.quantidade) > 0)
      .map(item => {
        const insumo = insumosEstoque.find(i => i.id === Number(item.insumoId));
        return {
          insumoId: Number(item.insumoId),
          nome: insumo?.nome || 'Insumo',
          quantidade: parseFloat(item.quantidade),
          unidade: insumo?.unidade || 'KG',
          loteSugerido: insumo?.lote || 'FEFO'
        };
      });

    if (itensValidos.length === 0) {
      alert('Adicione pelo menos um insumo e quantidade para gerar a requisição.');
      return;
    }

    const novaReq = {
      id: Date.now(),
      numero: `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      dataHora: `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
      solicitante: novaRequisicao.solicitante,
      setorDestino: novaRequisicao.setorDestino,
      observacoes: novaRequisicao.observacoes,
      status: 'pendente',
      itens: itensValidos,
      despachadoPor: '',
      dataDespacho: '',
      recebidoPor: '',
      dataRecebimentoCozinha: ''
    };

    setRequisicoes([novaReq, ...requisicoes]);
    setMostrarModalNovaRequisicao(false);
    setNovaRequisicao({
      solicitante: user?.name || (isManipulador ? 'Manipulador de Cozinha' : 'Cozinheiro Chefe'),
      setorDestino: 'Cozinha Quente',
      observacoes: '',
      itens: [{ insumoId: '', quantidade: '' }]
    });
    alert('Requisição enviada ao Estoque com sucesso! Aguarde a separação física pelo estoquista.');
  };

  const handleDespacharRequisicao = (reqId) => {
    const req = requisicoes.find(r => r.id === reqId);
    if (!req) return;

    if (!window.confirm(`Confirmar separação e despacho da Requisição ${req.numero} para ${req.setorDestino}? Isso deduzirá os saldos em estoque.`)) {
      return;
    }

    // Deduz do estoque e gera saídas no Kardex
    const dataHoraAgora = `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    const novasMovimentacoes = [];
    let estoqueAtualizado = [...insumosEstoque];

    req.itens.forEach(it => {
      estoqueAtualizado = estoqueAtualizado.map(ins => {
        if (ins.id === it.insumoId) {
          const novoSaldo = Math.max(0, parseFloat((ins.estoqueAtual - it.quantidade).toFixed(2)));
          return { ...ins, estoqueAtual: novoSaldo };
        }
        return ins;
      });

      novasMovimentacoes.push({
        id: Date.now() + Math.random(),
        data: dataHoraAgora,
        insumoNome: it.nome,
        tipo: 'saida',
        quantidade: it.quantidade,
        unidade: it.unidade,
        motivo: `Despacho de Requisição ${req.numero} para ${req.setorDestino}`,
        responsavel: user?.name || 'Estoquista'
      });
    });

    setInsumosEstoque(estoqueAtualizado);
    setMovimentacoes([...novasMovimentacoes, ...movimentacoes]);

    const reqsAtualizadas = requisicoes.map(r => {
      if (r.id === reqId) {
        return {
          ...r,
          status: 'despachado',
          despachadoPor: user?.name || 'Estoquista Responsável',
          dataDespacho: dataHoraAgora
        };
      }
      return r;
    });

    setRequisicoes(reqsAtualizadas);
    alert(`Requisição ${req.numero} despachada com sucesso! O manipulador na cozinha já pode acusar o recebimento.`);
  };

  const handleConfirmarRecebimentoCozinha = (reqId) => {
    const req = requisicoes.find(r => r.id === reqId);
    if (!req) return;

    const dataHoraAgora = `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    const reqsAtualizadas = requisicoes.map(r => {
      if (r.id === reqId) {
        return {
          ...r,
          status: 'recebido',
          recebidoPor: user?.name || 'Manipulador de Cozinha',
          dataRecebimentoCozinha: dataHoraAgora
        };
      }
      return r;
    });

    setRequisicoes(reqsAtualizadas);
    alert(`Recebimento da Requisição ${req.numero} acusado com sucesso pela cozinha! Ciclo rastreável finalizado.`);
  };

  // Registrar Movimentação de Entrada ou Saída
  const handleSalvarMovimentacao = (e) => {
    e.preventDefault();
    const insumoAlvo = insumosEstoque.find(i => i.id === Number(novaMovimentacao.insumoId));
    if (!insumoAlvo) return;

    const qtd = parseFloat(novaMovimentacao.quantidade);
    if (isNaN(qtd) || qtd <= 0) {
      alert('Informe uma quantidade válida.');
      return;
    }

    if (novaMovimentacao.tipo === 'saida' && qtd > insumoAlvo.estoqueAtual) {
      alert(`Quantidade de saída (${qtd} ${insumoAlvo.unidade}) excede o saldo atual em estoque (${insumoAlvo.estoqueAtual} ${insumoAlvo.unidade}).`);
      return;
    }

    const novoSaldo = novaMovimentacao.tipo === 'entrada'
      ? insumoAlvo.estoqueAtual + qtd
      : insumoAlvo.estoqueAtual - qtd;

    const atualizados = insumosEstoque.map(i => {
      if (i.id === insumoAlvo.id) {
        return { ...i, estoqueAtual: parseFloat(novoSaldo.toFixed(2)) };
      }
      return i;
    });

    setInsumosEstoque(atualizados);

    const mov = {
      id: Date.now(),
      data: `${new Date().toISOString().split('T')[0]} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
      insumoNome: insumoAlvo.nome,
      tipo: novaMovimentacao.tipo,
      quantidade: qtd,
      unidade: insumoAlvo.unidade,
      motivo: novaMovimentacao.motivo,
      responsavel: novaMovimentacao.responsavel
    };

    setMovimentacoes([mov, ...movimentacoes]);
    setMostrarModalMovimentacao(false);
    setNovaMovimentacao({
      insumoId: '',
      tipo: 'saida',
      quantidade: '',
      motivo: '',
      responsavel: ''
    });
    alert(`Movimentação de ${mov.tipo.toUpperCase()} efetuada com sucesso! Saldo atualizado.`);
  };

  // Planilha de Validade: Lê do saldo de insumos e ordena conforme pedido
  const insumosParaValidade = [...insumosEstoque]
    .map(item => {
      const dias = calcularDiasRestantes(item.validadeLote);
      const statusValidade = dias < 0 
        ? 'vencido' 
        : dias === 0 
        ? 'vence_hoje' 
        : dias <= 7 
        ? 'critico' 
        : dias <= 15 
        ? 'urgente' 
        : 'noprazo';

      return {
        ...item,
        diasRestantes: dias,
        statusValidade
      };
    })
    .sort((a, b) => {
      // Ordenação: o que vence primeiro até o mais longe (crescente por data/dias restantes)
      if (ordemValidade === 'urgente_primeiro') {
        return a.diasRestantes - b.diasRestantes;
      } else {
        return b.diasRestantes - a.diasRestantes;
      }
    })
    .filter(item => {
      const matchBusca = item.nome.toLowerCase().includes(busca.toLowerCase()) || item.lote.toLowerCase().includes(busca.toLowerCase());
      if (!matchBusca) return false;
      if (filtroValidade === 'todos') return true;
      if (filtroValidade === 'vencidos') return item.statusValidade === 'vencido';
      if (filtroValidade === 'criticos') return item.statusValidade === 'critico' || item.statusValidade === 'vence_hoje';
      if (filtroValidade === 'urgentes') return item.statusValidade === 'urgente';
      if (filtroValidade === 'noprazo') return item.statusValidade === 'noprazo';
      return true;
    });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Topo do Módulo com Identificação Regulatória */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            {isManipulador 
              ? 'Área Operacional da Cozinha • Requisições Internas & Validade Sanitária (FEFO/PVPS)'
              : 'Gestão Integrada de Estoque & Validades • RDC 216/04, Portaria S/IVISA-RIO 002/20 & Cap. X MBPF'
            }
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            {isManipulador ? 'Abastecimento da Cozinha & Validade de Lotes' : 'Gestão Integrada de Estoque, Validades & Recebimento'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isManipulador 
              ? 'Ambiente isolado da cozinha: consulte a prioridade de uso por validade (FEFO), solicite insumos e acuse o recebimento físico do que for despachado.'
              : 'Ciclo completo: conferência de NF com custo automático, planilha de validade FEFO, catálogo de insumos e despacho de requisições da cozinha.'
            }
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start md:self-auto">
          {/* Ação de Nova Requisição disponível para a cozinha e gestor */}
          {(isManipulador || abaAtiva === 'requisicoes') && (
            <button 
              onClick={() => setMostrarModalNovaRequisicao(true)}
              className="px-4 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={15} /> Nova Requisição de Insumos
            </button>
          )}

          {!isManipulador && abaAtiva === 'recebimento' && (
            <button 
              onClick={() => setMostrarModalRecebimento(true)}
              className="px-4 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={15} /> Novo Recebimento
            </button>
          )}

          {!isManipulador && abaAtiva === 'estoque' && (
            <>
              <button 
                onClick={() => setMostrarModalMovimentacao(true)}
                className="px-3.5 py-2 bg-[#ffefd6] hover:bg-[#ffe5be] text-[#b86e00] font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-[#ffce85]"
              >
                <ArrowUpDown size={14} /> Registrar Entrada / Saída
              </button>
              <button 
                onClick={() => setMostrarModalInsumo(true)}
                className="px-4 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} /> Cadastrar Insumo Base
              </button>
            </>
          )}

          {abaAtiva === 'validade' && (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setOrdemValidade(ordemValidade === 'urgente_primeiro' ? 'distante_primeiro' : 'urgente_primeiro')}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200"
              >
                <ArrowUpDown size={14} className="text-[#b86e00]" />
                {ordemValidade === 'urgente_primeiro' ? 'Mais Urgentes Primeiro' : 'Validades Mais Distantes'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs de Navegação da Camada de Estoque */}
      <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {isManipulador ? (
          <>
            <button
              onClick={() => setAbaAtiva('requisicoes')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                abaAtiva === 'requisicoes'
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ClipboardList size={15} />
              <span>1. Minhas Requisições & Cozinha ({requisicoes.length})</span>
              {requisicoes.some(r => r.status === 'despachado') && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Há entregas para acusar recebimento!"></span>
              )}
            </button>

            <button
              onClick={() => setAbaAtiva('validade')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                abaAtiva === 'validade'
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Calendar size={15} />
              <span>2. Planilha de Validade & Lotes (FEFO/PVPS)</span>
              {(itensVencidos > 0 || itensCriticos > 0 || itensUrgentes > 0) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              )}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setAbaAtiva('recebimento')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                abaAtiva === 'recebimento'
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Truck size={15} />
              <span>1. Controle de Recebimento ({recebimentos.length})</span>
            </button>

            <button
              onClick={() => setAbaAtiva('validade')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                abaAtiva === 'validade'
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Calendar size={15} />
              <span>2. Planilha de Validade do Estoque</span>
              {(itensVencidos > 0 || itensCriticos > 0 || itensUrgentes > 0) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              )}
            </button>

            <button
              onClick={() => setAbaAtiva('estoque')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                abaAtiva === 'estoque'
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Boxes size={15} />
              <span>3. Estoque de Insumos & Custos ({insumosEstoque.length})</span>
            </button>

            <button
              onClick={() => setAbaAtiva('requisicoes')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                abaAtiva === 'requisicoes'
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ClipboardList size={15} />
              <span>4. Requisições da Cozinha & Despacho ({requisicoes.filter(r => r.status === 'pendente').length} pendentes)</span>
            </button>
          </>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: CONTROLE DE RECEBIMENTO */}
      {/* ========================================================================= */}
      {abaAtiva === 'recebimento' && (
        <div className="space-y-4">
          {/* Alerta de Regras de Recepção */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-bold text-[#b86e00]">
              <BookOpen size={16} />
              <span>Regras de Recebimento Sanitário (Portaria S/IVISA-RIO 002/2020 & RDC 216/04):</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] text-slate-700">
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">Selo Obrigatório (SIF/SIE/SIM):</strong>
                Carnes, pescados e laticínios exigem carimbo oficial. Proibida entrada de matérias-primas sem inspeção.
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">Faixas de Temperatura:</strong>
                Refrigerados &le; 4°C (tolerado máx 10°C se no rótulo); Congelados &le; -18°C; Pescados de 0°C a 2°C com gelo.
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">Alimentação Automática:</strong>
                Cargas aprovadas são integradas diretamente ao saldo do estoque e à planilha de validade.
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck size={17} className="text-[#b86e00]" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Histórico de Entregas e Conferência Físico-Química
                </h3>
              </div>
              <span className="text-[11px] font-bold text-[#b86e00] bg-[#ffefd6] px-2.5 py-1 rounded-lg border border-[#ffce85]">
                Planilha Oficial de Recebimento de Mercadorias (POP-02)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3">Data</th>
                    <th className="py-3 px-3 min-w-[180px]">Produto / Lote</th>
                    <th className="py-3 px-3">Fornecedor</th>
                    <th className="py-3 px-2 text-center">Selo Inspeção</th>
                    <th className="py-3 px-2 text-center">Temp. Recepção</th>
                    <th className="py-3 px-3">Cond. Embalagem</th>
                    <th className="py-3 px-2 text-center">Status</th>
                    <th className="py-3 px-3">Responsável</th>
                    <th className="py-3 px-3 min-w-[160px]">Medida Corretiva</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {recebimentos.map((r) => {
                    const naoConforme = r.statusConformidade === 'Não Conforme';

                    return (
                      <tr key={r.id} className={naoConforme ? 'bg-rose-50/40' : 'hover:bg-slate-50/50'}>
                        <td className="py-3 px-3 font-semibold text-slate-600 whitespace-nowrap">
                          {r.dataRecebimento}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900 leading-snug">{r.produto}</p>
                          <span className="text-[10px] text-slate-400 font-medium">Lote: {r.lote} • Val: {r.dataValidade}</span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {r.fornecedor}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span className="badge-legal bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                            {r.sif}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center font-bold text-slate-800">
                          <span className={`px-2 py-0.5 rounded ${naoConforme ? 'bg-rose-100 text-rose-800' : 'text-slate-800'}`}>
                            {r.temperatura}°C
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-600">
                          {r.condicaoEmbalagem}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span className={`badge-legal ${naoConforme ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'}`}>
                            {naoConforme ? 'Não Conforme' : 'Conforme'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                          {r.responsavel}
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-600">
                          {r.medidaCorretiva ? (
                            <span className="text-rose-700 font-semibold">{r.medidaCorretiva}</span>
                          ) : (
                            <span className="text-slate-400 italic">Nenhuma (aprovado)</span>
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
      )}

      {/* ========================================================================= */}
      {/* ABA 2: PLANILHA DE VALIDADE DO ESTOQUE (Automática, lendo saldo de insumos) */}
      {/* ========================================================================= */}
      {abaAtiva === 'validade' && (
        <div className="space-y-4">
          {/* Cards de Alerta de Vencimento (Crítico: até 7d | Urgente: 8 a 15d) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total de Lotes</span>
              <h3 className="text-xl font-black text-slate-900 mt-0.5">{insumosEstoque.length} itens</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">Estoque ativo geral</p>
            </div>

            <div className={`p-3.5 rounded-2xl border shadow-2xs ${itensVencidos > 0 ? 'bg-rose-50/60 border-rose-300' : 'bg-white border-slate-200/90'}`}>
              <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">Vencidos (&lt; 0d)</span>
              <h3 className="text-xl font-black text-rose-700 mt-0.5 flex items-center gap-1.5">
                {itensVencidos} {itensVencidos > 0 && <AlertCircle size={16} className="text-rose-600 animate-bounce" />}
              </h3>
              <p className="text-[10px] text-rose-600 mt-0.5 font-medium">Descarte imediato</p>
            </div>

            <div className={`p-3.5 rounded-2xl border shadow-2xs ${itensCriticos > 0 ? 'bg-orange-50/60 border-orange-300' : 'bg-white border-slate-200/90'}`}>
              <span className="text-[10px] font-bold text-orange-800 uppercase tracking-wider block">Críticos (até 7 dias)</span>
              <h3 className="text-xl font-black text-orange-700 mt-0.5 flex items-center gap-1.5">
                {itensCriticos} {itensCriticos > 0 && <AlertTriangle size={16} className="text-orange-600" />}
              </h3>
              <p className="text-[10px] text-orange-700 mt-0.5 font-medium">Uso imediato PVPS</p>
            </div>

            <div className={`p-3.5 rounded-2xl border shadow-2xs ${itensUrgentes > 0 ? 'bg-amber-50/60 border-amber-300' : 'bg-white border-slate-200/90'}`}>
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Urgentes (8 a 15 dias)</span>
              <h3 className="text-xl font-black text-amber-800 mt-0.5">{itensUrgentes} itens</h3>
              <p className="text-[10px] text-amber-700 mt-0.5 font-medium">Atenção no consumo</p>
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">No Prazo (&gt; 15 dias)</span>
              <h3 className="text-xl font-black text-emerald-700 mt-0.5">{itensNoPrazo} itens</h3>
              <p className="text-[10px] text-emerald-600 mt-0.5">Validade segura</p>
            </div>
          </div>

          {/* Filtros e Busca da Planilha de Validade */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative w-full md:w-80">
                <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Buscar insumo ou lote na planilha..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#ff9d0a]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'todos', label: `Todos (${insumosEstoque.length})` },
                  { id: 'vencidos', label: `Vencidos (${itensVencidos})` },
                  { id: 'criticos', label: `Críticos - até 7d (${itensCriticos})` },
                  { id: 'urgentes', label: `Urgentes - 8 a 15d (${itensUrgentes})` },
                  { id: 'noprazo', label: `No Prazo - >15d (${itensNoPrazo})` }
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setFiltroValidade(f.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      filtroValidade === f.id
                        ? 'bg-[#b86e00] text-white shadow-2xs font-bold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tabela de Validade Automática (Lê do Saldo de Insumos) */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 min-w-[200px]">Insumo (Matéria-Prima)</th>
                    <th className="py-3 px-3">Lote do Fornecedor</th>
                    <th className="py-3 px-3 text-center">Quantidade em Saldo</th>
                    <th className="py-3 px-3">Local de Estocagem</th>
                    <th className="py-3 px-3 text-center">Data de Validade</th>
                    <th className="py-3 px-3 text-center">Prazo Restante</th>
                    <th className="py-3 px-3 text-center">Status Sanitário</th>
                    <th className="py-3 px-3 text-center">Ação PVPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {insumosParaValidade.map((item) => {
                    const vencido = item.statusValidade === 'vencido';
                    const venceHoje = item.statusValidade === 'vence_hoje';
                    const critico = item.statusValidade === 'critico';
                    const urgente = item.statusValidade === 'urgente';

                    return (
                      <tr 
                        key={item.id} 
                        className={`transition-colors ${
                          vencido 
                            ? 'bg-rose-50/70 hover:bg-rose-100/60' 
                            : venceHoje 
                            ? 'bg-rose-50/40 hover:bg-rose-100/50' 
                            : critico 
                            ? 'bg-orange-50/40 hover:bg-orange-100/40' 
                            : urgente 
                            ? 'bg-amber-50/30 hover:bg-amber-100/30' 
                            : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{item.nome}</p>
                          <span className="text-[10px] text-slate-400 capitalize font-medium">Cat: {item.categoria}</span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-700">
                          <span className="px-2 py-0.5 bg-slate-100 rounded text-[11px] font-mono">
                            {item.lote}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-800">
                          {item.estoqueAtual} {item.unidade}
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-600 font-medium">
                          {item.localArmazenamento}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-900 whitespace-nowrap">
                          {item.validadeLote}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {vencido ? (
                            <span className="text-rose-700 font-extrabold text-[11px]">
                              Vencido há {Math.abs(item.diasRestantes)} dias
                            </span>
                          ) : venceHoje ? (
                            <span className="text-rose-800 font-black text-[11px] animate-pulse">
                              Vence HOJE!
                            </span>
                          ) : critico ? (
                            <span className="text-orange-700 font-bold text-[11px]">
                              {item.diasRestantes} dias restantes
                            </span>
                          ) : urgente ? (
                            <span className="text-amber-800 font-bold text-[11px]">
                              {item.diasRestantes} dias restantes
                            </span>
                          ) : (
                            <span className="text-slate-700 font-medium text-[11px]">
                              {item.diasRestantes} dias
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`badge-legal ${
                            vencido 
                              ? 'bg-rose-100 text-rose-800 border-rose-300 font-bold' 
                              : venceHoje 
                              ? 'bg-rose-100 text-rose-900 border-rose-400 font-black animate-pulse' 
                              : critico 
                              ? 'bg-orange-100 text-orange-800 border-orange-300 font-bold' 
                              : urgente 
                              ? 'bg-amber-100 text-amber-800 border-amber-200 font-bold' 
                              : 'bg-emerald-100 text-emerald-800 border-emerald-200 font-bold'
                          }`}>
                            {vencido 
                              ? 'DESCARTE SANITÁRIO' 
                              : venceHoje 
                              ? 'VENCE HOJE' 
                              : critico 
                              ? 'CRÍTICO (≤ 7 DIAS)' 
                              : urgente 
                              ? 'URGENTE (8 A 15 DIAS)' 
                              : 'NO PRAZO (> 15 DIAS)'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => {
                              setNovaMovimentacao({
                                insumoId: item.id.toString(),
                                tipo: vencido ? 'saida' : 'saida',
                                quantidade: '',
                                motivo: vencido ? 'Baixa por Vencimento Sanitário' : 'Prioridade PVPS na Produção',
                                responsavel: ''
                              });
                              setMostrarModalMovimentacao(true);
                            }}
                            className="text-[11px] font-bold text-[#b86e00] hover:underline cursor-pointer"
                          >
                            {vencido ? 'Descartar' : 'Baixar Uso'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-[#faf8f5] border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
              <span>
                <strong>Regra PVPS (Primeiro que Vence, Primeiro que Sai):</strong> Ordenada automaticamente do que vence primeiro até o mais longe.
              </span>
              <span className="font-semibold text-slate-700">
                Mostrando {insumosParaValidade.length} de {insumosEstoque.length} itens do saldo
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: ESTOQUE DE INSUMOS, CUSTOS & MOVIMENTAÇÕES (ENTRADA E SAÍDA) */}
      {/* ========================================================================= */}
      {abaAtiva === 'estoque' && (
        <div className="space-y-6">
          {/* Métricas do Estoque Financeiro & Físico */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {isManipulador ? (
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <p className="text-xs font-semibold text-slate-500">Itens Monitorados (Cozinha)</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {insumosEstoque.length} insumos
                </h3>
                <p className="text-[11px] text-emerald-700 mt-0.5 font-bold">Lotes e Validades Ativos</p>
              </div>
            ) : (
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <p className="text-xs font-semibold text-slate-500">Valor Imobilizado em Estoque</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  R$ {valorTotalEstoque.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Calculado pelo custo médio unitário</p>
              </div>
            )}

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Itens Abaixo do Mínimo</p>
              <h3 className="text-2xl font-black text-rose-600 mt-1 flex items-center gap-2">
                {itensAbaixoMinimo} <AlertTriangle size={20} className="text-rose-500" />
              </h3>
              <p className="text-[11px] text-rose-600 mt-0.5 font-medium">Requerem compra ou reposição</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Total de Insumos com Saldo</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {insumosEstoque.length} itens
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Todos com validade e lote ativos</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Movimentações Registradas</p>
              <h3 className="text-2xl font-black text-[#b86e00] mt-1">
                {movimentacoes.length} registros
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Rastreabilidade de entradas e saídas</p>
            </div>
          </div>

          {/* Tabela de Insumos e Saldos */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative w-full md:w-72">
                <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Buscar insumo por nome..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#ff9d0a]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['todos', 'carnes', 'pescados', 'laticinios', 'hortifruti', 'mercearia'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setFiltroCategoria(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      filtroCategoria === cat ? 'bg-[#ffefd6] text-[#b86e00] font-bold border border-[#ffce85]' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Insumo</th>
                    <th className="py-3 px-3">Categoria</th>
                    <th className="py-3 px-3 text-center">Lote / Validade *</th>
                    <th className="py-3 px-3 text-center">Saldo Atual</th>
                    <th className="py-3 px-3 text-center">Estoque Mínimo</th>
                    {!isManipulador && <th className="py-3 px-3 text-right">Custo Unitário</th>}
                    {!isManipulador && <th className="py-3 px-4 text-right">Subtotal em R$</th>}
                    <th className="py-3 px-3 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {insumosEstoque
                    .filter(i => (filtroCategoria === 'todos' || i.categoria === filtroCategoria) && i.nome.toLowerCase().includes(busca.toLowerCase()))
                    .map(item => {
                      const critico = item.estoqueAtual <= item.estoqueMinimo;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4">
                            <p className="font-bold text-slate-800">{item.nome}</p>
                            <span className="text-[10px] text-slate-400">{item.localArmazenamento}</span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-500 capitalize">
                            {item.categoria}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="font-mono text-[11px] text-slate-700 font-semibold block">{item.lote}</span>
                            <span className="text-[10px] text-[#b86e00] font-bold">Val: {item.validadeLote}</span>
                          </td>
                          <td className="py-3 px-3 text-center font-bold">
                            <span className={`px-2 py-0.5 rounded ${critico ? 'bg-rose-100 text-rose-700' : 'text-slate-800'}`}>
                              {item.estoqueAtual} {item.unidade}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-slate-500">
                            {item.estoqueMinimo} {item.unidade}
                          </td>
                          {!isManipulador && (
                            <td className="py-3 px-3 text-right font-medium text-slate-600">
                              R$ {Number(item.custoUnitario || 0).toFixed(2)}
                            </td>
                          )}
                          {!isManipulador && (
                            <td className="py-3 px-4 text-right font-bold text-slate-900">
                              R$ {(Number(item.estoqueAtual || 0) * Number(item.custoUnitario || 0)).toFixed(2)}
                            </td>
                          )}
                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => {
                                setNovaMovimentacao({
                                  insumoId: item.id.toString(),
                                  tipo: 'saida',
                                  quantidade: '',
                                  motivo: '',
                                  responsavel: ''
                                });
                                setMostrarModalMovimentacao(true);
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-[#ffefd6] hover:text-[#b86e00] text-slate-700 rounded-lg text-[11px] font-bold transition-all cursor-pointer"
                            >
                              Movimentar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* SEÇÃO: HISTÓRICO DE ENTRADAS E SAÍDAS (Kardex de Movimentações) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <History size={17} className="text-[#b86e00]" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Kardex de Movimentação de Insumos (Entradas e Saídas)
                </h3>
              </div>
              <button 
                onClick={() => setMostrarModalMovimentacao(true)}
                className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Nova Movimentação
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Data / Hora</th>
                    <th className="py-2.5 px-3">Insumo</th>
                    <th className="py-2.5 px-3 text-center">Tipo</th>
                    <th className="py-2.5 px-3 text-center">Quantidade</th>
                    <th className="py-2.5 px-3">Motivo / Justificativa</th>
                    <th className="py-2.5 px-3">Responsável</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {movimentacoes.map((mov) => {
                    const isEntrada = mov.tipo === 'entrada';

                    return (
                      <tr key={mov.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 font-semibold text-slate-600 whitespace-nowrap">
                          {mov.data}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">
                          {mov.insumoNome}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[10px] ${
                            isEntrada ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {isEntrada ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                            {isEntrada ? 'ENTRADA' : 'SAÍDA'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-black text-slate-900">
                          {isEntrada ? `+${mov.quantidade}` : `-${mov.quantidade}`} {mov.unidade}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 font-medium">
                          {mov.motivo}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">
                          {mov.responsavel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4 (OU ABA 1 PARA MANIPULADOR): REQUISIÇÕES INTERNAS DA COZINHA */}
      {/* ========================================================================= */}
      {abaAtiva === 'requisicoes' && (
        <div className="space-y-4">
          {/* Banner de Rastreabilidade Cozinha <-> Estoque */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2.5 text-xs text-amber-950">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-[#b86e00]">
                <ClipboardList size={16} />
                <span>Fluxo Rastreável de Abastecimento Interno (Cozinha &harr; Estoque):</span>
              </div>
              <span className="text-[10px] font-bold text-amber-900 bg-white px-2.5 py-0.5 rounded-full border border-amber-200">
                Separação Física & Baixa Controlada
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] text-slate-700">
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70 space-y-0.5">
                <strong className="text-amber-900 block font-extrabold">1. Solicitação da Cozinha:</strong>
                <p>Manipulador/Cozinheiro gera a requisição selecionando os insumos necessários para sua praça.</p>
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70 space-y-0.5">
                <strong className="text-amber-900 block font-extrabold">2. Separação & Despacho:</strong>
                <p>Estoquista confere o lote FEFO, separa os produtos, efetua a saída no sistema e despacha para a cozinha.</p>
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70 space-y-0.5">
                <strong className="text-amber-900 block font-extrabold">3. Recebimento na Cozinha:</strong>
                <p>A equipe da cozinha confere os itens entregues e acusa o recebimento, concluindo o ciclo rastreável.</p>
              </div>
            </div>
          </div>

          {/* Cards Rápidos de Status das Requisições */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total de Requisições</span>
              <h3 className="text-xl font-black text-slate-900 mt-0.5">{requisicoes.length}</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Ciclo completo</p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-amber-200/90 shadow-2xs bg-amber-50/20">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Pendentes de Separação</span>
              <h3 className="text-xl font-black text-amber-700 mt-0.5">{requisicoes.filter(r => r.status === 'pendente').length}</h3>
              <p className="text-[10px] text-amber-600 mt-0.5">Aguardando estoque</p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-blue-200/90 shadow-2xs bg-blue-50/20">
              <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Em Trânsito p/ Cozinha</span>
              <h3 className="text-xl font-black text-blue-700 mt-0.5">{requisicoes.filter(r => r.status === 'despachado').length}</h3>
              <p className="text-[10px] text-blue-600 mt-0.5">Aguardando confirmação</p>
            </div>
            <div className="bg-white p-3.5 rounded-2xl border border-emerald-200/90 shadow-2xs bg-emerald-50/20">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Recebidas na Cozinha</span>
              <h3 className="text-xl font-black text-emerald-700 mt-0.5">{requisicoes.filter(r => r.status === 'recebido').length}</h3>
              <p className="text-[10px] text-emerald-600 mt-0.5">Entregas concluídas</p>
            </div>
          </div>

          {/* Lista de Requisições */}
          <div className="space-y-3">
            {requisicoes.map((req) => {
              const isPendente = req.status === 'pendente';
              const isDespachado = req.status === 'despachado';
              const isRecebido = req.status === 'recebido';

              return (
                <div 
                  key={req.id} 
                  className={`bg-white rounded-2xl border shadow-2xs overflow-hidden transition-all ${
                    isDespachado ? 'border-blue-300 ring-2 ring-blue-100' : isPendente ? 'border-amber-200' : 'border-slate-200/90'
                  }`}
                >
                  <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-black text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                        {req.numero}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {req.setorDestino}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        • Solicitado por <strong>{req.solicitante}</strong> às {req.dataHora}
                      </span>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {isPendente && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200">
                          <Clock size={12} className="text-amber-600" />
                          Pendente de Separação (Estoque)
                        </span>
                      )}
                      {isDespachado && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-blue-100 text-blue-900 border border-blue-300 animate-pulse">
                          <Truck size={12} className="text-blue-600" />
                          Em Trânsito para Cozinha
                        </span>
                      )}
                      {isRecebido && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-200">
                          <CheckCircle2 size={12} className="text-emerald-600" />
                          Recebido na Cozinha (Concluído)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tabela de Itens da Requisição */}
                  <div className="p-4 space-y-3">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100">
                          <tr>
                            <th className="pb-2">Insumo Solicitado</th>
                            <th className="pb-2 text-center">Quantidade</th>
                            <th className="pb-2 text-center">Unidade</th>
                            <th className="pb-2">Lote Sugerido (FEFO)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-800 font-semibold">
                          {req.itens.map((it, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="py-2.5 font-bold text-slate-900">{it.nome}</td>
                              <td className="py-2.5 text-center font-black text-amber-900">{it.quantidade}</td>
                              <td className="py-2.5 text-center text-slate-500 font-mono text-[11px]">{it.unidade}</td>
                              <td className="py-2.5">
                                <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                                  {it.loteSugerido}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {req.observacoes && (
                      <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                        <strong>Obs:</strong> {req.observacoes}
                      </p>
                    )}

                    {/* Ações e Rastreamento */}
                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500">
                        {isDespachado && (
                          <span className="text-blue-800 font-medium">
                            &bull; Despachado por <strong>{req.despachadoPor}</strong> em {req.dataDespacho}.
                          </span>
                        )}
                        {isRecebido && (
                          <span className="text-emerald-800 font-medium">
                            &bull; Recebido e conferido na cozinha por <strong>{req.recebidoPor}</strong> em {req.dataRecebimentoCozinha}.
                          </span>
                        )}
                        {isPendente && (
                          <span className="text-slate-400">
                            Aguardando separação física no almoxarifado/câmaras.
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {isPendente && !isManipulador && (
                          <button
                            type="button"
                            onClick={() => handleDespacharRequisicao(req.id)}
                            className="px-3.5 py-1.5 bg-[#b86e00] hover:bg-[#995c00] text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <Send size={13} />
                            <span>Separar & Despachar para Cozinha</span>
                          </button>
                        )}

                        {isDespachado && (
                          <button
                            type="button"
                            onClick={() => handleConfirmarRecebimentoCozinha(req.id)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <PackageCheck size={15} />
                            <span>Confirmar Recebimento na Cozinha</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: REGISTRAR RECEBIMENTO */}
      {/* ========================================================================= */}
      {mostrarModalRecebimento && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Planilha de Recebimento</span>
                <h3 className="text-base font-extrabold text-slate-900">Conferência Sanitária de Entrega</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalRecebimento(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoRecebimento} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Produto / Matéria-Prima *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Peito de Frango Congelado"
                  value={novoRecebimento.produto}
                  onChange={(e) => setNovoRecebimento({...novoRecebimento, produto: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fornecedor *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Razão Social / Nome Fantasia"
                    value={novoRecebimento.fornecedor}
                    onChange={(e) => setNovoRecebimento({...novoRecebimento, fornecedor: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Selo Oficial (SIF/SIE/SIM) *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: SIF 1205 ou SIM 04"
                    value={novoRecebimento.sif}
                    onChange={(e) => setNovoRecebimento({...novoRecebimento, sif: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Temperatura (°C) *</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    required
                    placeholder="Ex: 3.5 ou -18"
                    value={novoRecebimento.temperatura}
                    onChange={(e) => {
                      const temp = parseFloat(e.target.value);
                      const cond = novoRecebimento.condicaoEmbalagem;
                      const status = (!isNaN(temp) && temp > 10) ? 'Não Conforme' : (cond !== '1 - Íntegra' ? 'Não Conforme' : 'Conforme');
                      setNovoRecebimento({...novoRecebimento, temperatura: e.target.value, statusConformidade: status});
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Validade do Lote *</label>
                  <input 
                    type="date" 
                    required
                    value={novoRecebimento.dataValidade}
                    onChange={(e) => setNovoRecebimento({...novoRecebimento, dataValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lote *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: LT-441"
                    value={novoRecebimento.lote}
                    onChange={(e) => setNovoRecebimento({...novoRecebimento, lote: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              {/* Quantidade, NF e Cálculo Automático de Custo Unitário */}
              <div className="p-3 bg-[#faf8f5] rounded-xl border border-slate-200/90 space-y-2.5">
                <div className="text-[11px] font-bold text-[#b86e00] flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Receipt size={13} />
                    <span>Conferência de Faturamento & Custo Unitário Automático</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Custo = Total NF ÷ Qtd
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Número da NF *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ex: NF-e 44812"
                      value={novoRecebimento.numeroNF}
                      onChange={(e) => setNovoRecebimento({...novoRecebimento, numeroNF: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Valor Total na NF (R$) *</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      required
                      placeholder="Ex: 589.00"
                      value={novoRecebimento.valorTotalNF}
                      onChange={(e) => setNovoRecebimento({...novoRecebimento, valorTotalNF: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-0.5">Qtd. Recebida *</label>
                    <div className="flex gap-1.5">
                      <input 
                        type="number" 
                        step="0.01" 
                        required
                        placeholder="Ex: 10.0"
                        value={novoRecebimento.quantidadeRecebida}
                        onChange={(e) => setNovoRecebimento({...novoRecebimento, quantidadeRecebida: e.target.value})}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                      />
                      <select 
                        value={novoRecebimento.unidade}
                        onChange={(e) => setNovoRecebimento({...novoRecebimento, unidade: e.target.value})}
                        className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                      >
                        <option value="KG">KG</option>
                        <option value="L">L</option>
                        <option value="UN">UN</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Box de Custo Calculado Automaticamente */}
                {parseFloat(novoRecebimento.valorTotalNF) > 0 && parseFloat(novoRecebimento.quantidadeRecebida) > 0 && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs animate-fadeIn">
                    <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
                      <Check size={14} className="text-emerald-600" />
                      Custo Unitário Calculado Automaticamente:
                    </span>
                    <strong className="text-emerald-950 text-sm font-black">
                      R$ {(parseFloat(novoRecebimento.valorTotalNF) / parseFloat(novoRecebimento.quantidadeRecebida)).toFixed(2)} / {novoRecebimento.unidade}
                    </strong>
                  </div>
                )}

                <p className="text-[10px] text-slate-500">
                  * O sistema calcula a divisão automaticamente a partir da nota fiscal e alimenta o custo unitário e o lote na planilha de validade.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Condição da Embalagem *</label>
                  <select 
                    value={novoRecebimento.condicaoEmbalagem}
                    onChange={(e) => {
                      const cond = e.target.value;
                      const temp = parseFloat(novoRecebimento.temperatura);
                      const status = (cond !== '1 - Íntegra' || (!isNaN(temp) && temp > 10)) ? 'Não Conforme' : 'Conforme';
                      setNovoRecebimento({...novoRecebimento, condicaoEmbalagem: cond, statusConformidade: status});
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="1 - Íntegra">1 - Íntegra</option>
                    <option value="2 - Rasgada, amassada ou furada">2 - Rasgada, amassada ou furada</option>
                    <option value="3 - Estufada">3 - Estufada</option>
                    <option value="4 - Sinais de descongelamento">4 - Sinais de descongelamento</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status / Parecer *</label>
                  <select 
                    value={novoRecebimento.statusConformidade}
                    onChange={(e) => setNovoRecebimento({...novoRecebimento, statusConformidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                  >
                    <option value="Conforme">Conforme (Aprovado)</option>
                    <option value="Não Conforme">Não Conforme (Rejeitado/Ajustado)</option>
                  </select>
                </div>
              </div>

              {novoRecebimento.statusConformidade === 'Não Conforme' && (
                <div>
                  <label className="block text-xs font-bold text-rose-800 mb-1">Medida Corretiva Obrigatória *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Mercadoria recusada e devolvida ao motorista..."
                    value={novoRecebimento.medidaCorretiva}
                    onChange={(e) => setNovoRecebimento({...novoRecebimento, medidaCorretiva: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-rose-300 rounded-lg outline-none bg-rose-50/20"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Responsável pelo Recebimento *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Nome de quem conferiu"
                  value={novoRecebimento.responsavel}
                  onChange={(e) => setNovoRecebimento({...novoRecebimento, responsavel: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalRecebimento(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Salvar Recebimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CADASTRAR NOVO INSUMO (Validade e Lote Obrigatórios) */}
      {/* ========================================================================= */}
      {mostrarModalInsumo && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Cadastro de Matéria-Prima</span>
                <h3 className="text-base font-extrabold text-slate-900">Novo Insumo em Estoque</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalInsumo(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoInsumo} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Insumo *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Arroz Arbóreo Tipo 1"
                  value={novoInsumo.nome}
                  onChange={(e) => setNovoInsumo({...novoInsumo, nome: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Categoria *</label>
                  <select 
                    value={novoInsumo.categoria}
                    onChange={(e) => setNovoInsumo({...novoInsumo, categoria: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-semibold"
                  >
                    <option value="carnes">Carnes & Aves</option>
                    <option value="pescados">Pescados & Frutos do Mar</option>
                    <option value="laticinios">Laticínios & Derivados</option>
                    <option value="hortifruti">Hortifrúti</option>
                    <option value="mercearia">Mercearia / Estoque Seco</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unidade de Medida *</label>
                  <select 
                    value={novoInsumo.unidade}
                    onChange={(e) => setNovoInsumo({...novoInsumo, unidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                  >
                    <option value="KG">Quilogramas (KG)</option>
                    <option value="L">Litros (L)</option>
                    <option value="UN">Unidades (UN)</option>
                    <option value="CX">Caixas (CX)</option>
                    <option value="PCT">Pacotes (PCT)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estoque Mínimo *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required
                    placeholder="Ex: 10.0"
                    value={novoInsumo.estoqueMinimo}
                    onChange={(e) => setNovoInsumo({...novoInsumo, estoqueMinimo: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Custo Unitário Referencial (R$) <span className="text-slate-400 font-normal">(Opcional)</span>
                  </label>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="Auto via NF (ou digite estimativa)"
                    value={novoInsumo.custoReferencia}
                    onChange={(e) => setNovoInsumo({...novoInsumo, custoReferencia: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-semibold text-slate-900"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Calculado no recebimento: Valor Total NF ÷ Quantidade
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-950 space-y-1">
                <span className="font-bold flex items-center gap-1.5 text-[#b86e00]">
                  <CheckCircle2 size={13} />
                  <span>Lote & Custo Vinculados ao Recebimento Físico:</span>
                </span>
                <p className="text-[10px] text-slate-600 leading-relaxed">
                  Lote, validade e custo unitário definitivo <strong>não</strong> são exigidos no cadastro base. O lote acompanha a mercadoria na planilha interna de controle FEFO e o custo unitário exato é calculado automaticamente a partir do valor total da nota fiscal de entrada.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Local de Armazenamento Sanitário *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Despensa Seca - Prateleira A2"
                  value={novoInsumo.localArmazenamento}
                  onChange={(e) => setNovoInsumo({...novoInsumo, localArmazenamento: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalInsumo(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Cadastrar Insumo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: REGISTRAR MOVIMENTAÇÃO (Entrada ou Saída) */}
      {/* ========================================================================= */}
      {mostrarModalMovimentacao && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Kardex de Insumos</span>
                <h3 className="text-base font-extrabold text-slate-900">Registrar Entrada ou Saída</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalMovimentacao(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarMovimentacao} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Movimentação *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNovaMovimentacao({...novaMovimentacao, tipo: 'entrada'})}
                    className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      novaMovimentacao.tipo === 'entrada'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <ArrowUpRight size={14} /> Entrada (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNovaMovimentacao({...novaMovimentacao, tipo: 'saida'})}
                    className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      novaMovimentacao.tipo === 'saida'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <ArrowDownRight size={14} /> Saída (-)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Insumo Alvo *</label>
                <select 
                  required
                  value={novaMovimentacao.insumoId}
                  onChange={(e) => setNovaMovimentacao({...novaMovimentacao, insumoId: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-semibold text-slate-800"
                >
                  <option value="">Selecione o insumo...</option>
                  {insumosEstoque.map(i => (
                    <option key={i.id} value={i.id}>
                      {i.nome} (Saldo Atual: {i.estoqueAtual} {i.unidade} • Val: {i.validadeLote})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quantidade Movimentada *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required
                  placeholder="Ex: 2.5"
                  value={novaMovimentacao.quantidade}
                  onChange={(e) => setNovaMovimentacao({...novaMovimentacao, quantidade: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Motivo / Destino *</label>
                <input 
                  type="text" 
                  required
                  placeholder={novaMovimentacao.tipo === 'saida' ? 'Ex: Produção da Cozinha Quente / Descarte' : 'Ex: Compra Adicional / Ajuste Balanço'}
                  value={novaMovimentacao.motivo}
                  onChange={(e) => setNovaMovimentacao({...novaMovimentacao, motivo: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Responsável *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Nome de quem realizou a movimentação"
                  value={novaMovimentacao.responsavel}
                  onChange={(e) => setNovaMovimentacao({...novaMovimentacao, responsavel: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-medium"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalMovimentacao(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 font-bold rounded-xl text-xs text-white shadow-2xs cursor-pointer ${
                    novaMovimentacao.tipo === 'entrada' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  Confirmar {novaMovimentacao.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: NOVA REQUISIÇÃO DA COZINHA (Workflow Rastreável) */}
      {/* ========================================================================= */}
      {mostrarModalNovaRequisicao && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Abastecimento Interno</span>
                <h3 className="text-base font-extrabold text-slate-900">Nova Requisição da Cozinha</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalNovaRequisicao(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCriarRequisicao} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Solicitante *</label>
                  <input 
                    type="text" 
                    required
                    value={novaRequisicao.solicitante}
                    onChange={(e) => setNovaRequisicao({...novaRequisicao, solicitante: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Praça / Setor de Destino *</label>
                  <select 
                    value={novaRequisicao.setorDestino}
                    onChange={(e) => setNovaRequisicao({...novaRequisicao, setorDestino: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-semibold"
                  >
                    <option value="Cozinha Quente">Cozinha Quente (Fogões/Fornos)</option>
                    <option value="Sushi Bar">Sushi Bar / Pescados Crus</option>
                    <option value="Confeitaria / Sobremesas">Confeitaria / Sobremesas</option>
                    <option value="Saladas & Frios">Saladas & Frios (Garde Manger)</option>
                    <option value="Frituras / Chapa">Frituras / Chapa</option>
                    <option value="Bar & Bebidas">Bar & Bebidas</option>
                  </select>
                </div>
              </div>

              {/* Linhas de Itens Solicitados */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Insumos Solicitados *</label>
                  <button
                    type="button"
                    onClick={() => setNovaRequisicao({
                      ...novaRequisicao,
                      itens: [...novaRequisicao.itens, { insumoId: '', quantidade: '' }]
                    })}
                    className="text-[11px] font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={12} /> + Adicionar Outro Insumo
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {novaRequisicao.itens.map((it, idx) => (
                    <div key={idx} className="flex gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200">
                      <select 
                        required
                        value={it.insumoId}
                        onChange={(e) => {
                          const novosItens = [...novaRequisicao.itens];
                          novosItens[idx].insumoId = e.target.value;
                          setNovaRequisicao({...novaRequisicao, itens: novosItens});
                        }}
                        className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-semibold"
                      >
                        <option value="">Selecione o insumo...</option>
                        {insumosEstoque.map(ins => (
                          <option key={ins.id} value={ins.id}>
                            {ins.nome} (Disponível: {ins.estoqueAtual} {ins.unidade})
                          </option>
                        ))}
                      </select>

                      <input 
                        type="number" 
                        step="0.01" 
                        required
                        placeholder="Qtd."
                        value={it.quantidade}
                        onChange={(e) => {
                          const novosItens = [...novaRequisicao.itens];
                          novosItens[idx].quantidade = e.target.value;
                          setNovaRequisicao({...novaRequisicao, itens: novosItens});
                        }}
                        className="w-20 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold text-center"
                      />

                      {novaRequisicao.itens.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const novosItens = novaRequisicao.itens.filter((_, i) => i !== idx);
                            setNovaRequisicao({...novaRequisicao, itens: novosItens});
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer font-bold"
                          title="Remover linha"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Observações da Requisição (Opcional)</label>
                <input 
                  type="text" 
                  placeholder="Ex: Preparo para o turno da noite / Ficha do prato principal"
                  value={novaRequisicao.observacoes}
                  onChange={(e) => setNovaRequisicao({...novaRequisicao, observacoes: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalNovaRequisicao(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send size={13} />
                  <span>Emitir Requisição</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
