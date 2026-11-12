// Controller de Indicadores Consolidados (Gestão & Qualidade Sanitária)

exports.getGestaoMetrics = async (req, res) => {
  try {
    const restaurantId = req.query.restaurantId || req.user?.restaurantId || 'rest-1';

    // Métricas financeiras e de CMV
    const data = {
      restaurantId,
      faturamentoMensal: 285400.00,
      cmvRealPercent: 31.4,
      cmvMetaPercent: 30.0,
      cmvValorReais: 89615.60,
      custoPerdasMes: 3420.50,
      percentualPerda: 1.2,
      margemBrutaMedia: 68.6,
      giroEstoqueDias: 4.8,
      curvaABC: [
        { nome: 'Filé Mignon Bovino Peça', categoria: 'Carnes', custoMes: 18450.00, impactoCmv: '20.6%', fcAtual: 1.20 },
        { nome: 'Salmão Fresco Eviscerado', categoria: 'Pescados', custoMes: 14200.00, impactoCmv: '15.8%', fcAtual: 1.35 },
        { nome: 'Camarão Cinza Limpo 50/60', categoria: 'Pescados', custoMes: 9800.00, impactoCmv: '10.9%', fcAtual: 1.10 },
        { nome: 'Azeite de Oliva Extra Virgem', categoria: 'Mercearia', custoMes: 6450.00, impactoCmv: '7.2%', fcAtual: 1.00 },
        { nome: 'Queijo Muçarela Barra', categoria: 'Laticínios', custoMes: 5890.00, impactoCmv: '6.6%', fcAtual: 1.00 }
      ],
      rankingUnidades: [
        { id: 'rest-3', nome: 'Unidade 03 - Ipanema Gourmet', cmv: 29.8, nota: 'A+' },
        { id: 'rest-1', nome: 'Unidade 01 - Centro (Matriz)', cmv: 31.4, nota: 'A' },
        { id: 'rest-2', nome: 'Unidade 02 - Barra da Tijuca', cmv: 33.8, nota: 'B' }
      ]
    };

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao obter métricas de gestão' });
  }
};

exports.getQualidadeMetrics = async (req, res) => {
  try {
    const restaurantId = req.query.restaurantId || req.user?.restaurantId || 'rest-1';

    // Métricas sanitárias oficiais (RDC 216/04 e VISA-RIO)
    const data = {
      restaurantId,
      scoreGeral: 96.2,
      classificacao: 'Nível Ouro (Risco Sanitário Muito Baixo)',
      rotinasHoje: {
        equipamentosFrio: { concluidos: 4, pendentes: 0, status: 'conforme' },
        equipamentosQuentes: { concluidos: 2, pendentes: 0, status: 'conforme' },
        oleoFritura: { status: 'conforme', compostosPolares: '16%' },
        hortifruti: { status: 'conforme', concentracaoCloro: '180 ppm' }
      },
      alertasAtivos: [
        { tipo: 'laudo', titulo: 'Controle de Pragas', mensagem: 'Renovação obrigatória em 10 dias', gravidade: 'atencao' },
        { tipo: 'aso', titulo: 'ASO de Manipulador', mensagem: '2 exames vencendo em menos de 30 dias', gravidade: 'urgente' }
      ],
      capacidadeBombonaOleo: {
        atualLitros: 38,
        capacidadeTotal: 50,
        percentual: 76
      }
    };

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao obter métricas de qualidade sanitária' });
  }
};
