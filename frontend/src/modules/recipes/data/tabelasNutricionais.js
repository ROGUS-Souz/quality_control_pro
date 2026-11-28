/**
 * TABELAS NUTRICIONAIS & DIRETRIZES REGULATÓRIAS
 * Bases integradas:
 * - TACO (Tabela Brasileira de Composição de Alimentos - UNICAMP 4ª Edição)
 * - TBCA (Tabela Brasileira de Composição de Alimentos - USP / Food Research Center)
 * - Tabela Brasileira de Medidas Caseiras (IBGE / ANVISA / Sonia Tucunduva)
 * - Alérgenos Alimentares (RDC 727/2022 ANVISA)
 * - Rotulagem Nutricional Frontal e Lupa (RDC 429/2020 e IN 75/2020)
 * - Rotulagem de Glúten (Lei Federal 10.674/2003)
 */

// 1. AS 18 CATEGORIAS OFICIAIS DE ALÉRGENOS (RDC 727/2022 ANVISA)
export const CATEGORIAS_ALERGENOS_RDC727 = [
  { id: 'trigo', nome: 'Trigo, centeio, cevada, aveia e derivados', grupo: 'Glúten', regex: /trigo|farinha|centeio|cevada|aveia|malte|pão|brioche|crouton|massa/i },
  { id: 'crustaceos', nome: 'Crustáceos (camarão, siri, caranguejo, lagosta)', grupo: 'Frutos do Mar', regex: /camar[aã]o|siri|caranguejo|lagosta|crust[aá]ceo/i },
  { id: 'ovos', nome: 'Ovos e derivados', grupo: 'Ovos', regex: /ovo|clara|gema|maionese|omelete/i },
  { id: 'peixes', nome: 'Peixes e derivados', grupo: 'Pescados', regex: /peixe|salm[aã]o|atum|til[aá]pia|bacalhau|anchova|sardinha/i },
  { id: 'amendoim', nome: 'Amendoim e derivados', grupo: 'Oleaginosas', regex: /amendoim|pasta de amendoim/i },
  { id: 'soja', nome: 'Soja e derivados', grupo: 'Leguminosas', regex: /soja|shoyu|tofu|lecitina de soja/i },
  { id: 'leite', nome: 'Leites de todas as espécies de mamíferos e derivados (Lactose)', grupo: 'Laticínios', regex: /leite|queijo|manteiga|creme de leite|requeij[aã]o|parmes[aã]o|gorgonzola|cheddar|mozzarella|mu[cç]arela|iogurte|nata/i },
  { id: 'amendoa', nome: 'Amêndoa (Prunus dulcis)', grupo: 'Oleaginosas', regex: /am[eê]ndoa/i },
  { id: 'avelas', nome: 'Avelãs (Corylus spp.)', grupo: 'Oleaginosas', regex: /avel[aã]/i },
  { id: 'castanha_caju', nome: 'Castanha-de-caju (Anacardium occidentale)', grupo: 'Oleaginosas', regex: /castanha-de-caju|castanha de caju/i },
  { id: 'castanha_brasil', nome: 'Castanha-do-brasil / do-pará (Bertholletia excelsa)', grupo: 'Oleaginosas', regex: /castanha-do-brasil|castanha do brasil|castanha-do-par[aá]|castanha do par[aá]/i },
  { id: 'macadamias', nome: 'Macadâmias (Macadamia spp.)', grupo: 'Oleaginosas', regex: /macad[aâ]mia/i },
  { id: 'nozes', nome: 'Nozes (Juglans spp.)', grupo: 'Oleaginosas', regex: /noz|nozes/i },
  { id: 'pecas', nome: 'Pecãs (Carya spp.)', grupo: 'Oleaginosas', regex: /pec[aã]/i },
  { id: 'pistaches', nome: 'Pistaches (Pistacia spp.)', grupo: 'Oleaginosas', regex: /pistache/i },
  { id: 'pinoli', nome: 'Pinoli (Pinus spp.)', grupo: 'Oleaginosas', regex: /pinoli|pinhole/i },
  { id: 'castanhas', nome: 'Castanhas (Castanea spp.)', grupo: 'Oleaginosas', regex: /castanha portuguesa|castanhas/i },
  { id: 'latex', nome: 'Látex natural (emulsões e contato)', grupo: 'Materiais', regex: /l[aá]tex/i }
];

