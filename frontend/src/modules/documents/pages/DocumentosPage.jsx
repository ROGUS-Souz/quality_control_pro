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
import { isValidUuid, uploadDocumentFile } from '../../../utils/security';
import { supabase } from '../../../services/supabase';
import {
  gerarEspelhoAuditoriaPdf,
  baixarModeloEditavelDoc,
  baixarModeloEditavelPdf,
} from '../../../utils/documentPdfExport';
import { CONTEUDO_MBPF_COMPLETO } from '../data/mbpfCompleto';
import { useToast } from '../../../context/ToastContext';
// Extrai o path interno do bucket documentos-sanitarios de uma URL assinada ou path salvo
function extrairStoragePathDoc(arquivoUrl) {
  if (!arquivoUrl || typeof arquivoUrl !== 'string') return null;
  const match = arquivoUrl.match(/\/documentos-sanitarios\/([^?]+)/i);
  if (match && match[1]) return decodeURIComponent(match[1]);
  if (!/^https?:\/\//i.test(arquivoUrl) && !arquivoUrl.startsWith('blob:')) return arquivoUrl;
  return null;
}

// Função Universal de Download de Documentos (baixa o arquivo real autenticado do Storage sem expirar)
async function handleDownloadArquivo(nomeArquivo, titulo = 'Documento Sanitário', arquivoUrl = null) {
  const triggerBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'documento';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (arquivoUrl) {
    // 1. Tenta download autenticado direto do Supabase Storage (funciona mesmo após token expirar)
    const storagePath = extrairStoragePathDoc(arquivoUrl);
    if (storagePath) {
      try {
        const { data: blob, error } = await supabase.storage
          .from('documentos-sanitarios')
          .download(storagePath);
        if (!error && blob) {
          triggerBlob(blob, nomeArquivo || storagePath.split('/').pop() || 'documento');
          return;
        }
      } catch {
        // segue para fallback via fetch
      }
    }

    // 2. Fallback via fetch da URL assinada/blob
    try {
      const resp = await fetch(arquivoUrl);
      if (resp.ok) {
        const blob = await resp.blob();
        triggerBlob(blob, nomeArquivo || 'documento');
        return;
      }
    } catch {
      window.open(arquivoUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    window.open(arquivoUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  const nomeFinal = (nomeArquivo || 'documento_sanitario.html').replace(/\.pdf$/i, '.html');
  const dataAtual = new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');
  const conteudo = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${titulo}</title><style>body{font-family:system-ui,sans-serif;padding:32px;color:#0f172a}h1{font-size:18px}p{font-size:12px;color:#475569}.card{border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-top:16px}</style></head><body><h1>${titulo}</h1><p>Arquivo: ${nomeFinal} • Emitido em: ${dataAtual}</p><div class="card"><p>Documento sem arquivo original anexado. Anexe o PDF/DOCX/Imagem em Editar para baixar o arquivo original.</p></div></body></html>`;
  triggerBlob(new Blob([conteudo], { type: 'text/html;charset=utf-8' }), nomeFinal);
}

export default function DocumentosPage() {
  const { user, roleAtiva, activeRestaurant } = useAuth();
  const { toast } = useToast();
  const restauranteId = activeRestaurant?.id || user?.restaurantId || null;
  const docsCarregadosRef = React.useRef(false);
  const saveTimerRef = React.useRef(null);
  const isManipulador = roleAtiva === 'manipulador';
  const isNutri = roleAtiva === 'nutricionista';
  const isGestor = roleAtiva === 'gestor';

  const [abaAtiva, setAbaAtiva] = useState('documentos'); // 'documentos' | 'modelos_mbpf'
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [docExpandido, setDocExpandido] = useState(null);
  const [visualizacaoModo, setVisualizacaoModo] = useState('vigentes'); // 'vigentes' | 'historico' | 'auditoria'
  const [mostrarModalRevisaoAnual, setMostrarModalRevisaoAnual] = useState(false);
  const [modeloSelecionado, setModeloSelecionado] = useState(null);
  const [modeloEditavel, setModeloEditavel] = useState(null);
  const [modoPreviewModelo, setModoPreviewModelo] = useState(false);
  const [gerandoPdfEspelho, setGerandoPdfEspelho] = useState(false);
  const [enviandoAnexoModal, setEnviandoAnexoModal] = useState(false);
  const [copiadoFeedback, setCopiadoFeedback] = useState(false);
  const [feedback, setFeedback] = useState(null);

  React.useEffect(() => {
    if (!feedback?.text) return;
    if (feedback.type === 'error') toast.error(feedback.text);
    else toast.success(feedback.text);
  }, [feedback, toast]);

  // =========================================================================
  // 1. GESTÃO DE MTR & CDF (Sistema INEA / SINIR - Óleo, Orgânicos e Gordura)
  // =========================================================================
  const [manifestosMTR, setManifestosMTR] = useState([]);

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
  const [extintores, setExtintores] = useState([]);

  const [novoExtintor, setNovoExtintor] = useState({
    codigo: '',
    tipo: 'Pó Químico Seco (PQS ABC 4kg)',
    local: '',
    dataEmissao: '',
    cargaValidade: '',
    hidrostaticoValidade: '',
    arquivoNome: '',
    arquivoUrl: ''
  });
  const [mostrarModalExtintor, setMostrarModalExtintor] = useState(false);
  const [extintorEditandoId, setExtintorEditandoId] = useState(null);

  // =========================================================================
  // 3. GESTÃO INDIVIDUAL DE ASO DOS MANIPULADORES (Até 100, 250+ com até 3 ASOs cada)
  // =========================================================================
  const [manipuladores, setManipuladores] = useState([]);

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
    arquivoNome: '',
    arquivoUrl: ''
  });

  // =========================================================================
  // 4. ESPELHO CONTÍNUO DE DOCUMENTOS & RETENÇÃO HISTÓRICA REGULAMENTAR
  // Regras de Retenção: Semestrais até 6, Anuais até 3, Mensais até 24, Trimestrais até 12
  // =========================================================================
  const [documentos, setDocumentos] = useState([]);

  // Carrega documentação persistida da unidade (Supabase + cache local)
  React.useEffect(() => {
    let ativo = true;
    docsCarregadosRef.current = false;
    async function carregarDocumentacao() {
      if (!restauranteId) {
        docsCarregadosRef.current = true;
        return;
      }
      const cacheKey = `qcp_docs_${restauranteId}`;
      try {
        if (isValidUuid(restauranteId)) {
          const { data, error } = await supabase.rpc('obter_documentacao_unidade', {
            p_restaurante_id: restauranteId,
          });
          if (!ativo) return;
          if (!error && data && typeof data === 'object') {
            if (Array.isArray(data.documentos)) setDocumentos(data.documentos);
            if (Array.isArray(data.extintores)) setExtintores(data.extintores);
            if (Array.isArray(data.manipuladores)) setManipuladores(data.manipuladores);
            if (Array.isArray(data.manifestosMTR)) setManifestosMTR(data.manifestosMTR);
            docsCarregadosRef.current = true;
            return;
          }
        }
      } catch {
        // fallback para cache local abaixo
      }
      try {
        const raw = localStorage.getItem(cacheKey);
        if (raw && ativo) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.documentos)) setDocumentos(parsed.documentos);
          if (Array.isArray(parsed.extintores)) setExtintores(parsed.extintores);
          if (Array.isArray(parsed.manipuladores)) setManipuladores(parsed.manipuladores);
          if (Array.isArray(parsed.manifestosMTR)) setManifestosMTR(parsed.manifestosMTR);
        }
      } catch {
        // ignora cache inválido
      }
      if (ativo) docsCarregadosRef.current = true;
    }
    carregarDocumentacao();
    return () => {
      ativo = false;
    };
  }, [restauranteId]);

  // Persiste imediatamente alterações em Documentos, Extintores, ASOs e MTRs (localStorage + Supabase)
  React.useEffect(() => {
    if (!docsCarregadosRef.current || !restauranteId) return;
    const payload = { documentos, extintores, manipuladores, manifestosMTR };
    try {
      localStorage.setItem(`qcp_docs_${restauranteId}`, JSON.stringify(payload));
    } catch {
      // ignora quota excedida no localStorage
    }
    if (!isValidUuid(restauranteId)) return;

    let cancelado = false;
    async function sincronizarNuvem() {
      try {
        const { error } = await supabase.rpc('salvar_documentacao_unidade', {
          p_restaurante_id: restauranteId,
          p_dados: payload,
        });
        if (error && !cancelado) {
          console.error('Erro ao persistir documentação no Supabase:', error);
          toast.error(`Erro ao sincronizar documentação na nuvem: ${error.message}`);
        }
      } catch (err) {
        if (!cancelado) {
          console.error('Exceção ao persistir documentação no Supabase:', err);
        }
      }
    }
    sincronizarNuvem();
    return () => {
      cancelado = true;
    };
  }, [restauranteId, documentos, extintores, manipuladores, manifestosMTR, toast]);

  // =========================================================================
  // MODELOS OFICIAIS EDITÁVEIS DE MBPF E POPS 01 A 06 (RDC ANVISA 216/2004)
  // =========================================================================
  const modelosMBPF = [
    {
      id: 'mbpf',
      codigo: 'MBPF-01',
      titulo: 'Manual de Boas Práticas de Fabricação (MBPF) - Modelo Completo (10 Capítulos)',
      baseLegal: 'RDC ANVISA 216/2004 • Portaria S/IVISA-RIO 002/2020 • RDC 622/2022 • Portaria GM/MS 888/2021',
      descricao: 'Manual técnico completo em 10 capítulos detalhados: identificação e base legal, edificação e exaustão, higienização, controle de pragas (RDC 622/22), água potável, resíduos/MTR, manipuladores/ASOs, recebimento/FEFO, PCCs térmicos e exposição RJ, e rastreabilidade/recall.',
      secoes: ['1. Identificação & Base Legal', '2. Edificação & Exaustão', '3. Higienização & Saneantes', '4. Pragas (RDC 622/22)', '5. Água Potável (GM/MS 888)', '6. Resíduos, Óleo & MTR', '7. Manipuladores & ASO', '8. Recebimento & FEFO', '9. Preparo, PCCs & Buffet RJ', '10. Registros & Recall'],
      conteudo: CONTEUDO_MBPF_COMPLETO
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
      baseLegal: 'RDC ANVISA 216/2004 (Item 4.11.2) • RDC ANVISA 622/2022 • Portaria S/IVISA-RIO 002/2020',
      descricao: 'Estratégias de controle físico-químico, inspeção de portas-iscas, vedação de aberturas estruturais e aplicação química mensal por empresa especializada credenciada com ART.',
      secoes: ['1. Barreiras Físicas', '2. Manutenção de Iscas', '3. Periodicidade de Aplicação', '4. Conduta Durante Aplicação'],
      conteudo: `PROCEDIMENTO OPERACIONAL PADRONIZADO - POP 02
CONTROLE INTEGRADO DE VETORES E PRAGAS URBANAS
BASE LEGAL: RDC ANVISA 216/2004 • RDC ANVISA 622/2022 • PORTARIA S/IVISA-RIO 002/2020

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
    setFeedback({ type: 'info', text: 'Manipulador cadastrado com sucesso! Agora você pode anexar até 3 ASOs para acompanhamento médico contínuo.' });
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
      arquivoUrl: novoASO.arquivoUrl || '',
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
      arquivoNome: '',
      arquivoUrl: ''
    });
    setFeedback({ type: 'info', text: 'ASO registrado com sucesso! O histórico do colaborador agora mantém até 3 ASOs regulatórios.' });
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
    setFeedback({ type: 'info', text: 'Manifesto MTR cadastrado com sucesso!' });
  };

  const abrirModalNovoExtintor = () => {
    setExtintorEditandoId(null);
    setNovoExtintor({
      codigo: '',
      tipo: 'Pó Químico Seco (PQS ABC 4kg)',
      local: '',
      dataEmissao: '',
      cargaValidade: '',
      hidrostaticoValidade: '',
      arquivoNome: '',
      arquivoUrl: ''
    });
    setMostrarModalExtintor(true);
  };

  const abrirModalEditarExtintor = (ext) => {
    setExtintorEditandoId(ext.id);
    setNovoExtintor({
      codigo: ext.codigo || '',
      tipo: ext.tipo || 'Pó Químico Seco (PQS ABC 4kg)',
      local: ext.local || '',
      dataEmissao: ext.dataEmissao || '',
      cargaValidade: ext.cargaValidade || '',
      hidrostaticoValidade: ext.hidrostaticoValidade || '',
      arquivoNome: ext.arquivoNome || '',
      arquivoUrl: ext.arquivoUrl || ''
    });
    setMostrarModalExtintor(true);
  };

  const handleSalvarExtintor = (e) => {
    e.preventDefault();
    const ext = {
      id: extintorEditandoId || Date.now(),
      codigo: novoExtintor.codigo || `EXT-${extintores.length + 1}`,
      tipo: novoExtintor.tipo,
      local: novoExtintor.local || 'Unidade',
      dataEmissao: novoExtintor.dataEmissao || '',
      cargaValidade: novoExtintor.cargaValidade,
      hidrostaticoValidade: novoExtintor.hidrostaticoValidade || novoExtintor.cargaValidade,
      arquivoNome: novoExtintor.arquivoNome || '',
      arquivoUrl: novoExtintor.arquivoUrl || '',
      status: 'valido'
    };
    if (extintorEditandoId) {
      setExtintores((prev) => prev.map((item) => (item.id === extintorEditandoId ? ext : item)));
      setFeedback({ type: 'info', text: `Extintor ${ext.codigo} atualizado com sucesso!` });
    } else {
      setExtintores((prev) => [...prev, ext]);
      setFeedback({ type: 'info', text: 'Extintor cadastrado com sucesso!' });
    }
    setMostrarModalExtintor(false);
    setExtintorEditandoId(null);
    setNovoExtintor({
      codigo: '',
      tipo: 'Pó Químico Seco (PQS ABC 4kg)',
      local: '',
      dataEmissao: '',
      cargaValidade: '',
      hidrostaticoValidade: '',
      arquivoNome: '',
      arquivoUrl: ''
    });
  };

  // =========================================================================
  // GESTÃO DE EDIÇÃO, ADIÇÃO, EXCLUSÃO E DOWNLOAD DE DOCUMENTOS SANITÁRIOS
  // =========================================================================
  const [mostrarModalNovoDoc, setMostrarModalNovoDoc] = useState(false);
  const [stepNovoDoc, setStepNovoDoc] = useState(1);
  const [enviandoArquivoDoc, setEnviandoArquivoDoc] = useState(false);
  const [erroUploadDoc, setErroUploadDoc] = useState('');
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
    arquivoNome: '',
    arquivoUrl: '',
  });

  const handleSelecionarArquivoNovoDoc = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroUploadDoc('');
    setEnviandoArquivoDoc(true);
    try {
      const restId = activeRestaurant?.id || user?.restaurantId || null;
      const uploaded = await uploadDocumentFile(file, restId, 'documentos');
      setNovoDocumento((prev) => ({
        ...prev,
        arquivoNome: uploaded.fileName,
        arquivoUrl: uploaded.signedUrl || '',
      }));
      toast.success(`Arquivo "${uploaded.fileName}" anexado com sucesso!`);
    } catch (err) {
      const errMsg = err.message || 'Falha ao anexar arquivo.';
      setErroUploadDoc(errMsg);
      toast.error(errMsg);
    } finally {
      setEnviandoArquivoDoc(false);
    }
  };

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
      setFeedback({ type: 'info', text: 'Manipuladores de alimentos possuem acesso de visualização, auditoria e download. Alterações de cadastro ou validade devem ser realizadas pela Nutricionista RT ou Gestor.' });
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
      setFeedback({ type: 'info', text: 'Informe o ciclo/ano e a data de validade do registro passado.' });
      return;
    }

    const recCriado = {
      id: `h_${Date.now()}`,
      ciclo: novoRegistroPassado.ciclo,
      dataEmissao: novoRegistroPassado.dataEmissao || new Date().toISOString().split('T')[0],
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
      setFeedback({ type: 'info', text: 'Informe o título e a data de validade do documento.' });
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
      arquivoUrl: novoDocumento.arquivoUrl || '',
      categoria: novoDocumento.categoria,
      explicacaoLei: novoDocumento.explicacaoLei || 'Documento comprobatório de conformidade sanitária arquivado na unidade.',
      parametrosInspecao: novoDocumento.parametrosInspecao || 'Apresentação mandatória em vistorias da Vigilância Sanitária.',
      limitesCriterios: 'Validade ativa e registro arquivado para auditoria.',
      registrosPassados: []
    };

    setDocumentos([docCriado, ...documentos]);
    setMostrarModalNovoDoc(false);
    setStepNovoDoc(1);
    setErroUploadDoc('');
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
      arquivoNome: '',
      arquivoUrl: '',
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
            onClick={abrirModalNovoExtintor}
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
                            onClick={() => handleDownloadArquivo(asoVigente.arquivoNome, `ASO_${m.nome}`, asoVigente.arquivoUrl)}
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
                              onClick={() => handleDownloadArquivo(passado.arquivoNome, `ASO_Anterior_${m.nome}`, passado.arquivoUrl)}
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
            onClick={abrirModalNovoExtintor}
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
                <th className="py-2.5 px-3 text-right">Ações</th>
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
                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {ext.arquivoUrl && (
                        <button
                          type="button"
                          onClick={() => handleDownloadArquivo(ext.arquivoNome, `Extintor_${ext.codigo}`, ext.arquivoUrl)}
                          className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer"
                        >
                          Anexo
                        </button>
                      )}
                      {!isManipulador && (
                        <button
                          type="button"
                          onClick={() => abrirModalEditarExtintor(ext)}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Edit3 size={11} /> Editar
                        </button>
                      )}
                    </div>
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
                                    onClick={() => handleDownloadArquivo(rec.arquivoNome, `${doc.titulo} - ${rec.ciclo || rec.ano}`, rec.arquivoUrl)}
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
                    onClick={() => handleDownloadArquivo(doc.arquivoNome, doc.titulo, doc.arquivoUrl)}
                    className="flex-1 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-blue-200 transition-colors cursor-pointer shadow-2xs"
                    title={`Baixar arquivo digital: ${doc.arquivoNome}`}
                  >
                    <Download size={13} /> Baixar Vigente
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAbrirEdicaoDoc(doc)}
                    className="py-2 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-slate-200 transition-colors cursor-pointer"
                    title="Substituir vigente, ver histórico anterior ou excluir"
                  >
                    <Edit3 size={13} /> Trocar Vigente / Histórico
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
                onClick={() => {
                  setModeloSelecionado(modelo);
                  setModoPreviewModelo(false);
                  setModeloEditavel({
                    ...modelo,
                    unidade: activeRestaurant?.name || 'Unidade Operacional',
                    cnpj: activeRestaurant?.cnpj || '',
                    responsavelTecnico: user?.name || 'Nutricionista Responsável Técnico (RT)',
                    crn: '',
                    dataRevisao: new Date().toLocaleDateString('pt-BR'),
                  });
                }}
                className="flex-1 py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 border border-amber-200 transition-colors cursor-pointer"
              >
                <Edit3 size={13} /> Abrir & Editar
              </button>

              <button
                type="button"
                onClick={() => {
                  baixarModeloEditavelDoc({
                    codigo: modelo.codigo,
                    titulo: modelo.titulo,
                    baseLegal: modelo.baseLegal,
                    unidade: activeRestaurant?.name || 'Unidade Operacional',
                    cnpj: activeRestaurant?.cnpj || '',
                    responsavelTecnico: user?.name || 'Nutricionista Responsável Técnico (RT)',
                    conteudo: modelo.conteudo,
                  });
                  toast.success(`Modelo ${modelo.codigo} baixado em Word (.doc)!`);
                }}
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
                          onClick={() => handleDownloadArquivo(d.arquivoNome, d.titulo, d.arquivoUrl)}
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
  {modeloSelecionado && modeloEditavel && (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[94vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 shrink-0">
          <div>
            <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider">
              {modeloEditavel.codigo} • {modeloEditavel.baseLegal}
            </span>
            <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
              {modeloEditavel.titulo}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setModoPreviewModelo(false)}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${!modoPreviewModelo ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'}`}
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setModoPreviewModelo(true)}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${modoPreviewModelo ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'}`}
              >
                Pré-visualizar A4
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setModeloSelecionado(null);
                setModeloEditavel(null);
              }}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold cursor-pointer text-sm"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Metadados Institucionais Editáveis */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-[#faf8f5] p-3 rounded-xl border border-slate-200/80 shrink-0">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Unidade / Razão Social</label>
            <input
              type="text"
              value={modeloEditavel.unidade}
              onChange={(e) => setModeloEditavel((prev) => ({ ...prev, unidade: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">CNPJ</label>
            <input
              type="text"
              value={modeloEditavel.cnpj}
              placeholder="00.000.000/0001-00"
              onChange={(e) => setModeloEditavel((prev) => ({ ...prev, cnpj: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Data da Revisão</label>
            <input
              type="text"
              value={modeloEditavel.dataRevisao}
              onChange={(e) => setModeloEditavel((prev) => ({ ...prev, dataRevisao: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg outline-none focus:border-amber-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Responsável Técnico (RT)</label>
            <input
              type="text"
              value={modeloEditavel.responsavelTecnico}
              onChange={(e) => setModeloEditavel((prev) => ({ ...prev, responsavelTecnico: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg outline-none focus:border-amber-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">Registro CRN / Conselho</label>
            <input
              type="text"
              value={modeloEditavel.crn}
              placeholder="Ex: CRN-4 00000"
              onChange={(e) => setModeloEditavel((prev) => ({ ...prev, crn: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Editor Amigável em Folha Clara A4 ou Pré-visualização Estruturada */}
        {!modoPreviewModelo ? (
          <div className="flex-1 min-h-[280px] flex flex-col">
            <textarea
              value={modeloEditavel.conteudo}
              onChange={(e) => setModeloEditavel((prev) => ({ ...prev, conteudo: e.target.value }))}
              className="w-full flex-1 min-h-[280px] p-4 sm:p-5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm leading-relaxed font-sans outline-none focus:border-amber-500 resize-y shadow-inner"
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-slate-100 p-4 rounded-xl border border-slate-200">
            <div className="bg-white max-w-2xl mx-auto p-6 sm:p-8 rounded-lg shadow-sm border border-slate-200 space-y-4 text-slate-800">
              <div className="border border-slate-300 rounded-lg overflow-hidden text-xs">
                <div className="bg-amber-50 px-3 py-2 font-extrabold text-amber-950 border-b border-slate-300">
                  {modeloEditavel.codigo} — {modeloEditavel.titulo}
                </div>
                <div className="grid grid-cols-2 divide-x divide-slate-200 px-3 py-1.5 border-b border-slate-200">
                  <span><strong>Unidade:</strong> {modeloEditavel.unidade}</span>
                  <span><strong>CNPJ:</strong> {modeloEditavel.cnpj || '-'}</span>
                </div>
                <div className="px-3 py-1.5 border-b border-slate-200">
                  <strong>Base Legal:</strong> {modeloEditavel.baseLegal}
                </div>
                <div className="px-3 py-1.5">
                  <strong>RT:</strong> {modeloEditavel.responsavelTecnico} {modeloEditavel.crn ? `(${modeloEditavel.crn})` : ''} • <strong>Revisão:</strong> {modeloEditavel.dataRevisao}
                </div>
              </div>

              <div className="space-y-1.5 text-xs leading-relaxed">
                {String(modeloEditavel.conteudo || '').split(/\r?\n/).map((line, i) => {
                  const t = line.trim();
                  if (!t) return <div key={i} className="h-2" />;
                  if (/^\d+\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(t)) {
                    return <h4 key={i} className="text-xs font-extrabold text-amber-900 border-b border-amber-200 pb-0.5 pt-2">{t}</h4>;
                  }
                  return <p key={i} className={t.startsWith('- ') ? 'pl-3 text-slate-700' : 'text-slate-700'}>{t}</p>;
                })}
              </div>

              <div className="mt-6 border border-slate-300 rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-5 text-[10px] bg-slate-50">
                <div className="sm:col-span-2 p-2.5 border-b sm:border-b-0 sm:border-r border-slate-300 flex flex-col justify-between">
                  <span className="font-bold text-slate-500">Elaborado por (RT):</span>
                  <div className="mt-5 pt-1 border-t border-slate-400 text-center">
                    <strong className="text-slate-800">{modeloEditavel.responsavelTecnico}</strong>
                    {modeloEditavel.crn && <span className="text-slate-500"> ({modeloEditavel.crn})</span>}
                  </div>
                </div>
                <div className="sm:col-span-2 p-2.5 border-b sm:border-b-0 sm:border-r border-slate-300 flex flex-col justify-between">
                  <span className="font-bold text-slate-500">Aprovado por (Gestor):</span>
                  <div className="mt-5 pt-1 border-t border-slate-400 text-center">
                    <strong className="text-slate-800">Gestor / Representante Legal</strong>
                    <div className="text-[9px] text-slate-500">{modeloEditavel.unidade}</div>
                  </div>
                </div>
                <div className="p-2.5 bg-amber-50 flex flex-col items-center justify-center text-center">
                  <strong className="text-amber-900 text-xs">{modeloEditavel.codigo}</strong>
                  <span className="text-slate-500">Rev. {modeloEditavel.dataRevisao}</span>
                  <span className="font-bold text-slate-700 mt-0.5">Pág. 1 de 1</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-xs font-semibold text-slate-500">
            {copiadoFeedback && (
              <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 flex items-center gap-1 animate-fadeIn">
                <Check size={13} /> Conteúdo copiado com sucesso!
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                handleCopiarModelo(modeloEditavel.conteudo);
                toast.success('Texto copiado para a área de transferência!');
              }}
              className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-amber-200 cursor-pointer transition-colors"
            >
              <Copy size={13} /> Copiar Texto
            </button>
            <button
              type="button"
              onClick={() => {
                baixarModeloEditavelDoc(modeloEditavel);
                toast.success(`Arquivo Word (.doc) de ${modeloEditavel.codigo} baixado!`);
              }}
              className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-blue-200 cursor-pointer transition-colors"
            >
              <Download size={13} /> Baixar Word (.doc)
            </button>
            <button
              type="button"
              onClick={async () => {
                await baixarModeloEditavelPdf(modeloEditavel);
                toast.success(`PDF oficial de ${modeloEditavel.codigo} gerado e baixado!`);
              }}
              className="px-4 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Download size={13} /> Baixar PDF (.pdf)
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Data de Validade *</label>
                  <input 
                    type="date" 
                    required
                    value={novoASO.dataValidade}
                    onChange={(e) => setNovoASO({...novoASO, dataValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Anexar ASO (PDF, DOCX ou Foto — até 50MB)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                  disabled={enviandoAnexoModal}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const restId = activeRestaurant?.id || user?.restaurantId || null;
                    setEnviandoAnexoModal(true);
                    try {
                      const up = await uploadDocumentFile(file, restId, 'documentos');
                      setNovoASO((prev) => ({ ...prev, arquivoNome: up.fileName, arquivoUrl: up.signedUrl || '' }));
                      toast.success(`ASO "${up.fileName}" anexado com sucesso!`);
                    } catch (err) {
                      toast.error(err.message || 'Falha ao enviar arquivo do ASO.');
                    } finally {
                      setEnviandoAnexoModal(false);
                    }
                  }}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-100 file:text-emerald-800 cursor-pointer"
                />
                {enviandoAnexoModal && (
                  <p className="text-[11px] font-bold text-amber-700">Enviando anexo para a nuvem...</p>
                )}
                {novoASO.arquivoNome && !enviandoAnexoModal && (
                  <p className="text-[11px] font-bold text-emerald-700">✓ Anexado: {novoASO.arquivoNome}</p>
                )}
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
                  disabled={enviandoAnexoModal}
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  {enviandoAnexoModal ? 'Aguarde o envio...' : 'Salvar ASO & Atualizar Histórico'}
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
                      <th className="py-2 px-3">Arquivo Anexo</th>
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
                        <td className="py-2 px-3">
                          {d.arquivoUrl ? (
                            <button
                              type="button"
                              onClick={() => handleDownloadArquivo(d.arquivoNome, d.titulo, d.arquivoUrl)}
                              className="text-blue-700 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Download size={12} /> {d.arquivoNome || 'Baixar Anexo'}
                            </button>
                          ) : (
                            <span className="text-slate-400 italic">{d.arquivoNome || 'Não anexado'}</span>
                          )}
                        </td>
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

            {/* Espelho 4: Extintores de Incêndio & Manifestos MTR */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <strong className="text-slate-900 block">4. Extintores de Incêndio ({extintores.length})</strong>
                {extintores.length === 0 ? (
                  <p className="text-slate-500 italic">Nenhum extintor cadastrado.</p>
                ) : (
                  extintores.map((ext) => (
                    <div key={ext.id} className="bg-white p-2 rounded border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-800">{ext.codigo}</span> • Recarga: {ext.cargaValidade} • Hidrostático: {ext.hidrostaticoValidade}
                      </div>
                      {ext.arquivoUrl && (
                        <button
                          type="button"
                          onClick={() => handleDownloadArquivo(ext.arquivoNome, `Extintor_${ext.codigo}`, ext.arquivoUrl)}
                          className="text-blue-700 hover:underline font-semibold shrink-0 cursor-pointer"
                        >
                          Anexo
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <strong className="text-slate-900 block">5. Manifestos MTR / CDF ({manifestosMTR.length})</strong>
                {manifestosMTR.length === 0 ? (
                  <p className="text-slate-500 italic">Nenhum MTR cadastrado.</p>
                ) : (
                  manifestosMTR.map((mtr) => (
                    <div key={mtr.id} className="bg-white p-2 rounded border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-800">MTR {mtr.numeroMTR || mtr.id}</span> • {mtr.dataColeta || '-'} • {mtr.tipoResiduo || '-'}
                      </div>
                      {mtr.arquivoUrl && (
                        <button
                          type="button"
                          onClick={() => handleDownloadArquivo(mtr.arquivoNome, `MTR_${mtr.numeroMTR || mtr.id}`, mtr.arquivoUrl)}
                          className="text-blue-700 hover:underline font-semibold shrink-0 cursor-pointer"
                        >
                          Anexo
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Rodapé do Dossiê */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer size={14} /> Imprimir Visualização
              </button>
              <button
                type="button"
                disabled={gerandoPdfEspelho}
                onClick={async () => {
                  setGerandoPdfEspelho(true);
                  try {
                    const res = await gerarEspelhoAuditoriaPdf({
                      restaurantName: activeRestaurant?.name || 'Unidade Operacional',
                      restaurantCnpj: activeRestaurant?.cnpj || '',
                      documentos,
                      manipuladores,
                      extintores,
                      manifestosMTR,
                    });
                    toast.success(
                      `PDF do Espelho de Auditoria gerado (${res.totalPaginas} página(s), ${res.anexosEmbutidos} anexo(s) incorporado(s))!`
                    );
                  } catch (err) {
                    toast.error(`Erro ao gerar PDF do Espelho: ${err.message}`);
                  } finally {
                    setGerandoPdfEspelho(false);
                  }
                }}
                className="px-5 py-2 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Download size={14} />
                {gerandoPdfEspelho ? 'Gerando PDF com Anexos...' : 'Gerar e Baixar PDF Completo (com Anexos)'}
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
                <h3 className="text-base font-extrabold text-slate-900">
                  {extintorEditandoId ? 'Editar Extintor de Incêndio' : 'Cadastrar Novo Extintor'}
                </h3>
              </div>
              <button 
                type="button" 
                onClick={() => {
                  setMostrarModalExtintor(false);
                  setExtintorEditandoId(null);
                }}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarExtintor} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo do Extintor *</label>
                <select
                  required
                  value={novoExtintor.tipo}
                  onChange={(e) => setNovoExtintor({ ...novoExtintor, tipo: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white outline-none focus:border-rose-500"
                >
                  <option value="Pó Químico Seco (PQS ABC 4kg)">Pó Químico Seco (PQS ABC 4kg)</option>
                  <option value="Pó Químico Seco (PQS ABC 6kg)">Pó Químico Seco (PQS ABC 6kg)</option>
                  <option value="Pó Químico Seco (PQS BC 4kg)">Pó Químico Seco (PQS BC 4kg)</option>
                  <option value="Classe K (Gorduras e Óleos de Cozinha - 6L)">Classe K (Gorduras e Óleos de Cozinha - 6L)</option>
                  <option value="Gás Carbônico (CO2 4kg)">Gás Carbônico (CO2 4kg)</option>
                  <option value="Gás Carbônico (CO2 6kg)">Gás Carbônico (CO2 6kg)</option>
                  <option value="Água Pressurizada (AP 10L)">Água Pressurizada (AP 10L)</option>
                  <option value="Espuma Mecânica (9L)">Espuma Mecânica (9L)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Código / Tag *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: EXT-01"
                    value={novoExtintor.codigo}
                    onChange={(e) => setNovoExtintor({ ...novoExtintor, codigo: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Localização na Unidade *</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Cozinha Quente / Salão"
                    value={novoExtintor.local}
                    onChange={(e) => setNovoExtintor({ ...novoExtintor, local: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Data da Recarga / Emissão *</label>
                <input 
                  type="date" 
                  required
                  value={novoExtintor.dataEmissao}
                  onChange={(e) => {
                    const dt = e.target.value;
                    const somarAnos = (iso, anos) => {
                      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
                      const [y, m, d] = iso.split('-').map(Number);
                      return `${y + anos}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    };
                    setNovoExtintor((prev) => ({
                      ...prev,
                      dataEmissao: dt,
                      cargaValidade: dt ? somarAnos(dt, 1) : prev.cargaValidade,
                      hidrostaticoValidade: dt ? somarAnos(dt, 5) : prev.hidrostaticoValidade,
                    }));
                  }}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Validade da Recarga Anual (1 ano) *</label>
                  <input 
                    type="date" 
                    required
                    value={novoExtintor.cargaValidade}
                    onChange={(e) => setNovoExtintor({...novoExtintor, cargaValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Validade do Teste Hidrostático (5 anos) *</label>
                  <input 
                    type="date" 
                    required
                    value={novoExtintor.hidrostaticoValidade}
                    onChange={(e) => setNovoExtintor({...novoExtintor, hidrostaticoValidade: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Anexar Certificado / Nota do Extintor (PDF ou Foto — até 50MB)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
                  disabled={enviandoAnexoModal}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const restId = activeRestaurant?.id || user?.restaurantId || null;
                    setEnviandoAnexoModal(true);
                    try {
                      const up = await uploadDocumentFile(file, restId, 'documentos');
                      setNovoExtintor((prev) => ({ ...prev, arquivoNome: up.fileName, arquivoUrl: up.signedUrl || '' }));
                      toast.success(`Arquivo "${up.fileName}" do extintor anexado!`);
                    } catch (err) {
                      toast.error(err.message || 'Falha ao enviar arquivo do extintor.');
                    } finally {
                      setEnviandoAnexoModal(false);
                    }
                  }}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-rose-100 file:text-rose-800 cursor-pointer"
                />
                {enviandoAnexoModal && (
                  <p className="text-[11px] font-bold text-amber-700">Enviando anexo para a nuvem...</p>
                )}
                {novoExtintor.arquivoNome && !enviandoAnexoModal && (
                  <p className="text-[11px] font-bold text-emerald-700">✓ Anexado: {novoExtintor.arquivoNome}</p>
                )}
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
                  disabled={enviandoAnexoModal}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer"
                >
                  {enviandoAnexoModal ? 'Aguarde o envio...' : 'Salvar Extintor'}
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

            {/* Indicador de Etapas */}
            <div className="grid grid-cols-3 gap-2 text-[11px] shrink-0">
              {[
                { n: 1, label: '1. Identificação' },
                { n: 2, label: '2. Vigência & Anexo' },
                { n: 3, label: '3. Exigências & Revisão' },
              ].map((s) => (
                <div
                  key={s.n}
                  className={`p-2 rounded-xl text-center font-bold border ${
                    stepNovoDoc === s.n
                      ? 'brand-gradient text-white border-transparent'
                      : stepNovoDoc > s.n
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  {s.label}
                </div>
              ))}
            </div>

            <form onSubmit={handleSalvarNovoDocumento} className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              {stepNovoDoc === 1 && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Título do Documento *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ex: Alvará Sanitário, MBPF, Laudo Microbiológico..."
                      value={novoDocumento.titulo}
                      onChange={(e) => setNovoDocumento({...novoDocumento, titulo: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-800"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Órgão Emissor / Laboratório *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: IVISA-RIO / Laboratório Credenciado"
                        value={novoDocumento.orgao}
                        onChange={(e) => setNovoDocumento({...novoDocumento, orgao: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Categoria Regulamentar *</label>
                      <select 
                        value={novoDocumento.categoria}
                        onChange={(e) => setNovoDocumento({...novoDocumento, categoria: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                      >
                        <option value="legal">Alvarás, Bombeiros e MBPF (Legal)</option>
                        <option value="laudo">Laudos Microbiológicos e Potabilidade</option>
                        <option value="manutencao">Manutenção (Pragas, Caixa d&apos;Água, Coifa)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Periodicidade *</label>
                      <select 
                        value={novoDocumento.periodicidade}
                        onChange={(e) => setNovoDocumento({...novoDocumento, periodicidade: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                      >
                        <option value="Anual">Anual (Retém até 3 anos)</option>
                        <option value="Semestral">Semestral (Retém até 6 ciclos / 3 anos)</option>
                        <option value="Trimestral">Trimestral (Retém até 12 ciclos / 3 anos)</option>
                        <option value="Mensal">Mensal (Retém até 24 ciclos / 2 anos)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {stepNovoDoc === 2 && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Data de Emissão *</label>
                      <input 
                        type="date" 
                        required
                        value={novoDocumento.dataEmissao}
                        onChange={(e) => setNovoDocumento({...novoDocumento, dataEmissao: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Data de Validade (Vigência) *</label>
                      <input 
                        type="date" 
                        required
                        value={novoDocumento.dataValidade}
                        onChange={(e) => setNovoDocumento({...novoDocumento, dataValidade: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none font-bold text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-2.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Anexar Arquivo (PDF, DOC/DOCX, Planilha XLS/XLSX/CSV ou Imagem até 20MB)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,image/jpeg,image/png,image/webp"
                      onChange={handleSelecionarArquivoNovoDoc}
                      disabled={enviandoArquivoDoc}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-100 file:text-[#b86e00] hover:file:bg-amber-200 cursor-pointer"
                    />
                    {enviandoArquivoDoc && (
                      <p className="text-[11px] font-bold text-[#b86e00]">Enviando documento para armazenamento seguro...</p>
                    )}
                    {erroUploadDoc && (
                      <p className="text-[11px] font-bold text-rose-600">{erroUploadDoc}</p>
                    )}
                    {novoDocumento.arquivoNome && !enviandoArquivoDoc && (
                      <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-emerald-200 text-xs">
                        <span className="font-mono font-bold text-emerald-800 truncate">{novoDocumento.arquivoNome}</span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Anexado</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {stepNovoDoc === 3 && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">O que a Legislação Exige:</label>
                    <textarea 
                      rows={2}
                      placeholder="Descreva o requisito sanitário ou norma técnica..."
                      value={novoDocumento.explicacaoLei}
                      onChange={(e) => setNovoDocumento({...novoDocumento, explicacaoLei: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Parâmetros Cobrados na Inspeção:</label>
                    <textarea 
                      rows={2}
                      placeholder="Descreva os limites e critérios de conformidade cobrados pelo fiscal..."
                      value={novoDocumento.parametrosInspecao}
                      onChange={(e) => setNovoDocumento({...novoDocumento, parametrosInspecao: e.target.value})}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                    <div><strong>Título:</strong> {novoDocumento.titulo || '-'}</div>
                    <div><strong>Órgão:</strong> {novoDocumento.orgao || '-'} • <strong>Periodicidade:</strong> {novoDocumento.periodicidade}</div>
                    <div><strong>Validade:</strong> {novoDocumento.dataValidade || '-'} • <strong>Arquivo:</strong> {novoDocumento.arquivoNome || 'Sem anexo'}</div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (stepNovoDoc > 1) {
                      setStepNovoDoc((s) => s - 1);
                    } else {
                      setMostrarModalNovoDoc(false);
                      setStepNovoDoc(1);
                    }
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {stepNovoDoc > 1 ? 'Voltar' : 'Cancelar'}
                </button>

                {stepNovoDoc < 3 ? (
                  <button
                    type="button"
                    disabled={enviandoArquivoDoc}
                    onClick={() => {
                      if (stepNovoDoc === 1 && (!novoDocumento.titulo.trim() || !novoDocumento.orgao.trim())) {
                        setErroUploadDoc('Preencha Título e Órgão Emissor.');
                        return;
                      }
                      if (stepNovoDoc === 2 && !novoDocumento.dataValidade) {
                        setErroUploadDoc('Informe a Data de Validade.');
                        return;
                      }
                      setErroUploadDoc('');
                      setStepNovoDoc((s) => s + 1);
                    }}
                    className="px-5 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer disabled:opacity-60"
                  >
                    Próximo
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={enviandoArquivoDoc}
                    className="px-5 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer disabled:opacity-60"
                  >
                    Salvar Documento
                  </button>
                )}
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

              {/* Arquivo Digital Vigente + Substituição (Arquiva o atual no Histórico) */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">Arquivo Digital Vigente</label>
                  <button
                    type="button"
                    onClick={() => handleDownloadArquivo(docEditando.arquivoNome, docEditando.titulo, docEditando.arquivoUrl)}
                    className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs rounded-lg border border-blue-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Download size={12} /> Baixar Vigente ({docEditando.arquivoNome || 'Arquivo'})
                  </button>
                </div>

                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-dashed border-amber-300 space-y-1.5">
                  <label className="block text-[11px] font-bold text-[#b86e00]">
                    Substituir Documento Vigente (move o atual automaticamente para Anteriores)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,image/jpeg,image/png,image/webp"
                    disabled={enviandoAnexoModal}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const restId = activeRestaurant?.id || user?.restaurantId || null;
                      setEnviandoAnexoModal(true);
                      try {
                        const up = await uploadDocumentFile(file, restId, 'documentos');
                        setDocEditando((prev) => {
                          const anterior = prev.arquivoNome
                            ? [{
                                id: Date.now(),
                                ciclo: `Vigente anterior (${prev.dataEmissao || 'Sem data'})`,
                                dataEmissao: prev.dataEmissao || '-',
                                dataValidade: prev.dataValidade || '-',
                                arquivoNome: prev.arquivoNome,
                                arquivoUrl: prev.arquivoUrl || '',
                              }]
                            : [];
                          return {
                            ...prev,
                            arquivoNome: up.fileName,
                            arquivoUrl: up.signedUrl || '',
                            registrosPassados: [...anterior, ...(prev.registrosPassados || [])].slice(
                              0,
                              prev.limiteHistorico || 10
                            ),
                          };
                        });
                        toast.success(`Novo documento vigente "${up.fileName}" anexado!`);
                      } catch (err) {
                        toast.error(err.message || 'Falha ao enviar novo arquivo vigente.');
                      } finally {
                        setEnviandoAnexoModal(false);
                      }
                    }}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-100 file:text-[#b86e00] cursor-pointer"
                  />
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
                            onClick={() => handleDownloadArquivo(rec.arquivoNome, `${docEditando.titulo} - ${rec.ciclo || rec.ano}`, rec.arquivoUrl)}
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

                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                  O histórico de ciclos é preenchido automaticamente sempre que o documento vigente for substituído por uma nova versão.
                </p>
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
