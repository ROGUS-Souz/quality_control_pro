import React, { useState, useMemo } from 'react';
import { 
  UtensilsCrossed, 
  Plus, 
  Search, 
  AlertTriangle, 
  BookOpen, 
  Clock, 
  Scale, 
  DollarSign, 
  ShieldCheck, 
  Trash2, 
  ChevronDown, 
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  ChefHat,
  Printer,
  Sparkles,
  Award,
  Flame,
  ArrowRight,
  Thermometer,
  ShieldAlert,
  HelpCircle,
  Database,
  Check,
  X,
  Edit3,
  FolderPlus,
  Tag,
  PieChart as PieChartIcon,
  Folder,
  SlidersHorizontal,
  FileText
} from 'lucide-react';

import {
  CATEGORIAS_ALERGENOS_RDC727,
  MEDIDAS_CASEIRAS_PADRAO,
  BANCO_INSUMOS_REFERENCIA,
  detectarAlergenicosPorIngredientes,
  calcularTabelaNutricionalReceita
} from '../data/tabelasNutricionais';

import TabelaNutricionalAnvisa from '../components/TabelaNutricionalAnvisa';
import LupaAnvisaOficial from '../components/LupaAnvisaOficial';
import GraficoMargensCMV from '../components/GraficoMargensCMV';
import EtiquetaEmbalagemModal from '../components/EtiquetaEmbalagemModal';
import BancoInsumosTab from '../components/BancoInsumosTab';
import { useAuth } from '../../../context/AuthContext';