// 2. TABELA BRASILEIRA DE MEDIDAS CASEIRAS PADRÃO (IBGE / ANVISA)
export const MEDIDAS_CASEIRAS_PADRAO = [
  { id: 'prato_fundo', nome: '1 prato fundo', pesoMedioG: 300, descricao: 'Pratos de massa, risotos ou sopas' },
  { id: 'prato_raso', nome: '1 prato individual raso', pesoMedioG: 380, descricao: 'Prato principal com guarnições' },
  { id: 'sanduiche', nome: '1 sanduíche / hambúrguer montado', pesoMedioG: 320, descricao: 'Sanduíche artesanal' },
  { id: 'bowl_grande', nome: '1 bowl grande', pesoMedioG: 350, descricao: 'Saladas completas e pokes' },
  { id: 'xicara_cha', nome: '1 xícara de chá', pesoMedioG: 150, descricao: '150g sólidos ou 240ml líquidos' },
  { id: 'copo_americano', nome: '1 copo americano', pesoMedioG: 165, descricao: '165g sólidos ou 200ml líquidos' },
  { id: 'colher_sopa', nome: '1 colher de sopa cheia', pesoMedioG: 25, descricao: '25g de cremes ou 15ml líquidos' },
  { id: 'colher_sobremesa', nome: '1 colher de sobremesa', pesoMedioG: 10, descricao: '10g de pastas ou açúcares' },
  { id: 'colher_cha', nome: '1 colher de chá', pesoMedioG: 5, descricao: '5g de especiarias / sal' },
  { id: 'concha_media', nome: '1 concha média', pesoMedioG: 130, descricao: '130g de feijão, molhos ou caldos' },
  { id: 'escumadeira', nome: '1 escumadeira cheia', pesoMedioG: 120, descricao: '120g de arroz ou legumes cozidos' },
  { id: 'file_medio', nome: '1 filé / bife médio', pesoMedioG: 150, descricao: '150g de carne bovina, peixe ou frango' },
  { id: 'fatia_media', nome: '1 fatia média', pesoMedioG: 30, descricao: '30g de queijos ou frios' },
  { id: 'unidade_media', nome: '1 unidade média', pesoMedioG: 100, descricao: 'Frutas ou ovos (2 unidades)' }
];

