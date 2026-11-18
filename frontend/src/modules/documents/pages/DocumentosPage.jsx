import React, { useState, useMemo } from 'react';
import { 
  FolderArchive, 
  FileText, 
  Download, 
  Plus, 
  BookOpen, 
  AlertTriangle, 
  CheckCircle2, 
  Calendar,
  Building2,
  Clock,
  ShieldCheck,
  ChevronDown,
  Info,
  Flame,
  Check,
  Trash2,
  Truck,
  FileCheck,
  Layers,
  Users,
  UserCheck,
  History,
  Printer,
  ExternalLink,
  ShieldAlert,
  Edit3,
  Upload,
  X,
  Eye,
  Save,
  Lock,
  Copy,
  FileSpreadsheet,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
// Função Universal de Download de Documentos (Gera PDF/DOC digitalizado autenticado)
function handleDownloadArquivo(nomeArquivo, titulo = 'Documento Sanitário', conteudoCustom = null) {
  const nomeFinal = nomeArquivo || 'documento_sanitario.pdf';
  const dataAtual = new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');
  const authCode = Math.random().toString(36).substring(2, 15).toUpperCase();
  const conteudo = conteudoCustom || `%PDF-1.4
% Control Quality Pro - Dossiê Sanitário Contínuo
% Documento: ${titulo}
% Arquivo Digital: ${nomeFinal}
% Data da Consulta / Emissão: ${dataAtual}
% Validação Sanitária: Portaria S/IVISA-RIO 002/2020 e RDC ANVISA 216/2004
% Autenticidade Digital: ${authCode}
---------------------------------------------------------------------------------
COMPROVANTE DE AUTENTICIDADE E ACESSO AO DOCUMENTO REGULAMENTAR
Restaurante Matriz Rio de Janeiro
Licença Sanitária VISA: Ativa e Homologada
Responsável Técnico: Nutricionista RT (CRN-4)
---------------------------------------------------------------------------------
[Arquivo digitalizado pronto para inspeção da autoridade sanitária ou auditoria externa]
`;
  const tipoMime = nomeFinal.endsWith('.txt') ? 'text/plain;charset=utf-8' : (nomeFinal.endsWith('.doc') || nomeFinal.endsWith('.docx')) ? 'application/msword' : 'application/pdf';
  const blob = new Blob([conteudo], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeFinal;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function DocumentosPage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';
  const isNutri = roleAtiva === 'nutricionista';
  const isGestor = roleAtiva === 'gestor';

  const [abaAtiva, setAbaAtiva] = useState('documentos'); // 'documentos' | 'modelos_mbpf'
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [docExpandido, setDocExpandido] = useState(null);
  const [visualizacaoModo, setVisualizacaoModo] = useState('vigentes'); // 'vigentes' | 'historico' | 'auditoria'
  const [mostrarModalRevisaoAnual, setMostrarModalRevisaoAnual] = useState(false);
  const [modeloSelecionado, setModeloSelecionado] = useState(null);
  const [copiadoFeedback, setCopiadoFeedback] = useState(false);

  // =========================================================================
  // 1. GESTÃO DE MTR & CDF (Sistema INEA / SINIR - Óleo, Orgânicos e Gordura)
  // =========================================================================
  const [manifestosMTR, setManifestosMTR] = useState([
    {
      id: 1,
      numeroMTR: 'MTR-INEA-2026-08841',
      tipoResiduo: 'Óleo Vegetal Usado (Saturação Frituras)',
      quantidade: '120 Litros (6 bombonas de 20L)',
      dataEmissaoMTR: '2026-09-20',
      transportador: 'PAC Óleo Reciclagem e Transporte Ltda',
      destinadorFinal: 'Reveg Biodiesel e Saboaria Industrial',
      tecnologiaDestinacao: 'Reciclagem / Produção de Biodiesel',
      numeroCDF: 'CDF-2026-0941',
      dataEmissaoCDF: '2026-10-05',
      prazoLimiteCDF: '2026-11-04',
      statusCDF: 'emitido',
      arquivoMTR: 'mtr_oleo_set26_assinado.pdf',
      arquivoCDF: 'cdf_oleo_set26_destinador.pdf'
    },
    {
      id: 2,
      numeroMTR: 'MTR-INEA-2026-09102',
      tipoResiduo: 'Resíduos Orgânicos de Pré-Preparo / Sobras de Alimento',
      quantidade: '450 Kg (Bombonas Herméticas)',
      dataEmissaoMTR: '2026-09-30',
      transportador: 'Bragatec Ambiental / Coleta Especial',
      destinadorFinal: 'Ciclo Orgânico Compostagem Urbana',
      tecnologiaDestinacao: 'Compostagem Termofílica / Adubo Orgânico',
      numeroCDF: '',
      dataEmissaoCDF: '',
      prazoLimiteCDF: '2026-11-14',
      statusCDF: 'pendente',
      arquivoMTR: 'mtr_organicos_set26.pdf',
      arquivoCDF: null
    },
    {
      id: 3,
      numeroMTR: 'MTR-INEA-2026-08120',
      tipoResiduo: 'Lodo Gorduroso de Caixa de Gordura (Esgotamento)',
      quantidade: '1.200 Litros (Caminhão Auto-Vácuo)',
      dataEmissaoMTR: '2026-06-10',
      transportador: 'Desentupidora e Limpadora Rio Limpo',
      destinadorFinal: 'Estação de Tratamento de Efluentes (ETE) Alegria',
      tecnologiaDestinacao: 'Tratamento Biológico de Efluentes Sanitários',
      numeroCDF: 'CDF-ETE-2026-0044',
      dataEmissaoCDF: '2026-07-08',
      prazoLimiteCDF: '2026-07-25',
      statusCDF: 'emitido',
      arquivoMTR: 'mtr_caixa_gordura_jun26.pdf',
      arquivoCDF: 'cdf_caixa_gordura_jun26.pdf'
    }
  ]);

  const [novoMTR, setNovoMTR] = useState({
    numeroMTR: '',
    tipoResiduo: 'Óleo Vegetal Usado (Saturação Frituras)',
    quantidade: '',
    transportador: '',
    destinadorFinal: '',
    tecnologiaDestinacao: 'Reciclagem / Produção de Biodiesel',
    prazoDiasCDF: 45
  });
  const [mostrarModalMTR, setMostrarModalMTR] = useState(false);

  // =========================================================================
  // 2. EXTINTORES DE INCÊNDIO DA UNIDADE (Múltiplas Entradas)
  // =========================================================================
  const [extintores, setExtintores] = useState([
    { id: 1, codigo: 'EXT-01', tipo: 'Água Pressurizada (AP 10L)', local: 'Cozinha Quente / Fogões', cargaValidade: '2027-03-10', hidrostaticoValidade: '2029-03-10', status: 'valido' },
    { id: 2, codigo: 'EXT-02', tipo: 'Pó Químico Seco (PQS 4kg)', local: 'Fritadeiras / Coifa', cargaValidade: '2027-03-10', hidrostaticoValidade: '2029-03-10', status: 'valido' },
    { id: 3, codigo: 'EXT-03', tipo: 'Gás Carbônico (CO2 6kg)', local: 'Quadro de Luz / Salão', cargaValidade: '2026-11-15', hidrostaticoValidade: '2028-11-15', status: 'valido' },
    { id: 4, codigo: 'EXT-04', tipo: 'Pó Especial Classe K (Gorduras/Óleos)', local: 'Bancada de Fritura e Chapas', cargaValidade: '2027-05-20', hidrostaticoValidade: '2030-05-20', status: 'valido' }
  ]);

  const [novoExtintor, setNovoExtintor] = useState({
    codigo: '',
    tipo: 'Pó Químico Seco (PQS 4kg)',
    local: '',
    cargaValidade: '',
    hidrostaticoValidade: ''
  });
  const [mostrarModalExtintor, setMostrarModalExtintor] = useState(false);

  // =========================================================================
  // 3. GESTÃO INDIVIDUAL DE ASO DOS MANIPULADORES (Até 100, 250+ com até 3 ASOs cada)
  // =========================================================================
  const [manipuladores, setManipuladores] = useState([
    {
      id: 1,
      matricula: 'MAN-001',
      nome: 'Carlos Eduardo Souza',
      cargo: 'Cozinheiro Chefe',
      setor: 'Cozinha Quente',
      cpf: '***.451.887-**',
      dataAdmissao: '2023-03-15',
      asos: [
        {
          id: 101,
          tipo: 'Periódico Anual',
          dataEmissao: '2026-02-15',
          dataValidade: '2027-02-15',
          status: 'Apto',
          medico: 'Dr. Roberto Lemos (CRM 52.8841-1)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF (Negativo), Coprocultura (Negativo), Hemograma',
          arquivoNome: 'aso_carlos_2026.pdf',
          vigente: true
        },
        {
          id: 102,
          tipo: 'Periódico Anual',
          dataEmissao: '2025-02-10',
          dataValidade: '2026-02-10',
          status: 'Apto',
          medico: 'Dra. Ana Paula (CRM 52.7102-3)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF, Coprocultura',
          arquivoNome: 'aso_carlos_2025.pdf',
          vigente: false
        },
        {
          id: 103,
          tipo: 'Admissional',
          dataEmissao: '2024-02-05',
          dataValidade: '2025-02-05',
          status: 'Apto',
          medico: 'Dr. Roberto Lemos (CRM 52.8841-1)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF, Coprocultura, VDRL',
          arquivoNome: 'aso_carlos_2024.pdf',
          vigente: false
        }
      ]
    },
    {
      id: 2,
      matricula: 'MAN-002',
      nome: 'Mariana Lima Santos',
      cargo: 'Auxiliar de Cozinha / Saladeira',
      setor: 'Pré-Preparo & Hortifrúti',
      cpf: '***.332.910-**',
      dataAdmissao: '2024-04-10',
      asos: [
        {
          id: 201,
          tipo: 'Periódico Anual',
          dataEmissao: '2026-04-10',
          dataValidade: '2027-04-10',
          status: 'Apto',
          medico: 'Dr. Roberto Lemos (CRM 52.8841-1)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF (Negativo), Coprocultura (Negativo)',
          arquivoNome: 'aso_mariana_2026.pdf',
          vigente: true
        },
        {
          id: 202,
          tipo: 'Admissional',
          dataEmissao: '2025-04-08',
          dataValidade: '2026-04-08',
          status: 'Apto',
          medico: 'Dra. Ana Paula (CRM 52.7102-3)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF, Coprocultura',
          arquivoNome: 'aso_mariana_2025.pdf',
          vigente: false
        }
      ]
    },
    {
      id: 3,
      matricula: 'MAN-003',
      nome: 'João Pedro da Silva',
      cargo: 'Chapeiro & Manipulador de Carnes',
      setor: 'Chapa / Frituras',
      cpf: '***.889.124-**',
      dataAdmissao: '2023-01-20',
      asos: [
        {
          id: 301,
          tipo: 'Periódico Anual',
          dataEmissao: '2026-01-20',
          dataValidade: '2027-01-20',
          status: 'Apto',
          medico: 'Dr. Roberto Lemos (CRM 52.8841-1)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF (Negativo), Coprocultura (Negativo), Micologia',
          arquivoNome: 'aso_joao_2026.pdf',
          vigente: true
        },
        {
          id: 302,
          tipo: 'Periódico Anual',
          dataEmissao: '2025-01-18',
          dataValidade: '2026-01-18',
          status: 'Apto',
          medico: 'Dra. Ana Paula (CRM 52.7102-3)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF, Coprocultura',
          arquivoNome: 'aso_joao_2025.pdf',
          vigente: false
        },
        {
          id: 303,
          tipo: 'Admissional',
          dataEmissao: '2024-01-15',
          dataValidade: '2025-01-15',
          status: 'Apto',
          medico: 'Dr. Roberto Lemos (CRM 52.8841-1)',
          clinica: 'MedWork Ocupacional RJ',
          exames: 'EPF, Coprocultura',
          arquivoNome: 'aso_joao_2024.pdf',
          vigente: false
        }
      ]
    }
  ]);

  const [mostrarModalManipulador, setMostrarModalManipulador] = useState(false);
  const [novoManipulador, setNovoManipulador] = useState({
    nome: '',
    cargo: 'Auxiliar de Cozinha',
    setor: 'Cozinha Quente',
    cpf: '',
    dataAdmissao: ''
  });

  const [mostrarModalNovoASO, setMostrarModalNovoASO] = useState(false);
  const [manipuladorSelecionadoId, setManipuladorSelecionadoId] = useState(null);
  const [novoASO, setNovoASO] = useState({
    tipo: 'Periódico Anual',
    dataEmissao: '',
    dataValidade: '',
    medico: '',
    clinica: '',
    exames: 'EPF (Negativo), Coprocultura (Negativo)',
    status: 'Apto',
    arquivoNome: 'aso_anexo.pdf'
  });

  // =========================================================================
  // 4. ESPELHO CONTÍNUO DE DOCUMENTOS & RETENÇÃO HISTÓRICA REGULAMENTAR
  // Regras de Retenção: Semestrais até 6, Anuais até 3, Mensais até 24, Trimestrais até 12
  // =========================================================================
  const [documentos, setDocumentos] = useState([
    {
      id: 1,
      isCore: true,
      titulo: 'Alvará Sanitário da Unidade (Licença Sanitária)',
      orgao: 'IVISA-Rio / SISVISA / Prefeitura do RJ',
      periodicidade: 'Anual',
      limiteHistorico: 3, // Até 3 registros passados (3 anos)
      baseLegal: 'Código Sanitário Municipal RJ (LC 197/18) e Portaria S/IVISA-RIO 002/20',
      dataEmissao: '2026-01-10',
      dataValidade: '2027-01-10',
      status: 'valido',
      arquivoNome: 'alvara_sanitario_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Atesta que o restaurante atende integralmente às exigências higiênico-sanitárias municipais. O número do licenciamento deve permanecer afixado em local visível aos clientes no salão.',
      parametrosInspecao: 'Condições de higiene das instalações, fluxo unidirecional de alimentos, ausência de contaminação cruzada, armazenamento adequado e documentação técnica em dia.',
      limitesCriterios: 'Licenciamento anual condicionado à aprovação em inspeção do fiscal sanitário do IVISA-Rio.',
      registrosPassados: [
        { id: 'h1', ano: '2025', dataEmissao: '2025-01-10', dataValidade: '2026-01-10', arquivoNome: 'alvara_sanitario_2025.pdf', status: 'arquivado' },
        { id: 'h2', ano: '2024', dataEmissao: '2024-01-12', dataValidade: '2025-01-12', arquivoNome: 'alvara_sanitario_2024.pdf', status: 'arquivado' },
        { id: 'h3', ano: '2023', dataEmissao: '2023-01-15', dataValidade: '2024-01-15', arquivoNome: 'alvara_sanitario_2023.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 2,
      isCore: true,
      titulo: 'Análise Microbiológica da Potabilidade de Água',
      orgao: 'Laboratório de Análises Ambientais Credenciado',
      periodicidade: 'Semestral',
      limiteHistorico: 6, // Até 6 registros anteriores (3 anos)
      baseLegal: 'Portaria GM/MS nº 888/2021 e RDC ANVISA 216/2004 (Item 4.4.4)',
      dataEmissao: '2026-05-20',
      dataValidade: '2026-11-20',
      status: 'valido',
      arquivoNome: 'laudo_potabilidade_agua_mai26.pdf',
      categoria: 'laudo',
      explicacaoLei: 'Garante que a água utilizada no preparo de alimentos, higienização de vegetais e consumo direto seja potável e isenta de contaminantes patogênicos.',
      parametrosInspecao: 'Coleta em ponto de consumo (torneira da cozinha ou pia de manipulação) após limpeza de reservatório.',
      limitesCriterios: 'Ausência de Escherichia coli em 100 mL; Ausência de Coliformes Totais em 100 mL; Cloro residual livre entre 0,2 e 2,0 mg/L; Turbidez < 5,0 uT; pH entre 6,0 e 9,5.',
      registrosPassados: [
        { id: 'hp1', ciclo: '2º Sem/2025', dataEmissao: '2025-11-18', dataValidade: '2026-05-18', arquivoNome: 'laudo_agua_nov25.pdf', status: 'arquivado' },
        { id: 'hp2', ciclo: '1º Sem/2025', dataEmissao: '2025-05-15', dataValidade: '2025-11-15', arquivoNome: 'laudo_agua_mai25.pdf', status: 'arquivado' },
        { id: 'hp3', ciclo: '2º Sem/2024', dataEmissao: '2024-11-20', dataValidade: '2025-05-20', arquivoNome: 'laudo_agua_nov24.pdf', status: 'arquivado' },
        { id: 'hp4', ciclo: '1º Sem/2024', dataEmissao: '2024-05-10', dataValidade: '2024-11-10', arquivoNome: 'laudo_agua_mai24.pdf', status: 'arquivado' },
        { id: 'hp5', ciclo: '2º Sem/2023', dataEmissao: '2023-11-12', dataValidade: '2024-05-12', arquivoNome: 'laudo_agua_nov23.pdf', status: 'arquivado' },
        { id: 'hp6', ciclo: '1º Sem/2023', dataEmissao: '2023-05-15', dataValidade: '2023-11-15', arquivoNome: 'laudo_agua_mai23.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 3,
      isCore: true,
      titulo: 'Controle de Pragas - Aplicação Mensal (Certificado de Execução)',
      orgao: 'Empresa Dedetizadora Credenciada com RT (ART)',
      periodicidade: 'Mensal',
      limiteHistorico: 24, // Até 24 registros anteriores (2 anos de histórico mensal)
      baseLegal: 'Portaria S/IVISA-RIO 002/2020 (Item 4.3) e RDC ANVISA 52/2009',
      dataEmissao: '2026-09-15',
      dataValidade: '2026-10-15',
      status: 'vencendo',
      arquivoNome: 'comprovante_aplicacao_set26.pdf',
      categoria: 'manutencao',
      explicacaoLei: 'No município do Rio de Janeiro, o controle químico de pragas (baratas, roedores, moscas) exige execução e atestado mensal nas cozinhas profissionais.',
      parametrosInspecao: 'Comprovante assinado pelo técnico aplicador indicando produto químico utilizado, princípio ativo, registro no Ministério da Saúde e mapa das iscas/porta-iscas.',
      limitesCriterios: 'Aplicação a cada 30 dias com manutenção preventiva contínua de barreiras físicas.',
      registrosPassados: [
        { id: 'pm1', ciclo: 'Agosto/2026', dataEmissao: '2026-08-15', dataValidade: '2026-09-15', arquivoNome: 'comprovante_ago26.pdf', status: 'arquivado' },
        { id: 'pm2', ciclo: 'Julho/2026', dataEmissao: '2026-07-15', dataValidade: '2026-08-15', arquivoNome: 'comprovante_jul26.pdf', status: 'arquivado' },
        { id: 'pm3', ciclo: 'Junho/2026', dataEmissao: '2026-06-15', dataValidade: '2026-07-15', arquivoNome: 'comprovante_jun26.pdf', status: 'arquivado' },
        { id: 'pm4', ciclo: 'Maio/2026', dataEmissao: '2026-05-15', dataValidade: '2026-06-15', arquivoNome: 'comprovante_mai26.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 4,
      isCore: true,
      titulo: 'Higienização e Desengorduramento dos Dutos de Exaustão / Coifa',
      orgao: 'Empresa Especializada em Engenharia Térmica / Ar',
      periodicidade: 'Trimestral',
      limiteHistorico: 12, // Até 12 registros anteriores (3 anos de histórico trimestral)
      baseLegal: 'Portaria S/IVISA-RIO 002/2020 (Item 4.1.7) e Lei Estadual RJ nº 3.987/2002',
      dataEmissao: '2026-08-01',
      dataValidade: '2026-11-01',
      status: 'valido',
      arquivoNome: 'limpeza_coifa_ago26.pdf',
      categoria: 'manutencao',
      explicacaoLei: 'Limpeza e remoção do acúmulo de gordura dos dutos e coifas industriais para prevenir risco de incêndio e gotejamento de óleo queimado sobre os alimentos.',
      parametrosInspecao: 'Laudo com ART do engenheiro mecânico, registro fotográfico antes e depois da raspagem e limpeza hidrojato.',
      limitesCriterios: 'Espessura de camada gordurosa máxima aceitável antes de limpeza: < 2 mm.',
      registrosPassados: [
        { id: 't1', ciclo: '2º Trim/2026', dataEmissao: '2026-05-02', dataValidade: '2026-08-02', arquivoNome: 'limpeza_coifa_mai26.pdf', status: 'arquivado' },
        { id: 't2', ciclo: '1º Trim/2026', dataEmissao: '2026-02-01', dataValidade: '2026-05-01', arquivoNome: 'limpeza_coifa_fev26.pdf', status: 'arquivado' },
        { id: 't3', ciclo: '4º Trim/2025', dataEmissao: '2025-11-01', dataValidade: '2026-02-01', arquivoNome: 'limpeza_coifa_nov25.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 5,
      isCore: true,
      titulo: 'Certificado de Aprovação Contra Incêndio e Pânico (CBMERJ) + ART',
      orgao: 'Corpo de Bombeiros Militar do Estado do RJ',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'Decreto Estadual RJ nº 42/2018 (COSCIP) e Lei Estadual nº 9.141/2020',
      dataEmissao: '2026-02-01',
      dataValidade: '2027-02-01',
      status: 'valido',
      arquivoNome: 'certificado_bombeiros_cbmerj_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Certifica conformidade da central de gás GLP canalizado, rotas de fuga, sinalização de emergência, portas corta-fogo e extintores.',
      parametrosInspecao: 'Anotação de Responsabilidade Técnica (ART) recolhida por engenheiro credenciado no CBMERJ.',
      limitesCriterios: 'Vigência rigorosamente em dia; ausência acarreta interdição imediata pelo Corpo de Bombeiros e cassação do alvará de funcionamento.',
      registrosPassados: [
        { id: 'cb1', ano: '2025', dataEmissao: '2025-02-01', dataValidade: '2026-02-01', arquivoNome: 'certificado_cbmerj_2025.pdf', status: 'arquivado' },
        { id: 'cb2', ano: '2024', dataEmissao: '2024-02-01', dataValidade: '2025-02-01', arquivoNome: 'certificado_cbmerj_2024.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 6,
      isCore: true,
      titulo: 'Limpeza e Desinfecção Semestral do Reservatório de Água (INEA)',
      orgao: 'Empresa Especializada Credenciada no INEA',
      periodicidade: 'Semestral',
      limiteHistorico: 6,
      baseLegal: 'Lei Estadual RJ nº 1.893/1991 e RDC ANVISA 216/2004 (Item 4.4.4)',
      dataEmissao: '2026-05-18',
      dataValidade: '2026-11-18',
      status: 'valido',
      arquivoNome: 'certificado_limpeza_caixa_dagua_mai26.pdf',
      categoria: 'manutencao',
      explicacaoLei: 'No estado do Rio de Janeiro, a higienização de caixas d\'água deve ser executada obrigatoriamente a cada seis meses por empresa credenciada no INEA.',
      parametrosInspecao: 'Certificado oficial emitido com número de registro no INEA, produto utilizado, método de desinfecção e assinatura do Responsável Técnico (CRQ/CRBio).',
      limitesCriterios: 'Execução a cada 6 meses com lacração física da tampa da cisterna e caixa superior.',
      registrosPassados: [
        { id: 'cx1', ciclo: '2º Sem/2025', dataEmissao: '2025-11-15', dataValidade: '2026-05-15', arquivoNome: 'limpeza_caixa_nov25.pdf', status: 'arquivado' },
        { id: 'cx2', ciclo: '1º Sem/2025', dataEmissao: '2025-05-10', dataValidade: '2025-11-10', arquivoNome: 'limpeza_caixa_mai25.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 7,
      isCore: true,
      titulo: 'Laudo de Teste de Estanqueidade da Rede de Gás GLP/GN',
      orgao: 'Engenheiro Mecânico Habilitado com ART (CREA-RJ)',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'ABNT NBR 15526 / NBR 15358 e Decreto Estadual CBMERJ nº 42/2018',
      dataEmissao: '2026-03-12',
      dataValidade: '2027-03-12',
      status: 'valido',
      arquivoNome: 'laudo_estanqueidade_gas_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Atesta a integridade pneumática e estanqueidade das tubulações, registros e reguladores de gás da cozinha, eliminando risco de vazamento e explosão.',
      parametrosInspecao: 'Teste de pressão pneumática com manômetro calibrado e ART anexada assinada por engenheiro mecânico.',
      limitesCriterios: 'Queda de pressão zero durante teste de pressurização contínua de 60 minutos.',
      registrosPassados: [
        { id: 'gas1', ano: '2025', dataEmissao: '2025-03-10', dataValidade: '2026-03-10', arquivoNome: 'laudo_gas_2025.pdf', status: 'arquivado' },
        { id: 'gas2', ano: '2024', dataEmissao: '2024-03-08', dataValidade: '2025-03-08', arquivoNome: 'laudo_gas_2024.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 8,
      isCore: true,
      titulo: 'Calibração e Aferição de Termômetros e Balanças de Precisão',
      orgao: 'Laboratório RBC (Rede Brasileira de Calibração) / INMETRO',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.1.11) e Portarias INMETRO',
      dataEmissao: '2026-04-15',
      dataValidade: '2027-04-15',
      status: 'valido',
      arquivoNome: 'certificado_calibracao_termometros_2026.pdf',
      categoria: 'manutencao',
      explicacaoLei: 'Assegura que termômetros de espeto para medição de PCC (cocção e frio) e balanças operem com rastreabilidade metrológica oficial.',
      parametrosInspecao: 'Certificados individuais de calibração para cada termômetro ativo na operação com curva de incerteza metrológica.',
      limitesCriterios: 'Incerteza máxima admissível em termômetros: ± 0,5 °C.',
      registrosPassados: [
        { id: 'cal1', ano: '2025', dataEmissao: '2025-04-10', dataValidade: '2026-04-10', arquivoNome: 'calibracao_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 9,
      isCore: true,
      titulo: 'Manual de Boas Práticas de Fabricação (MBPF) Atualizado',
      orgao: 'Responsável Técnico (RT / Nutricionista CRN-4)',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'RDC ANVISA 216/2004 e Portaria S/IVISA-RIO 002/2020',
      dataEmissao: '2026-01-05',
      dataValidade: '2027-01-05',
      status: 'valido',
      arquivoNome: 'manual_boas_praticas_mbpf_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Documento mestre obrigatório que formaliza as diretrizes higiênico-sanitárias, fluxo de alimentos, controles de processo e critérios da unidade.',
      parametrosInspecao: 'Revisão anual obrigatória assinada pela RT, correspondência com os procedimentos reais observados na vistoria.',
      limitesCriterios: 'Revisão anual ou imediata sempre que houver alteração estrutural ou operacional na cozinha.',
      registrosPassados: [
        { id: 'mb1', ano: '2025', dataEmissao: '2025-01-08', dataValidade: '2026-01-08', arquivoNome: 'mbpf_2025.pdf', status: 'arquivado' },
        { id: 'mb2', ano: '2024', dataEmissao: '2024-01-10', dataValidade: '2025-01-10', arquivoNome: 'mbpf_2024.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 10,
      isCore: true,
      titulo: 'Procedimentos Operacionais Padronizados (POPs 01 a 06 - RDC 216/04)',
      orgao: 'Responsável Técnico (RT / Nutricionista)',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11) e Portaria CVS 5/2013',
      dataEmissao: '2026-01-05',
      dataValidade: '2027-01-05',
      status: 'valido',
      arquivoNome: 'pops_01_a_06_unidade_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Instruções sequenciais e rotineiras de 6 áreas críticas: higienização de instalações/utensílios, pragas, água, manipuladores, resíduos e manutenção.',
      parametrosInspecao: 'Existência dos 6 POPs descritos, formulários de monitoramento preenchidos e comprovação de treinamento da equipe.',
      limitesCriterios: 'Cumprimento estrito das frequências e registros arquivados por no mínimo 90 dias.',
      registrosPassados: [
        { id: 'pop1', ano: '2025', dataEmissao: '2025-01-08', dataValidade: '2026-01-08', arquivoNome: 'pops_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 11,
      isCore: true,
      titulo: 'Programa de Controle Médico de Saúde Ocupacional (PCMSO / NR-7) & ASOs',
      orgao: 'Médico do Trabalho Coordenador / Clínica de Saúde Ocupacional',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'NR-7 (Portaria GM nº 6.734/2020) e Portaria S/IVISA-RIO 002/2020',
      dataEmissao: '2026-02-15',
      dataValidade: '2027-02-15',
      status: 'valido',
      arquivoNome: 'pcmso_programa_medico_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Define o protocolo de vigilância médica da equipe, exigindo exames coprológicos periódicos (parasitológico e coprocultura) para manipuladores de alimentos.',
      parametrosInspecao: 'Relatório analítico anual do PCMSO assinado pelo médico coordenador e ASOs de 100% dos manipuladores ativos.',
      limitesCriterios: '100% dos manipuladores com ASO apto e exames coprológicos negativos dentro da vigência de 1 ano.',
      registrosPassados: [
        { id: 'pcm1', ano: '2025', dataEmissao: '2025-02-10', dataValidade: '2026-02-10', arquivoNome: 'pcmso_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 12,
      isCore: true,
      titulo: 'Laudos Microbiológicos de Alimentos Prontos & Superfícies (IN 161/22)',
      orgao: 'Laboratório de Microbiologia Credenciado REBLAS',
      periodicidade: 'Semestral',
      limiteHistorico: 6,
      baseLegal: 'RDC ANVISA 724/2022 e Instrução Normativa ANVISA 161/2022',
      dataEmissao: '2026-05-10',
      dataValidade: '2026-11-10',
      status: 'valido',
      arquivoNome: 'laudo_microbiologico_alimentos_mai26.pdf',
      categoria: 'laudo',
      explicacaoLei: 'Verificação analítica da eficácia dos processos de manipulação através de coleta e ensaio de amostras de pratos prontos e swabs de superfícies.',
      parametrosInspecao: 'Pesquisa microbiológica de Salmonella sp., Listeria monocytogenes, E. coli e contagem de estafilococos coagulase positiva.',
      limitesCriterios: 'Ausência em 25g de Salmonella e Listeria; contagens dentro dos limites estabelecidos na IN 161/2022.',
      registrosPassados: [
        { id: 'mic1', ciclo: '2º Sem/2025', dataEmissao: '2025-11-12', dataValidade: '2026-05-12', arquivoNome: 'laudo_microbio_nov25.pdf', status: 'arquivado' },
        { id: 'mic2', ciclo: '1º Sem/2025', dataEmissao: '2025-05-08', dataValidade: '2025-11-08', arquivoNome: 'laudo_microbio_mai25.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 13,
      isCore: true,
      titulo: 'Licença Ambiental / Gestão de Resíduos e Efluentes (MTR / CDF - INEA)',
      orgao: 'INEA - Instituto Estadual do Ambiente / Secretaria Municipal de Ambiente',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'Lei Federal 12.305/2010 (PNRS) e Resolução INEA nº 107/2015',
      dataEmissao: '2026-01-20',
      dataValidade: '2027-01-20',
      status: 'valido',
      arquivoNome: 'licenca_inea_residuos_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Regularidade ambiental para geração e destinação correta de resíduos especiais da cozinha: óleo vegetal, lodo gorduroso e orgânicos rastreados por MTR/CDF.',
      parametrosInspecao: 'Comprovação de emissão de MTRs no SINIR e certificados CDF de destinação final emitidos pelos destinatários licenciados.',
      limitesCriterios: 'CDF emitido em até 45 dias para 100% dos lotes de resíduos coletados.',
      registrosPassados: [
        { id: 'amb1', ano: '2025', dataEmissao: '2025-01-22', dataValidade: '2026-01-22', arquivoNome: 'licenca_amb_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 14,
      isCore: true,
      titulo: 'Análise Microbiológica do Gelo em Cubos para Consumo Humano',
      orgao: 'Laboratório de Microbiologia Credenciado REBLAS',
      periodicidade: 'Semestral',
      limiteHistorico: 6,
      baseLegal: 'Portaria GM/MS nº 888/2021 e RDC ANVISA 216/2004 (Item 4.4.4)',
      dataEmissao: '2026-05-18',
      dataValidade: '2026-11-18',
      status: 'valido',
      arquivoNome: 'laudo_microbiologico_gelo_mai26.pdf',
      categoria: 'laudo',
      explicacaoLei: 'Atesta que o gelo fabricado internamente na máquina de gelo ou fornecido para contato com bebidas e alimentos atende aos mesmos padrões de potabilidade da água tratada.',
      parametrosInspecao: 'Ausência de Escherichia coli em 100 mL, ausência de Coliformes Totais e contagem de bactérias heterotróficas dentro do padrão regulamentar.',
      limitesCriterios: 'E. coli ausente em 100 mL; Coliformes totais ausentes em 100 mL; Bactérias heterotróficas até 500 UFC/mL.',
      registrosPassados: [
        { id: 'gelo1', ciclo: '2º Sem/2025', dataEmissao: '2025-11-10', dataValidade: '2026-05-10', arquivoNome: 'laudo_gelo_nov25.pdf', status: 'arquivado' },
        { id: 'gelo2', ciclo: '1º Sem/2025', dataEmissao: '2025-05-08', dataValidade: '2025-11-08', arquivoNome: 'laudo_gelo_mai25.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 15,
      isCore: true,
      titulo: 'PMOC - Plano de Manutenção, Operação e Controle (Qualidade do Ar Interior)',
      orgao: 'Engenharia Mecânica Especializada (com ART CREA-RJ) & Laboratório Analítico',
      periodicidade: 'Semestral',
      limiteHistorico: 6,
      baseLegal: 'Lei Federal 13.589/2018 e Resolução RE ANVISA nº 09/2003',
      dataEmissao: '2026-04-15',
      dataValidade: '2026-10-15',
      status: 'vencendo',
      arquivoNome: 'laudo_qualidade_ar_pmoc_abr26.pdf',
      categoria: 'laudo',
      explicacaoLei: 'Obrigatório para sistemas de climatização coletivos. Exige laudo laboratorial semestral de bioaerossóis (fungos) e manutenção mensal dos sistemas de ar-condicionado.',
      parametrosInspecao: 'Contagem de fungos no ar interior vs ar exterior (relação I/E ≤ 1,5), ausência de fungos patogênicos e toxigênicos, temperatura, umidade e CO2.',
      limitesCriterios: 'Relação I/E de fungos ≤ 1,5; Dióxido de carbono (CO2) ≤ 1.000 ppm; Poeira total ≤ 80 µg/m³.',
      registrosPassados: [
        { id: 'pmoc1', ciclo: '2º Sem/2025', dataEmissao: '2025-10-10', dataValidade: '2026-04-10', arquivoNome: 'laudo_ar_out25.pdf', status: 'arquivado' },
        { id: 'pmoc2', ciclo: '1º Sem/2025', dataEmissao: '2025-04-12', dataValidade: '2025-10-12', arquivoNome: 'laudo_ar_abr25.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 16,
      isCore: true,
      titulo: 'Troca Periódica de Elementos Filtrantes de Água (Filtros e Purificadores)',
      orgao: 'Empresa Técnica Especializada em Filtração e Purificação',
      periodicidade: 'Semestral',
      limiteHistorico: 6,
      baseLegal: 'Portaria GM/MS nº 888/2021 e RDC ANVISA 216/2004',
      dataEmissao: '2026-03-25',
      dataValidade: '2026-09-25',
      status: 'vencido',
      arquivoNome: 'comprovante_troca_filtros_mar26.pdf',
      categoria: 'manutencao',
      explicacaoLei: 'Substituição regular dos refis de polipropileno e carvão ativado dos pontos de água da cozinha, máquinas de gelo e pias de higienização de hortifrúti.',
      parametrosInspecao: 'Registros de troca com data, marca/modelo do elemento filtrante e identificação do ponto atendido (Mapa de Filtros da Unidade).',
      limitesCriterios: 'Substituição preventiva no prazo máximo de 6 meses ou saturação indicada pelo fabricante.',
      registrosPassados: [
        { id: 'flt1', ciclo: '2º Sem/2025', dataEmissao: '2025-09-20', dataValidade: '2026-03-20', arquivoNome: 'troca_filtros_set25.pdf', status: 'arquivado' },
        { id: 'flt2', ciclo: '1º Sem/2025', dataEmissao: '2025-03-15', dataValidade: '2025-09-15', arquivoNome: 'troca_filtros_mar25.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 17,
      isCore: true,
      titulo: 'Certificados de Capacitação Periódica dos Manipuladores em Boas Práticas',
      orgao: 'Nutricionista Responsável Técnica (RT) / Instituição de Ensino Homologada',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'RDC ANVISA nº 216/2004 (Item 4.6.1) e Portaria S/IVISA-RIO 002/2020',
      dataEmissao: '2026-02-28',
      dataValidade: '2027-02-28',
      status: 'valido',
      arquivoNome: 'certificado_treinamento_bpf_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Comprova que 100% dos manipuladores ativos receberam capacitação formal comprovada em contaminação cruzada, higiene pessoal, controle de tempo/temperatura e doenças transmitidas por alimentos.',
      parametrosInspecao: 'Lista de presença com assinaturas dos colaboradores, conteúdo programático detalhado e certificado individual/coletivo com carga horária.',
      limitesCriterios: 'Carga horária mínima recomendada de 8 a 12 horas com reciclagem anual obrigatória.',
      registrosPassados: [
        { id: 'trein1', ano: '2025', dataEmissao: '2025-02-25', dataValidade: '2026-02-25', arquivoNome: 'treinamento_bpf_2025.pdf', status: 'arquivado' },
        { id: 'trein2', ano: '2024', dataEmissao: '2024-02-20', dataValidade: '2025-02-20', arquivoNome: 'treinamento_bpf_2024.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 18,
      isCore: true,
      titulo: 'Esgotamento e Limpeza da Caixa de Gordura (MTR e Destinação de Efluentes)',
      orgao: 'Empresa Desentupidora e Transportadora Licenciada pelo INEA',
      periodicidade: 'Trimestral',
      limiteHistorico: 12,
      baseLegal: 'Lei Estadual RJ nº 1.898/1991, Decreto Municipal RJ 38.601/14 e Resolução INEA 107/15',
      dataEmissao: '2026-08-10',
      dataValidade: '2026-11-10',
      status: 'valido',
      arquivoNome: 'mtr_limpeza_caixa_gordura_ago26.pdf',
      categoria: 'manutencao',
      explicacaoLei: 'Esgotamento por sucção a vácuo dos resíduos graxos retidos na caixa de gordura da cozinha profissional, impedindo o entupimento da rede pública e contaminações.',
      parametrosInspecao: 'MTR de transporte e CDF (Certificado de Destinação Final) emitido pela estação de tratamento de efluentes licenciada.',
      limitesCriterios: 'Intervalo máximo de 90 dias entre as limpezas mecanizadas com retenção do manifesto SINIR.',
      registrosPassados: [
        { id: 'cg1', ciclo: '2º Trim/2026', dataEmissao: '2026-05-10', dataValidade: '2026-08-10', arquivoNome: 'mtr_caixa_gordura_mai26.pdf', status: 'arquivado' },
        { id: 'cg2', ciclo: '1º Trim/2026', dataEmissao: '2026-02-08', dataValidade: '2026-05-08', arquivoNome: 'mtr_caixa_gordura_fev26.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 19,
      isCore: true,
      titulo: 'Laudos de Eficácia e Notificação/Registro ANVISA de Saneantes e Desinfetantes',
      orgao: 'ANVISA / Ministério da Saúde / Fabricante Homologado',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'RDC ANVISA nº 59/2010, Portaria MS nº 152/1999 e RDC 216/2004 (Item 4.2.1)',
      dataEmissao: '2026-01-15',
      dataValidade: '2027-01-15',
      status: 'valido',
      arquivoNome: 'fichas_tecnicas_saneantes_anvisa_2026.pdf',
      categoria: 'laudo',
      explicacaoLei: 'Garante que os produtos químicos de higienização de superfícies e alimentos (cloro orgânico, detergentes desengordurantes, desinfetantes quaternários) possuam registro ativo na ANVISA e laudos de ação bactericida.',
      parametrosInspecao: 'FISPQ (Ficha de Informações de Segurança de Produtos Químicos), notificação na ANVISA e laudos de eficácia contra patógenos alimentares.',
      limitesCriterios: '100% dos saneantes utilizados na área de preparo devem ser de uso institucional registrado.',
      registrosPassados: [
        { id: 'san1', ano: '2025', dataEmissao: '2025-01-15', dataValidade: '2026-01-15', arquivoNome: 'fispq_saneantes_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 20,
      isCore: true,
      titulo: 'Programa de Gerenciamento de Riscos Ocupacionais (PGR / NR-01)',
      orgao: 'Engenharia de Segurança e Medicina do Trabalho Especializada',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'Norma Regulamentadora nº 01 (NR-01) - Portaria MTP nº 6.730/2020',
      dataEmissao: '2026-01-25',
      dataValidade: '2027-01-25',
      status: 'valido',
      arquivoNome: 'pgr_seguranca_trabalho_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Levantamento e controle dos riscos ocupacionais da operação: calor excessivo nos fogões, riscos ergonômicos, cortes por facas e máquinas de lâmina e uso correto de EPIs térmicos e de corte.',
      parametrosInspecao: 'Inventário de riscos com matriz de probabilidade e severidade, cronograma de ações corretivas e integração com o PCMSO (NR-7).',
      limitesCriterios: 'Revisão periódica a cada ano ou sempre que houver modificação de processos ou acidentes de trabalho.',
      registrosPassados: [
        { id: 'pgr1', ano: '2025', dataEmissao: '2025-01-20', dataValidade: '2026-01-20', arquivoNome: 'pgr_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 21,
      isCore: true,
      titulo: 'Certidão de Regularidade Técnica da Nutricionista RT (CRN-4 / CFN)',
      orgao: 'CRN-4 - Conselho Regional de Nutricionistas 4ª Região (RJ/ES)',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'Lei Federal nº 6.583/1978 e Resolução CFN nº 600/2018',
      dataEmissao: '2026-01-10',
      dataValidade: '2027-01-10',
      status: 'valido',
      arquivoNome: 'certidao_regularidade_crn4_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Comprova a habilitação legal e inscrição ativa da Nutricionista Responsável Técnica perante o conselho profissional para responder pelas Boas Práticas da unidade perante a Vigilância Sanitária.',
      parametrosInspecao: 'Certidão negativa de débitos emitida pelo conselho e Anotação de Responsabilidade Técnica (ART) vigente vinculada ao CNPJ do restaurante.',
      limitesCriterios: 'Renovação anual obrigatória com emissão direta pelo portal do CRN-4.',
      registrosPassados: [
        { id: 'crn1', ano: '2025', dataEmissao: '2025-01-08', dataValidade: '2026-01-08', arquivoNome: 'crn_regularidade_2025.pdf', status: 'arquivado' }
      ]
    },
    {
      id: 22,
      isCore: true,
      titulo: 'Comprovante de Inscrição e Situação Cadastral (CNPJ & Cadastro Mobiliário)',
      orgao: 'Secretaria da Receita Federal do Brasil & Secretaria Municipal de Fazenda do RJ',
      periodicidade: 'Anual',
      limiteHistorico: 3,
      baseLegal: 'Instrução Normativa RFB nº 2.119/2022 e Código Tributário Municipal RJ',
      dataEmissao: '2026-01-05',
      dataValidade: '2027-01-05',
      status: 'valido',
      arquivoNome: 'comprovante_cnpj_situacao_cadastral_2026.pdf',
      categoria: 'legal',
      explicacaoLei: 'Comprova a existência jurídica regular, CNAE principal compatível (56.11-2 Restaurantes e Similares) e situação fiscal ativa para operação perante os órgãos de fiscalização sanitária e de posturas.',
      parametrosInspecao: 'Situação ATIVA na Receita Federal, compatibilidade de endereço com a licença sanitária do IVISA-Rio e ausência de restrições de funcionamento.',
      limitesCriterios: 'Situação cadastral Ativa em consulta pública online.',
      registrosPassados: [
        { id: 'cnpj1', ano: '2025', dataEmissao: '2025-01-05', dataValidade: '2026-01-05', arquivoNome: 'comprovante_cnpj_2025.pdf', status: 'arquivado' }
      ]
    }
  ]);

  // =========================================================================
  // MODELOS OFICIAIS EDITÁVEIS DE MBPF E POPS 01 A 06 (RDC ANVISA 216/2004)
  // =========================================================================
  const modelosMBPF = [
    {
      id: 'mbpf',
      codigo: 'MBPF-01',
      titulo: 'Manual de Boas Práticas de Fabricação (MBPF) - Modelo Base Oficial',
      baseLegal: 'RDC ANVISA 216/2004 e Portaria S/IVISA-RIO 002/2020',
      descricao: 'Estrutura completa do Manual de Boas Práticas da Unidade de Alimentação: instalações, higiene predial, fluxo de manipuladores, controle integrado de pragas, água, matérias-primas e critérios de recolhimento.',
      secoes: ['1. Dados Cadastrais e Responsabilidade Técnica', '2. Instalações Físicas, Pisos, Paredes e Exaustão', '3. Higiene e Conduta dos Manipuladores', '4. Higienização de Utensílios e Equipamentos', '5. Controle de Matérias-Primas e Critério FEFO', '6. Fluxograma de Preparo e PCCs Térmicos', '7. Gestão de Resíduos e Meio Ambiente'],
      conteudo: `MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO (MBPF)
RESTAURANTE MATRIZ - OPERAÇÃO GASTRONÔMICA
CONFORME RDC ANVISA Nº 216/2004 E PORTARIA S/IVISA-RIO Nº 002/2020

1. OBJETIVO GERAL E CAMPO DE APLICAÇÃO
Estabelecer os requisitos higiênico-sanitários aplicáveis aos processos de recebimento, armazenamento, pré-preparo, cocção, resfriamento, exposição e distribuição de alimentos preparados, garantindo a inocuidade alimentar e proteção à saúde do consumidor.

2. IDENTIFICAÇÃO DA UNIDADE E RESPONSABILIDADE TÉCNICA
- Razão Social / Nome Fantasia: Restaurante e Culinária Ltda
- Licença Sanitária: SISVISA / IVISA-Rio Ativa
- Responsável Técnico: Nutricionista RT (CRN-4 Ativo)

3. INSTALAÇÕES FÍSICAS, EDIFICAÇÃO E SANEAMENTO
- Fluxo Operacional: Unidirecional, impedindo cruzamento entre insumos brutos, produtos higienizados e resíduos.
- Revestimentos: Pisos laváveis, antiderrapantes, impermeáveis e ralos sifonados com fechamento escamoteável.
- Exaustão: Dutos com filtros metálicos desengordurados trimestralmente por empresa com ART.
- Água: Abastecimento contínuo de rede pública, reservatório higienizado semestralmente com laudo potabilidade.

4. MANIPULADORES DE ALIMENTOS
- Atestado de Saúde Ocupacional (ASO): 100% da equipe com ASO apto e exames coprológicos (EPF e coprocultura) anuais.
- Higiene Pessoal: Uniformes brutos ou claros exclusivos, lavados diariamente, uso de rede protetora capilar, unhas curtas e sem adornos.
- Lavagem de Mãos: Pia exclusiva de higienização de mãos provida de sabonete antisséptico, papel toalha não reciclado e lixeira a pedal.

5. CONTROLE DE MATÉRIAS-PRIMAS E ESTOQUE
- Critério FEFO (Primeiro que Vence, Primeiro que Sai): Todo insumo fracionado ou pré-preparado recebe etiqueta oficial com data, hora, responsável e validade.
- Inspeção de Recebimento: Verificação de temperatura, integridade das embalagens e lote registrado em nota fiscal.

6. CONTROLE DE TEMPERATURAS E PONTOS CRÍTICOS DE CONTROLE (PCC)
- PCC 1 (Cocção): Atingimento de centro geométrico a no mínimo +70°C por 2 minutos (ou +65°C por 15 min).
- PCC 2 (Resfriamento Rápido): Redução de +60°C para +10°C em até 2 horas, e de +10°C para até +4°C em mais 4 horas.
- PCC 3 (Exposição de Alimentos / Buffet): Alimentos quentes mantidos a 60°C ou superior por até 6 horas (ou reposição máxima de 1 hora). Alimentos frios a até 10°C (ou reposição máxima de 2 horas).
- Exposição a Frio: Máximo de +10°C por até 4 horas (ou até +8°C por 6 horas).

7. GESTÃO DE RESÍDUOS
- Recolhimento contínuo de resíduos em lixeiras acionadas a pedal com sacos plásticos resistentes.
- Óleo vegetal saturado armazenado em bombonas vedadas e coletado por transportador homologado com MTR e CDF emitidos via SINIR.`
    },
    {
      id: 'pop01',
      codigo: 'POP 01',
      titulo: 'POP 01: Higienização de Instalações, Equipamentos, Móveis e Utensílios',
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.1) e Portaria S/IVISA-RIO 002/2020',
      descricao: 'Procedimento padronizado de limpeza, desengorduramento e sanitização de superfícies de contato com alimentos, bancadas, tábuas de corte, fatiadores, coifas e pisos.',
      secoes: ['1. Objetivo', '2. Frequência', '3. Produtos Químicos e Diluições', '4. Passo a Passo Operacional', '5. Ações Corretivas'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 01
HIGIENIZAÇÃO DE INSTALAÇÕES, EQUIPAMENTOS, MÓVEIS E UTENSÍLIOS
BASE LEGAL: RDC ANVISA 216/2004 • PORTARIA S/IVISA-RIO 002/2020

1. OBJETIVO
Padronizar as etapas de limpeza e sanitização das instalações prediais, bancadas de inox, equipamentos de corte/cocção e utensílios, garantindo a redução da carga microbiana a níveis seguros.

2. FREQUÊNCIA
- Bancadas de manipulação, tábuas e facas: Antes de iniciar a operação, a cada troca de insumo/tipo de carne e ao final do turno.
- Equipamentos elétricos (fatiadores, liquidificadores, multiprocessadores): Diária ou a cada uso.
- Pisos, ralos e áreas de descarte: Diária (ao final do turno de fechamento).
- Paredes, portas e luminárias: Quinzenal.
- Coifa e dutos de exaustão: Filtros lavados semanalmente; dutos limpos por empresa especializada trimestralmente.

3. PRODUTOS QUÍMICOS UTILIZADOS (REGISTRADOS NA ANVISA)
- Detergente Neutro Desengordurante (Diluição 1:50)
- Solução Sanitizante Clorada (Hipoclorito de Sódio a 100-200 ppm de cloro ativo) ou Álcool 70% com ação antimicrobiana.

4. PROCEDIMENTO SEQUENCIAL
1º) Remoção mecânica dos resíduos sólidos com espátula ou papel toalha descartável.
2º) Pré-lavagem com água potável morna para amolecer gorduras.
3º) Aplicação do detergente desengordurante com esponja/fibra não abrasiva, esfregando ativamente.
4º) Enxágue completo com água potável corrente até remoção total do tensoativo.
5º) Sanitização química: pulverização de álcool 70% ou imersão em solução clorada por 15 minutos.
6º) Secagem: Secagem natural ao ar em suporte elevado limpo (proibido o uso de panos de prato convencionais).

5. MONITORAMENTO E AÇÕES CORRETIVAS
- Responsável: Manipulador de Alimentos do setor, checado pelo Cozinheiro Líder / Nutricionista.
- Ação Corretiva: Havendo presença de biofilme, odor ou gordura residual, refazer imediatamente todo o ciclo de limpeza antes de qualquer manipulação de insumos.`
    },
    {
      id: 'pop02',
      codigo: 'POP 02',
      titulo: 'POP 02: Controle Integrado de Vetores e Pragas Urbanas',
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.2) e RDC ANVISA 52/2009',
      descricao: 'Estratégias de controle físico-químico, inspeção de portas-iscas, vedação de aberturas estruturais e aplicação química mensal por empresa especializada credenciada com ART.',
      secoes: ['1. Barreiras Físicas', '2. Manutenção de Iscas', '3. Periodicidade de Aplicação', '4. Conduta Durante Aplicação'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 02
CONTROLE INTEGRADO DE VETORES E PRAGAS URBANAS
BASE LEGAL: RDC ANVISA 216/2004 • RDC ANVISA 52/2009 • PORTARIA S/IVISA-RIO 002/2020

1. OBJETIVO
Impedir a atração, o abrigo, o acesso e a proliferação de vetores e pragas (baratas, roedores, formigas e moscas) na unidade.

2. MEDIDAS PREVENTIVAS FÍSICAS (4 'A's DA PREVENÇÃO)
- Alimento: Armazenamento exclusivo em recipientes herméticos fechados; proibição de deixar sobras expostas durante a noite.
- Água: Eliminação de poças, goteiras e vazamentos hidráulicos.
- Acesso: Telas milimétricas (1 mm) em todas as janelas e aberturas; portas com mola pneumática e borracha de vedação inferior tipo veda-fresta.
- Abrigo: Descarte diário de caixas de papelão fornecidas por terceiros; proibição do uso de estrados de madeira na área de produção.

3. CONTROLE QUÍMICO TERCEIRIZADO
- Frequência: Mensal no município do Rio de Janeiro, executado exclusivamente por empresa dedetizadora licenciada no INEA/Vigilância Sanitária.
- Responsável Técnico da Execução: Engenheiro Agrônomo / Químico / Biólogo com ART recolhida.
- Metodologia: Gel atóxico em motores e frestas; pulverização perimetral após o encerramento do expediente; estações de porta-iscas externas com chave para roedores.

4. CUIDADOS PRÉ E PÓS-APLICAÇÃO
- Pré-aplicação: Cobrir e proteger todos os utensílios, louças, bancadas e alimentos com filme plástico ou guardá-los em câmara fria.
- Pós-aplicação: Arejar o ambiente por no mínimo 2 horas antes da entrada da equipe e realizar higienização de bancadas antes de ligar os equipamentos.`
    },
    {
      id: 'pop03',
      codigo: 'POP 03',
      titulo: 'POP 03: Higienização do Reservatório de Água e Controle da Potabilidade',
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.3) • Lei Estadual RJ nº 1.893/1991 • Portaria GM/MS 888/2021',
      descricao: 'Controle semestral de esgotamento e desinfecção de caixas d\'água/cisterna com lacre físico e laudo de potabilidade microbiológica semestral.',
      secoes: ['1. Esgotamento e Desinfecção', '2. Frequência Semestral', '3. Coleta de Amostra e Laudo Laboratorial', '4. Verificação Diária de Cloro'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 03
HIGIENIZAÇÃO DO RESERVATÓRIO DE ÁGUA E CONTROLE DA POTABILIDADE
BASE LEGAL: RDC ANVISA 216/2004 • LEI ESTADUAL RJ Nº 1.893/1991 • PORTARIA GM/MS Nº 888/2021

1. OBJETIVO
Garantir o suprimento ininterrupto de água potável em volume suficiente e padrões microbiológicos e físico-químicos adequados para a cocção e higienização.

2. PERIODICIDADE E EXECUÇÃO
- Esgotamento, limpeza e desinfecção semestral (a cada 6 meses) executada por empresa especializada com registro no INEA.
- Análise microbiológica semestral pós-limpeza por laboratório credenciado, aferindo Coliformes Totais e Escherichia coli em 100 mL.
- Teste diário de Cloro Residual Livre (0,2 a 2,0 mg/L) e pH (6,0 a 9,5) na pia da cozinha registrado em planilha física.

3. PROCEDIMENTO OPERACIONAL DE LIMPEZA DO RESERVATÓRIO
- Fechar o registro geral de entrada e esgotar a água mantendo cerca de 15 cm no fundo.
- Escovação manual das paredes e fundo com escova de cerdas de nylon (proibido o uso de sabão, detergente ou escovas de metal).
- Esgotar totalmente a água de enxágue pelo ralo de fundo, nunca pela tubulação que abastece os pontos de consumo.
- Desinfecção: Pulverizar ou encher com solução de hipoclorito de sódio a 50 ppm de cloro ativo por 2 horas de contato.
- Esvaziar e encher novamente; lacrar e identificar a tampa do reservatório com data da limpeza e próxima revisão.`
    },
    {
      id: 'pop04',
      codigo: 'POP 04',
      titulo: 'POP 04: Higiene, Saúde e Capacitação dos Manipuladores',
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.4) • Portaria S/IVISA-RIO 002/2020 • NR-7 PCMSO',
      descricao: 'Normas de conduta higiênica, técnica de lavagem antisséptica das mãos, protocolo de afastamento em caso de afecções gastrointestinais e gestão de ASOs.',
      secoes: ['1. ASO e Exames Coprológicos', '2. Higienização das Mãos', '3. Uniformização e Asseio', '4. Afastamento por Enfermidade'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 04
HIGIENE, SAÚDE E CAPACITAÇÃO DOS MANIPULADORES
BASE LEGAL: RDC ANVISA 216/2004 • NR-7 (PCMSO) • PORTARIA S/IVISA-RIO 002/2020

1. OBJETIVO
Assegurar que todos os funcionários envolvidos direta ou indiretamente na manipulação de alimentos apresentem condições de saúde atestadas e adotem práticas higiênicas rigorosas.

2. CONTROLE MÉDICO DE SAÚDE OCUPACIONAL (ASO)
- Periodicidade: Admissional, Periódico Anual e Demissional.
- Exames Obrigatórios: Parasitológico de Fezes (EPF) e Coprocultura para pesquisa de Salmonella, Shigella e helmintos.
- Inaptidão: Manipuladores com sintomas de diarreia, vômito, infecções cutâneas ou lesões nas mãos devem ser imediatamente afastados da área de cocção.

3. TÉCNICA OBRIGATÓRIA DE HIGIENIZAÇÃO DAS MÃOS (DURAÇÃO: 40 A 60 SEGUNDOS)
1º) Umedecer as mãos e antebraços com água corrente.
2º) Aplicar sabonete líquido bactericida inodoro.
3º) Esfregar palmas, dorso das mãos, entre os dedos, sob as unhas com escovinha própria e antebraços.
4º) Enxaguar abundantemente sem deixar resíduos de espuma.
5º) Secar com papel toalha branco descartável não reciclado.
6º) Aplicar álcool em gel ou solução alcoólica 70% e deixar secar ao ar.

4. CONDUTA E PROIBIÇÕES EXPRESSAS
- É terminantemente proibido: fumar, tossir ou espirrar sobre alimentos, mascar chiclete, utilizar maquiagem excessiva, anéis, brincos, relógios ou alianças.`
    },
    {
      id: 'pop05',
      codigo: 'POP 05',
      titulo: 'POP 05: Manejo dos Resíduos e Esgotamento da Caixa de Gordura',
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.5) • Resolução INEA nº 107/2015 • Lei Federal 12.305/2010',
      descricao: 'Coleta interna, segregação de lixo orgânico vs reciclável, acondicionamento de óleo saturado em bombonas vedadas, emissão de MTR e esgotamento trimestral da caixa de gordura.',
      secoes: ['1. Segregação e Descarte', '2. Óleo Vegetal Usado', '3. Caixa de Gordura', '4. Emissão de MTR e CDF'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 05
MANEJO DOS RESÍDUOS E ESGOTAMENTO DA CAIXA DE GORDURA
BASE LEGAL: RDC ANVISA 216/2004 • RES. INEA Nº 107/2015 • LEI FEDERAL Nº 12.305/2010

1. OBJETIVO
Evitar a contaminação cruzada dos alimentos preparados mediante a segregação, acondicionamento e destinação ambientalmente adequada de resíduos sólidos e efluentes.

2. SEGREGAÇÃO E COLETA INTERNA
- Lixeiras na cozinha: Acionamento exclusivo por pedal, providas de sacos plásticos resistentes, devendo ser esvaziadas sempre que atingirem 2/3 da capacidade.
- Retirada de resíduos da cozinha por fluxo independente, nunca coincidindo com os horários de recebimento de matérias-primas nobres.

3. ÓLEO VEGETAL USADO (SATURAÇÃO DE FRITURAS)
- Proibição absoluta de descarte em pias, ralos ou rede de esgoto.
- Armazenamento em bombonas plásticas azuis de 20 a 50 litros homologadas com tampa hermética.
- Coleta periódica por transportador licenciado com emissão imediata de Manifesto de Transporte de Resíduos (MTR) via sistema SINIR/INEA.
- Acompanhamento do prazo de até 45 dias para emissão do Certificado de Destinação Final (CDF).

4. ESGOTAMENTO DA CAIXA DE GORDURA
- Frequência de limpeza preventiva e raspagem: Trimestral (ou mensal dependendo da vazão), executada por caminhão auto-vácuo licenciado com MTR específico de efluentes gordurosos.`
    },
    {
      id: 'pop06',
      codigo: 'POP 06',
      titulo: 'POP 06: Manutenção Preventiva e Calibração de Equipamentos',
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.6) • Portarias INMETRO',
      descricao: 'Plano de manutenção periódica de câmaras frigoríficas, freezers, balanças, termômetros de espeto e fogões industriais para evitar paradas térmicas de PCC.',
      secoes: ['1. Cronograma de Manutenção', '2. Calibração de Instrumentos RBC', '3. Ações Corretivas por Falha Mecânica', '4. Registro de Ocorrências'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 06
MANUTENÇÃO PREVENTIVA E CALIBRAÇÃO DE EQUIPAMENTOS
BASE LEGAL: RDC ANVISA 216/2004 • PORTARIAS INMETRO • PORTARIA S/IVISA-RIO 002/2020

1. OBJETIVO
Garantir o perfeito funcionamento operacional e metrológico de todos os equipamentos, assegurando o controle térmico dos Pontos Críticos de Controle (PCC).

2. CALIBRAÇÃO DE INSTRUMENTOS DE MEDIÇÃO
- Termômetros digitais de espeto (controle de cocção e recebimento): Calibração anual por laboratório acreditado na Cgcre/INMETRO (Rede Brasileira de Calibração - RBC).
- Balanças de precisão e recebimento: Aferição e manutenção com pesos-padrão rastreados pelo IPEM/INMETRO.
- Critério de Aceitação Metrológica: Incerteza instrumental máxima de ± 0,5 °C para termômetros.

3. MANUTENÇÃO PREVENTIVA DE REFRIGERAÇÃO
- Câmaras Frias e Balcões Refrigerados: Limpeza quinzenal das aletas do condensador, verificação de gaxetas de vedação das portas e reposição de gás ecológico R-404a/R-134a.
- Planilha Diária: Registro 2x ao dia das temperaturas operacionais (início do turno matutino e vespertino).

4. AÇÃO CORRETIVA EM CASO DE QUEBRA TÉRMICA
- Se a câmara ou geladeira atingir mais de +10°C: transferir imediatamente todos os insumos de alto risco para câmara auxiliar ou geladeira de contingência.
- Acionar a equipe técnica de refrigeração no prazo máximo de 2 horas.`
    },
    {
      id: 'planilha_cloro',
      codigo: 'PLANILHA-01',
      titulo: 'Planilha Operacional de Registro Diário de Cloro Residual e Temperaturas',
      baseLegal: 'Portaria GM/MS 888/2021 • RDC 216/2004 • Portaria S/IVISA-RIO 002/2020',
      descricao: 'Formulário prático diário para preenchimento manual ou digital do teor de cloro da água (0,2 a 2,0 ppm), temperaturas dos refrigeradores e buffet.',
      secoes: ['1. Cabeçalho de Turno', '2. Tabela de Amostragem Horária', '3. Assinatura do Responsável', '4. Critérios de Conformidade'],
      conteudo: `PLANILHA DE REGISTRO DIÁRIO DE CLORO LIVRE E TEMPERATURAS
CONTROL QUALITY PRO • REGULAMENTAÇÃO RDC 216/04 E PORTARIA GM/MS 888/21
DATA: _____/_____/2026   TURNO: [ ] MANHÃ   [ ] TARDE/NOITE   UNIDADE: RESTAURANTE MATRIZ

1. MONITORAMENTO DO CLORO RESIDUAL LIVRE DA ÁGUA (PONTO: PIA DA COZINHA)
- Horário da Coleta: ____:____
- Concentração de Cloro Livre Aferida (Fita/Colorímetro): ________ mg/L (Padrão Potabilidade: 0,2 a 2,0 mg/L)
- pH da Água: ________ (Padrão: 6,0 a 9,5)
- Status: [ ] CONFORME   [ ] NÃO CONFORME (Acionar purificador / troca de filtro)

2. TEMPERATURAS DOS EQUIPAMENTOS DE CONSERVAÇÃO A FRIO
Equipamento                 | Manhã (10h) | Tarde (16h) | Limite Permitido | Visto Op.
----------------------------|-------------|-------------|------------------|-----------
Câmara Frigorífica Carnes   | _______ °C  | _______ °C  | 0°C a +4°C       | _________
Geladeira de Hortifrúti     | _______ °C  | _______ °C  | +4°C a +8°C      | _________
Freezer de Congelados       | _______ °C  | _______ °C  | -18°C ou inferior| _________
Balcão Pista Sushi / Frios  | _______ °C  | _______ °C  | 0°C a +5°C       | _________

3. TEMPERATURAS DO BUFFET / EXPOSIÇÃO TÉRMICA
Horário Amostra | Alimento / Cuba             | Temp. (°C) | Limite Permitido        | Ação Corretiva
----------------|-----------------------------|------------|-------------------------|----------------
12:30           | Arroz / Feijão Quente       | _______ °C | > 60°C (máx 6h)         | [ ] Aquecer
13:30           | Proteína Grelhada Buffet    | _______ °C | > 60°C (ou 1h se 55-59°)| [ ] Repor
14:00           | Salada Folhosa / Fria       | _______ °C | < 10°C (máx 4h)         | [ ] Gelo extra

RESPONSÁVEL PELAS MEDIÇÕES (MANIPULADOR): ___________________________
VISTO DO RESPONSÁVEL TÉCNICO (NUTRICIONISTA): ________________________`
    }
  ];

  const [mostrarModalDossie, setMostrarModalDossie] = useState(false);

  // Manipuladores handlers
  const handleSalvarNovoManipulador = (e) => {
    e.preventDefault();
    if (!novoManipulador.nome.trim()) return;

    const novo = {
      id: Date.now(),
      matricula: `MAN-00${manipuladores.length + 1}`,
      nome: novoManipulador.nome,
      cargo: novoManipulador.cargo,
      setor: novoManipulador.setor,
      cpf: novoManipulador.cpf || '***.000.000-**',
      dataAdmissao: novoManipulador.dataAdmissao || new Date().toISOString().split('T')[0],
      asos: []
    };

    setManipuladores([...manipuladores, novo]);
    setMostrarModalManipulador(false);
    setNovoManipulador({ nome: '', cargo: 'Auxiliar de Cozinha', setor: 'Cozinha Quente', cpf: '', dataAdmissao: '' });
    alert('Manipulador cadastrado com sucesso! Agora você pode anexar até 3 ASOs para acompanhamento médico contínuo.');
  };

  const handleSalvarNovoASO = (e) => {
    e.preventDefault();
    if (!manipuladorSelecionadoId) return;

    const manipulador = manipuladores.find(m => m.id === manipuladorSelecionadoId);
    if (!manipulador) return;

    // Novo ASO passa a ser o vigente; outros ficam como histórico (máximo 3 no total)
    const novoRegistroASO = {
      id: Date.now(),
      tipo: novoASO.tipo,
      dataEmissao: novoASO.dataEmissao,
      dataValidade: novoASO.dataValidade,
      status: novoASO.status,
      medico: novoASO.medico,
      clinica: novoASO.clinica,
      exames: novoASO.exames,
      arquivoNome: novoASO.arquivoNome || 'aso_assinado.pdf',
      vigente: true
    };

    const asosAntigosAtualizados = (manipulador.asos || []).map(a => ({ ...a, vigente: false }));
    // Mantém no máximo 3 ASOs: o novo vigente + até 2 anteriores
    const asosConsolidados = [novoRegistroASO, ...asosAntigosAtualizados].slice(0, 3);

    const atualizados = manipuladores.map(m => {
      if (m.id === manipuladorSelecionadoId) {
        return { ...m, asos: asosConsolidados };
      }
      return m;
    });

    setManipuladores(atualizados);
    setMostrarModalNovoASO(false);
    setNovoASO({
      tipo: 'Periódico Anual',
      dataEmissao: '',
      dataValidade: '',
      medico: '',
      clinica: '',
      exames: 'EPF (Negativo), Coprocultura (Negativo)',
      status: 'Apto',
      arquivoNome: 'aso_anexo.pdf'
    });
    alert('ASO registrado com sucesso! O histórico do colaborador agora mantém até 3 ASOs regulatórios.');
  };

  // MTR Handlers
  const handleSalvarMTR = (e) => {
    e.preventDefault();
    const dataHoje = new Date();
    const dataLimite = new Date();
    dataLimite.setDate(dataHoje.getDate() + (parseInt(novoMTR.prazoDiasCDF, 10) || 45));

    const item = {
      id: Date.now(),
      numeroMTR: novoMTR.numeroMTR || `MTR-INEA-${Math.floor(10000 + Math.random() * 90000)}`,
      tipoResiduo: novoMTR.tipoResiduo,
      quantidade: novoMTR.quantidade,
      dataEmissaoMTR: dataHoje.toISOString().split('T')[0],
      transportador: novoMTR.transportador,
      destinadorFinal: novoMTR.destinadorFinal,
      tecnologiaDestinacao: novoMTR.tecnologiaDestinacao,
      numeroCDF: '',
      dataEmissaoCDF: '',
      prazoLimiteCDF: dataLimite.toISOString().split('T')[0],
      statusCDF: 'pendente',
      arquivoMTR: 'mtr_gerado_sistema.pdf',
      arquivoCDF: null
    };

    setManifestosMTR([item, ...manifestosMTR]);
    setMostrarModalMTR(false);
    alert('Manifesto MTR cadastrado com sucesso!');
  };

  const handleSalvarExtintor = (e) => {
    e.preventDefault();
    const ext = {
      id: Date.now(),
      codigo: novoExtintor.codigo,
      tipo: novoExtintor.tipo,
      local: novoExtintor.local,
      cargaValidade: novoExtintor.cargaValidade,
      hidrostaticoValidade: novoExtintor.hidrostaticoValidade,
      status: 'valido'
    };
    setExtintores([...extintores, ext]);
    setMostrarModalExtintor(false);
    alert('Extintor cadastrado com sucesso!');
  };

  // =========================================================================
  // GESTÃO DE EDIÇÃO, ADIÇÃO, EXCLUSÃO E DOWNLOAD DE DOCUMENTOS SANITÁRIOS
  // =========================================================================
  const [mostrarModalNovoDoc, setMostrarModalNovoDoc] = useState(false);
  const [novoDocumento, setNovoDocumento] = useState({
    titulo: '',
    orgao: '',
    periodicidade: 'Anual',
    categoria: 'legal',
    baseLegal: '',
    dataEmissao: '',
    dataValidade: '',
    explicacaoLei: '',
    parametrosInspecao: '',
    arquivoNome: 'documento_novo.pdf'
  });

  const [mostrarModalEditarDoc, setMostrarModalEditarDoc] = useState(false);
  const [docEditando, setDocEditando] = useState(null);
  const [novoRegistroPassado, setNovoRegistroPassado] = useState({
    ciclo: '',
    dataEmissao: '',
    dataValidade: '',
    arquivoNome: ''
  });


  const handleCopiarModelo = (conteudo) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(conteudo);
      setCopiadoFeedback(true);
      setTimeout(() => setCopiadoFeedback(false), 2500);
    }
  };

  // Documentos que requerem revisão anual ou renovação próxima (vencendo em até 30 dias ou status vencendo/vencido)
  const docsComAlertaRevisao = useMemo(() => {
    return documentos.filter(d => {
      if (d.status === 'vencendo' || d.status === 'vencido') return true;
      if (d.dataValidade) {
        const hoje = new Date();
        const venc = new Date(d.dataValidade);
        const diffDias = Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24));
        return diffDias <= 30;
      }
      return false;
    });
  }, [documentos]);

  const handleAbrirEdicaoDoc = (doc) => {
    if (isManipulador) {
      alert('Manipuladores de alimentos possuem acesso de visualização, auditoria e download. Alterações de cadastro ou validade devem ser realizadas pela Nutricionista RT ou Gestor.');
      return;
    }
    setDocEditando({
      ...doc,
      registrosPassados: [...(doc.registrosPassados || [])]
    });
    setNovoRegistroPassado({
      ciclo: '',
      dataEmissao: '',
      dataValidade: '',
      arquivoNome: ''
    });
    setMostrarModalEditarDoc(true);
  };

  const handleSalvarEdicaoDoc = (e) => {
    e.preventDefault();
    if (!docEditando) return;

    setDocumentos(documentos.map(d => d.id === docEditando.id ? docEditando : d));
    setMostrarModalEditarDoc(false);
    setDocEditando(null);
  };


  const handleAdicionarRegistroPassado = () => {
    if (!novoRegistroPassado.ciclo || !novoRegistroPassado.dataValidade) {
      alert('Informe o ciclo/ano e a data de validade do registro passado.');
      return;
    }

    const recCriado = {
      id: `h_${Date.now()}`,
      ciclo: novoRegistroPassado.ciclo,
      dataEmissao: novoRegistroPassado.dataEmissao || '2025-01-01',
      dataValidade: novoRegistroPassado.dataValidade,
      arquivoNome: novoRegistroPassado.arquivoNome || `historico_${novoRegistroPassado.ciclo.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
      status: 'arquivado'
    };

    setDocEditando({
      ...docEditando,
      registrosPassados: [recCriado, ...(docEditando.registrosPassados || [])]
    });

    setNovoRegistroPassado({
      ciclo: '',
      dataEmissao: '',
      dataValidade: '',
      arquivoNome: ''
    });
  };

  const handleRemoverRegistroPassado = (recId) => {
    setDocEditando({
      ...docEditando,
      registrosPassados: docEditando.registrosPassados.filter(r => r.id !== recId)
    });
  };

  const handleSalvarNovoDocumento = (e) => {
    e.preventDefault();
    if (!novoDocumento.titulo || !novoDocumento.dataValidade) {
      alert('Informe o título e a data de validade do documento.');
      return;
    }

    const limitesPorPeriodicidade = {
      Semestral: 6,
      Mensal: 24,
      Trimestral: 12,
      Anual: 3
    };

    const docCriado = {
      id: Date.now(),
      titulo: novoDocumento.titulo,
      orgao: novoDocumento.orgao || 'Órgão Regulador / Laboratório Homologado',
      periodicidade: novoDocumento.periodicidade,
      limiteHistorico: limitesPorPeriodicidade[novoDocumento.periodicidade] || 3,
      baseLegal: novoDocumento.baseLegal || 'Portaria S/IVISA-RIO 002/2020 e RDC ANVISA 216/2004',
      dataEmissao: novoDocumento.dataEmissao || new Date().toISOString().split('T')[0],
      dataValidade: novoDocumento.dataValidade,
      status: 'valido',
      arquivoNome: novoDocumento.arquivoNome || 'documento_sanitario_anexo.pdf',
      categoria: novoDocumento.categoria,
      explicacaoLei: novoDocumento.explicacaoLei || 'Documento comprobatório de conformidade sanitária arquivado na unidade.',
      parametrosInspecao: novoDocumento.parametrosInspecao || 'Apresentação mandatória em vistorias da Vigilância Sanitária.',
      limitesCriterios: 'Validade ativa e registro arquivado para auditoria.',
      registrosPassados: []
    };

    setDocumentos([docCriado, ...documentos]);
    setMostrarModalNovoDoc(false);
    setNovoDocumento({
      titulo: '',
      orgao: '',
      periodicidade: 'Anual',
      categoria: 'legal',
      baseLegal: '',
      dataEmissao: '',
      dataValidade: '',
      explicacaoLei: '',
      parametrosInspecao: '',
      arquivoNome: 'documento_novo.pdf'
    });
  };

  const toggleExpand = (id) => {
    setDocExpandido(docExpandido === id ? null : id);
  };

  const docsFiltrados = filtroTipo === 'todos' 
    ? documentos 
    : documentos.filter(d => d.categoria === filtroTipo);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Topo do Módulo com Identificação Regulatória */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Dossiê Sanitário Contínuo • Portaria S/IVISA-RIO 002/2020 & NR-7 PCMSO
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Documentação Sanitária, Laudos & Gestão de ASOs
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Espelho contínuo em tempo real de laudos, alvarás, manipuladores (até 3 ASOs por funcionário) e controle de MTR
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start md:self-auto">
          <button 
            onClick={() => setMostrarModalDossie(true)}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Printer size={14} /> Espelho Completo de Auditoria
          </button>
          <button 
            onClick={() => setMostrarModalManipulador(true)}
            className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-blue-200 shadow-2xs"
          >
            <Users size={14} className="text-blue-600" /> + Novo Manipulador (ASO)
          </button>
          <button 
            onClick={() => setMostrarModalMTR(true)}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-emerald-200 shadow-2xs"
          >
            <Truck size={14} className="text-emerald-600" /> + Emitir MTR
          </button>
          <button 
            onClick={() => setMostrarModalExtintor(true)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200"
          >
            <Flame size={14} className="text-rose-600" /> + Extintor
          </button>
        </div>
      </div>

      {/* Alerta de Revisão Anual / Renovação Regulatória Sanitária */}
      {docsComAlertaRevisao.length > 0 && (
        <div className="bg-amber-500/10 border-2 border-amber-400/80 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-amber-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black shrink-0 shadow-xs">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                Alerta de Revisão Anual & Renovação Regulatória Sanitária
                <span className="bg-amber-200 text-amber-900 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  {docsComAlertaRevisao.length} documento(s) com atenção
                </span>
              </h4>
              <p className="text-xs text-amber-900 mt-0.5">
                Exigência da RDC 216/04 e IVISA-Rio: documentos com vencimento próximo ou ciclo anual requerem revisão da Nutricionista RT e renovação de laudos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMostrarModalRevisaoAnual(true)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer self-start md:self-auto flex items-center gap-1.5"
          >
            <Calendar size={14} /> Checklist de Revisão Anual ({docsComAlertaRevisao.length})
          </button>
        </div>
      )}

      {/* Navegação por Abas Principais do Módulo */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setAbaAtiva('documentos')}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            abaAtiva === 'documentos'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileText size={15} />
          Dossiê & Documentos Mandatórios da Unidade ({documentos.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva('modelos_mbpf')}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            abaAtiva === 'modelos_mbpf'
              ? 'bg-[#b86e00] text-white shadow-xs'
              : 'bg-amber-50/70 border border-amber-200 text-amber-900 hover:bg-amber-100/70'
          }`}
        >
          <BookOpen size={15} />
          Modelos Editáveis MBPF & POPs 01-06 (RDC 216/04)
        </button>

        <button
          type="button"
          onClick={() => setMostrarModalDossie(true)}
          className="px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-all cursor-pointer shadow-2xs sm:ml-auto"
        >
          <Printer size={15} />
          Espelho Completo de Auditoria Fiscal
        </button>
      </div>

      {abaAtiva === 'documentos' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Caixa Informativa sobre Retenção e Espelho Contínuo */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-bold text-[#b86e00]">
              <BookOpen size={16} />
              <span>Regras de Auditoria Sanitária & Retenção Histórica:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-[11px] text-slate-700">
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">Semestrais (até 6 registros):</strong>
                Água, caixas d'água, ar condicionado e caixa de gordura retêm até 6 registros anteriores (3 anos de histórico auditável).
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">Anuais (até 3 registros):</strong>
                Alvarás sanitários, CBMERJ, MBPF e ASOs retêm os últimos 3 anos completos para comprovar continuidade regulatória.
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">Mensais (até 24 registros):</strong>
                Certificados de controle de pragas mensais mantêm os últimos 24 meses arquivados (2 anos completos).
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">ASO dos Manipuladores:</strong>
                Cadastro ilimitado (100, 250+ funcionários), com até 3 ASOs por funcionário (vigente + 2 anteriores com exames).
              </div>
            </div>
          </div>

      {/* ========================================================================= */}
      {/* SEÇÃO 1: GESTÃO INDIVIDUAL DE ASO DOS MANIPULADORES (NR-7 & IVISA-RIO) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold border border-blue-100">
              <Users size={19} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Atestados de Saúde Ocupacional (ASO) dos Manipuladores
              </h3>
              <p className="text-[11px] text-slate-500">
                {manipuladores.length} manipuladores cadastrados na unidade • Cada um com até 3 ASOs para acompanhamento médico
              </p>
            </div>
          </div>

          <button 
            onClick={() => setMostrarModalManipulador(true)}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-xl text-xs flex items-center gap-1 transition-colors cursor-pointer border border-blue-200"
          >
            <Plus size={13} /> + Cadastrar Manipulador
          </button>
        </div>

        {/* Grade de Manipuladores */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {manipuladores.map((m) => {
            const asosLista = m.asos || [];
            const asoVigente = asosLista.find(a => a.vigente) || asosLista[0];
            const outrosAsos = asosLista.filter(a => a !== asoVigente);

            return (
              <div 
                key={m.id}
                className="p-4 rounded-xl border border-slate-200 bg-[#faf8f5] space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                        {m.matricula}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 mt-1">{m.nome}</h4>
                    </div>
                    <span className="badge-legal bg-blue-50 text-blue-800 border border-blue-200 text-[10px]">
                      {m.setor}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 font-medium">Cargo: {m.cargo}</p>

                  {/* ASO Vigente em Destaque com Download Direto */}
                  {asoVigente ? (
                    <div className="p-2.5 bg-white rounded-lg border border-emerald-200/80 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 size={12} /> ASO Vigente (Apto)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-700">{asoVigente.dataValidade}</span>
                          <button
                            type="button"
                            onClick={() => handleDownloadArquivo(asoVigente.arquivoNome, `ASO_${m.nome}`)}
                            className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded border border-blue-200 cursor-pointer"
                            title={`Baixar arquivo digital: ${asoVigente.arquivoNome}`}
                          >
                            <Download size={11} />
                          </button>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 block truncate">
                        {asoVigente.medico} • {asoVigente.clinica}
                      </span>
                      <span className="text-[10px] text-slate-400 block truncate">
                        Exames: {asoVigente.exames}
                      </span>
                    </div>
                  ) : (
                    <div className="p-2.5 bg-rose-50 rounded-lg border border-rose-200 text-rose-800 text-[11px] font-bold">
                      ⚠️ Nenhum ASO cadastrado para este manipulador
                    </div>
                  )}

                  {/* Histórico dos 2 ASOs Anteriores */}
                  {outrosAsos.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Histórico Anterior ({outrosAsos.length}/2):
                      </span>
                      {outrosAsos.map((passado, pIdx) => (
                        <div key={pIdx} className="flex items-center justify-between text-[10px] bg-white/70 p-1.5 rounded border border-slate-200 text-slate-600">
                          <span>{passado.tipo} ({passado.dataEmissao.split('-')[0]})</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-500">Validade: {passado.dataValidade}</span>
                            <button
                              type="button"
                              onClick={() => handleDownloadArquivo(passado.arquivoNome, `ASO_Anterior_${m.nome}`)}
                              className="p-0.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded cursor-pointer"
                              title={`Baixar histórico: ${passado.arquivoNome}`}
                            >
                              <Download size={10} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-semibold">
                    {(m.asos || []).length}/3 ASOs arquivados
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setManipuladorSelecionadoId(m.id);
                      setMostrarModalNovoASO(true);
                    }}
                    className="text-[11px] font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={12} /> + Renovar / Anexar ASO
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SEÇÃO 2: EXTINTORES DE INCÊNDIO DA UNIDADE */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold border border-rose-100">
              <Flame size={19} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Extintores de Incêndio da Unidade (CBMERJ / INMETRO)</h3>
              <p className="text-[11px] text-slate-500">Controle individual de recarga anual e teste hidrostático (quinquenal) por ponto</p>
            </div>
          </div>
          <button 
            onClick={() => setMostrarModalExtintor(true)}
            className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus size={13} /> Novo Extintor
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Código</th>
                <th className="py-2.5 px-3">Tipo do Equipamento</th>
                <th className="py-2.5 px-3">Localização na Cozinha / Salão</th>
                <th className="py-2.5 px-3 text-center">Validade da Recarga (Anual)</th>
                <th className="py-2.5 px-3 text-center">Teste Hidrostático (5 anos)</th>
                <th className="py-2.5 px-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {extintores.map((ext) => (
                <tr key={ext.id} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{ext.codigo}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-700">{ext.tipo}</td>
                  <td className="py-2.5 px-3 text-slate-600 font-medium">{ext.local}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-slate-800">{ext.cargaValidade}</td>
                  <td className="py-2.5 px-3 text-center font-medium text-slate-600">{ext.hidrostaticoValidade}</td>
                  <td className="py-2.5 px-2 text-center">
                    <span className="badge-legal bg-emerald-100 text-emerald-800">Em dia</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SEÇÃO 3: DOCUMENTOS, LAUDOS & HISTÓRICO DE AUDITORIA */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        {/* Cabeçalho da Seção com Botão de Adicionar Documento */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Espelho Contínuo de Documentos, Laudos & Alvarás
            </h3>
            <p className="text-[11px] text-slate-500">
              Gestão de vigência, histórico regulamentar de retenção e download direto dos arquivos
            </p>
          </div>

          {!isManipulador && (
            <button
              type="button"
              onClick={() => setMostrarModalNovoDoc(true)}
              className="px-3.5 py-1.5 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-2xs"
              title="Cadastro exclusivo de nova categoria regulamentar (Nutricionista / Gestor)"
            >
              <Plus size={13} /> + Nova Categoria de Documento
            </button>
          )}
        </div>

        {/* Filtros de Categoria */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'todos', label: `Todos os Documentos (${documentos.length})` },
            { id: 'legal', label: 'Alvarás, Bombeiros e MBPF' },
            { id: 'laudo', label: 'Laudos Microbiológicos e Potabilidade' },
            { id: 'manutencao', label: 'Manutenção (Caixa d\'Água INEA, Pragas, Coifa)' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setFiltroTipo(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                filtroTipo === cat.id
                  ? 'bg-[#b86e00] text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Grid de Cards dos Documentos com Espelho Vigente + Histórico de Registros Passados */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {docsFiltrados.map((doc) => {
            const vencendo = doc.status === 'vencendo';
            const expandido = docExpandido === doc.id;
            const passados = doc.registrosPassados || [];

            return (
              <div 
                key={doc.id}
                className={`bg-white rounded-2xl border p-5 shadow-2xs flex flex-col justify-between space-y-4 transition-all ${
                  vencendo ? 'border-amber-300 ring-2 ring-amber-100/70' : 'border-slate-200/90 hover:border-slate-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-bold text-sm text-slate-900 leading-snug">{doc.titulo}</h3>
                    <span className={`badge-legal shrink-0 ${
                      vencendo ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {vencendo ? <><AlertTriangle size={12} /> Vence em breve</> : <><CheckCircle2 size={12} /> Em dia</>}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-medium">{doc.orgao}</p>

                  <div className="p-2 bg-[#faf8f5] rounded-lg border border-slate-100 text-[11px] text-amber-950/80 font-medium">
                    <strong>Base Legal:</strong> {doc.baseLegal}
                  </div>

                  {/* Botão de Adendo / Explicação da Lei & Histórico */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(doc.id)}
                    className="w-full flex items-center justify-between px-3 py-2 bg-amber-50/60 hover:bg-amber-50 rounded-xl border border-amber-200/70 text-xs font-bold text-[#b86e00] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <History size={14} /> Detalhes Legais & Histórico Passado ({passados.length} anos/ciclos)
                    </span>
                    <ChevronDown size={14} className={`transition-transform duration-200 ${expandido ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Caixa Expandível de Histórico e Legislação */}
                  {expandido && (
                    <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2.5 text-[11px] text-slate-700 animate-fadeIn">
                      <div>
                        <strong className="text-slate-900 block mb-0.5">O que a Legislação Exige:</strong>
                        <p className="leading-relaxed">{doc.explicacaoLei}</p>
                      </div>

                      <div>
                        <strong className="text-[#b86e00] block mb-0.5">O que é Cobrado na Inspeção Sanitária:</strong>
                        <p className="leading-relaxed">{doc.parametrosInspecao}</p>
                      </div>

                      {/* Histórico de Registros Passados */}
                      {passados.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 space-y-1.5">
                          <strong className="text-slate-900 block text-xs">
                            Histórico de Registros Anteriores (Limite: até {doc.limiteHistorico} registros):
                          </strong>
                          <div className="space-y-1">
                            {passados.map((rec) => (
                              <div key={rec.id} className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200 text-[11px]">
                                <div>
                                  <strong className="text-slate-800">{rec.ciclo || rec.ano}</strong>
                                  <span className="text-slate-500 block text-[10px]">
                                    Emissão: {rec.dataEmissao} • Validade: {rec.dataValidade}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded truncate max-w-[130px]">
                                    {rec.arquivoNome}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadArquivo(rec.arquivoNome, `${doc.titulo} - ${rec.ciclo || rec.ano}`)}
                                    className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded border border-blue-200 cursor-pointer"
                                    title={`Baixar cópia deste registro histórico: ${rec.arquivoNome}`}
                                  >
                                    <Download size={12} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Datas e Periodicidade */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Periodicidade</span>
                    <span className="font-bold text-slate-700">{doc.periodicidade}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-semibold">Vencimento Vigente</span>
                    <span className={`font-extrabold ${vencendo ? 'text-amber-800' : 'text-slate-800'}`}>
                      {doc.dataValidade}
                    </span>
                  </div>
                </div>

                {/* Ações do Documento: Download & Edição */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadArquivo(doc.arquivoNome, doc.titulo)}
                    className="flex-1 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-blue-200 transition-colors cursor-pointer shadow-2xs"
                    title={`Baixar arquivo digital: ${doc.arquivoNome}`}
                  >
                    <Download size={13} /> Baixar Vigente
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAbrirEdicaoDoc(doc)}
                    className="py-2 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-slate-200 transition-colors cursor-pointer"
                    title="Editar informações, adicionar/remover histórico ou excluir documento"
                  >
                    <Edit3 size={13} /> Editar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  )}

  {/* ========================================================================= */}
  {/* ABA 2: MODELOS EDITÁVEIS DE MBPF E POPS 01 A 06 (RDC ANVISA 216/2004) */}
  {/* ========================================================================= */}
  {abaAtiva === 'modelos_mbpf' && (
    <div className="space-y-6 animate-fadeIn">
      {/* Banner Explicativo */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white p-6 rounded-2xl shadow-sm space-y-2">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider">
            Modelos Regulamentares Editáveis
          </span>
          <span className="text-amber-100 text-xs">• RDC ANVISA 216/2004 & Portaria S/IVISA-RIO 002/2020</span>
        </div>
        <h2 className="text-xl font-black tracking-tight">
          Manual de Boas Práticas (MBPF) & POPs 01 a 06 da Unidade
        </h2>
        <p className="text-xs text-amber-100 max-w-3xl leading-relaxed">
          Estruturas oficiais padronizadas para adaptação da Nutricionista Responsável Técnica (RT) e consulta operacional da equipe. Todos os modelos contêm escopo, periodicidade, produtos químicos registrados na ANVISA, ações corretivas e planilhas de registro para download direto em formato editável.
        </p>
      </div>

      {/* Grade de Modelos Editáveis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modelosMBPF.map((modelo) => (
          <div 
            key={modelo.id}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-[#b86e00] font-black text-[11px] border border-amber-200">
                  {modelo.codigo}
                </span>
                <span className="text-[10px] text-slate-500 font-semibold bg-slate-100 px-2 py-0.5 rounded">
                  Modelo Oficial
                </span>
              </div>

              <h3 className="font-extrabold text-sm text-slate-900 leading-snug">
                {modelo.titulo}
              </h3>

              <div className="p-2 bg-[#faf8f5] rounded-lg border border-slate-100 text-[11px] text-amber-950 font-medium">
                <strong>Base Legal:</strong> {modelo.baseLegal}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {modelo.descricao}
              </p>

              {/* Tópicos Abordados */}
              <div className="space-y-1 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Estrutura e Seções do Documento:
                </span>
                <div className="flex flex-wrap gap-1">
                  {modelo.secoes.map((sec, sIdx) => (
                    <span 
                      key={sIdx}
                      className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                    >
                      {sec}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Ações do Modelo */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setModeloSelecionado(modelo)}
                className="flex-1 py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-amber-200 transition-colors cursor-pointer"
              >
                <Eye size={13} /> Visualizar & Copiar
              </button>

              <button
                type="button"
                onClick={() => handleDownloadArquivo(`${modelo.codigo.toLowerCase().replace(/[^a-z0-9]/g, '_')}_modelo_oficial.doc`, modelo.titulo, modelo.conteudo)}
                className="py-2 px-3.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-blue-200 transition-colors cursor-pointer"
                title="Baixar modelo em formato de texto/Word editável"
              >
                <Download size={13} /> Baixar (.doc)
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )}

  {/* ========================================================================= */}
  {/* MODAL CHECKLIST DE REVISÃO ANUAL DOS DOCUMENTOS SANITÁRIOS */}
  {/* ========================================================================= */}
  {mostrarModalRevisaoAnual && (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black shadow-xs">
              <Calendar size={18} />
            </div>
            <div>
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                Auditoria & Governança Sanitária
              </span>
              <h3 className="text-base font-extrabold text-slate-900">
                Checklist de Revisão Anual dos 13 Documentos Mandatórios
              </h3>
            </div>
          </div>
          <button 
            type="button" 
            onClick={() => setMostrarModalRevisaoAnual(false)}
            className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>

        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-950 leading-relaxed shrink-0">
          <strong>Atenção Nutricionista RT e Gestor:</strong> Todos os 13 documentos sanitários abaixo são slots mandatórios da operação. Conforme a RDC 216/04, o Manual de Boas Práticas, os POPs 01-06, a calibração de termômetros e os laudos de potabilidade devem ser revisados anualmente ou semestralmente.
        </div>

        <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] sticky top-0">
              <tr>
                <th className="py-2.5 px-3">Documento Mandatório</th>
                <th className="py-2.5 px-3">Órgão / Responsável</th>
                <th className="py-2.5 px-2 text-center">Ciclo</th>
                <th className="py-2.5 px-2 text-center">Validade Atual</th>
                <th className="py-2.5 px-2 text-center">Status</th>
                <th className="py-2.5 px-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {documentos.map((d) => {
                const vencendo = d.status === 'vencendo';
                const vencido = d.status === 'vencido';

                return (
                  <tr key={d.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <Lock size={11} className="text-amber-600 shrink-0" />
                        <span className="font-bold text-slate-900">{d.titulo}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-[11px]">{d.orgao}</td>
                    <td className="py-2.5 px-2 text-center font-semibold text-slate-700">{d.periodicidade}</td>
                    <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-800">{d.dataValidade}</td>
                    <td className="py-2.5 px-2 text-center">
                      <span className={`badge-legal text-[10px] ${
                        vencido ? 'bg-rose-100 text-rose-800' : vencendo ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {vencido ? 'Vencido' : vencendo ? 'Vence em breve' : 'Em dia'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setMostrarModalRevisaoAnual(false);
                            handleAbrirEdicaoDoc(d);
                          }}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-[#b86e00] font-bold text-[11px] rounded-lg border border-amber-200 cursor-pointer"
                        >
                          Atualizar Vigência
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadArquivo(d.arquivoNome, d.titulo)}
                          className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded border border-blue-200 cursor-pointer"
                          title="Baixar arquivo vigente"
                        >
                          <Download size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            13 documentos mandatórios auditados continuamente.
          </span>
          <button
            type="button"
            onClick={() => setMostrarModalRevisaoAnual(false)}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer"
          >
            Fechar Checklist
          </button>
        </div>
      </div>
    </div>
  )}

  {/* ========================================================================= */}
  {/* MODAL PRÉVIA E CÓPIA DE MODELO (MBPF / POPS) */}
  {/* ========================================================================= */}
  {modeloSelecionado && (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
          <div>
            <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider">
              {modeloSelecionado.codigo} • {modeloSelecionado.baseLegal}
            </span>
            <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
              {modeloSelecionado.titulo}
            </h3>
          </div>
          <button 
            type="button" 
            onClick={() => setModeloSelecionado(null)}
            className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-sm"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-900 text-emerald-400 p-4 rounded-xl border border-slate-800 font-mono text-xs leading-relaxed">
          <pre className="whitespace-pre-wrap">{modeloSelecionado.conteudo}</pre>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-xs font-semibold text-slate-500">
            {copiadoFeedback && (
              <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 flex items-center gap-1 animate-fadeIn">
                <Check size={13} /> Conteúdo copiado com sucesso para a área de transferência!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopiarModelo(modeloSelecionado.conteudo)}
              className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-amber-200 cursor-pointer transition-colors"
            >
              <Copy size={13} /> Copiar Texto Integral
            </button>
            <button
              type="button"
              onClick={() => handleDownloadArquivo(`${modeloSelecionado.codigo.toLowerCase().replace(/[^a-z0-9]/g, '_')}_oficial.doc`, modeloSelecionado.titulo, modeloSelecionado.conteudo)}
              className="px-4 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Download size={13} /> Baixar Arquivo (.doc)
            </button>
          </div>
        </div>
      </div>
    </div>
  )}

      {/* ========================================================================= */}
      {/* MODAL 1: CADASTRAR NOVO MANIPULADOR (Capacidade Ilimitada: 100, 250+) */}
      {/* ========================================================================= */}
      {mostrarModalManipulador && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Cadastro de Colaborador</span>
                <h3 className="text-base font-extrabold text-slate-900">Novo Manipulador de Alimentos</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalManipulador(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoManipulador} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Lucas Gabriel Ferreira"
                  value={novoManipulador.nome}
                  onChange={(e) => setNovoManipulador({...novoManipulador, nome: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Função / Cargo *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Cozinheiro"
                    value={novoManipulador.cargo}
                    onChange={(e) => setNovoManipulador({...novoManipulador, cargo: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Setor de Atuação *</label>
                  <select 
                    value={novoManipulador.setor}
                    onChange={(e) => setNovoManipulador({...novoManipulador, setor: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Cozinha Quente">Cozinha Quente</option>
                    <option value="Pré-Preparo & Hortifrúti">Pré-Preparo & Hortifrúti</option>
                    <option value="Chapa / Frituras">Chapa / Frituras</option>
                    <option value="Confeitaria / Sobremesas">Confeitaria / Sobremesas</option>
                    <option value="Estoque & Recebimento">Estoque & Recebimento</option>
                    <option value="Salão / Atendimento">Salão / Atendimento</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">CPF (Opcional)</label>
                  <input 
                    type="text" 
                    placeholder="000.000.000-00"
                    value={novoManipulador.cpf}
                    onChange={(e) => setNovoManipulador({...novoManipulador, cpf: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Admissão</label>
                  <input 
                    type="date" 
                    value={novoManipulador.dataAdmissao}
                    onChange={(e) => setNovoManipulador({...novoManipulador, dataAdmissao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <p className="text-[10px] text-slate-500 pt-1">
                * Conforme Portaria S/IVISA-RIO 002/2020 e NR-7, todo manipulador deve possuir ASO válido com exames coprológicos negativos antes de iniciar na cocção.
              </p>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalManipulador(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Salvar Manipulador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: RENOVAR / ANEXAR ASO DO MANIPULADOR (Mantém até 3 históricos) */}
      {/* ========================================================================= */}
      {mostrarModalNovoASO && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Saúde Ocupacional (NR-7)</span>
                <h3 className="text-base font-extrabold text-slate-900">Anexar ASO & Exames Complementares</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalNovoASO(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoASO} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de ASO *</label>
                  <select 
                    value={novoASO.tipo}
                    onChange={(e) => setNovoASO({...novoASO, tipo: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Periódico Anual">Periódico Anual</option>
                    <option value="Admissional">Admissional</option>
                    <option value="Retorno ao Trabalho">Retorno ao Trabalho</option>
                    <option value="Mudança de Função">Mudança de Função</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Conclusão Médica *</label>
                  <select 
                    value={novoASO.status}
                    onChange={(e) => setNovoASO({...novoASO, status: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold text-emerald-800"
                  >
                    <option value="Apto">Apto para Manipulação de Alimentos</option>
                    <option value="Inapto Temporário">Inapto Temporário (Afastamento)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Emissão *</label>
                  <input 
                    type="date" 
                    required
                    value={novoASO.dataEmissao}
                    onChange={(e) => {
                      const dtEmissao = e.target.value;
                      let dtVal = '';
                      if (dtEmissao) {
                        const d = new Date(dtEmissao);
                        if (!isNaN(d.getTime())) {
                          d.setFullYear(d.getFullYear() + 1);
                          dtVal = d.toISOString().split('T')[0];
                        }
                      }
                      setNovoASO({...novoASO, dataEmissao: dtEmissao, dataValidade: dtVal});
                    }}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Validade (Anual) *</label>
                  <input 
                    type="date" 
                    required
                    value={novoASO.dataValidade}
                    onChange={(e) => setNovoASO({...novoASO, dataValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Médico Examinador / CRM *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Dr. Roberto Lemos (CRM 52.8841-1)"
                    value={novoASO.medico}
                    onChange={(e) => setNovoASO({...novoASO, medico: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Clínica / Prestador PCMSO *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: MedWork Ocupacional"
                    value={novoASO.clinica}
                    onChange={(e) => setNovoASO({...novoASO, clinica: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Exames Coprológicos Obrigatórios *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Parasitológico de Fezes (EPF) e Coprocultura"
                  value={novoASO.exames}
                  onChange={(e) => setNovoASO({...novoASO, exames: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalNovoASO(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Salvar ASO & Atualizar Histórico
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: DOSSIÊ ESPELHO DE AUDITORIA CONTÍNUO (SEM FILTRO DE INÍCIO/FIM) */}
      {/* ========================================================================= */}
      {mostrarModalDossie && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
                  Dossiê Oficial de Fiscalização Sanitária
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  Espelho Geral de Conformidade Sanitária da Unidade
                </h3>
                <p className="text-xs text-slate-500">
                  Documentação vigente consolidada e histórico auditável contínuo (sem limitação artificial de período).
                </p>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalDossie(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Espelho 1: Documentação Vigente Atual */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5 border-b border-slate-100 pb-1">
                <ShieldCheck size={15} className="text-emerald-700" /> 1. Licenças, Laudos e Alvarás Vigentes (Espelho Atual)
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Documento</th>
                      <th className="py-2 px-3">Órgão</th>
                      <th className="py-2 px-2 text-center">Periodicidade</th>
                      <th className="py-2 px-2 text-center">Emissão</th>
                      <th className="py-2 px-2 text-center">Vencimento</th>
                      <th className="py-2 px-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documentos.map(d => (
                      <tr key={d.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-bold text-slate-900">{d.titulo}</td>
                        <td className="py-2 px-3 text-slate-500">{d.orgao}</td>
                        <td className="py-2 px-2 text-center font-semibold">{d.periodicidade}</td>
                        <td className="py-2 px-2 text-center text-slate-600">{d.dataEmissao}</td>
                        <td className="py-2 px-2 text-center font-black text-slate-800">{d.dataValidade}</td>
                        <td className="py-2 px-2 text-center">
                          <span className="badge-legal bg-emerald-100 text-emerald-800">Vigente</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Espelho 2: Histórico Passado de Conformidade */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5 border-b border-slate-100 pb-1">
                <History size={15} className="text-[#b86e00]" /> 2. Histórico Passado de Conformidade (Anos Anteriores)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {documentos.filter(d => (d.registrosPassados || []).length > 0).map(d => (
                  <div key={d.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <strong className="text-slate-900 text-xs block">{d.titulo}</strong>
                    <span className="text-[10px] text-slate-500 block">
                      Periodicidade {d.periodicidade} • {d.registrosPassados.length} registros anteriores arquivados:
                    </span>
                    <div className="space-y-1">
                      {d.registrosPassados.map(p => (
                        <div key={p.id} className="flex items-center justify-between bg-white p-1.5 rounded border border-slate-200 text-[10px]">
                          <span className="font-bold text-slate-700">{p.ciclo || p.ano}</span>
                          <span className="text-slate-500">De {p.dataEmissao} até {p.dataValidade}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Espelho 3: Equipe de Manipuladores e seus ASOs */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5 border-b border-slate-100 pb-1">
                <Users size={15} className="text-blue-700" /> 3. Manipuladores de Alimentos & Histórico de ASOs
              </h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Manipulador</th>
                      <th className="py-2 px-3">Cargo / Setor</th>
                      <th className="py-2 px-2 text-center">ASO Vigente</th>
                      <th className="py-2 px-3">Médico / Clínica</th>
                      <th className="py-2 px-2 text-center">Histórico Passado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {manipuladores.map(m => {
                      const asosLista = m.asos || [];
                      const asoVig = asosLista.find(a => a.vigente) || asosLista[0];
                      const anteriores = asosLista.filter(a => a !== asoVig);

                      return (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-bold text-slate-900">{m.nome}</td>
                          <td className="py-2 px-3 text-slate-600">{m.cargo} ({m.setor})</td>
                          <td className="py-2 px-2 text-center font-black text-emerald-800">
                            {asoVig ? `Apto (Val: ${asoVig.dataValidade})` : 'Sem ASO'}
                          </td>
                          <td className="py-2 px-3 text-slate-500 text-[11px]">
                            {asoVig ? `${asoVig.medico} • ${asoVig.clinica}` : '-'}
                          </td>
                          <td className="py-2 px-2 text-center text-slate-500 font-semibold">
                            {anteriores.length > 0 ? `${anteriores.length} anteriores` : 'Primeiro ASO'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rodapé do Dossiê */}
            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer size={14} /> Imprimir / Exportar Dossiê Sanitário PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVO MTR */}
      {mostrarModalMTR && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Sistema MTR INEA / SINIR</span>
                <h3 className="text-base font-extrabold text-slate-900">Emitir / Registrar Manifesto de Transporte</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalMTR(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarMTR} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Número do MTR (INEA / SINIR) *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: MTR-INEA-2026-09945"
                  value={novoMTR.numeroMTR}
                  onChange={(e) => setNovoMTR({...novoMTR, numeroMTR: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Resíduo *</label>
                  <select 
                    value={novoMTR.tipoResiduo}
                    onChange={(e) => setNovoMTR({...novoMTR, tipoResiduo: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Óleo Vegetal Usado (Saturação Frituras)">Óleo Vegetal Usado</option>
                    <option value="Resíduos Orgânicos de Pré-Preparo / Sobras">Resíduos Orgânicos</option>
                    <option value="Lodo de Caixa de Gordura (Esgotamento)">Lodo de Caixa de Gordura</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Volume / Quantidade *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: 80 Litros ou 300 Kg"
                    value={novoMTR.quantidade}
                    onChange={(e) => setNovoMTR({...novoMTR, quantidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Empresa Transportadora *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: PAC Óleo Reciclagem"
                    value={novoMTR.transportador}
                    onChange={(e) => setNovoMTR({...novoMTR, transportador: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Destinador Final Homologado *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Reveg Indústria / Ciclo Orgânico"
                    value={novoMTR.destinadorFinal}
                    onChange={(e) => setNovoMTR({...novoMTR, destinadorFinal: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tecnologia Aplicada *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Reciclagem / Compostagem"
                    value={novoMTR.tecnologiaDestinacao}
                    onChange={(e) => setNovoMTR({...novoMTR, tecnologiaDestinacao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prazo para Emissão do CDF *</label>
                  <select 
                    value={novoMTR.prazoDiasCDF}
                    onChange={(e) => setNovoMTR({...novoMTR, prazoDiasCDF: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold text-emerald-800"
                  >
                    <option value="45">45 dias (Padrão INEA / SINIR)</option>
                    <option value="30">30 dias</option>
                    <option value="60">60 dias</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalMTR(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Gerar MTR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO EXTINTOR */}
      {mostrarModalExtintor && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Segurança Contra Incêndio</span>
                <h3 className="text-base font-extrabold text-slate-900">Cadastrar Novo Extintor</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalExtintor(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarExtintor} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Identificação / Código *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: EXT-05"
                  value={novoExtintor.codigo}
                  onChange={(e) => setNovoExtintor({...novoExtintor, codigo: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Extintor *</label>
                <select 
                  value={novoExtintor.tipo}
                  onChange={(e) => setNovoExtintor({...novoExtintor, tipo: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                >
                  <option value="Água Pressurizada (AP 10L)">Água Pressurizada (AP 10L)</option>
                  <option value="Pó Químico Seco (PQS 4kg)">Pó Químico Seco (PQS 4kg)</option>
                  <option value="Gás Carbônico (CO2 6kg)">Gás Carbônico (CO2 6kg)</option>
                  <option value="Pó Especial Classe K (Gorduras/Óleos)">Pó Especial Classe K (Gorduras/Óleos)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Localização *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Próximo à câmara fria / corredor"
                  value={novoExtintor.local}
                  onChange={(e) => setNovoExtintor({...novoExtintor, local: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Validade Recarga *</label>
                  <input 
                    type="date" 
                    required
                    value={novoExtintor.cargaValidade}
                    onChange={(e) => setNovoExtintor({...novoExtintor, cargaValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Teste Hidrostático *</label>
                  <input 
                    type="date" 
                    required
                    value={novoExtintor.hidrostaticoValidade}
                    onChange={(e) => setNovoExtintor({...novoExtintor, hidrostaticoValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalExtintor(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Salvar Extintor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: CADASTRAR NOVO DOCUMENTO / LAUDO / ALVARÁ */}
      {/* ========================================================================= */}
      {mostrarModalNovoDoc && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-[#b86e00] flex items-center justify-center font-bold border border-amber-200">
                  <FileText size={17} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Espelho Sanitário</span>
                  <h3 className="text-base font-extrabold text-slate-900">Novo Documento, Laudo ou Alvará</h3>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalNovoDoc(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoDocumento} className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Título do Documento *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Laudo Microbiológico de Superfícies e Manipuladores"
                  value={novoDocumento.titulo}
                  onChange={(e) => setNovoDocumento({...novoDocumento, titulo: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Órgão Emissor / Laboratório Credenciado *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Laboratório de Análises Biológicas Ltda"
                    value={novoDocumento.orgao}
                    onChange={(e) => setNovoDocumento({...novoDocumento, orgao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Categoria Regulamentar *</label>
                  <select 
                    value={novoDocumento.categoria}
                    onChange={(e) => setNovoDocumento({...novoDocumento, categoria: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="legal">Alvarás, Bombeiros e MBPF (Legal)</option>
                    <option value="laudo">Laudos Microbiológicos e Potabilidade</option>
                    <option value="manutencao">Manutenção (Pragas, Caixa d'Água, Coifa)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Periodicidade Legal *</label>
                  <select 
                    value={novoDocumento.periodicidade}
                    onChange={(e) => setNovoDocumento({...novoDocumento, periodicidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Anual">Anual (Retém até 3 anos)</option>
                    <option value="Semestral">Semestral (Retém até 6 ciclos / 3 anos)</option>
                    <option value="Trimestral">Trimestral (Retém até 12 ciclos / 3 anos)</option>
                    <option value="Mensal">Mensal (Retém até 24 ciclos / 2 anos)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Base Legal / Portaria Normativa</label>
                  <input 
                    type="text" 
                    placeholder="Ex: Portaria S/IVISA-RIO 002/2020 e RDC 216/04"
                    value={novoDocumento.baseLegal}
                    onChange={(e) => setNovoDocumento({...novoDocumento, baseLegal: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Emissão *</label>
                  <input 
                    type="date" 
                    required
                    value={novoDocumento.dataEmissao}
                    onChange={(e) => setNovoDocumento({...novoDocumento, dataEmissao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Validade (Vigência) *</label>
                  <input 
                    type="date" 
                    required
                    value={novoDocumento.dataValidade}
                    onChange={(e) => setNovoDocumento({...novoDocumento, dataValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Arquivo Digital Anexo (.PDF)</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="text" 
                    value={novoDocumento.arquivoNome}
                    onChange={(e) => setNovoDocumento({...novoDocumento, arquivoNome: e.target.value})}
                    placeholder="Ex: laudo_superficies_2026.pdf"
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-mono"
                  />
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                    PDF Válido
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">O que a Legislação Exige:</label>
                <textarea 
                  rows={2}
                  placeholder="Descreva o requisito sanitário ou norma técnica..."
                  value={novoDocumento.explicacaoLei}
                  onChange={(e) => setNovoDocumento({...novoDocumento, explicacaoLei: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Parâmetros Cobrados na Inspeção:</label>
                <textarea 
                  rows={2}
                  placeholder="Descreva os limites e critérios de conformidade cobrados pelo fiscal..."
                  value={novoDocumento.parametrosInspecao}
                  onChange={(e) => setNovoDocumento({...novoDocumento, parametrosInspecao: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMostrarModalNovoDoc(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  Salvar Documento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: EDITAR DOCUMENTO & GESTÃO DO HISTÓRICO DE AUDITORIA */}
      {/* ========================================================================= */}
      {mostrarModalEditarDoc && docEditando && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold border border-blue-200">
                  <Edit3 size={17} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Edição Regulamentar</span>
                  <h3 className="text-base font-extrabold text-slate-900 truncate max-w-md">
                    {docEditando.titulo}
                  </h3>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalEditarDoc(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarEdicaoDoc} className="flex-1 overflow-y-auto space-y-4 pr-1">
              {docEditando.isCore && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-xs text-amber-900 font-medium">
                  <Lock size={16} className="text-[#b86e00] shrink-0" />
                  <span>
                    <strong>Documento Regulamentar Core:</strong> Título, órgão, categoria, periodicidade e base legal são mandatórios por lei sanitária e permanecem travados. Você pode atualizar datas, renovar vigência, alterar arquivos e gerenciar o histórico de ciclos passados.
                  </span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">Título do Documento *</label>
                  {docEditando.isCore && (
                    <span className="text-[10px] text-amber-800 bg-amber-100/70 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
                      <Lock size={10} /> Imutável (Core)
                    </span>
                  )}
                </div>
                <input 
                  type="text" 
                  required
                  readOnly={docEditando.isCore}
                  value={docEditando.titulo}
                  onChange={(e) => setDocEditando({...docEditando, titulo: e.target.value})}
                  className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800 ${docEditando.isCore ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Órgão Emissor / Responsável *</label>
                  <input 
                    type="text" 
                    required
                    readOnly={docEditando.isCore}
                    value={docEditando.orgao}
                    onChange={(e) => setDocEditando({...docEditando, orgao: e.target.value})}
                    className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none ${docEditando.isCore ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Categoria Regulamentar *</label>
                  <select 
                    disabled={docEditando.isCore}
                    value={docEditando.categoria}
                    onChange={(e) => setDocEditando({...docEditando, categoria: e.target.value})}
                    className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium ${docEditando.isCore ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}`}
                  >
                    <option value="legal">Alvarás, Bombeiros e MBPF (Legal)</option>
                    <option value="laudo">Laudos Microbiológicos e Potabilidade</option>
                    <option value="manutencao">Manutenção (Pragas, Caixa d'Água, Coifa)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Periodicidade *</label>
                  <select 
                    disabled={docEditando.isCore}
                    value={docEditando.periodicidade}
                    onChange={(e) => setDocEditando({...docEditando, periodicidade: e.target.value})}
                    className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium ${docEditando.isCore ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}`}
                  >
                    <option value="Anual">Anual</option>
                    <option value="Semestral">Semestral</option>
                    <option value="Trimestral">Trimestral</option>
                    <option value="Mensal">Mensal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status de Vigência</label>
                  <select 
                    value={docEditando.status}
                    onChange={(e) => setDocEditando({...docEditando, status: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="valido">Em Dia (Válido)</option>
                    <option value="vencendo">Vence em Breve (Alerta)</option>
                    <option value="vencido">Vencido (Crítico)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Emissão *</label>
                  <input 
                    type="date" 
                    required
                    value={docEditando.dataEmissao}
                    onChange={(e) => setDocEditando({...docEditando, dataEmissao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Validade (Vencimento) *</label>
                  <input 
                    type="date" 
                    required
                    value={docEditando.dataValidade}
                    onChange={(e) => setDocEditando({...docEditando, dataValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Base Legal / Normativa</label>
                <input 
                  type="text" 
                  readOnly={docEditando.isCore}
                  value={docEditando.baseLegal}
                  onChange={(e) => setDocEditando({...docEditando, baseLegal: e.target.value})}
                  className={`w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none ${docEditando.isCore ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}`}
                />
              </div>

              {/* Arquivo Digital Vigente */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-slate-700">Arquivo Digital Vigente Anexado</label>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input 
                    type="text"
                    value={docEditando.arquivoNome}
                    onChange={(e) => setDocEditando({...docEditando, arquivoNome: e.target.value})}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleDownloadArquivo(docEditando.arquivoNome, docEditando.titulo)}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs rounded-lg border border-blue-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Download size={12} /> Baixar Vigente
                  </button>
                </div>
              </div>

              {/* Caixa de Gestão de Registros Históricos Passados */}
              <div className="p-3.5 bg-[#faf8f5] rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <History size={14} className="text-[#b86e00]" />
                    Registros Históricos Anteriores ({docEditando.registrosPassados?.length || 0} arquivados)
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Limite: até {docEditando.limiteHistorico} registros
                  </span>
                </div>

                {/* Lista de Registros Existentes */}
                {docEditando.registrosPassados && docEditando.registrosPassados.length > 0 ? (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {docEditando.registrosPassados.map((rec) => (
                      <div key={rec.id} className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200 text-xs">
                        <div>
                          <strong className="text-slate-800">{rec.ciclo || rec.ano}</strong>
                          <span className="text-slate-500 block text-[10px]">
                            Emissão: {rec.dataEmissao} • Validade: {rec.dataValidade} • {rec.arquivoNome}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDownloadArquivo(rec.arquivoNome, `${docEditando.titulo} - ${rec.ciclo || rec.ano}`)}
                            className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded border border-blue-200 cursor-pointer"
                            title="Baixar este registro histórico"
                          >
                            <Download size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoverRegistroPassado(rec.id)}
                            className="p-1 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded border border-rose-200 cursor-pointer"
                            title="Remover este registro passado"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">Nenhum registro passado arquivado ainda.</p>
                )}

                {/* Sub-formulário para Adicionar Registro Passado */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <span className="text-[11px] font-bold text-slate-700 block">+ Adicionar Registro Anterior ao Histórico:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <input 
                      type="text" 
                      placeholder="Ciclo / Ano (Ex: 2025)"
                      value={novoRegistroPassado.ciclo}
                      onChange={(e) => setNovoRegistroPassado({...novoRegistroPassado, ciclo: e.target.value})}
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    />
                    <input 
                      type="date" 
                      placeholder="Data Emissão"
                      value={novoRegistroPassado.dataEmissao}
                      onChange={(e) => setNovoRegistroPassado({...novoRegistroPassado, dataEmissao: e.target.value})}
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    />
                    <input 
                      type="date" 
                      placeholder="Data Validade"
                      value={novoRegistroPassado.dataValidade}
                      onChange={(e) => setNovoRegistroPassado({...novoRegistroPassado, dataValidade: e.target.value})}
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAdicionarRegistroPassado}
                      className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded cursor-pointer transition-colors"
                    >
                      + Anexar Ciclo
                    </button>
                  </div>
                </div>
              </div>

              {/* Rodapé com Salvar e Excluir */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 font-medium">
                  <Lock size={13} className="text-slate-400" /> Registro Permanente: Exclusão de documento bloqueada (apenas substituição de arquivo ou gestão de histórico)
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarModalEditarDoc(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