export default function FichasTecnicasPage() {
  const { roleAtiva } = useAuth();
  const isManipulador = roleAtiva === 'manipulador';

  const [busca, setBusca] = useState('');
  const [receitaExpandida, setReceitaExpandida] = useState(1);
  const [visualizacaoAba, setVisualizacaoAba] = useState({}); // { [receitaId]: 'gerencial' | 'operacional' | 'nutricional' | 'margens' }
  const [mostrarModalNovaFicha, setMostrarModalNovaFicha] = useState(false);
  const [modoVisualizacaoGeral, setModoVisualizacaoGeral] = useState('receitas'); // 'receitas' | 'banco_insumos' | 'etiquetas'
  const [categoriaFiltro, setCategoriaFiltro] = useState('todos');
  const [etiquetaModalReceita, setEtiquetaModalReceita] = useState(null);

  // Helper para obter a aba ativa da receita (manipulador pode alternar entre 'operacional' e 'nutricional')
  const getAbaReceita = (id) => {
    const aba = visualizacaoAba[id];
    if (isManipulador) {
      if (aba === 'nutricional') return 'nutricional';
      return 'operacional';
    }
    return aba || 'gerencial';
  };
  const setAbaReceita = (id, aba) => {
    if (isManipulador && (aba === 'gerencial' || aba === 'margens')) return;
    setVisualizacaoAba(prev => ({ ...prev, [id]: aba }));
  };

  // Base de Fichas Técnicas Integradas
  const [receitas, setReceitas] = useState([
    {
      id: 1,
      nome: 'Filé Mignon ao Molho Gorgonzola & Ervas Frescas',
      categoria: 'Pratos Principais',
      tempoPreparo: '25 minutos',
      rendimentoKg: 0.38,
      rendimentoPorcoes: 1,
      pesoPorcaoGramas: 380,
      medidaCaseira: '1 prato individual raso (380g)',
      fatorCoccao: 0.90, // Perda de umidade moderada
      temperaturaFinal: '≥ 74°C no Centro Geométrico (Mínimo 2 minutos)',
      limiteCriticoPCC: 'Se temperatura interna for < 74°C, retornar à cocção. Para conservação a quente: manter > 60°C por até 6h.',
      regraResfriamento: 'Resfriamento rápido: 60°C para 10°C em até 2h, e até 4°C em mais 4h (POP-05 & RDC 216/04).',
      validadePosPreparo: 'Consumo imediato ou até 48h refrigerado (< 4°C)',
      instrucoesArmazenamento: 'Acondicionar em cuba gastronômica GN inox com tampa vedada e etiqueta PEPS com lote e validade horária.',
      precoVenda: 79.90,
      markupPraticado: 3.39,
      alergenicos: ['Leites de todas as espécies de mamíferos e derivados (Lactose)'],
      alergenicosPodeConter: [],
      contemGluten: false,
      contemLactose: true,
      lupaRotulagem: {
        altoAcucar: false,
        altoGorduraSaturada: true, // > 6g por 100g para sólidos
        altoSodio: false
      },
      nutricao: {
        por100g: {
          valorEnergeticoKcal: 215,
          valorEnergeticoKj: 899,
          carboidratos: 2.1,
          acucaresTotais: 1.4,
          acucaresAdicionados: 0.0,
          proteinas: 22.4,
          gordurasTotais: 13.2,
          gordurasSaturadas: 7.1,
          gordurasTrans: 0.3,
          fibras: 0.2,
          sodio: 310
        },
        porPorcao: {
          valorEnergeticoKcal: 817,
          valorEnergeticoKj: 3416,
          carboidratos: 8.0,
          acucaresTotais: 5.3,
          acucaresAdicionados: 0.0,
          proteinas: 85.1,
          gordurasTotais: 50.2,
          gordurasSaturadas: 27.0,
          gordurasTrans: 1.1,
          fibras: 0.8,
          sodio: 1178
        },
        percentualVD: {
          valorEnergetico: 41,
          carboidratos: 3,
          acucaresAdicionados: 0,
          proteinas: 170,
          gordurasTotais: 77,
          gordurasSaturadas: 135,
          gordurasTrans: 0,
          fibras: 3,
          sodio: 59
        }
      },
      ingredientes: [
        { nome: 'Filé Mignon Bovino Limpo', fonte: 'TACO / Estoque', pesoBruto: 0.24, pesoLiquido: 0.20, fatorCorrecao: 1.20, unidade: 'KG', custoKg: 58.90, subtotal: 14.14 },
        { nome: 'Queijo Gorgonzola D.O.P.', fonte: 'TBCA', pesoBruto: 0.08, pesoLiquido: 0.08, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 65.00, subtotal: 5.20 },
        { nome: 'Creme de Leite Fresco Pasteurizado (35% gordura)', fonte: 'TACO / Estoque', pesoBruto: 0.10, pesoLiquido: 0.10, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 24.00, subtotal: 2.40 },
        { nome: 'Manteiga Extra sem Sal', fonte: 'TACO / Estoque', pesoBruto: 0.02, pesoLiquido: 0.02, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 45.00, subtotal: 0.90 },
        { nome: 'Azeite de Oliva Extra Virgem', fonte: 'TACO / Estoque', pesoBruto: 0.015, pesoLiquido: 0.015, fatorCorrecao: 1.00, unidade: 'L', custoKg: 60.00, subtotal: 0.90 }
      ],
      passosPreparo: [
        'Mise en place: Higienizar as mãos e bancada conforme POP-01. Pesar os insumos em balança calibrada.',
        'Corte da Proteína: Cortar o tornedor de filé mignon na espessura de 3 dedos (aprox. 200g líquido).',
        'Cocção & Reação de Maillard: Selar o tornedor em frigideira de fundo triplo aquecida a 200°C com azeite e manteiga por 3 min de cada lado.',
        'PCC Térmico: Aferir a temperatura com termômetro espeto no centro geométrico da carne — meta mínima de 74°C.',
        'Redução do Molho: Em caçarola inox separada, aquecer o creme de leite a 75°C e dissolver o gorgonzola em fogo brando até atingir emulsão lisa e aveludada.',
        'Empratamento Seguro: Regar o tornedor com o molho quente e servir imediatamente em prato aquecido a 60°C.'
      ],
      equipamentosUtilizados: ['Chapa / Frigideira Inox Fundo Triplo', 'Termômetro Espeto Digital Calibrado', 'Caçarola de Molhos Inox', 'Pinça Culinária Profissional']
    },
    {
      id: 2,
      nome: 'Hambúrguer Artesanal Smash Duplo com Cheddar & Brioche',
      categoria: 'Burgers & Lanches',
      tempoPreparo: '12 minutos',
      rendimentoKg: 0.32,
      rendimentoPorcoes: 1,
      pesoPorcaoGramas: 320,
      medidaCaseira: '1 sanduíche / hambúrguer montado (320g)',
      fatorCoccao: 0.82,
      temperaturaFinal: '≥ 71°C no Centro dos Discos de Carne Moída',
      limiteCriticoPCC: 'Carne moída requer cocção completa no centro (≥ 71°C) para inativação de patógenos entéricos (E. coli / Salmonella).',
      regraResfriamento: 'Bolinhos fracionados de carne moída devem ser mantidos refrigerados entre -1°C e 2°C por até 24h antes da chapa.',
      validadePosPreparo: 'Consumo imediato (delivery: janela térmica de entrega máxima de 35 min a > 60°C)',
      instrucoesArmazenamento: 'Consumo imediato pós-chapa. Pães armazenados em temperatura ambiente (15°C a 25°C) fechados.',
      precoVenda: 38.00,
      markupPraticado: 3.39,
      alergenicos: [
        'Trigo, centeio, cevada, aveia e derivados (Glúten)',
        'Leites de todas as espécies de mamíferos e derivados (Lactose)',
        'Ovos e derivados',
        'Soja e derivados'
      ],
      alergenicosPodeConter: [],
      contemGluten: true,
      contemLactose: true,
      lupaRotulagem: {
        altoAcucar: false,
        altoGorduraSaturada: true,
        altoSodio: true // > 600mg por 100g para sólidos
      },
      nutricao: {
        por100g: {
          valorEnergeticoKcal: 284,
          valorEnergeticoKj: 1188,
          carboidratos: 18.2,
          acucaresTotais: 3.8,
          acucaresAdicionados: 1.5,
          proteinas: 17.5,
          gordurasTotais: 15.6,
          gordurasSaturadas: 7.8,
          gordurasTrans: 0.5,
          fibras: 1.4,
          sodio: 640
        },
        porPorcao: {
          valorEnergeticoKcal: 909,
          valorEnergeticoKj: 3802,
          carboidratos: 58.2,
          acucaresTotais: 12.2,
          acucaresAdicionados: 4.8,
          proteinas: 56.0,
          gordurasTotais: 49.9,
          gordurasSaturadas: 25.0,
          gordurasTrans: 1.6,
          fibras: 4.5,
          sodio: 2048
        },
        percentualVD: {
          valorEnergetico: 45,
          carboidratos: 19,
          acucaresAdicionados: 10,
          proteinas: 112,
          gordurasTotais: 77,
          gordurasSaturadas: 125,
          gordurasTrans: 0,
          fibras: 18,
          sodio: 102
        }
      },
      ingredientes: [
        { nome: 'Blend Especial Moído (Fraldinha/Peito)', fonte: 'TBCA / Estoque', pesoBruto: 0.18, pesoLiquido: 0.18, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 34.00, subtotal: 6.12 },
        { nome: 'Pão de Brioche Artesanal com Manteiga', fonte: 'TBCA', pesoBruto: 1.00, pesoLiquido: 1.00, fatorCorrecao: 1.00, unidade: 'UN', custoKg: 2.20, subtotal: 2.20 },
        { nome: 'Queijo Cheddar Fatiado Legítimo', fonte: 'TBCA', pesoBruto: 0.04, pesoLiquido: 0.04, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 48.00, subtotal: 1.92 },
        { nome: 'Molho Especial Burger da Casa', fonte: 'TBCA', pesoBruto: 0.03, pesoLiquido: 0.03, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 22.00, subtotal: 0.66 },
        { nome: 'Picles Artesanal de Pepino Crocante', fonte: 'TBCA', pesoBruto: 0.02, pesoLiquido: 0.02, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 15.00, subtotal: 0.30 }
      ],
      passosPreparo: [
        'Pré-aquecimento: Ajustar chapa a gás ou elétrica para temperatura entre 220°C e 240°C.',
        'Tostagem do Pão: Cortar o brioche e tostar com manteiga na chapa até barreira dourada hidrofóbica.',
        'Prensagem Smash: Posicionar 2 bolinhas de 90g do blend e esmagar com espátula pesada de aço inox.',
        'PCC Térmico: Aferir centro do smash para garantir temperatura mínima de 71°C antes de virar.',
        'Fusão do Queijo: Colocar fatias de cheddar sobre a carne e abafar por 30s com cloche de inox.',
        'Montagem: Base do pão brioche, molho especial, carnes fundidas, picles crocante e coroa.'
      ],
      equipamentosUtilizados: ['Chapa Profissional 230°C', 'Espátula Smash Inox Pesada', 'Cloche de Vapor', 'Termômetro Laser / Espeto']
    },
    {
      id: 3,
      nome: 'Salada Caesar com Peito de Frango Grelhado & Parmesão',
      categoria: 'Saladas & Entradas',
      tempoPreparo: '15 minutos',
      rendimentoKg: 0.35,
      rendimentoPorcoes: 1,
      pesoPorcaoGramas: 350,
      medidaCaseira: '1 bowl grande (350g)',
      fatorCoccao: 0.95,
      temperaturaFinal: 'Vegetais ≤ 8°C / Peito de Frango ≥ 74°C no Centro',
      limiteCriticoPCC: 'Vegetais folhosos sanitizados sob cloro ativo (100-200 ppm por 15 min). Frango deve atingir ≥ 74°C.',
      regraResfriamento: 'Após cocção do frango, refrigerar a < 4°C se não servido imediatamente.',
      validadePosPreparo: 'Consumo em até 2 horas na pista fria (≤ 10°C) ou até 24h sob refrigeração (< 4°C)',
      instrucoesArmazenamento: 'Folhas mantidas centrifugadas e secas em recipientes plásticos perfurados com tampa vedada.',
      precoVenda: 42.00,
      markupPraticado: 5.32,
      alergenicos: [
        'Ovos e derivados',
        'Peixes e derivados',
        'Leites de todas as espécies de mamíferos e derivados (Lactose)',
        'Trigo, centeio, cevada, aveia e derivados (Glúten)'
      ],
      alergenicosPodeConter: [],
      contemGluten: true,
      contemLactose: true,
      lupaRotulagem: {
        altoAcucar: false,
        altoGorduraSaturada: false,
        altoSodio: false
      },
      nutricao: {
        por100g: {
          valorEnergeticoKcal: 142,
          valorEnergeticoKj: 594,
          carboidratos: 5.1,
          acucaresTotais: 1.2,
          acucaresAdicionados: 0.1,
          proteinas: 13.8,
          gordurasTotais: 7.2,
          gordurasSaturadas: 2.1,
          gordurasTrans: 0.0,
          fibras: 1.8,
          sodio: 260
        },
        porPorcao: {
          valorEnergeticoKcal: 497,
          valorEnergeticoKj: 2079,
          carboidratos: 17.8,
          acucaresTotais: 4.2,
          acucaresAdicionados: 0.3,
          proteinas: 48.3,
          gordurasTotais: 25.2,
          gordurasSaturadas: 7.4,
          gordurasTrans: 0.0,
          fibras: 6.3,
          sodio: 910
        },
        percentualVD: {
          valorEnergetico: 25,
          carboidratos: 6,
          acucaresAdicionados: 1,
          proteinas: 97,
          gordurasTotais: 39,
          gordurasSaturadas: 37,
          gordurasTrans: 0,
          fibras: 25,
          sodio: 45
        }
      },
      ingredientes: [
        { nome: 'Alface Americana Higienizada', fonte: 'TACO / Estoque', pesoBruto: 0.16, pesoLiquido: 0.12, fatorCorrecao: 1.33, unidade: 'KG', custoKg: 7.50, subtotal: 1.20 },
        { nome: 'Peito de Frango sem Pele e sem Osso', fonte: 'TACO / Estoque', pesoBruto: 0.15, pesoLiquido: 0.12, fatorCorrecao: 1.25, unidade: 'KG', custoKg: 21.00, subtotal: 3.15 },
        { nome: 'Molho Caesar Autêntico da Casa (Maionese/Anchova)', fonte: 'TBCA', pesoBruto: 0.05, pesoLiquido: 0.05, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 28.00, subtotal: 1.40 },
        { nome: 'Queijo Parmesão Ralado Grosso', fonte: 'TACO / Estoque', pesoBruto: 0.02, pesoLiquido: 0.02, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 85.00, subtotal: 1.70 },
        { nome: 'Croutons Assados com Alecrim e Alho', fonte: 'TBCA', pesoBruto: 0.025, pesoLiquido: 0.025, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 18.00, subtotal: 0.45 }
      ],
      passosPreparo: [
        'Sanitização: Folhas de alface lavadas em água corrente e imersas em solução clorada 150 ppm por 15 min, enxaguadas e secas em centrífuga.',
        'Grelha do Frango: Temperar o peito de frango e grelhar até atingir 74°C no centro geométrico.',
        'Descanso & Corte: Descansar a carne por 2 minutos e laminar em fatias uniformes de 1 cm.',
        'Mistura Homogênea: Em bowl higienizado, misturar as folhas rasgadas com 50% do molho Caesar.',
        'Finalização: Dispor o frango morno, regar o restante do molho e guarnecer com lascas de parmesão e croutons.'
      ],
      equipamentosUtilizados: ['Centrífuga de Vegetais', 'Grelhador / Chapa Inox', 'Bowls de Inox Sanitizados', 'Faca do Chef 8"']
    },
    {
      id: 4,
      nome: 'Molho Pomodoro Rústico Clássico PREP',
      categoria: 'PREPS & Molhos',
      tempoPreparo: '35 minutos',
      rendimentoKg: 0.80,
      rendimentoPorcoes: 8,
      pesoPorcaoGramas: 100,
      medidaCaseira: '1 concha média (100g)',
      fatorCoccao: 0.80, // Redução lenta de líquidos
      temperaturaFinal: '≥ 85°C em Fervura Lenta por 20 minutos',
      limiteCriticoPCC: 'Cocção com fervura contínua (≥ 85°C) para inativação enzimática e pasteurização. Resfriamento rápido obrigatório.',
      regraResfriamento: 'Resfriamento rápido: 60°C para 10°C em até 2 horas e até 4°C em mais 4 horas (RDC 216/04).',
      validadePosPreparo: '5 dias sob refrigeração (< 4°C) ou 90 dias congelado (≤ -18°C)',
      instrucoesArmazenamento: 'Acondicionar em cubas GN inox sanitizadas ou potes herméticos com identificação PEPS e lote.',
      precoVenda: 22.00,
      markupPraticado: 3.20,
      alergenicos: [],
      alergenicosPodeConter: [],
      contemGluten: false,
      contemLactose: false,
      lupaRotulagem: {
        altoAcucar: false,
        altoGorduraSaturada: false,
        altoSodio: false
      },
      nutricao: {
        por100g: {
          valorEnergeticoKcal: 48,
          valorEnergeticoKj: 201,
          carboidratos: 5.2,
          acucaresTotais: 3.8,
          acucaresAdicionados: 0.0,
          proteinas: 1.4,
          gordurasTotais: 2.5,
          gordurasSaturadas: 0.4,
          gordurasTrans: 0.0,
          fibras: 1.6,
          sodio: 180
        },
        porPorcao: {
          valorEnergeticoKcal: 48,
          valorEnergeticoKj: 201,
          carboidratos: 5.2,
          acucaresTotais: 3.8,
          acucaresAdicionados: 0.0,
          proteinas: 1.4,
          gordurasTotais: 2.5,
          gordurasSaturadas: 0.4,
          gordurasTrans: 0.0,
          fibras: 1.6,
          sodio: 180
        },
        percentualVD: {
          valorEnergetico: 2,
          carboidratos: 2,
          acucaresAdicionados: 0,
          proteinas: 3,
          gordurasTotais: 4,
          gordurasSaturadas: 2,
          gordurasTrans: 0,
          fibras: 6,
          sodio: 9
        }
      },
      ingredientes: [
        { nome: 'Tomate Pelado Italiano em Cubos', fonte: 'TACO / Estoque', pesoBruto: 0.60, pesoLiquido: 0.60, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 11.00, subtotal: 6.60 },
        { nome: 'Cebola Branca Fresca Picada', fonte: 'TACO / Estoque', pesoBruto: 0.15, pesoLiquido: 0.13, fatorCorrecao: 1.15, unidade: 'KG', custoKg: 5.50, subtotal: 0.83 },
        { nome: 'Alho Roxo Fresco Picado', fonte: 'TACO / Estoque', pesoBruto: 0.04, pesoLiquido: 0.035, fatorCorrecao: 1.14, unidade: 'KG', custoKg: 28.00, subtotal: 1.12 },
        { nome: 'Azeite de Oliva Extra Virgem', fonte: 'TACO / Estoque', pesoBruto: 0.05, pesoLiquido: 0.05, fatorCorrecao: 1.00, unidade: 'L', custoKg: 55.00, subtotal: 2.75 },
        { nome: 'Manjericão Fresco em Folhas', fonte: 'TACO / Estoque', pesoBruto: 0.02, pesoLiquido: 0.018, fatorCorrecao: 1.11, unidade: 'KG', custoKg: 25.00, subtotal: 0.50 },
        { nome: 'Sal Refinado Iodado', fonte: 'TACO / Estoque', pesoBruto: 0.01, pesoLiquido: 0.01, fatorCorrecao: 1.00, unidade: 'KG', custoKg: 3.50, subtotal: 0.04 }
      ],
      passosPreparo: [
        'Mise en place: Higienizar vegetais e ervas frescas conforme POP-01 de higienização de hortifrúti.',
        'Refogado Base: Em panela de fundo triplo aquecida a 150°C, suar a cebola picada no azeite até translúcida e adicionar o alho picado por 1 minuto.',
        'Cocção dos Tomates: Verter os tomates pelados e macerar suavemente. Cozinhar em fogo brando (85°C a 90°C) por 25 minutos.',
        'Finalização Aromática: Ajustar o sal e finalizar com as folhas de manjericão fresco rasgadas à mão no minuto final.',
        'Resfriamento Rápido (POP-05): Resfriar em banho de gelo ou abatedor até < 10°C em menos de 2 horas antes de estocar.'
      ],
      equipamentosUtilizados: ['Caldeirão / Caçarola Fundo Triplo Inox', 'Termômetro Espeto Digital', 'Espátula de Silicone Térmica', 'Abatedor de Temperatura / Cuba de Gelo']
    }
  ]);

  // Controle de Etapas do Modal Wizard (1 a 4)
  const [passoModal, setPassoModal] = useState(1);

  // =========================================================================
  // BASE DE INSUMOS CUSTOMIZADOS DO CLIENTE & MODAL DE NOVO INSUMO
  // =========================================================================
  const [ingredientesCustomizados, setIngredientesCustomizados] = useState([
    {
      id: 'custom_tempero_casa',
      nome: 'Mix de Ervas & Tempero Secreto da Casa',
      fonte: 'Insumo Próprio da Unidade',
      categoria: 'Temperos & Condimentos',
      unidade: 'KG',
      custoUnitario: 35.00,
      fatorCorrecaoPadrao: 1.00,
      alergenos: [],
      contemGluten: false,
      contemLactose: false,
      nutrientes100g: { kcal: 180, carboidratos: 22.0, acucaresTotais: 0.0, acucaresAdicionados: 0.0, proteinas: 8.5, gordurasTotais: 4.2, gordurasSaturadas: 0.5, gordurasTrans: 0.0, fibras: 9.0, sodio: 8400 }
    }
  ]);
  const [mostrarModalNovoInsumo, setMostrarModalNovoInsumo] = useState(false);
  const [novoInsumoCustom, setNovoInsumoCustom] = useState({
    nome: '',
    categoria: 'Insumos Especiais',
    unidade: 'KG',
    custoUnitario: '',
    fatorCorrecaoPadrao: '1.00',
    contemGluten: false,
    contemLactose: false,
    alergenos: [],
    kcal: '150',
    proteinas: '10',
    carboidratos: '15',
    gordurasTotais: '5',
    sodio: '200'
  });

  const handleSalvarNovoInsumoCustom = (e) => {
    e.preventDefault();
    if (!novoInsumoCustom.nome.trim()) return;

    const criado = {
      id: `custom_${Date.now()}`,
      nome: novoInsumoCustom.nome,
      fonte: 'Insumo Próprio da Unidade',
      categoria: novoInsumoCustom.categoria,
      unidade: novoInsumoCustom.unidade || 'KG',
      custoUnitario: parseFloat(novoInsumoCustom.custoUnitario) || 10.0,
      fatorCorrecaoPadrao: parseFloat(novoInsumoCustom.fatorCorrecaoPadrao) || 1.0,
      alergenos: novoInsumoCustom.alergenos || [],
      contemGluten: novoInsumoCustom.contemGluten,
      contemLactose: novoInsumoCustom.contemLactose,
      nutrientes100g: {
        kcal: parseFloat(novoInsumoCustom.kcal) || 0,
        carboidratos: parseFloat(novoInsumoCustom.carboidratos) || 0,
        acucaresTotais: 0,
        acucaresAdicionados: 0,
        proteinas: parseFloat(novoInsumoCustom.proteinas) || 0,
        gordurasTotais: parseFloat(novoInsumoCustom.gordurasTotais) || 0,
        gordurasSaturadas: 0,
        gordurasTrans: 0,
        fibras: 0,
        sodio: parseFloat(novoInsumoCustom.sodio) || 0
      }
    };

    setIngredientesCustomizados([criado, ...ingredientesCustomizados]);
    setMostrarModalNovoInsumo(false);
    setNovoInsumoCustom({
      nome: '',
      categoria: 'Insumos Especiais',
      unidade: 'KG',
      custoUnitario: '',
      fatorCorrecaoPadrao: '1.00',
      contemGluten: false,
      contemLactose: false,
      alergenos: [],
      kcal: '150',
      proteinas: '10',
      carboidratos: '15',
      gordurasTotais: '5',
      sodio: '200'
    });
    alert(`Ingrediente próprio "${criado.nome}" cadastrado com sucesso e disponível para as fichas técnicas!`);
  };

  // Abrir Ficha Técnica em Modo de Edição
  const handleAbrirEdicaoFicha = (receita) => {
    const medidaObj = MEDIDAS_CASEIRAS_PADRAO.find(m => receita.medidaCaseira?.includes(m.nome)) || MEDIDAS_CASEIRAS_PADRAO[1];

    setNovaFicha({
      idEmEdicao: receita.id,
      nome: receita.nome,
      categoria: receita.categoria,
      tempoPreparo: receita.tempoPreparo,
      pesoPorcaoGramas: receita.pesoPorcaoGramas,
      medidaCaseiraId: medidaObj.id,
      precoVenda: receita.precoVenda ? receita.precoVenda.toString() : '',
      temperaturaFinal: receita.temperaturaFinal || '≥ 74°C no Centro Geométrico por 2 min',
      limiteCriticoPCC: receita.limiteCriticoPCC || '',
      regraResfriamento: receita.regraResfriamento || '',
      validadePosPreparo: receita.validadePosPreparo || '',
      instrucoesArmazenamento: receita.instrucoesArmazenamento || '',
      ingredientes: (receita.ingredientes || []).map(i => ({
        idInsumo: i.idInsumo || i.nome,
        nome: i.nome,
        fonte: i.fonte || 'TACO / Estoque',
        unidade: i.unidade || 'KG',
        custoUnitario: i.custoKg || 20.0,
        fatorCorrecaoPadrao: i.fatorCorrecao || 1.0,
        pesoBruto: i.pesoBruto,
        pesoLiquido: i.pesoLiquido,
        fatorCorrecao: i.fatorCorrecao || 1.0,
        subtotal: i.subtotal,
        nutrientes100g: i.nutrientes100g || {},
        alergenos: i.alergenos || [],
        contemGluten: i.contemGluten || false,
        contemLactose: i.contemLactose || false
      })),
      passosPreparo: (receita.passosPreparo && receita.passosPreparo.length > 0) ? [...receita.passosPreparo] : [''],
      equipamentosUtilizados: Array.isArray(receita.equipamentosUtilizados) 
        ? receita.equipamentosUtilizados.join(', ') 
        : (receita.equipamentosUtilizados || ''),
      alergenosSelecionados: (receita.alergenicos || []).filter(a => a !== 'Não identificados'),
      alergenosPodeConter: receita.alergenicosPodeConter || [],
      contemGlutenManual: receita.contemGluten,
      contemLactoseManual: receita.contemLactose
    });

    setPassoModal(1);
    setMostrarModalNovaFicha(true);
  };

  const handleAbrirNovaFicha = () => {
    setNovaFicha({
      idEmEdicao: null,
      nome: '',
      categoria: 'Pratos Principais',
      tempoPreparo: '20 min',
      pesoPorcaoGramas: 350,
      medidaCaseiraId: 'prato_raso',
      precoVenda: '',
      temperaturaFinal: '≥ 74°C no Centro Geométrico por 2 min',
      limiteCriticoPCC: 'Aferição mandatória com termômetro espeto no centro térmico antes de liberar o prato.',
      regraResfriamento: 'Resfriamento rápido: 60°C para 10°C em até 2 horas e até 4°C em mais 4 horas (RDC 216/04).',
      validadePosPreparo: 'Consumo imediato ou até 48h sob refrigeração (< 4°C)',
      instrucoesArmazenamento: 'Armazenar em cuba GN de inox vedada com identificação PEPS (POP-05).',
      ingredientes: [
        {
          idInsumo: 'ins_file_mignon',
          nome: 'Filé Mignon Bovino Limpo',
          fonte: 'TACO / Estoque',
          unidade: 'KG',
          custoUnitario: 58.90,
          fatorCorrecaoPadrao: 1.20,
          pesoBruto: 0.24,
          pesoLiquido: 0.20,
          fatorCorrecao: 1.20,
          subtotal: 14.14
        }
      ],
      passosPreparo: [
        'Executar mise en place e higienização dos insumos conforme POPs de manipulação.',
        'Cocção observando parâmetros térmicos para garantia do Centro Geométrico (PCC).',
        'Montagem padrão conforme gramatura de porcionamento da ficha técnica.'
      ],
      equipamentosUtilizados: 'Chapa / Fogão Inox, Termômetro Espeto Calibrado, Balança Digital',
      alergenosSelecionados: [],
      alergenosPodeConter: [],
      contemGlutenManual: false,
      contemLactoseManual: false
    });
    setPassoModal(1);
    setMostrarModalNovaFicha(true);
  };

  // =========================================================================
  // ESTADO DO MODAL DE NOVA FICHA TÉCNICA COM CÁLCULO PROPORCIONAL & PCC
  // =========================================================================
  const [novaFicha, setNovaFicha] = useState({
    nome: '',
    categoria: 'Pratos Principais',
    tempoPreparo: '20 min',
    pesoPorcaoGramas: 350,
    medidaCaseiraId: 'prato_raso',
    precoVenda: '',
    // PCC Sanitário
    temperaturaFinal: '≥ 74°C no Centro Geométrico por 2 min',
    limiteCriticoPCC: 'Aferição mandatória com termômetro espeto no centro térmico antes de liberar o prato.',
    regraResfriamento: 'Resfriamento rápido: 60°C para 10°C em até 2 horas e até 4°C em mais 4 horas (RDC 216/04).',
    validadePosPreparo: 'Consumo imediato ou até 48h sob refrigeração (< 4°C)',
    instrucoesArmazenamento: 'Armazenar em cuba GN de inox vedada com identificação PEPS (POP-05).',
    // Insumos selecionados
    ingredientes: [
      {
        idInsumo: 'ins_file_mignon',
        nome: 'Filé Mignon Bovino Limpo',
        fonte: 'TACO / Estoque',
        unidade: 'KG',
        custoUnitario: 58.90,
        fatorCorrecaoPadrao: 1.20,
        pesoBruto: 0.24,
        pesoLiquido: 0.20,
        fatorCorrecao: 1.20,
        subtotal: 14.14
      }
    ],
    // Modo de preparo e equipamentos
    passosPreparo: [
      'Executar mise en place e higienização dos insumos conforme POPs de manipulação.',
      'Cocção observando parâmetros térmicos para garantia do Centro Geométrico (PCC).',
      'Montagem padrão conforme gramatura de porcionamento da ficha técnica.'
    ],
    equipamentosUtilizados: 'Chapa / Fogão Inox, Termômetro Espeto Calibrado, Balança Digital',
    // Alérgenos RDC 727 manuais extras
    alergenosSelecionados: [],
    alergenosPodeConter: [],
    contemGlutenManual: false,
    contemLactoseManual: false
  });

  // Cálculo automático de Alérgenos detectados pelos insumos da nova ficha
  const alergenosDetectados = useMemo(() => {
    return detectarAlergenicosPorIngredientes(novaFicha.ingredientes);
  }, [novaFicha.ingredientes]);

  // Regra de Consistência Estrita da Lei Federal 10.674/2003 & RDC 727/2022:
  // Se tem ingrediente com glúten OU se foi marcado "Pode Conter Trigo/Cereais", o produto é obrigatoriamente CONTÉM GLÚTEN!
  // Jamais pode haver contradição onde um item contém trigo e afirma "NÃO CONTÉM GLÚTEN".
  const contemGlutenConsolidado = useMemo(() => {
    const temInsumoGluten = alergenosDetectados.contemGluten;
    const temAlergenoGluten = novaFicha.alergenosSelecionados.some(a => /trigo|glúten|centeio|cevada|aveia/i.test(a));
    const temTracosGluten = novaFicha.alergenosPodeConter.some(a => /trigo|glúten|centeio|cevada|aveia/i.test(a));
    return temInsumoGluten || temAlergenoGluten || temTracosGluten || novaFicha.contemGlutenManual;
  }, [alergenosDetectados, novaFicha.alergenosSelecionados, novaFicha.alergenosPodeConter, novaFicha.contemGlutenManual]);

  const contemLactoseConsolidado = useMemo(() => {
    const temInsumoLactose = alergenosDetectados.contemLactose;
    const temAlergenoLactose = novaFicha.alergenosSelecionados.some(a => /leite|lactose/i.test(a));
    return temInsumoLactose || temAlergenoLactose || novaFicha.contemLactoseManual;
  }, [alergenosDetectados, novaFicha.alergenosSelecionados, novaFicha.contemLactoseManual]);

  // Lista consolidada de alérgenos da nova ficha (automáticos + manuais)
  const alergenosConsolidados = useMemo(() => {
    const todos = new Set([...alergenosDetectados.listaAlergenios, ...novaFicha.alergenosSelecionados]);
    return Array.from(todos);
  }, [alergenosDetectados, novaFicha.alergenosSelecionados]);

  // Cálculo Nutricional em tempo real da nova ficha técnica
  const nutricaoCalculada = useMemo(() => {
    return calcularTabelaNutricionalReceita(novaFicha.ingredientes, parseFloat(novaFicha.pesoPorcaoGramas) || 350);
  }, [novaFicha.ingredientes, novaFicha.pesoPorcaoGramas]);

  // Custo Total Proporcional em tempo real da nova ficha técnica
  const custoTotalNovaFicha = useMemo(() => {
    return novaFicha.ingredientes.reduce((acc, ing) => acc + (parseFloat(ing.subtotal) || 0), 0);
  }, [novaFicha.ingredientes]);

  const toggleExpand = (id) => {
    setReceitaExpandida(receitaExpandida === id ? null : id);
  };

  // Manipulação de ingredientes na nova ficha técnica
  const handleAddIngrediente = () => {
    const padrao = BANCO_INSUMOS_REFERENCIA[0];
    const pb = 0.10;
    const fc = padrao.fatorCorrecaoPadrao || 1.0;
    const pl = parseFloat((pb / fc).toFixed(3));
    const sub = parseFloat((pb * padrao.custoUnitario).toFixed(2));

    setNovaFicha(prev => ({
      ...prev,
      ingredientes: [
        ...prev.ingredientes,
        {
          idInsumo: padrao.id,
          nome: padrao.nome,
          fonte: padrao.fonte,
          unidade: padrao.unidade,
          custoUnitario: padrao.custoUnitario,
          fatorCorrecaoPadrao: fc,
          pesoBruto: pb,
          pesoLiquido: pl,
          fatorCorrecao: fc,
          subtotal: sub,
          nutrientes100g: padrao.nutrientes100g,
          alergenos: padrao.alergenos,
          contemGluten: padrao.contemGluten,
          contemLactose: padrao.contemLactose
        }
      ]
    }));
  };

  const handleSelectInsumoRef = (index, idInsumo) => {
    // Busca em Insumos Próprios, Sub-receitas ou Base TACO/TBCA
    let insumoRef = ingredientesCustomizados.find(b => b.id === idInsumo);

    if (!insumoRef && idInsumo.startsWith('rec_')) {
      const recId = parseInt(idInsumo.replace('rec_', ''), 10);
      const receitaBase = receitas.find(r => r.id === recId);
      if (receitaBase) {
        const custoRec = receitaBase.ingredientes.reduce((acc, i) => acc + (parseFloat(i.subtotal) || 0), 0);
        const rendimento = parseFloat(receitaBase.rendimentoKg) || 1.0;
        const custoPorKg = rendimento > 0 ? parseFloat((custoRec / rendimento).toFixed(2)) : 35.0;

        insumoRef = {
          id: idInsumo,
          nome: `[Sub-receita] ${receitaBase.nome}`,
          fonte: 'Sub-receita / Mise en Place',
          unidade: 'KG',
          custoUnitario: custoPorKg,
          fatorCorrecaoPadrao: 1.00,
          alergenos: receitaBase.alergenicos,
          contemGluten: receitaBase.contemGluten,
          contemLactose: receitaBase.contemLactose,
          nutrientes100g: receitaBase.nutricao?.por100g || { kcal: 210, carboidratos: 10, proteinas: 15, gordurasTotais: 10, sodio: 350 }
        };
      }
    }

    if (!insumoRef) {
      insumoRef = BANCO_INSUMOS_REFERENCIA.find(b => b.id === idInsumo);
    }

    if (!insumoRef) return;

    const list = [...novaFicha.ingredientes];
    const item = list[index];
    const pb = parseFloat(item.pesoBruto) || 0.10;
    const fc = insumoRef.fatorCorrecaoPadrao || 1.0;
    const pl = parseFloat((pb / fc).toFixed(3));
    // CUSTO ESTRITAMENTE PROPORCIONAL AO PESO BRUTO USADO:
    const sub = parseFloat((pb * insumoRef.custoUnitario).toFixed(2));

    list[index] = {
      ...item,
      idInsumo: insumoRef.id,
      nome: insumoRef.nome,
      fonte: insumoRef.fonte,
      unidade: insumoRef.unidade,
      custoUnitario: insumoRef.custoUnitario,
      fatorCorrecaoPadrao: fc,
      fatorCorrecao: fc,
      pesoLiquido: pl,
      subtotal: sub,
      nutrientes100g: insumoRef.nutrientes100g,
      alergenos: insumoRef.alergenos,
      contemGluten: insumoRef.contemGluten,
      contemLactose: insumoRef.contemLactose
    };

    setNovaFicha({ ...novaFicha, ingredientes: list });
  };

  const handleUpdatePesoBruto = (index, novoPbValor) => {
    const list = [...novaFicha.ingredientes];
    const item = list[index];
    const pb = parseFloat(novoPbValor) || 0;
    const fc = parseFloat(item.fatorCorrecao) || 1.0;
    const pl = fc > 0 ? parseFloat((pb / fc).toFixed(3)) : pb;
    // REGRA DE OURO: CUSTO PROPORCIONAL AO PESO BRUTO DO INSUMO
    const sub = parseFloat((pb * item.custoUnitario).toFixed(2));

    list[index] = {
      ...item,
      pesoBruto: novoPbValor,
      pesoLiquido: pl,
      subtotal: sub
    };

    setNovaFicha({ ...novaFicha, ingredientes: list });
  };

  const handleUpdateFatorCorrecao = (index, novoFcValor) => {
    const list = [...novaFicha.ingredientes];
    const item = list[index];
    const fc = parseFloat(novoFcValor) || 1.0;
    const pb = parseFloat(item.pesoBruto) || 0;
    const pl = fc > 0 ? parseFloat((pb / fc).toFixed(3)) : pb;

    list[index] = {
      ...item,
      fatorCorrecao: novoFcValor,
      pesoLiquido: pl
    };

    setNovaFicha({ ...novaFicha, ingredientes: list });
  };

  const handleRemoveIngrediente = (index) => {
    if (novaFicha.ingredientes.length <= 1) {
      alert('A receita precisa conter pelo menos 1 insumo.');
      return;
    }
    const list = novaFicha.ingredientes.filter((_, idx) => idx !== index);
    setNovaFicha({ ...novaFicha, ingredientes: list });
  };

  // Manipulação de passos de preparo na nova ficha
  const handleAddPasso = () => {
    setNovaFicha({
      ...novaFicha,
      passosPreparo: [...novaFicha.passosPreparo, '']
    });
  };

  const handleUpdatePasso = (idx, valor) => {
    const list = [...novaFicha.passosPreparo];
    list[idx] = valor;
    setNovaFicha({ ...novaFicha, passosPreparo: list });
  };

  const handleRemovePasso = (idx) => {
    if (novaFicha.passosPreparo.length <= 1) return;
    const list = novaFicha.passosPreparo.filter((_, i) => i !== idx);
    setNovaFicha({ ...novaFicha, passosPreparo: list });
  };

  // Toggle de Alérgenos no painel interativo da RDC 727
  const handleToggleAlergenoManual = (catNome) => {
    const existe = novaFicha.alergenosSelecionados.includes(catNome);
    if (existe) {
      setNovaFicha({
        ...novaFicha,
        alergenosSelecionados: novaFicha.alergenosSelecionados.filter(n => n !== catNome)
      });
    } else {
      setNovaFicha({
        ...novaFicha,
        alergenosSelecionados: [...novaFicha.alergenosSelecionados, catNome]
      });
    }
  };

  const handleTogglePodeConter = (catNome) => {
    const texto = `${catNome} (traços / contaminação cruzada)`;
    const existe = novaFicha.alergenosPodeConter.includes(texto);
    if (existe) {
      setNovaFicha({
        ...novaFicha,
        alergenosPodeConter: novaFicha.alergenosPodeConter.filter(n => n !== texto)
      });
    } else {
      setNovaFicha({
        ...novaFicha,
        alergenosPodeConter: [...novaFicha.alergenosPodeConter, texto]
      });
    }
  };

  // Salvar Nova Ficha Técnica
  const handleSalvarNovaFicha = (e) => {
    e.preventDefault();
    if (!novaFicha.nome.trim()) {
      alert('Por favor, informe o nome da preparação.');
      return;
    }

    const pv = parseFloat(novaFicha.precoVenda) || (custoTotalNovaFicha * 3.2);
    const porcaoG = parseFloat(novaFicha.pesoPorcaoGramas) || 350;
    const markup = pv > 0 && custoTotalNovaFicha > 0 ? parseFloat((pv / custoTotalNovaFicha).toFixed(2)) : 3.0;

    const medidaObj = MEDIDAS_CASEIRAS_PADRAO.find(m => m.id === novaFicha.medidaCaseiraId) || MEDIDAS_CASEIRAS_PADRAO[1];

    const equipArray = novaFicha.equipamentosUtilizados
      ? novaFicha.equipamentosUtilizados.split(',').map(s => s.trim()).filter(Boolean)
      : ['Chapa / Fogão Profissional', 'Termômetro Espeto Calibrado'];

    const novaReceitaCriada = {
      id: Date.now(),
      nome: novaFicha.nome,
      categoria: novaFicha.categoria,
      tempoPreparo: novaFicha.tempoPreparo || '20 min',
      rendimentoKg: parseFloat((porcaoG / 1000).toFixed(2)),
      rendimentoPorcoes: 1,
      pesoPorcaoGramas: porcaoG,
      medidaCaseira: `${medidaObj.nome} (${porcaoG}g)`,
      fatorCoccao: 0.90,
      temperaturaFinal: novaFicha.temperaturaFinal,
      limiteCriticoPCC: novaFicha.limiteCriticoPCC,
      regraResfriamento: novaFicha.regraResfriamento,
      validadePosPreparo: novaFicha.validadePosPreparo,
      instrucoesArmazenamento: novaFicha.instrucoesArmazenamento,
      precoVenda: pv,
      markupPraticado: markup,
      alergenicos: alergenosConsolidados.length > 0 ? alergenosConsolidados : ['Não identificados'],
      alergenicosPodeConter: novaFicha.alergenosPodeConter,
      contemGluten: contemGlutenConsolidado,
      contemLactose: contemLactoseConsolidado,
      lupaRotulagem: nutricaoCalculada.lupaRotulagem,
      nutricao: {
        por100g: nutricaoCalculada.por100g,
        porPorcao: nutricaoCalculada.porPorcao,
        percentualVD: nutricaoCalculada.percentualVD
      },
      ingredientes: novaFicha.ingredientes.map(i => ({
        nome: i.nome,
        fonte: i.fonte || 'TACO / Estoque',
        pesoBruto: parseFloat(i.pesoBruto) || 0.1,
        pesoLiquido: parseFloat(i.pesoLiquido) || 0.1,
        fatorCorrecao: parseFloat(i.fatorCorrecao) || 1.0,
        unidade: i.unidade || 'KG',
        custoKg: parseFloat(i.custoUnitario) || 20.0,
        subtotal: parseFloat(i.subtotal) || 2.0
      })),
      passosPreparo: novaFicha.passosPreparo.filter(p => p.trim() !== ''),
      equipamentosUtilizados: equipArray
    };

    if (novaFicha.idEmEdicao) {
      const atualizadas = receitas.map(r => r.id === novaFicha.idEmEdicao ? { ...novaReceitaCriada, id: r.id } : r);
      setReceitas(atualizadas);
      setMostrarModalNovaFicha(false);
      alert(`Ficha Técnica "${novaReceitaCriada.nome}" atualizada com sucesso!`);
    } else {
      setReceitas([novaReceitaCriada, ...receitas]);
      setMostrarModalNovaFicha(false);
      alert('Ficha Técnica & Tabela Nutricional cadastradas com sucesso via TACO/TBCA!');
    }
  };

  // Abrir Compositor de Pratos Montados ("Juntar Receitas / PREPs")
  const handleAbrirCompositorReceitas = () => {
    setNovaFicha({
      idEmEdicao: null,
      nome: 'Prato Composto Montado Especial',
      categoria: 'Pratos Principais',
      tempoPreparo: '10 min',
      pesoPorcaoGramas: 400,
      medidaCaseiraId: 'prato_raso',
      precoVenda: '',
      temperaturaFinal: '≥ 74°C no Centro Geométrico por 2 min',
      limiteCriticoPCC: 'Homogeneização e montagem com utensílios sanitizados. Consumo imediato.',
      regraResfriamento: 'Resfriamento rápido: 60°C para 10°C em até 2 horas e até 4°C em mais 4 horas (RDC 216/04).',
      validadePosPreparo: 'Consumo imediato pós-montagem',
      instrucoesArmazenamento: 'Conservar preparações de base sob refrigeração (< 4°C) até a montagem.',
      ingredientes: [
        {
          idInsumo: 'rec_4',
          nome: '[Sub-receita] Molho Pomodoro Rústico Clássico PREP',
          fonte: 'Sub-receita / Mise en Place',
          unidade: 'KG',
          custoUnitario: 14.75,
          fatorCorrecaoPadrao: 1.00,
          pesoBruto: 0.10,
          pesoLiquido: 0.10,
          fatorCorrecao: 1.00,
          subtotal: 1.48
        }
      ],
      passosPreparo: [
        'Mise en place das sub-receitas e preparações refrigeradas.',
        'Montagem harmonizada e pesagem da porção final.',
        'Finalização com molho e serviço imediato ao cliente.'
      ],
      equipamentosUtilizados: 'Balcão de Montagem Inox, Balança Digital, Pinças Culinárias',
      alergenosSelecionados: [],
      alergenosPodeConter: [],
      contemGlutenManual: false,
      contemLactoseManual: false
    });
    setPassoModal(1);
    setMostrarModalNovaFicha(true);
  };

  const [cardLegendaExpandido, setCardLegendaExpandido] = useState(true);

  const categoriasDisponiveis = [
    { id: 'todos', nome: 'Ver Tudo', cor: 'bg-slate-100 text-slate-800 border-slate-300' },
    { id: 'Pratos Principais', nome: 'Pratos Principais', cor: 'bg-amber-50 text-amber-900 border-amber-200' },
    { id: 'Burgers & Lanches', nome: 'Burgers & Lanches', cor: 'bg-orange-50 text-orange-900 border-orange-200' },
    { id: 'Saladas & Entradas', nome: 'Saladas & Entradas', cor: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
    { id: 'PREPS & Molhos', nome: 'PREPS & Sub-receitas', cor: 'bg-purple-50 text-purple-900 border-purple-200' },
    { id: 'Massas & Forno', nome: 'Massas & Forno', cor: 'bg-blue-50 text-blue-900 border-blue-200' },
    { id: 'Sobremesas', nome: 'Sobremesas & Confeitaria', cor: 'bg-pink-50 text-pink-900 border-pink-200' }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Topo do Módulo com Identificação Regulatória */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
            Fichas Técnicas • RDC 429/20, IN 75/20, RDC 727/22, RDC 216/04 & Bases TACO/TBCA
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1 tracking-tight">
            Fichas Técnicas Integradas & Engenharia de Cardápio
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Custo Proporcional dos Insumos, Fator de Correção (FC), Modo de Preparo com PCC Térmico e Rótulo Oficial ANVISA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {isManipulador ? (
            <span className="px-3 py-1.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <ChefHat size={14} className="text-[#b86e00]" />
              Modo Operacional: Porcionamento & PCC
            </span>
          ) : (
            <>
              <button 
                onClick={handleAbrirCompositorReceitas}
                className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold rounded-xl text-xs border border-purple-200 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                title="Combinar preps e receitas de base em um prato montado"
              >
                <FolderPlus size={15} /> Juntar Receitas (PREPs)
              </button>

              <button 
                onClick={handleAbrirNovaFicha}
                className="px-4 py-2 brand-gradient hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} /> Cadastrar Nova Ficha
              </button>
            </>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CARD CONSOLIDADO DE ALÉRGENOS & ROTULAGEM MANDATÓRIA (RDC 727/22 & LEI 10.674/03) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold border border-rose-200">
              <BookOpen size={19} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                Guia Oficial de Alérgenos & Rotulagem Mandatória
                <span className="text-[10px] font-bold text-rose-800 bg-rose-100/70 px-2 py-0.5 rounded-full border border-rose-200">
                  RDC 727/22 • Lei 10.674/03
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Padrões regulamentares de declaração de alérgenos diretos, glúten e rotulagem para segurança alimentar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCardLegendaExpandido(!cardLegendaExpandido)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer transition-colors"
              title={cardLegendaExpandido ? 'Recolher Legendas' : 'Expandir Legendas'}
            >
              <ChevronDown size={16} className={`transition-transform duration-200 ${cardLegendaExpandido ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {cardLegendaExpandido && (
          <div className="space-y-4 animate-fadeIn">
            {/* ALÉRGENOS & RÓTULO (RDC 727/22 & LEI 10.674/03) */}
            <div className="p-3.5 bg-rose-50/40 rounded-xl border border-rose-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle size={14} className="text-rose-600" />
                  Declarações Mandatórias de Alérgenos & Glúten (RDC ANVISA 727/2022 & Lei 10.674/2003)
                </span>
                <span className="text-[10px] font-bold text-rose-800 bg-white px-2 py-0.5 rounded border border-rose-200">
                  Alerta de Segurança Alimentar
                </span>
              </div>

              {/* Badges de Selos com Cores Oficiais */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-rose-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-rose-600 text-white font-black text-[9px] flex items-center justify-center shrink-0">
                    G
                  </span>
                  <div>
                    <strong className="block text-[11px] text-rose-950 font-extrabold leading-tight">CONTÉM GLÚTEN</strong>
                    <span className="text-[9px] text-slate-500 block">Trigo, centeio, cevada, aveia</span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-emerald-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-black text-[8px] flex items-center justify-center shrink-0">
                    NCG
                  </span>
                  <div>
                    <strong className="block text-[11px] text-emerald-950 font-extrabold leading-tight">NÃO CONTÉM GLÚTEN</strong>
                    <span className="text-[9px] text-slate-500 block">Isento e sem contato cruzado</span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-blue-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-black text-[9px] flex items-center justify-center shrink-0">
                    L
                  </span>
                  <div>
                    <strong className="block text-[11px] text-blue-950 font-extrabold leading-tight">CONTÉM LACTOSE</strong>
                    <span className="text-[9px] text-slate-500 block">Leite e derivados (≥ 100mg/100g)</span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-emerald-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[8px] flex items-center justify-center shrink-0 border border-emerald-300">
                    NCL
                  </span>
                  <div>
                    <strong className="block text-[11px] text-emerald-900 font-extrabold leading-tight">NÃO CONTÉM LACTOSE</strong>
                    <span className="text-[9px] text-slate-500 block">Teor ≤ 10mg/100g ou ausência</span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-amber-200 flex items-center gap-2 col-span-2 sm:col-span-1">
                  <span className="w-5 h-5 rounded-full bg-amber-500 text-white font-black text-[8px] flex items-center justify-center shrink-0">
                    PC
                  </span>
                  <div>
                    <strong className="block text-[11px] text-amber-950 font-extrabold leading-tight">PODE CONTER</strong>
                    <span className="text-[9px] text-slate-500 block">Contato cruzado involuntário</span>
                  </div>
                </div>
              </div>

              {/* Badges de Grupos de Alérgenos Diretos */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { sigla: 'CRUST', nome: 'Crustáceos (Camarão, Lagosta, Siri)' },
                  { sigla: 'PEIX', nome: 'Peixes (Salmão, Atum, Tilápia)' },
                  { sigla: 'OVO', nome: 'Ovos e Derivados' },
                  { sigla: 'AMEND', nome: 'Amendoim' },
                  { sigla: 'SOJA', nome: 'Soja e Derivados' },
                  { sigla: 'CAST', nome: 'Castanhas, Nozes, Pistaches, Amêndoas' }
                ].map((al, idx) => (
                  <span key={idx} className="bg-white px-2 py-1 rounded-md border border-rose-200 text-[10px] text-rose-950 font-bold flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    {al.nome}
                  </span>
                ))}
              </div>

              {/* Texto Regulamentar Exibido Apenas para Nutricionista e Gestor */}
              {!isManipulador && (
                <div className="bg-white p-2.5 rounded-lg border border-rose-100 text-[10px] space-y-1">
                  <span className="font-extrabold text-rose-900 block uppercase">
                    18 Alérgenos de Declaração Mandatória (RDC 727/2022 Anexo):
                  </span>
                  <p className="text-slate-600 leading-relaxed font-medium">
                    Trigo, Centeio, Cevada, Aveia e suas estirpes hibridizadas • Crustáceos • Ovos • Peixes • Amendoim • Soja • Leites de todas as espécies de mamíferos • Amêndoa • Avelãs • Castanha-de-caju • Castanha-do-brasil • Macadâmias • Nozes • Pecãs • Pistaches • Pinoli • Castanhas • Látex natural.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Navegação Superior Principal: Minhas Receitas vs Banco de Insumos */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setModoVisualizacaoGeral('receitas')}
          className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
            modoVisualizacaoGeral === 'receitas'
              ? 'border-[#b86e00] text-[#b86e00] bg-amber-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <UtensilsCrossed size={15} />
          <span>Minhas Receitas & PREPs ({receitas.length})</span>
        </button>

        {!isManipulador && (
          <button
            onClick={() => setModoVisualizacaoGeral('banco_insumos')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
              modoVisualizacaoGeral === 'banco_insumos'
                ? 'border-[#b86e00] text-[#b86e00] bg-amber-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Database size={15} />
            <span>Banco de Insumos TACO/TBCA & Próprios ({ingredientesCustomizados.length + BANCO_INSUMOS_REFERENCIA.length})</span>
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODO 2: BANCO DE INSUMOS & MEUS INSUMOS (ESTILO TABELA & FICHA) */}
      {/* ========================================================================= */}
      {modoVisualizacaoGeral === 'banco_insumos' && (
        <BancoInsumosTab
          ingredientesCustomizados={ingredientesCustomizados}
          onAbrirModalNovoInsumo={() => setMostrarModalNovoInsumo(true)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODO 1: RECEITAS, PREPS & PASTAS DE CATEGORIAS */}
      {/* ========================================================================= */}
      {modoVisualizacaoGeral === 'receitas' && (
        <div className="space-y-5">
          {/* Pastas Visuais de Categorias (Inspirado no Tabela & Ficha Frame 012 & 013) */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Filtrar por Pasta / Categoria do Cardápio:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {categoriasDisponiveis.map((cat) => {
                const qtd = cat.id === 'todos' 
                  ? receitas.length 
                  : receitas.filter(r => r.categoria === cat.id).length;
                const selecionada = categoriaFiltro === cat.id;

                return (
                  <button
                    key={cat.id}
                    onClick={() => setCategoriaFiltro(cat.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${cat.cor} ${
                      selecionada ? 'ring-2 ring-[#b86e00] shadow-sm' : 'hover:opacity-90 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <Folder size={16} className={selecionada ? 'text-[#b86e00]' : 'text-slate-500'} />
                      <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-white/80 border border-slate-200">
                        {qtd}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-extrabold block truncate leading-tight">
                        {cat.nome}
                      </span>
                      <span className="text-[9px] text-slate-500 block">
                        {qtd === 1 ? '1 receita' : `${qtd} receitas`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Caixa Informativa com Padrões Científicos da Gastronomia & Nutrição */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-bold text-[#b86e00]">
              <BookOpen size={16} />
              <span>Diretrizes Regulatórias e Científicas Integradas (Bases TACO / TBCA / ANVISA):</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-[11px] text-slate-700">
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">1. Custo Rigorosamente Proporcional:</strong>
                O custo no prato é dado por <span className="font-mono font-bold text-amber-900">PB × Custo/kg</span>. Sem custos avulsos arbitrários — vinculado ao saldo de insumos do estoque.
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">2. Ficha Operacional & PCC Sanitário:</strong>
                Modo de preparo padronizado, equipamentos homologados e verificação térmica no centro geométrico (≥ 74°C carnes inteiras / ≥ 71°C moídas).
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">3. Tabela Nutricional (RDC 429/20):</strong>
                Composição calculada automaticamente pelas tabelas TACO (UNICAMP) e TBCA (USP), por 100g e porção, com avaliação da Lupa Frontal (IN 75/20).
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-200/70">
                <strong className="text-amber-900 block mb-0.5">4. Alérgenos Oficiais (RDC 727/22):</strong>
                Detecção automática das 18 classes de alérgenos da ANVISA a partir dos ingredientes, com alertas de contaminação cruzada e rotulagem de glúten e lactose.
              </div>
            </div>
          </div>

          {/* Busca e Resumo */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Buscar por nome do prato ou ingrediente..." 
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-[#ff9d0a]"
              />
            </div>

            <span className="text-xs font-semibold text-slate-500">
              {receitas.length} fichas técnicas com tabela nutricional, PCC sanitário e CMV proporcional
            </span>
          </div>

      {/* Lista de Fichas Técnicas */}
      <div className="space-y-4">
        {receitas
          .filter(r => {
            const atendeBusca = r.nome.toLowerCase().includes(busca.toLowerCase()) || 
              r.categoria.toLowerCase().includes(busca.toLowerCase());
            if (!atendeBusca) return false;
            if (categoriaFiltro !== 'todos' && r.categoria !== categoriaFiltro) return false;
            return true;
          })
          .map((receita) => {
            const custoTotal = (receita.ingredientes || []).reduce((acc, ing) => acc + (parseFloat(ing.subtotal) || 0), 0);
            const precoVenda = parseFloat(receita.precoVenda) || 0;
            const cmvPercentual = precoVenda > 0 ? ((custoTotal / precoVenda) * 100).toFixed(1) : '0.0';
            const lucroBruto = (precoVenda - custoTotal).toFixed(2);
            const cmvAlto = parseFloat(cmvPercentual) > 33.0;
            const aberta = receitaExpandida === receita.id;
            const abaAtiva = getAbaReceita(receita.id);
            const isPrep = receita.nome.includes('PREP') || receita.categoria.includes('PREPS');

            return (
              <div 
                key={receita.id} 
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all"
              >
                {/* Header da Receita */}
                <div 
                  onClick={() => toggleExpand(receita.id)}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 border-b border-slate-100"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold text-[#b86e00] bg-[#ffefd6] px-2 py-0.5 rounded border border-[#ffce85]">
                        {receita.categoria}
                      </span>
                      {isPrep && (
                        <span className="text-[9px] font-black tracking-wider text-purple-700 bg-purple-100 px-2 py-0.5 rounded border border-purple-200 uppercase">
                          PREP • Sub-receita
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 font-medium">
                        Porção: {receita.pesoPorcaoGramas}g ({receita.medidaCaseira}) • Tempo: {receita.tempoPreparo}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 tracking-tight">{receita.nome}</h3>
                  </div>

                  {/* Indicadores: Gerenciais para Gestor/Nutricionista vs Operacionais para Manipulador */}
                  {isManipulador ? (
                    <div className="flex items-center gap-3 self-start sm:self-auto">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">Rendimento</span>
                        <span className="text-xs font-bold text-slate-800">{receita.rendimentoPorcoes || 1} porção</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">PCC Térmico</span>
                        <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          ≥ 74°C Centro
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEtiquetaModalReceita(receita);
                        }}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs flex items-center gap-1 border border-rose-200 transition-colors cursor-pointer"
                        title="Imprimir Rótulo & Etiqueta de Embalagem"
                      >
                        <Tag size={12} /> Etiqueta
                      </button>
                      <ChevronDown 
                        size={18} 
                        className={`text-slate-400 transition-transform duration-200 ${aberta ? 'rotate-180' : ''}`} 
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 sm:gap-4 self-start sm:self-auto">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">Preço Venda</span>
                        <span className="text-sm font-bold text-slate-800">R$ {(receita.precoVenda || 0).toFixed(2)}</span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">Custo CMV</span>
                        <span className="text-sm font-bold text-[#b86e00]">R$ {(custoTotal || 0).toFixed(2)}</span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">CMV %</span>
                        <span className={`text-sm font-extrabold px-2 py-0.5 rounded ${
                          cmvAlto ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {cmvPercentual}%
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEtiquetaModalReceita(receita);
                        }}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs flex items-center gap-1 border border-rose-200 transition-colors cursor-pointer"
                        title="Imprimir Rótulo & Etiqueta de Embalagem"
                      >
                        <Tag size={12} /> Etiqueta
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAbrirEdicaoFicha(receita);
                        }}
                        className="px-3 py-1 bg-amber-50 hover:bg-amber-100 text-[#b86e00] font-bold rounded-xl text-xs flex items-center gap-1 border border-amber-200 transition-colors cursor-pointer"
                      >
                        <Edit3 size={12} /> Editar
                      </button>

                      <ChevronDown 
                        size={18} 
                        className={`text-slate-400 transition-transform duration-200 ${aberta ? 'rotate-180' : ''}`} 
                      />
                    </div>
                  )}
                </div>

                {/* Conteúdo Detalhado com Navegação em Sub-Abas */}
                {aberta && (
                  <div className="p-5 bg-white space-y-5">
                    {/* Botões de Seleção de Sub-Aba com RBAC */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div className="flex flex-wrap gap-2">
                        {!isManipulador && (
                          <button
                            onClick={() => setAbaReceita(receita.id, 'gerencial')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                              abaAtiva === 'gerencial'
                                ? 'bg-[#b86e00] text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            <DollarSign size={13} /> Ficha Gerencial (FC/CMV)
                          </button>
                        )}

                        <button
                          onClick={() => setAbaReceita(receita.id, 'operacional')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            abaAtiva === 'operacional'
                              ? 'bg-[#b86e00] text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <ChefHat size={13} /> Ficha Operacional (PCC)
                        </button>

                        <button
                          onClick={() => setAbaReceita(receita.id, 'nutricional')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            abaAtiva === 'nutricional'
                              ? 'bg-[#b86e00] text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <FileSpreadsheet size={13} /> Tabela ANVISA (RDC 429)
                        </button>

                        {!isManipulador && (
                          <button
                            onClick={() => setAbaReceita(receita.id, 'margens')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                              abaAtiva === 'margens'
                                ? 'bg-[#b86e00] text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            <PieChartIcon size={13} /> Precificação & Margens
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEtiquetaModalReceita(receita)}
                          className="text-xs font-bold text-rose-700 hover:text-rose-800 flex items-center gap-1 px-3 py-1.5 border border-rose-300 bg-rose-50 hover:bg-rose-100 rounded-xl cursor-pointer transition-colors"
                        >
                          <Tag size={13} /> Emitir Etiqueta
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAbrirEdicaoFicha(receita)}
                          className="text-xs font-bold text-[#b86e00] hover:text-[#995b00] flex items-center gap-1 px-3 py-1.5 border border-amber-300 bg-amber-50 hover:bg-amber-100 rounded-xl cursor-pointer transition-colors"
                        >
                          <Edit3 size={13} /> Editar Ficha
                        </button>
                      </div>
                    </div>

                    {/* Micro-Legenda Operacional Discreta ao Abrir a Ficha Técnica */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 px-3.5 bg-[#faf8f5] border border-slate-200/90 rounded-xl text-[11px] text-slate-600 shadow-2xs">
                      <span className="font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                        <Scale size={13} className="text-[#b86e00]" /> Legenda de Pesos & Fatores:
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <strong className="text-[#b86e00] font-black">PB:</strong> Peso Bruto (como comprado c/ aparas)
                      </span>
                      <span className="text-slate-300 hidden sm:inline">•</span>
                      <span className="inline-flex items-center gap-1">
                        <strong className="text-emerald-700 font-black">PL:</strong> Peso Líquido (aproveitado limpo)
                      </span>
                      <span className="text-slate-300 hidden sm:inline">•</span>
                      <span className="inline-flex items-center gap-1">
                        <strong className="text-indigo-700 font-black">FC:</strong> Fator de Correção (<span className="font-mono text-slate-500">PB ÷ PL</span>)
                      </span>
                      <span className="text-slate-300 hidden sm:inline">•</span>
                      <span className="inline-flex items-center gap-1">
                        <strong className="text-purple-700 font-black">FCc:</strong> Fator de Cocção (<span className="font-mono text-slate-500">Cozido ÷ PL</span>)
                      </span>
                      {!isManipulador && (
                        <>
                          <span className="text-slate-300 hidden sm:inline">•</span>
                          <span className="inline-flex items-center gap-1">
                            <strong className="text-slate-700 font-black">Part. %:</strong> % no peso total
                          </span>
                          <span className="text-slate-300 hidden sm:inline">•</span>
                          <span className="inline-flex items-center gap-1">
                            <strong className="text-slate-700 font-black">CMV:</strong> Custo Insumos ÷ Preço Venda
                          </span>
                        </>
                      )}
                    </div>

                    {/* ============================================================== */}
                    {/* SUB-ABA 1: FICHA GERENCIAL & CUSTOS (FC / PB / PL / CMV) */}
                    {/* ============================================================== */}
                    {abaAtiva === 'gerencial' && (
                      <div className="space-y-4">
                        {/* Métricas Financeiras da Receita */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="bg-[#faf8f5] p-3 rounded-xl border border-slate-200">
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Custo dos Insumos</span>
                            <span className="text-base font-black text-[#b86e00]">R$ {(custoTotal || 0).toFixed(2)}</span>
                            <span className="text-[10px] text-slate-500 block">Proporcional ao peso bruto</span>
                          </div>

                          <div className="bg-[#faf8f5] p-3 rounded-xl border border-slate-200">
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Preço Cardápio</span>
                            <span className="text-base font-black text-slate-900">R$ {(receita.precoVenda || 0).toFixed(2)}</span>
                            <span className="text-[10px] text-slate-500 block">Preço de venda bruto</span>
                          </div>

                          <div className="bg-[#faf8f5] p-3 rounded-xl border border-slate-200">
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Lucro Bruto</span>
                            <span className="text-base font-black text-emerald-700">R$ {lucroBruto}</span>
                            <span className="text-[10px] text-emerald-600 font-medium block">Margem unitária</span>
                          </div>

                          <div className="bg-[#faf8f5] p-3 rounded-xl border border-slate-200">
                            <span className="text-[10px] text-slate-400 font-bold block uppercase">Markup Multiplicador</span>
                            <span className="text-base font-black text-slate-800">{(receita.markupPraticado || 0).toFixed(2)}x</span>
                            <span className="text-[10px] text-slate-500 block">Preço / Custo Insumo</span>
                          </div>
                        </div>

                        {/* Tabela de Insumos com Fator de Correção e % de Participação */}
                        <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                          {(() => {
                            const pesoBrutoTotal = receita.ingredientes.reduce((acc, i) => acc + (parseFloat(i.pesoBruto) || 0), 0);
                            return (
                              <table className="w-full text-left text-xs divide-y divide-slate-200">
                                <thead className="bg-[#faf8f5] text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                                  <tr>
                                    <th className="py-2.5 px-3">Ingrediente da Receita</th>
                                    <th className="py-2.5 px-2">Base Fonte</th>
                                    <th className="py-2.5 px-2 text-center">Peso Bruto (PB)</th>
                                    <th className="py-2.5 px-2 text-center">Part. %</th>
                                    <th className="py-2.5 px-2 text-center">Peso Líquido (PL)</th>
                                    <th className="py-2.5 px-2 text-center">Fator Correção (FC)</th>
                                    <th className="py-2.5 px-3 text-right">Custo Unitário</th>
                                    <th className="py-2.5 px-3 text-right">Custo Proporcional</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white">
                                  {receita.ingredientes.map((ing, idx) => {
                                    const partPct = pesoBrutoTotal > 0 ? (((parseFloat(ing.pesoBruto) || 0) / pesoBrutoTotal) * 100).toFixed(1) : '0.0';
                                    return (
                                      <tr key={idx} className="hover:bg-slate-50/50">
                                        <td className="py-2.5 px-3">
                                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                            {ing.nome}
                                            {ing.contemGluten && (
                                              <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[8px] flex items-center justify-center shrink-0" title="Contém Glúten">G</span>
                                            )}
                                            {ing.contemLactose && (
                                              <span className="w-4 h-4 rounded-full bg-blue-500 text-white font-black text-[8px] flex items-center justify-center shrink-0" title="Contém Lactose">L</span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-2 text-[10px] text-slate-500 font-semibold">
                                          <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                            {ing.fonte || 'TACO'}
                                          </span>
                                        </td>
                                        <td className="py-2.5 px-2 text-center font-medium text-slate-600">
                                          {ing.pesoBruto} {ing.unidade}
                                        </td>
                                        <td className="py-2.5 px-2 text-center">
                                          <span className="text-[10px] font-black text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                            {partPct}%
                                          </span>
                                        </td>
                                        <td className="py-2.5 px-2 text-center font-bold text-slate-800">
                                          {ing.pesoLiquido} {ing.unidade}
                                        </td>
                                        <td className="py-2.5 px-2 text-center">
                                          <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                                            (ing.fatorCorrecao || 1) > 1.20 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                                          }`}>
                                            {(ing.fatorCorrecao || 1).toFixed(2)}
                                          </span>
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-medium text-slate-600">
                                          R$ {(ing.custoKg || 0).toFixed(2)}/{ing.unidade || 'UN'}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                                          R$ {(ing.subtotal || 0).toFixed(2)}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot className="bg-[#faf8f5] font-bold text-slate-800">
                                  <tr>
                                    <td colSpan={7} className="py-2.5 px-3 text-right text-[11px] uppercase tracking-wider text-slate-500">
                                      Custo Total dos Insumos por Porção (CMV Unitário):
                                    </td>
                                    <td className="py-2.5 px-3 text-right text-xs text-[#b86e00]">
                                      R$ {(custoTotal || 0).toFixed(2)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            );
                          })()}
                        </div>
                        <p className="text-[10px] text-slate-400">
                          * <strong>Custo Proporcional Seguro:</strong> Calculado matematicamente como <span className="font-mono text-slate-600">PB × Custo Unitário</span>. Percentual de participação baseado no peso total dos insumos (padrão Tabela & Ficha).
                        </p>
                      </div>
                    )}

                    {/* ============================================================== */}
                    {/* SUB-ABA 2: FICHA OPERACIONAL & PONTOS CRÍTICOS DE CONTROLE (PCC) */}
                    {/* ============================================================== */}
                    {abaAtiva === 'operacional' && (
                      <div className="space-y-4">
                        {/* Parâmetros Sanitários Críticos com Ícone Thermometer Corrigido */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                            <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Thermometer size={14} className="text-[#b86e00]" /> Ponto Crítico de Controle (PCC Térmico)
                            </span>
                            <p className="text-xs font-bold text-slate-900">{receita.temperaturaFinal}</p>
                            <p className="text-[11px] text-slate-600 leading-tight">
                              {receita.limiteCriticoPCC || 'Aferição mandatória no centro térmico.'}
                            </p>
                            <span className="text-[10px] text-amber-800 font-semibold block pt-1 border-t border-amber-200/50">
                              Base: RDC 216/04 & Portaria S/IVISA-RIO 002/20
                            </span>
                          </div>

                          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-slate-200 space-y-1.5">
                            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                              <Scale size={14} className="text-slate-500" /> Rendimento & Porcionamento
                            </span>
                            <p className="text-xs font-bold text-slate-900">{receita.pesoPorcaoGramas}g líquido ({receita.medidaCaseira})</p>
                            <p className="text-[11px] text-slate-600">
                              Fator de Cocção (FCc): <strong className="text-slate-800">{(receita.fatorCoccao || 1).toFixed(2)}</strong> (mede variação de peso na cocção).
                            </p>
                            <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-200/50">
                              Rendimento porção: 1 individual
                            </span>
                          </div>

                          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-slate-200 space-y-1.5">
                            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                              <Clock size={14} className="text-slate-500" /> Validade & Resfriamento (POP-05)
                            </span>
                            <p className="text-xs font-bold text-slate-900">{receita.validadePosPreparo}</p>
                            <p className="text-[11px] text-slate-600 leading-tight">
                              {receita.regraResfriamento || 'Resfriamento rápido: 60°C para 10°C em até 2h.'}
                            </p>
                            <span className="text-[10px] text-slate-500 block pt-1 border-t border-slate-200/50">
                              {receita.instrucoesArmazenamento}
                            </span>
                          </div>
                        </div>

                        {/* Tabela de Pesagem dos Insumos da Cozinha (PB e PL para Manipulação) */}
                        <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-2xs">
                          <div className="bg-[#faf8f5] px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                              <Scale size={14} className="text-[#b86e00]" /> Insumos & Pesagens para Preparo (Cozinha)
                            </span>
                            <span className="text-[10px] text-slate-500 font-medium">
                              PB = Peso Bruto (como comprado) • PL = Peso Líquido (após limpeza)
                            </span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs divide-y divide-slate-200">
                              <thead className="bg-[#faf8f5] text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                                <tr>
                                  <th className="py-2.5 px-3">Ingrediente</th>
                                  <th className="py-2.5 px-2 text-center">Peso Bruto (PB)</th>
                                  <th className="py-2.5 px-2 text-center">Peso Líquido (PL)</th>
                                  <th className="py-2.5 px-2 text-center">Fator Correção (FC)</th>
                                  <th className="py-2.5 px-3 text-left">Alérgenos / Glúten</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 bg-white">
                                {receita.ingredientes.map((ing, idx) => (
                                  <tr key={idx} className="hover:bg-slate-50/50">
                                    <td className="py-2.5 px-3 font-bold text-slate-800">
                                      {ing.nome}
                                    </td>
                                    <td className="py-2.5 px-2 text-center font-medium text-slate-600">
                                      {ing.pesoBruto} {ing.unidade}
                                    </td>
                                    <td className="py-2.5 px-2 text-center font-bold text-emerald-800">
                                      {ing.pesoLiquido} {ing.unidade}
                                    </td>
                                    <td className="py-2.5 px-2 text-center">
                                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                        ing.fatorCorrecao > 1.20 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                                      }`}>
                                        {ing.fatorCorrecao.toFixed(2)}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-[10px]">
                                      <div className="flex items-center gap-1">
                                        {ing.contemGluten && (
                                          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-black text-[9px]">GLÚTEN</span>
                                        )}
                                        {ing.contemLactose && (
                                          <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-black text-[9px]">LACTOSE</span>
                                        )}
                                        {!ing.contemGluten && !ing.contemLactose && (
                                          <span className="text-slate-400 font-medium">Sem alérgenos</span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Equipamentos Utilizados */}
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                          <span className="text-[11px] font-bold text-slate-700 block mb-1.5">
                            Equipamentos e Utensílios Homologados para Esta Preparação:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {receita.equipamentosUtilizados.map((eq, i) => (
                              <span key={i} className="text-[10px] font-semibold bg-white text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                                {eq}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Modo de Preparo Passo a Passo */}
                        <div className="border border-slate-200/80 rounded-xl p-4 space-y-3 bg-white">
                          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                            <ChefHat size={15} className="text-[#b86e00]" /> Modo de Preparo e Instruções Técnicas da Cozinha:
                          </h4>
                          <div className="space-y-2">
                            {receita.passosPreparo.map((passo, idx) => (
                              <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                                <span className="w-5 h-5 rounded-full bg-[#ffefd6] text-[#b86e00] font-black flex items-center justify-center shrink-0 text-[10px] border border-[#ffce85]">
                                  {idx + 1}
                                </span>
                                <p className="leading-relaxed font-medium">{passo}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ============================================================== */}
                    {/* SUB-ABA 3: TABELA NUTRICIONAL OFICIAL ANVISA (RDC 429/20 & IN 75/20) */}
                    {/* ============================================================== */}
                    {abaAtiva === 'nutricional' && (
                      <div className="space-y-4">
                        <TabelaNutricionalAnvisa
                          nutricao={receita.nutricao}
                          pesoPorcaoGramas={receita.pesoPorcaoGramas}
                          medidaCaseira={receita.medidaCaseira}
                          lupaRotulagem={receita.lupaRotulagem}
                        />

                        {/* Declarações Obrigatórias de Alérgenos e Glúten (RDC 727/2022) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                          <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200 space-y-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
                              <AlertTriangle size={13} /> Declaração de Alérgenos (RDC 727/22)
                            </span>
                            <div className="space-y-1">
                              {receita.alergenicos.map((alerg, idx) => (
                                <span key={idx} className="block text-[11px] font-bold text-rose-900 bg-white p-1.5 rounded-lg border border-rose-200">
                                  ALÉRGICOS: CONTÉM {alerg.toUpperCase()}
                                </span>
                              ))}
                              {receita.alergenicosPodeConter && receita.alergenicosPodeConter.length > 0 && (
                                receita.alergenicosPodeConter.map((apc, idx) => (
                                  <span key={`pc-${idx}`} className="block text-[10px] font-medium text-amber-900 bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                                    ALÉRGICOS: PODE CONTER {apc.toUpperCase()}
                                  </span>
                                ))
                              )}
                            </div>
                          </div>

                          <div className="p-3.5 rounded-xl bg-[#faf8f5] border border-slate-200 space-y-2 text-xs">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 block uppercase">Glúten (Lei 10.674/03)</span>
                              <strong className={`text-xs font-bold ${receita.contemGluten ? 'text-amber-800' : 'text-emerald-800'}`}>
                                {receita.contemGluten ? 'CONTÉM GLÚTEN' : 'NÃO CONTÉM GLÚTEN'}
                              </strong>
                            </div>

                            <div>
                              <span className="text-[10px] font-bold text-slate-400 block uppercase">Lactose (RDC 727/22)</span>
                              <strong className={`text-xs font-bold ${receita.contemLactose ? 'text-amber-800' : 'text-emerald-800'}`}>
                                {receita.contemLactose ? 'CONTÉM LACTOSE' : 'NÃO CONTÉM LACTOSE'}
                              </strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ============================================================== */}
                    {/* SUB-ABA 4: PRECIFICAÇÃO, MARGENS & BREAK-EVEN (ESTILO TABELA & FICHA) */}
                    {/* ============================================================== */}
                    {abaAtiva === 'margens' && (
                      <GraficoMargensCMV
                        custoInsumosTotal={custoTotal}
                        precoVendaAtual={receita.precoVenda}
                        rendimentoKg={receita.rendimentoKg}
                        rendimentoPorcoes={receita.rendimentoPorcoes}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
      </div>
        </div>
      )}

      {/* Modal de Impressão de Etiqueta Adesiva RDC 429/727 */}
      <EtiquetaEmbalagemModal
        receita={etiquetaModalReceita}
        aberto={!!etiquetaModalReceita}
        aoFechar={() => setEtiquetaModalReceita(null)}
      />

      {/* ========================================================================= */}
      {/* MODAL CADASTRAR NOVA FICHA TÉCNICA - WIZARD RESPONSIVO EM 4 ETAPAS */}
      {/* ========================================================================= */}
      {mostrarModalNovaFicha && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 my-auto max-h-[88vh] flex flex-col overflow-hidden animate-fadeIn">
            {/* 1. Header Fixo com Abas de Etapas (Wizard) */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-white shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <span className="badge-legal bg-amber-50 text-[#b86e00] border border-amber-200/70">
                    Engenharia de Cardápio • TACO / TBCA / RDC 429 & RDC 727
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                    Cadastrar Ficha Técnica, PCC & Tabela Nutricional
                  </h3>
                </div>
                <button 
                  type="button" 
                  onClick={() => setMostrarModalNovaFicha(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Barra de Navegação das Etapas */}
              <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-100 text-center text-xs">
                {[
                  { num: 1, label: '1. Identificação' },
                  { num: 2, label: '2. Insumos & Custo' },
                  { num: 3, label: '3. Alérgenos' },
                  { num: 4, label: '4. PCC & Rótulo' }
                ].map(s => (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setPassoModal(s.num)}
                    className={`py-1.5 px-1 rounded-lg font-bold text-[11px] sm:text-xs transition-all cursor-pointer ${
                      passoModal === s.num
                        ? 'bg-[#b86e00] text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Corpo do Formulário com Scroll Suave e Altura Ajustada */}
            <form onSubmit={handleSalvarNovaFicha} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* ETAPA 1: IDENTIFICAÇÃO DO PRATO E PORCIONAMENTO */}
              {passoModal === 1 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                      Etapa 1: Dados Gerais da Preparação e Porcionamento
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Defina a denominação de venda, categoria, tempo e gramatura oficial da porção.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Prato / Preparação *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: Risoto de Cogumelos com Trufas & Parmesão"
                        value={novaFicha.nome}
                        onChange={(e) => setNovaFicha({...novaFicha, nome: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Categoria do Cardápio *</label>
                      <select 
                        value={novaFicha.categoria}
                        onChange={(e) => setNovaFicha({...novaFicha, categoria: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                      >
                        <option value="Pratos Principais">Pratos Principais</option>
                        <option value="Burgers & Lanches">Burgers & Lanches</option>
                        <option value="Saladas & Entradas">Saladas & Entradas</option>
                        <option value="Sobremesas & Doces">Sobremesas & Doces</option>
                        <option value="Molhos & Bases">Molhos & Bases</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Tempo Médio de Preparo</label>
                      <input 
                        type="text" 
                        placeholder="Ex: 25 min"
                        value={novaFicha.tempoPreparo}
                        onChange={(e) => setNovaFicha({...novaFicha, tempoPreparo: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Peso Líquido da Porção (g) *</label>
                      <input 
                        type="number" 
                        required
                        placeholder="Ex: 350"
                        value={novaFicha.pesoPorcaoGramas}
                        onChange={(e) => setNovaFicha({...novaFicha, pesoPorcaoGramas: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                      />
                      <span className="text-[10px] text-slate-400 mt-0.5 block">Base para rotulagem nutricional ANVISA</span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Medida Caseira Oficial (IBGE/ANVISA)</label>
                      <select 
                        value={novaFicha.medidaCaseiraId}
                        onChange={(e) => setNovaFicha({...novaFicha, medidaCaseiraId: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                      >
                        {MEDIDAS_CASEIRAS_PADRAO.map(m => (
                          <option key={m.id} value={m.id}>{m.nome} (~{m.pesoMedioG}g)</option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Preço de Venda no Cardápio (R$) *</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        required
                        placeholder="Ex: 68.00"
                        value={novaFicha.precoVenda}
                        onChange={(e) => setNovaFicha({...novaFicha, precoVenda: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-black text-[#b86e00]"
                      />
                      <span className="text-[10px] text-slate-400 mt-0.5 block">Utilizado para calcular o CMV percentual e markup praticado</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 2: INSUMOS DA BASE OFICIAL COM CUSTO ESTRITAMENTE PROPORCIONAL */}
              {passoModal === 2 && (
                <div className="space-y-3.5 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Database size={14} className="text-[#b86e00]" /> Insumos da Receita (Base TACO / TBCA / Estoque)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        O custo é estritamente proporcional: <strong className="text-slate-800">Peso Bruto (PB) × Preço Unitário</strong>.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        type="button"
                        onClick={() => setMostrarModalNovoInsumo(true)}
                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs rounded-lg border border-blue-200 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <FolderPlus size={13} /> + Insumo Próprio
                      </button>
                      <button 
                        type="button"
                        onClick={handleAddIngrediente}
                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-[#b86e00] font-bold text-xs rounded-lg border border-amber-200 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={13} /> + Insumo Base
                      </button>
                    </div>
                  </div>

                  {/* Tabela de Insumos */}
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    <div className="grid grid-cols-12 gap-1.5 text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase px-1">
                      <span className="col-span-4">Insumo</span>
                      <span className="col-span-2 text-center">Peso Bruto (PB)</span>
                      <span className="col-span-1 text-center">FC</span>
                      <span className="col-span-2 text-center">Peso Líquido</span>
                      <span className="col-span-1 text-right">Unitário</span>
                      <span className="col-span-1 text-right">Custo</span>
                      <span className="col-span-1 text-center"></span>
                    </div>

                    {novaFicha.ingredientes.map((ing, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 items-center bg-[#faf8f5] p-2 rounded-xl border border-slate-200 text-xs">
                        <div className="col-span-4">
                          <select
                            value={ing.idInsumo}
                            onChange={(e) => handleSelectInsumoRef(idx, e.target.value)}
                            className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded bg-white font-medium"
                          >
                            <optgroup label="Sub-receitas & Preparações Base">
                              {receitas.filter(r => r.id !== novaFicha.idEmEdicao).map(rec => (
                                <option key={`rec_${rec.id}`} value={`rec_${rec.id}`}>
                                  [Sub-receita] {rec.nome} ({rec.categoria})
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Banco de Insumos TACO / TBCA / Estoque">
                              {BANCO_INSUMOS_REFERENCIA.map(ref => (
                                <option key={ref.id} value={ref.id}>
                                  {ref.nome} ({ref.fonte} • R$ {ref.custoUnitario.toFixed(2)}/{ref.unidade})
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        <div className="col-span-2">
                          <div className="flex items-center">
                            <input 
                              type="number" 
                              step="0.001" 
                              required
                              min="0.001"
                              value={ing.pesoBruto}
                              onChange={(e) => handleUpdatePesoBruto(idx, e.target.value)}
                              className="w-full px-1.5 py-1 text-[11px] border border-slate-300 rounded-l bg-white text-center font-bold"
                            />
                            <span className="bg-slate-200 text-slate-700 px-1 py-1 text-[9px] font-bold rounded-r border-y border-r border-slate-300">
                              {ing.unidade}
                            </span>
                          </div>
                        </div>

                        <div className="col-span-1">
                          <input 
                            type="number" 
                            step="0.01" 
                            required
                            min="1.0"
                            value={ing.fatorCorrecao}
                            onChange={(e) => handleUpdateFatorCorrecao(idx, e.target.value)}
                            title="Fator de Correção (FC = PB / PL)"
                            className="w-full px-1 py-1 text-[11px] border border-slate-300 rounded bg-white text-center text-slate-700"
                          />
                        </div>

                        <div className="col-span-2 text-center font-bold text-slate-800 text-[11px]">
                          {ing.pesoLiquido} {ing.unidade}
                        </div>

                        <div className="col-span-1 text-right text-[10px] text-slate-500 font-medium">
                          R$ {ing.custoUnitario.toFixed(2)}
                        </div>

                        <div className="col-span-1 text-right font-black text-amber-900 text-[11px]">
                          R$ {ing.subtotal.toFixed(2)}
                        </div>

                        <div className="col-span-1 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveIngrediente(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Resumo Financeiro da Etapa 2 */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-xs">
                    <span className="font-semibold text-slate-700">
                      Total de Insumos na Porção ({novaFicha.ingredientes.length} itens):
                    </span>
                    <div className="flex items-center gap-4">
                      <span>
                        Custo CMV: <strong className="text-[#b86e00] font-black text-sm">R$ {custoTotalNovaFicha.toFixed(2)}</strong>
                      </span>
                      {parseFloat(novaFicha.precoVenda) > 0 && (
                        <span>
                          CMV %: <strong className="font-black text-slate-900">
                            {((custoTotalNovaFicha / parseFloat(novaFicha.precoVenda)) * 100).toFixed(1)}%
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 3: ALÉRGENOS & GLÚTEN RIGOROSOS (SEM CONTRADIÇÕES) */}
              {passoModal === 3 && (
                <div className="space-y-3.5 animate-fadeIn">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                      <AlertTriangle size={14} className="text-rose-600" />
                      Etapa 3: Declaração de Alérgenos & Glúten (RDC 727/22 & Lei 10.674/03)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Conformidade biológica e jurídica estrita: produtos com trigo ou risco de traços são travados em CONTÉM GLÚTEN.
                    </p>
                  </div>

                  {/* Status Consistente de Glúten e Lactose */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      contemGlutenConsolidado
                        ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                        : 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                    }`}>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider block">Glúten (Lei 10.674/2003)</span>
                        <strong className="text-sm font-extrabold">
                          {contemGlutenConsolidado ? 'CONTÉM GLÚTEN' : 'NÃO CONTÉM GLÚTEN'}
                        </strong>
                        <span className="text-[10px] text-slate-600 block mt-0.5">
                          {contemGlutenConsolidado 
                            ? 'Detectado insumo de trigo/centeio/cevada/aveia ou risco de traços.' 
                            : 'Isento de cereais com glúten e sem contaminação cruzada.'}
                        </span>
                      </div>
                      <div className="shrink-0 text-right">
                        {contemGlutenConsolidado ? (
                          <span className="badge-legal bg-amber-200 text-amber-900 border border-amber-300 font-bold">Obrigatório</span>
                        ) : (
                          <span className="badge-legal bg-emerald-200 text-emerald-900 border border-emerald-300 font-bold">Isento</span>
                        )}
                      </div>
                    </div>

                    <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      contemLactoseConsolidado
                        ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                        : 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                    }`}>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider block">Lactose (RDC 727/2022)</span>
                        <strong className="text-sm font-extrabold">
                          {contemLactoseConsolidado ? 'CONTÉM LACTOSE' : 'NÃO CONTÉM LACTOSE'}
                        </strong>
                        <span className="text-[10px] text-slate-600 block mt-0.5">
                          {contemLactoseConsolidado 
                            ? 'Presença de leite de mamíferos ou derivados na receita.' 
                            : 'Isento de ingredientes lácteos.'}
                        </span>
                      </div>
                      <div className="shrink-0 text-right">
                        {contemLactoseConsolidado ? (
                          <span className="badge-legal bg-amber-200 text-amber-900 border border-amber-300 font-bold">Lactogênico</span>
                        ) : (
                          <span className="badge-legal bg-emerald-200 text-emerald-900 border border-emerald-300 font-bold">Sem Lactose</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* As 18 Classes Oficiais de Alérgenos */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-700 block">
                      Selecione ou confirme as classes de alérgenos da RDC 727/2022:
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                      {CATEGORIAS_ALERGENOS_RDC727.map(cat => {
                        const isAuto = alergenosDetectados.listaAlergenios.includes(cat.nome);
                        const isManual = novaFicha.alergenosSelecionados.includes(cat.nome);
                        const ativo = isAuto || isManual;
                        const podeConter = novaFicha.alergenosPodeConter.some(p => p.includes(cat.nome));

                        return (
                          <div 
                            key={cat.id}
                            className={`p-2 rounded-xl border text-[11px] flex flex-col justify-between ${
                              ativo 
                                ? 'bg-rose-50/80 border-rose-300 text-rose-950 font-bold'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <span className="leading-tight">{cat.nome}</span>
                            <div className="flex items-center gap-1.5 mt-2 pt-1 border-t border-slate-200/60">
                              <button
                                type="button"
                                onClick={() => handleToggleAlergenoManual(cat.nome)}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                  ativo ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                }`}
                              >
                                {ativo ? 'Contém' : '+ Marcar'}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleTogglePodeConter(cat.nome)}
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                                  podeConter ? 'bg-amber-600 text-white' : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                                }`}
                                title="Risco de contaminação cruzada"
                              >
                                {podeConter ? 'Pode Conter' : 'Traços'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ETAPA 4: FICHA OPERACIONAL, PCC SANITÁRIO E TABELA NUTRICIONAL */}
              {passoModal === 4 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                      <ChefHat size={14} className="text-[#b86e00]" />
                      Etapa 4: Ficha Operacional, PCC Sanitário & Prévia Nutricional
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Parâmetros térmicos obrigatórios (RDC 216/04 & POP-05) e cálculo nutricional centesimal.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Ponto Crítico de Controle (PCC Térmico) *
                      </label>
                      <select 
                        value={novaFicha.temperaturaFinal}
                        onChange={(e) => setNovaFicha({...novaFicha, temperaturaFinal: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-bold"
                      >
                        <option value="≥ 74°C no Centro Geométrico por 2 min (Carnes inteiras / Aves)">
                          ≥ 74°C no Centro Geométrico por 2 min (Carnes inteiras / Aves)
                        </option>
                        <option value="≥ 71°C no Centro dos Discos (Carnes moídas / Hambúrguer)">
                          ≥ 71°C no Centro dos Discos (Carnes moídas / Hambúrguer)
                        </option>
                        <option value="≥ 65°C Pista Quente de Exposição (por até 6 horas)">
                          ≥ 65°C Pista Quente de Exposição (por até 6 horas)
                        </option>
                        <option value="≤ 8°C Pista Fria de Exposição (por até 4 horas)">
                          ≤ 8°C Pista Fria de Exposição (por até 4 horas)
                        </option>
                        <option value="Vegetais Sanitizados ≤ 10°C / Proteínas ≥ 74°C">
                          Vegetais Sanitizados ≤ 10°C / Proteínas ≥ 74°C
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Validade & Conservação (POP-05) *</label>
                      <input 
                        type="text" 
                        required
                        value={novaFicha.validadePosPreparo}
                        onChange={(e) => setNovaFicha({...novaFicha, validadePosPreparo: e.target.value})}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Equipamentos e Utensílios Homologados</label>
                      <input 
                        type="text" 
                        value={novaFicha.equipamentosUtilizados}
                        onChange={(e) => setNovaFicha({...novaFicha, equipamentosUtilizados: e.target.value})}
                        placeholder="Ex: Chapa a Gás 230°C, Termômetro Espeto Calibrado, Cloche de Inox"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none bg-white"
                      />
                    </div>
                  </div>

                  {/* Passos de Preparo */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700">Modo de Preparo Passo a Passo:</label>
                      <button 
                        type="button" 
                        onClick={handleAddPasso}
                        className="text-xs font-bold text-[#b86e00] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={12} /> + Adicionar Passo
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                      {novaFicha.passosPreparo.map((passo, pIdx) => (
                        <div key={pIdx} className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#ffefd6] text-[#b86e00] font-black text-[10px] flex items-center justify-center shrink-0 border border-[#ffce85]">
                            {pIdx + 1}
                          </span>
                          <input 
                            type="text"
                            value={passo}
                            onChange={(e) => handleUpdatePasso(pIdx, e.target.value)}
                            placeholder={`Instrução técnica do passo ${pIdx + 1}`}
                            className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                          />
                          <button 
                            type="button"
                            onClick={() => handleRemovePasso(pIdx)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Prévia da Tabela Nutricional */}
                  <div className="bg-slate-900 text-white p-3.5 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff9d0a] flex items-center gap-1">
                        <Sparkles size={12} /> Prévia da Informação Nutricional (RDC 429/20)
                      </span>
                      <div className="scale-75 origin-right">
                        <LupaAnvisaOficial
                          altoAcucar={nutricaoCalculada.lupaRotulagem.altoAcucar}
                          altoGorduraSaturada={nutricaoCalculada.lupaRotulagem.altoGorduraSaturada}
                          altoSodio={nutricaoCalculada.lupaRotulagem.altoSodio}
                          permitirAlternar={false}
                          formato="horizontal"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
                      <div className="bg-slate-800/80 p-1.5 rounded-lg">
                        <span className="text-[9px] text-slate-400 block">Calorias</span>
                        <strong className="text-white text-xs">{nutricaoCalculada.porPorcao.valorEnergeticoKcal} kcal</strong>
                      </div>
                      <div className="bg-slate-800/80 p-1.5 rounded-lg">
                        <span className="text-[9px] text-slate-400 block">Carboidratos</span>
                        <strong className="text-white text-xs">{nutricaoCalculada.porPorcao.carboidratos}g</strong>
                      </div>
                      <div className="bg-slate-800/80 p-1.5 rounded-lg">
                        <span className="text-[9px] text-slate-400 block">Proteínas</span>
                        <strong className="text-white text-xs">{nutricaoCalculada.porPorcao.proteinas}g</strong>
                      </div>
                      <div className="bg-slate-800/80 p-1.5 rounded-lg">
                        <span className="text-[9px] text-slate-400 block">Gorduras</span>
                        <strong className="text-white text-xs">{nutricaoCalculada.porPorcao.gordurasTotais}g</strong>
                      </div>
                      <div className="bg-slate-800/80 p-1.5 rounded-lg">
                        <span className="text-[9px] text-slate-400 block">Gord. Sat.</span>
                        <strong className="text-white text-xs">{nutricaoCalculada.porPorcao.gordurasSaturadas}g</strong>
                      </div>
                      <div className="bg-slate-800/80 p-1.5 rounded-lg">
                        <span className="text-[9px] text-slate-400 block">Sódio</span>
                        <strong className="text-white text-xs">{nutricaoCalculada.porPorcao.sodio}mg</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </form>

            {/* 3. Rodapé Fixo com Botões de Navegação */}
            <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-[#faf8f5] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setMostrarModalNovaFicha(false)}
                className="px-3.5 py-1.5 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>

              <div className="flex items-center gap-2">
                {passoModal > 1 && (
                  <button
                    type="button"
                    onClick={() => setPassoModal(p => p - 1)}
                    className="px-4 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    ← Anterior
                  </button>
                )}

                {passoModal < 4 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (passoModal === 1 && !novaFicha.nome.trim()) {
                        alert('Informe o nome da preparação para continuar.');
                        return;
                      }
                      setPassoModal(p => p + 1);
                    }}
                    className="px-5 py-1.5 bg-[#b86e00] hover:bg-[#9a5c00] text-white font-bold rounded-xl text-xs shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                  >
                    Próximo Passo →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSalvarNovaFicha}
                    className="px-5 py-1.5 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer hover:opacity-95 transition-opacity flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} /> Salvar Ficha Técnica & Rótulo
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL DE CADASTRO DE INSUMO CUSTOMIZADO (BANCO DE INSUMOS)
      ========================================================================= */}
      {mostrarModalNovoInsumo && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#b86e00] uppercase tracking-wider">Banco de Insumos da Unidade</span>
                <h3 className="text-base font-extrabold text-slate-900">Novo Insumo Personalizado</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setMostrarModalNovoInsumo(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoInsumoCustom} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Insumo *</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Molho Especial Trufado da Casa"
                  value={novoInsumoCustom.nome}
                  onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, nome: e.target.value})}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Categoria *</label>
                  <select 
                    value={novoInsumoCustom.categoria}
                    onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, categoria: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  >
                    <option value="Insumos Especiais">Insumos Especiais</option>
                    <option value="Carnes & Aves">Carnes & Aves</option>
                    <option value="Pescados & Frutos do Mar">Pescados & Frutos do Mar</option>
                    <option value="Hortifrúti">Hortifrúti</option>
                    <option value="Laticínios & Derivados">Laticínios & Derivados</option>
                    <option value="Molhos & Condimentos">Molhos & Condimentos</option>
                    <option value="Mercearia">Mercearia / Secos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Unidade de Medida *</label>
                  <select 
                    value={novoInsumoCustom.unidade}
                    onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, unidade: e.target.value})}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custo Estimado (R$)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="Ex: 25.50"
                    value={novoInsumoCustom.custoUnitario}
                    onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, custoUnitario: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Fator de Correção (FC)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="1.00"
                    value={novoInsumoCustom.fatorCorrecaoPadrao}
                    onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, fatorCorrecaoPadrao: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg outline-none font-bold"
                  />
                </div>
              </div>

              {/* Parâmetros Alérgenos */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <span className="text-xs font-bold text-slate-800 block">Classificação de Alérgenos (RDC 727):</span>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input 
                      type="checkbox"
                      checked={novoInsumoCustom.contemGluten}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, contemGluten: e.target.checked})}
                      className="rounded text-[#b86e00] focus:ring-[#b86e00]"
                    />
                    Contém Glúten
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input 
                      type="checkbox"
                      checked={novoInsumoCustom.contemLactose}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, contemLactose: e.target.checked})}
                      className="rounded text-[#b86e00] focus:ring-[#b86e00]"
                    />
                    Contém Lactose
                  </label>
                </div>
              </div>

              {/* Informações Nutricionais por 100g */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <span className="text-xs font-bold text-slate-800 block">Perfil Nutricional Básico (por 100g):</span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-[11px]">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Kcal</label>
                    <input 
                      type="number"
                      value={novoInsumoCustom.kcal}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, kcal: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Proteínas (g)</label>
                    <input 
                      type="number"
                      step="0.1"
                      value={novoInsumoCustom.proteinas}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, proteinas: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Carboidratos (g)</label>
                    <input 
                      type="number"
                      step="0.1"
                      value={novoInsumoCustom.carboidratos}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, carboidratos: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Gorduras (g)</label>
                    <input 
                      type="number"
                      step="0.1"
                      value={novoInsumoCustom.gordurasTotais}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, gordurasTotais: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Sódio (mg)</label>
                    <input 
                      type="number"
                      value={novoInsumoCustom.sodio}
                      onChange={(e) => setNovoInsumoCustom({...novoInsumoCustom, sodio: e.target.value})}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarModalNovoInsumo(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 brand-gradient text-white font-bold rounded-xl text-xs shadow-2xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={14} /> Salvar Insumo no Banco
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