// 3. BASE DE DADOS INTEGRADA DE INSUMOS (TACO / TBCA / ESTOQUE)
// Valores nutricionais referem-se rigorosamente a 100 gramas de alimento
export const BANCO_INSUMOS_REFERENCIA = [
  // --- CARNES & AVES ---
  {
    id: 'ins_file_mignon',
    nome: 'Filé Mignon Bovino Limpo',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-018',
    categoria: 'Carnes',
    unidade: 'KG',
    custoUnitario: 58.90,
    fatorCorrecaoPadrao: 1.20, // perda em limpeza e aparas
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 220,
      carboidratos: 0.0,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 32.8,
      gordurasTotais: 8.8,
      gordurasSaturadas: 3.8,
      gordurasTrans: 0.2,
      fibras: 0.0,
      sodio: 54
    }
  },
  {
    id: 'ins_blend_carne_moida',
    nome: 'Blend Especial Moído (Fraldinha/Peito)',
    fonte: 'TBCA / Estoque',
    codigoFonte: 'TBCA-C024',
    categoria: 'Carnes',
    unidade: 'KG',
    custoUnitario: 34.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 254,
      carboidratos: 0.0,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 26.2,
      gordurasTotais: 16.5,
      gordurasSaturadas: 6.8,
      gordurasTrans: 0.4,
      fibras: 0.0,
      sodio: 68
    }
  },
  {
    id: 'ins_peito_frango',
    nome: 'Peito de Frango sem Pele e sem Osso',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-032',
    categoria: 'Aves',
    unidade: 'KG',
    custoUnitario: 21.00,
    fatorCorrecaoPadrao: 1.15,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 165,
      carboidratos: 0.0,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 31.0,
      gordurasTotais: 3.6,
      gordurasSaturadas: 1.0,
      gordurasTrans: 0.0,
      fibras: 0.0,
      sodio: 65
    }
  },
  {
    id: 'ins_salmao_fresco',
    nome: 'Salmão Fresco Eviscerado',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-045',
    categoria: 'Pescados',
    unidade: 'KG',
    custoUnitario: 68.00,
    fatorCorrecaoPadrao: 1.25,
    alergenos: ['peixes'],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 211,
      carboidratos: 0.0,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 21.6,
      gordurasTotais: 13.4,
      gordurasSaturadas: 3.1,
      gordurasTrans: 0.0,
      fibras: 0.0,
      sodio: 59
    }
  },
  {
    id: 'ins_camarao_medio',
    nome: 'Camarão Médio Limpo',
    fonte: 'TACO',
    codigoFonte: 'TACO-048',
    categoria: 'Pescados',
    unidade: 'KG',
    custoUnitario: 52.00,
    fatorCorrecaoPadrao: 1.30,
    alergenos: ['crustaceos'],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 99,
      carboidratos: 0.2,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 20.9,
      gordurasTotais: 1.3,
      gordurasSaturadas: 0.3,
      gordurasTrans: 0.0,
      fibras: 0.0,
      sodio: 148
    }
  },
  // --- OVOS & LATICÍNIOS ---
  {
    id: 'ins_ovo_galinha',
    nome: 'Ovo de Galinha Pasteurizado / In Natura',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-051',
    categoria: 'Ovos',
    unidade: 'KG',
    custoUnitario: 14.00,
    fatorCorrecaoPadrao: 1.12, // casca
    alergenos: ['ovos'],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 143,
      carboidratos: 0.8,
      acucaresTotais: 0.8,
      acucaresAdicionados: 0.0,
      proteinas: 13.0,
      gordurasTotais: 8.9,
      gordurasSaturadas: 2.6,
      gordurasTrans: 0.0,
      fibras: 0.0,
      sodio: 168
    }
  },
  {
    id: 'ins_queijo_mucarela',
    nome: 'Queijo Muçarela Barra',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-060',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 34.50,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: {
      kcal: 280,
      carboidratos: 2.2,
      acucaresTotais: 1.5,
      acucaresAdicionados: 0.0,
      proteinas: 22.1,
      gordurasTotais: 20.5,
      gordurasSaturadas: 13.0,
      gordurasTrans: 0.6,
      fibras: 0.0,
      sodio: 580
    }
  },
  {
    id: 'ins_queijo_gorgonzola',
    nome: 'Queijo Gorgonzola D.O.P.',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-L012',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 65.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: {
      kcal: 353,
      carboidratos: 2.3,
      acucaresTotais: 0.5,
      acucaresAdicionados: 0.0,
      proteinas: 21.4,
      gordurasTotais: 28.7,
      gordurasSaturadas: 18.7,
      gordurasTrans: 0.8,
      fibras: 0.0,
      sodio: 1140
    }
  },
  {
    id: 'ins_queijo_cheddar',
    nome: 'Queijo Cheddar Fatiado Legítimo',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-L018',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 48.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: {
      kcal: 403,
      carboidratos: 1.3,
      acucaresTotais: 0.5,
      acucaresAdicionados: 0.0,
      proteinas: 24.9,
      gordurasTotais: 33.1,
      gordurasSaturadas: 21.1,
      gordurasTrans: 0.9,
      fibras: 0.0,
      sodio: 653
    }
  },
  {
    id: 'ins_parmesao_ralado',
    nome: 'Queijo Parmesão Ralado Grosso',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-064',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 85.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: {
      kcal: 453,
      carboidratos: 1.7,
      acucaresTotais: 0.5,
      acucaresAdicionados: 0.0,
      proteinas: 35.6,
      gordurasTotais: 33.5,
      gordurasSaturadas: 21.8,
      gordurasTrans: 0.9,
      fibras: 0.0,
      sodio: 1850
    }
  },
  {
    id: 'ins_creme_leite_fresco',
    nome: 'Creme de Leite Fresco Pasteurizado (35% gordura)',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-070',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 24.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: {
      kcal: 345,
      carboidratos: 2.8,
      acucaresTotais: 2.8,
      acucaresAdicionados: 0.0,
      proteinas: 2.2,
      gordurasTotais: 35.0,
      gordurasSaturadas: 23.0,
      gordurasTrans: 0.7,
      fibras: 0.0,
      sodio: 40
    }
  },
  {
    id: 'ins_manteiga_extra',
    nome: 'Manteiga Extra sem Sal',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-072',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 45.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: {
      kcal: 726,
      carboidratos: 0.1,
      acucaresTotais: 0.1,
      acucaresAdicionados: 0.0,
      proteinas: 0.4,
      gordurasTotais: 82.4,
      gordurasSaturadas: 51.4,
      gordurasTrans: 2.0,
      fibras: 0.0,
      sodio: 11
    }
  },
  // --- PANIFICAÇÃO & CEREAIS ---
  {
    id: 'ins_pao_brioche',
    nome: 'Pão de Brioche Artesanal com Manteiga',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-P005',
    categoria: 'Cereais & Farináceos',
    unidade: 'UN',
    custoUnitario: 2.20,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['trigo', 'leite', 'ovos'],
    contemGluten: true,
    contemLactose: true,
    nutrientes100g: {
      kcal: 310,
      carboidratos: 52.0,
      acucaresTotais: 8.5,
      acucaresAdicionados: 5.0,
      proteinas: 8.2,
      gordurasTotais: 7.8,
      gordurasSaturadas: 4.2,
      gordurasTrans: 0.1,
      fibras: 2.4,
      sodio: 430
    }
  },
  {
    id: 'ins_farinha_trigo',
    nome: 'Farinha de Trigo Enriquecida com Ferro e Ácido Fólico',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-110',
    categoria: 'Cereais & Farináceos',
    unidade: 'KG',
    custoUnitario: 5.50,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['trigo'],
    contemGluten: true,
    contemLactose: false,
    nutrientes100g: {
      kcal: 360,
      carboidratos: 75.1,
      acucaresTotais: 0.3,
      acucaresAdicionados: 0.0,
      proteinas: 9.8,
      gordurasTotais: 1.4,
      gordurasSaturadas: 0.3,
      gordurasTrans: 0.0,
      fibras: 2.3,
      sodio: 1
    }
  },
  {
    id: 'ins_arroz_arboreo',
    nome: 'Arroz Arbóreo para Risoto',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-C002',
    categoria: 'Cereais & Farináceos',
    unidade: 'KG',
    custoUnitario: 18.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 358,
      carboidratos: 79.2,
      acucaresTotais: 0.2,
      acucaresAdicionados: 0.0,
      proteinas: 6.8,
      gordurasTotais: 0.8,
      gordurasSaturadas: 0.2,
      gordurasTrans: 0.0,
      fibras: 1.6,
      sodio: 3
    }
  },
  {
    id: 'ins_croutons_assados',
    nome: 'Croutons Assados com Alecrim e Alho',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-P014',
    categoria: 'Cereais & Farináceos',
    unidade: 'KG',
    custoUnitario: 18.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['trigo'],
    contemGluten: true,
    contemLactose: false,
    nutrientes100g: {
      kcal: 407,
      carboidratos: 68.0,
      acucaresTotais: 3.5,
      acucaresAdicionados: 1.0,
      proteinas: 11.2,
      gordurasTotais: 9.8,
      gordurasSaturadas: 2.0,
      gordurasTrans: 0.0,
      fibras: 3.8,
      sodio: 680
    }
  },
  // --- HORTIFRÚTI & VEGETAIS ---
  {
    id: 'ins_alface_americana',
    nome: 'Alface Americana Higienizada',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-201',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 7.50,
    fatorCorrecaoPadrao: 1.33, // descarte talo e folhas externas
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 14,
      carboidratos: 1.7,
      acucaresTotais: 1.0,
      acucaresAdicionados: 0.0,
      proteinas: 1.3,
      gordurasTotais: 0.2,
      gordurasSaturadas: 0.0,
      gordurasTrans: 0.0,
      fibras: 1.8,
      sodio: 9
    }
  },
  {
    id: 'ins_tomate_italiano',
    nome: 'Tomate Italiano Maduro',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-215',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 6.80,
    fatorCorrecaoPadrao: 1.18, // descarte sementes e pedúnculo
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 15,
      carboidratos: 3.1,
      acucaresTotais: 2.6,
      acucaresAdicionados: 0.0,
      proteinas: 1.1,
      gordurasTotais: 0.2,
      gordurasSaturadas: 0.0,
      gordurasTrans: 0.0,
      fibras: 1.2,
      sodio: 3
    }
  },
  {
    id: 'ins_cebola_amarela',
    nome: 'Cebola Amarela Nacional',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-219',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 4.50,
    fatorCorrecaoPadrao: 1.15, // descarte casca
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 39,
      carboidratos: 8.9,
      acucaresTotais: 4.2,
      acucaresAdicionados: 0.0,
      proteinas: 1.7,
      gordurasTotais: 0.1,
      gordurasSaturadas: 0.0,
      gordurasTrans: 0.0,
      fibras: 2.2,
      sodio: 4
    }
  },
  {
    id: 'ins_cogumelo_paris',
    nome: 'Cogumelo Champignon / Paris Fresco',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-V040',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 32.00,
    fatorCorrecaoPadrao: 1.10,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 22,
      carboidratos: 3.3,
      acucaresTotais: 1.9,
      acucaresAdicionados: 0.0,
      proteinas: 3.1,
      gordurasTotais: 0.3,
      gordurasSaturadas: 0.0,
      gordurasTrans: 0.0,
      fibras: 1.0,
      sodio: 5
    }
  },
  // --- GORDURAS, ÓLEOS & CONDIMENTOS ---
  {
    id: 'ins_azeite_oliva',
    nome: 'Azeite de Oliva Extra Virgem',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-301',
    categoria: 'Gorduras & Óleos',
    unidade: 'L',
    custoUnitario: 60.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 884,
      carboidratos: 0.0,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 0.0,
      gordurasTotais: 100.0,
      gordurasSaturadas: 14.2,
      gordurasTrans: 0.0,
      fibras: 0.0,
      sodio: 0
    }
  },
  {
    id: 'ins_oleo_algodao',
    nome: 'Óleo Vegetal para Fritura',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-305',
    categoria: 'Gorduras & Óleos',
    unidade: 'L',
    custoUnitario: 12.40,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 884,
      carboidratos: 0.0,
      acucaresTotais: 0.0,
      acucaresAdicionados: 0.0,
      proteinas: 0.0,
      gordurasTotais: 100.0,
      gordurasSaturadas: 25.9,
      gordurasTrans: 0.5,
      fibras: 0.0,
      sodio: 0
    }
  },
  {
    id: 'ins_molho_caesar',
    nome: 'Molho Caesar Autêntico da Casa (Maionese/Anchova)',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-M008',
    categoria: 'Molhos & Bases',
    unidade: 'KG',
    custoUnitario: 28.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['ovos', 'peixes'],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 440,
      carboidratos: 4.2,
      acucaresTotais: 2.1,
      acucaresAdicionados: 0.5,
      proteinas: 3.5,
      gordurasTotais: 46.0,
      gordurasSaturadas: 7.2,
      gordurasTrans: 0.2,
      fibras: 0.2,
      sodio: 920
    }
  },
  {
    id: 'ins_molho_especial_burger',
    nome: 'Molho Especial Burger da Casa',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-M015',
    categoria: 'Molhos & Bases',
    unidade: 'KG',
    custoUnitario: 22.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['ovos', 'soja'],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 380,
      carboidratos: 8.5,
      acucaresTotais: 6.0,
      acucaresAdicionados: 4.5,
      proteinas: 1.8,
      gordurasTotais: 38.0,
      gordurasSaturadas: 5.8,
      gordurasTrans: 0.1,
      fibras: 0.4,
      sodio: 780
    }
  },
  {
    id: 'ins_picles_pepino',
    nome: 'Picles Artesanal de Pepino Crocante',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-V012',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 15.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: {
      kcal: 18,
      carboidratos: 3.8,
      acucaresTotais: 2.2,
      acucaresAdicionados: 1.5,
      proteinas: 0.6,
      gordurasTotais: 0.1,
      gordurasSaturadas: 0.0,
      gordurasTrans: 0.0,
      fibras: 1.2,
      sodio: 720
    }
  },
  // --- CARNES BOVINAS & SUÍNAS EXPANDIDAS (TACO / TBCA) ---
  {
    id: 'ins_alcatra_bovina',
    nome: 'Alcatra Bovina sem Gordura Grelhada',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-003',
    categoria: 'Carnes',
    unidade: 'KG',
    custoUnitario: 44.90,
    fatorCorrecaoPadrao: 1.15,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 241, carboidratos: 0.0, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 31.9, gordurasTotais: 11.6, gordurasSaturadas: 4.8, gordurasTrans: 0.3, fibras: 0.0, sodio: 58 }
  },
  {
    id: 'ins_patinho_bovino',
    nome: 'Patinho Bovino Moído / Peça Limpa',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-011',
    categoria: 'Carnes',
    unidade: 'KG',
    custoUnitario: 38.00,
    fatorCorrecaoPadrao: 1.10,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 219, carboidratos: 0.0, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 35.9, gordurasTotais: 7.3, gordurasSaturadas: 3.0, gordurasTrans: 0.2, fibras: 0.0, sodio: 62 }
  },
  {
    id: 'ins_lombo_suino',
    nome: 'Lombo Suíno sem Osso Assado',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-078',
    categoria: 'Carnes',
    unidade: 'KG',
    custoUnitario: 26.50,
    fatorCorrecaoPadrao: 1.12,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 210, carboidratos: 0.0, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 35.7, gordurasTotais: 6.4, gordurasSaturadas: 2.3, gordurasTrans: 0.0, fibras: 0.0, sodio: 52 }
  },
  {
    id: 'ins_bacon_defumado',
    nome: 'Bacon Defumado Fatiado / Cubos',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-082',
    categoria: 'Carnes',
    unidade: 'KG',
    custoUnitario: 36.00,
    fatorCorrecaoPadrao: 1.05,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 541, carboidratos: 1.2, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 37.1, gordurasTotais: 41.8, gordurasSaturadas: 14.5, gordurasTrans: 0.0, fibras: 0.0, sodio: 1420 }
  },
  {
    id: 'ins_tilapia_fresca',
    nome: 'Filé de Tilápia Fresca Grelhada',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-102',
    categoria: 'Pescados',
    unidade: 'KG',
    custoUnitario: 39.00,
    fatorCorrecaoPadrao: 1.15,
    alergenos: ['peixes'],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 128, carboidratos: 0.0, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 26.1, gordurasTotais: 2.7, gordurasSaturadas: 0.9, gordurasTrans: 0.0, fibras: 0.0, sodio: 56 }
  },
  // --- LATICÍNIOS & OVOS EXPANDIDOS (TACO / TBCA) ---
  {
    id: 'ins_leite_integral',
    nome: 'Leite de Vaca Integral Pasteurizado',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-120',
    categoria: 'Laticínios',
    unidade: 'L',
    custoUnitario: 5.50,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: { kcal: 61, carboidratos: 4.8, acucaresTotais: 4.8, acucaresAdicionados: 0.0, proteinas: 3.2, gordurasTotais: 3.3, gordurasSaturadas: 2.1, gordurasTrans: 0.1, fibras: 0.0, sodio: 54 }
  },
  {
    id: 'ins_manteiga_sem_sal',
    nome: 'Manteiga Extra de Primeira sem Sal',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-135',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 48.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: { kcal: 726, carboidratos: 0.1, acucaresTotais: 0.1, acucaresAdicionados: 0.0, proteinas: 0.4, gordurasTotais: 82.4, gordurasSaturadas: 51.4, gordurasTrans: 2.8, fibras: 0.0, sodio: 11 }
  },
  {
    id: 'ins_creme_de_leite',
    nome: 'Creme de Leite Fresco / UHT 35%',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-140',
    categoria: 'Laticínios',
    unidade: 'L',
    custoUnitario: 24.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: { kcal: 345, carboidratos: 2.8, acucaresTotais: 2.8, acucaresAdicionados: 0.0, proteinas: 2.1, gordurasTotais: 35.0, gordurasSaturadas: 22.0, gordurasTrans: 1.2, fibras: 0.0, sodio: 42 }
  },
  {
    id: 'ins_requeijao_cremoso',
    nome: 'Requeijão Cremoso Tradicional',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-144',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 32.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: true,
    nutrientes100g: { kcal: 257, carboidratos: 2.4, acucaresTotais: 2.4, acucaresAdicionados: 0.0, proteinas: 9.6, gordurasTotais: 23.4, gordurasSaturadas: 14.8, gordurasTrans: 0.8, fibras: 0.0, sodio: 520 }
  },
  {
    id: 'ins_queijo_parmesao',
    nome: 'Queijo Parmesão Ralado / Cunha Maturado',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-150',
    categoria: 'Laticínios',
    unidade: 'KG',
    custoUnitario: 89.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['leite'],
    contemGluten: false,
    contemLactose: false, // lactose residual nula pela maturação
    nutrientes100g: { kcal: 431, carboidratos: 4.1, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 38.5, gordurasTotais: 28.6, gordurasSaturadas: 18.2, gordurasTrans: 0.8, fibras: 0.0, sodio: 1530 }
  },
  // --- CEREAIS, LEGUMINOSAS & FARINHAS (TACO / TBCA) ---
  {
    id: 'ins_arroz_branco',
    nome: 'Arroz Branco Polido Tipo 1 Cozido',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-160',
    categoria: 'Cereais & Grãos',
    unidade: 'KG',
    custoUnitario: 6.80,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 128, carboidratos: 28.1, acucaresTotais: 0.1, acucaresAdicionados: 0.0, proteinas: 2.5, gordurasTotais: 0.2, gordurasSaturadas: 0.1, gordurasTrans: 0.0, fibras: 1.6, sodio: 1 }
  },
  {
    id: 'ins_arroz_integral',
    nome: 'Arroz Integral Grão Longo Cozido',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-165',
    categoria: 'Cereais & Grãos',
    unidade: 'KG',
    custoUnitario: 8.50,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 124, carboidratos: 25.8, acucaresTotais: 0.2, acucaresAdicionados: 0.0, proteinas: 2.6, gordurasTotais: 1.0, gordurasSaturadas: 0.3, gordurasTrans: 0.0, fibras: 2.7, sodio: 2 }
  },
  {
    id: 'ins_feijao_preto',
    nome: 'Feijão Preto Cozido com Caldo',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-180',
    categoria: 'Leguminosas',
    unidade: 'KG',
    custoUnitario: 7.90,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 77, carboidratos: 14.0, acucaresTotais: 0.3, acucaresAdicionados: 0.0, proteinas: 4.5, gordurasTotais: 0.5, gordurasSaturadas: 0.1, gordurasTrans: 0.0, fibras: 8.4, sodio: 2 }
  },
  {
    id: 'ins_feijao_carioca',
    nome: 'Feijão Carioca Cozido com Caldo',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-182',
    categoria: 'Leguminosas',
    unidade: 'KG',
    custoUnitario: 7.50,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 76, carboidratos: 13.6, acucaresTotais: 0.2, acucaresAdicionados: 0.0, proteinas: 4.8, gordurasTotais: 0.5, gordurasSaturadas: 0.1, gordurasTrans: 0.0, fibras: 8.5, sodio: 2 }
  },
  {
    id: 'ins_farinha_trigo_especial',
    nome: 'Farinha de Trigo Especial Enriquecida',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-190',
    categoria: 'Farinhas & Massas',
    unidade: 'KG',
    custoUnitario: 5.20,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['trigo'],
    contemGluten: true,
    contemLactose: false,
    nutrientes100g: { kcal: 360, carboidratos: 75.1, acucaresTotais: 0.3, acucaresAdicionados: 0.0, proteinas: 9.8, gordurasTotais: 1.4, gordurasSaturadas: 0.3, gordurasTrans: 0.0, fibras: 2.3, sodio: 1 }
  },
  {
    id: 'ins_aveia_flocos',
    nome: 'Aveia em Flocos Finos Integral',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-195',
    categoria: 'Cereais & Grãos',
    unidade: 'KG',
    custoUnitario: 9.90,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['trigo'],
    contemGluten: true,
    contemLactose: false,
    nutrientes100g: { kcal: 394, carboidratos: 66.6, acucaresTotais: 1.0, acucaresAdicionados: 0.0, proteinas: 13.9, gordurasTotais: 8.5, gordurasSaturadas: 1.6, gordurasTrans: 0.0, fibras: 9.1, sodio: 5 }
  },
  {
    id: 'ins_macarrao_semola',
    nome: 'Macarrão de Sêmola Espaguete Cozido',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-202',
    categoria: 'Farinhas & Massas',
    unidade: 'KG',
    custoUnitario: 8.90,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['trigo'],
    contemGluten: true,
    contemLactose: false,
    nutrientes100g: { kcal: 158, carboidratos: 30.9, acucaresTotais: 0.6, acucaresAdicionados: 0.0, proteinas: 5.8, gordurasTotais: 0.9, gordurasSaturadas: 0.2, gordurasTrans: 0.0, fibras: 1.8, sodio: 3 }
  },
  // --- VEGETAIS & HORTALIÇAS EXPANDIDAS (TACO / TBCA) ---
  {
    id: 'ins_batata_inglesa',
    nome: 'Batata Inglesa Cozida sem Casca',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-225',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 5.40,
    fatorCorrecaoPadrao: 1.18, // perda ao descascar
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 52, carboidratos: 11.9, acucaresTotais: 0.8, acucaresAdicionados: 0.0, proteinas: 1.2, gordurasTotais: 0.0, gordurasSaturadas: 0.0, gordurasTrans: 0.0, fibras: 1.3, sodio: 3 }
  },
  {
    id: 'ins_cenoura_crua',
    nome: 'Cenoura Crua Descascada / Ralada',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-230',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 4.80,
    fatorCorrecaoPadrao: 1.15,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 34, carboidratos: 7.7, acucaresTotais: 4.7, acucaresAdicionados: 0.0, proteinas: 1.3, gordurasTotais: 0.2, gordurasSaturadas: 0.0, gordurasTrans: 0.0, fibras: 3.2, sodio: 3 }
  },
  {
    id: 'ins_alho_fresco',
    nome: 'Alho Fresco Descascado / Pasta',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-235',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 28.00,
    fatorCorrecaoPadrao: 1.12,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 113, carboidratos: 23.9, acucaresTotais: 1.0, acucaresAdicionados: 0.0, proteinas: 7.0, gordurasTotais: 0.2, gordurasSaturadas: 0.0, gordurasTrans: 0.0, fibras: 4.3, sodio: 8 }
  },
  {
    id: 'ins_brocolis_cozido',
    nome: 'Brócolis Ninja Cozido no Vapor',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-250',
    categoria: 'Hortifrúti',
    unidade: 'KG',
    custoUnitario: 12.00,
    fatorCorrecaoPadrao: 1.35, // talos grossos
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 25, carboidratos: 4.4, acucaresTotais: 1.4, acucaresAdicionados: 0.0, proteinas: 2.1, gordurasTotais: 0.5, gordurasSaturadas: 0.1, gordurasTrans: 0.0, fibras: 3.4, sodio: 12 }
  },
  // --- CONDIMENTOS, TEMPEROS & AÇÚCARES (TACO / TBCA) ---
  {
    id: 'ins_acucar_cristal',
    nome: 'Açúcar Cristal Branco',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-310',
    categoria: 'Condimentos & Açúcares',
    unidade: 'KG',
    custoUnitario: 4.60,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 387, carboidratos: 99.6, acucaresTotais: 99.6, acucaresAdicionados: 99.6, proteinas: 0.0, gordurasTotais: 0.0, gordurasSaturadas: 0.0, gordurasTrans: 0.0, fibras: 0.0, sodio: 1 }
  },
  {
    id: 'ins_sal_refinado',
    nome: 'Sal Refinado Iodado',
    fonte: 'TACO / Estoque',
    codigoFonte: 'TACO-315',
    categoria: 'Condimentos & Açúcares',
    unidade: 'KG',
    custoUnitario: 2.50,
    fatorCorrecaoPadrao: 1.00,
    alergenos: [],
    contemGluten: false,
    contemLactose: false,
    nutrientes100g: { kcal: 0, carboidratos: 0.0, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 0.0, gordurasTotais: 0.0, gordurasSaturadas: 0.0, gordurasTrans: 0.0, fibras: 0.0, sodio: 38758 }
  },
  {
    id: 'ins_molho_soja_shoyu',
    nome: 'Molho de Soja Shoyu Tradicional',
    fonte: 'TBCA',
    codigoFonte: 'TBCA-S010',
    categoria: 'Molhos & Bases',
    unidade: 'L',
    custoUnitario: 14.00,
    fatorCorrecaoPadrao: 1.00,
    alergenos: ['soja', 'trigo'],
    contemGluten: true,
    contemLactose: false,
    nutrientes100g: { kcal: 53, carboidratos: 4.9, acucaresTotais: 0.4, acucaresAdicionados: 0.0, proteinas: 8.1, gordurasTotais: 0.1, gordurasSaturadas: 0.0, gordurasTrans: 0.0, fibras: 0.8, sodio: 5493 }
  }
];

// 4. FUNÇÃO DE DETECÇÃO AUTOMÁTICA DE ALÉRGENOS (RDC 727/2022)
export function detectarAlergenicosPorIngredientes(ingredientes = []) {
  const detectados = new Set();
  let contemGluten = false;
  let contemLactose = false;

  ingredientes.forEach(ing => {
    const nome = (ing.nome || '').toLowerCase();
    
    // Varre as 18 classes de alérgenos
    CATEGORIAS_ALERGENOS_RDC727.forEach(cat => {
      if (cat.regex.test(nome)) {
        detectados.add(cat.nome);
        if (cat.id === 'trigo') contemGluten = true;
        if (cat.id === 'leite') contemLactose = true;
      }
    });

    // Se o ingrediente veio do banco de insumos e tem tags explícitas
    if (ing.alergenos && Array.isArray(ing.alergenos)) {
      ing.alergenos.forEach(alId => {
        const cat = CATEGORIAS_ALERGENOS_RDC727.find(c => c.id === alId);
        if (cat) detectados.add(cat.nome);
        if (alId === 'trigo') contemGluten = true;
        if (alId === 'leite') contemLactose = true;
      });
    }

    if (ing.contemGluten) contemGluten = true;
    if (ing.contemLactose) contemLactose = true;
  });

  return {
    listaAlergenios: Array.from(detectados),
    contemGluten,
    contemLactose
  };
}

// 5. CÁLCULO CIENTÍFICO DA TABELA NUTRICIONAL (RDC 429/2020 & IN 75/2020)
// Dieta padrão de referência ANVISA: 2000 kcal / 8400 kJ
const VD_REFERENCIA_ANVISA = {
  valorEnergeticoKcal: 2000,
  carboidratos: 300,
  acucaresAdicionados: 50,
  proteinas: 50,
  gordurasTotais: 65,
  gordurasSaturadas: 20,
  fibras: 25,
  sodio: 2000
};

export function calcularTabelaNutricionalReceita(ingredientes = [], pesoPorcaoGramas = 350) {
  // Soma os nutrientes de cada ingrediente considerando seu peso líquido (em gramas)
  let pesoLiquidoTotalGramas = 0;

  const totaisReceita = {
    kcal: 0,
    carboidratos: 0,
    acucaresTotais: 0,
    acucaresAdicionados: 0,
    proteinas: 0,
    gordurasTotais: 0,
    gordurasSaturadas: 0,
    gordurasTrans: 0,
    fibras: 0,
    sodio: 0
  };

  ingredientes.forEach(ing => {
    // Se unidade for KG, converte para gramas. Se for UN, considera peso unitário aproximado ou campo pesoLiquido
    const pesoLiquidoG = (parseFloat(ing.pesoLiquido) || 0) * (ing.unidade === 'KG' ? 1000 : 100);
    if (pesoLiquidoG <= 0) return;

    pesoLiquidoTotalGramas += pesoLiquidoG;

    // Busca dados nutricionais por 100g
    let nut100 = ing.nutrientes100g;
    if (!nut100) {
      const match = BANCO_INSUMOS_REFERENCIA.find(b => b.nome.toLowerCase() === (ing.nome || '').toLowerCase());
      nut100 = match ? match.nutrientes100g : {
        kcal: 180,
        carboidratos: 10,
        acucaresTotais: 1,
        acucaresAdicionados: 0,
        proteinas: 12,
        gordurasTotais: 8,
        gordurasSaturadas: 3,
        gordurasTrans: 0,
        fibras: 1.5,
        sodio: 250
      };
    }

    const fator = pesoLiquidoG / 100;
    totaisReceita.kcal += nut100.kcal * fator;
    totaisReceita.carboidratos += nut100.carboidratos * fator;
    totaisReceita.acucaresTotais += (nut100.acucaresTotais || 0) * fator;
    totaisReceita.acucaresAdicionados += (nut100.acucaresAdicionados || 0) * fator;
    totaisReceita.proteinas += nut100.proteinas * fator;
    totaisReceita.gordurasTotais += nut100.gordurasTotais * fator;
    totaisReceita.gordurasSaturadas += nut100.gordurasSaturadas * fator;
    totaisReceita.gordurasTrans += (nut100.gordurasTrans || 0) * fator;
    totaisReceita.fibras += nut100.fibras * fator;
    totaisReceita.sodio += nut100.sodio * fator;
  });

  const baseCalculoG = pesoLiquidoTotalGramas > 0 ? pesoLiquidoTotalGramas : (pesoPorcaoGramas || 350);
  const fator100g = 100 / baseCalculoG;
  const fatorPorcao = pesoPorcaoGramas / baseCalculoG;

  const por100g = {
    valorEnergeticoKcal: Math.round(totaisReceita.kcal * fator100g),
    valorEnergeticoKj: Math.round(totaisReceita.kcal * fator100g * 4.184),
    carboidratos: parseFloat((totaisReceita.carboidratos * fator100g).toFixed(1)),
    acucaresTotais: parseFloat((totaisReceita.acucaresTotais * fator100g).toFixed(1)),
    acucaresAdicionados: parseFloat((totaisReceita.acucaresAdicionados * fator100g).toFixed(1)),
    proteinas: parseFloat((totaisReceita.proteinas * fator100g).toFixed(1)),
    gordurasTotais: parseFloat((totaisReceita.gordurasTotais * fator100g).toFixed(1)),
    gordurasSaturadas: parseFloat((totaisReceita.gordurasSaturadas * fator100g).toFixed(1)),
    gordurasTrans: parseFloat((totaisReceita.gordurasTrans * fator100g).toFixed(1)),
    fibras: parseFloat((totaisReceita.fibras * fator100g).toFixed(1)),
    sodio: Math.round(totaisReceita.sodio * fator100g)
  };

  const porPorcao = {
    valorEnergeticoKcal: Math.round(totaisReceita.kcal * fatorPorcao),
    valorEnergeticoKj: Math.round(totaisReceita.kcal * fatorPorcao * 4.184),
    carboidratos: parseFloat((totaisReceita.carboidratos * fatorPorcao).toFixed(1)),
    acucaresTotais: parseFloat((totaisReceita.acucaresTotais * fatorPorcao).toFixed(1)),
    acucaresAdicionados: parseFloat((totaisReceita.acucaresAdicionados * fatorPorcao).toFixed(1)),
    proteinas: parseFloat((totaisReceita.proteinas * fatorPorcao).toFixed(1)),
    gordurasTotais: parseFloat((totaisReceita.gordurasTotais * fatorPorcao).toFixed(1)),
    gordurasSaturadas: parseFloat((totaisReceita.gordurasSaturadas * fatorPorcao).toFixed(1)),
    gordurasTrans: parseFloat((totaisReceita.gordurasTrans * fatorPorcao).toFixed(1)),
    fibras: parseFloat((totaisReceita.fibras * fatorPorcao).toFixed(1)),
    sodio: Math.round(totaisReceita.sodio * fatorPorcao)
  };

  const percentualVD = {
    valorEnergetico: Math.round((porPorcao.valorEnergeticoKcal / VD_REFERENCIA_ANVISA.valorEnergeticoKcal) * 100),
    carboidratos: Math.round((porPorcao.carboidratos / VD_REFERENCIA_ANVISA.carboidratos) * 100),
    acucaresAdicionados: Math.round((porPorcao.acucaresAdicionados / VD_REFERENCIA_ANVISA.acucaresAdicionados) * 100),
    proteinas: Math.round((porPorcao.proteinas / VD_REFERENCIA_ANVISA.proteinas) * 100),
    gordurasTotais: Math.round((porPorcao.gordurasTotais / VD_REFERENCIA_ANVISA.gordurasTotais) * 100),
    gordurasSaturadas: Math.round((porPorcao.gordurasSaturadas / VD_REFERENCIA_ANVISA.gordurasSaturadas) * 100),
    fibras: Math.round((porPorcao.fibras / VD_REFERENCIA_ANVISA.fibras) * 100),
    sodio: Math.round((porPorcao.sodio / VD_REFERENCIA_ANVISA.sodio) * 100)
  };

  // 6. ROTULAGEM NUTRICIONAL FRONTAL - LUPA DA ANVISA (IN 75/2020)
  // Limites para alimentos sólidos:
  // - Açúcar Adicionado: >= 15g por 100g
  // - Gordura Saturada: >= 6g por 100g
  // - Sódio: >= 600mg por 100g
  const lupaRotulagem = {
    altoAcucar: por100g.acucaresAdicionados >= 15.0,
    altoGorduraSaturada: por100g.gordurasSaturadas >= 6.0,
    altoSodio: por100g.sodio >= 600
  };

  return {
    por100g,
    porPorcao,
    percentualVD,
    lupaRotulagem,
    pesoLiquidoTotalGramas: Math.round(baseCalculoG)
  };
}
