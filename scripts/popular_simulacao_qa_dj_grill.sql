-- ============================================================================
-- TESTE DE CARGA QA (10 DIAS SIMULADOS E ROTULADOS) — UNIDADE DJ GRILL
-- Todos os registros são identificados explicitamente com:
--   • responsavel / responsavel_solucao = 'Teste QA (simulado)'
--   • observações / medidas corretivas prefixadas com '[SIMULAÇÃO]'
--   • fotos com marca d'água 'SIMULAÇÃO – TESTE DE CARGA (QA)' em /simulacao-qa/
-- Para remover 100% desta carga, execute: .\scripts\limpar_simulacao_dj_grill.ps1
-- ============================================================================

BEGIN;

-- Desabilita temporariamente apenas na transação atual os triggers que forçam
-- current_date/now() e o incremento unitário de telemetria (recalculado ao final)
ALTER TABLE public.afericoes_equipamentos DISABLE TRIGGER trg_timestamp_afericoes;
ALTER TABLE public.afericoes_equipamentos DISABLE TRIGGER trg_telemetria_afericoes;
ALTER TABLE public.afericoes_equipamentos DISABLE TRIGGER trg_proibir_delete_afericoes;

ALTER TABLE public.afericoes_buffet DISABLE TRIGGER trg_timestamp_buffet;
ALTER TABLE public.afericoes_buffet DISABLE TRIGGER trg_proibir_delete_buffet;

ALTER TABLE public.oleo_fritura DISABLE TRIGGER trg_timestamp_oleo;
ALTER TABLE public.oleo_fritura DISABLE TRIGGER trg_telemetria_oleo;
ALTER TABLE public.oleo_fritura DISABLE TRIGGER trg_proibir_delete_oleo;

-- Idempotência: limpa eventual execução anterior da simulação antes de popular
DELETE FROM public.afericoes_equipamentos
 WHERE restaurante_id = '214a328a-d706-4207-b9ad-701c1a24162a'
   AND responsavel = 'Teste QA (simulado)';

DELETE FROM public.afericoes_buffet
 WHERE restaurante_id = '214a328a-d706-4207-b9ad-701c1a24162a'
   AND responsavel = 'Teste QA (simulado)';

DELETE FROM public.oleo_fritura
 WHERE restaurante_id = '214a328a-d706-4207-b9ad-701c1a24162a'
   AND responsavel = 'Teste QA (simulado)';

DELETE FROM public.higienizacao_hortifruti
 WHERE restaurante_id = '214a328a-d706-4207-b9ad-701c1a24162a'
   AND responsavel_solucao = 'Teste QA (simulado)';

DELETE FROM public.recebimentos_mercadorias
 WHERE restaurante_id = '214a328a-d706-4207-b9ad-701c1a24162a'
   AND responsavel = 'Teste QA (simulado)';

DO $$
DECLARE
  v_rest uuid := '214a328a-d706-4207-b9ad-701c1a24162a';
  v_tenant uuid := '2b8a7606-f17b-4024-bdd5-ac65e171fdfb';
  v_base text := '214a328a-d706-4207-b9ad-701c1a24162a/simulacao-qa/';
  v_resp text := 'Teste QA (simulado)';
  v_hoje date := DATE '2026-12-23';
  d_idx integer;
  v_data date;
  v_min_m integer;
  v_min_t integer;
  v_hm1 text;
  v_hm2 text;
  v_hm3 text;
  v_ht1 text;
  v_ht2 text;
  v_ht3 text;
  v_ts_m1 timestamptz;
  v_ts_m2 timestamptz;
  v_ts_m3 timestamptz;
  v_ts_t1 timestamptz;
  v_ts_t2 timestamptz;
  v_ts_t3 timestamptz;
BEGIN
  -- 10 dias: de 2026-12-14 (d_idx = 0) até 2026-12-23 (d_idx = 9)
  FOR d_idx IN 0..9 LOOP
    v_data := (v_hoje - (9 - d_idx));

    -- Horários variados manhã (08:05 a 08:56) e tarde (14:06 a 15:54) em BRT (-03:00)
    v_min_m := 5 + ((d_idx * 17) % 44);
    v_min_t := 6 + ((d_idx * 29) % 102); -- 0..107 min a partir das 14:00 (14:06 .. 15:47)

    v_hm1 := '08:' || lpad(v_min_m::text, 2, '0');
    v_hm2 := '08:' || lpad(least(58, v_min_m + 3)::text, 2, '0');
    v_hm3 := '08:' || lpad(least(59, v_min_m + 6)::text, 2, '0');

    v_ht1 := lpad((14 + (v_min_t / 60))::text, 2, '0') || ':' || lpad((v_min_t % 60)::text, 2, '0');
    v_ht2 := lpad((14 + ((v_min_t + 4) / 60))::text, 2, '0') || ':' || lpad(((v_min_t + 4) % 60)::text, 2, '0');
    v_ht3 := lpad((14 + ((v_min_t + 8) / 60))::text, 2, '0') || ':' || lpad(((v_min_t + 8) % 60)::text, 2, '0');

    v_ts_m1 := (v_data::text || ' ' || v_hm1 || ':12-03:00')::timestamptz;
    v_ts_m2 := (v_data::text || ' ' || v_hm2 || ':28-03:00')::timestamptz;
    v_ts_m3 := (v_data::text || ' ' || v_hm3 || ':44-03:00')::timestamptz;

    v_ts_t1 := (v_data::text || ' ' || v_ht1 || ':15-03:00')::timestamptz;
    v_ts_t2 := (v_data::text || ' ' || v_ht2 || ':33-03:00')::timestamptz;
    v_ts_t3 := (v_data::text || ' ' || v_ht3 || ':51-03:00')::timestamptz;

    -- ========================================================================
    -- 1. EQUIPAMENTOS FRIOS (3 equipamentos x 2 turnos/dia)
    -- No dia de hoje (d_idx = 9), deixamos a 2ª aferição da Geladeira aberta
    -- para permitir teste ao vivo do bloqueio multi-conta na tela!
    -- ========================================================================
    -- Manhã: Câmara Fria
    INSERT INTO public.afericoes_equipamentos (
      restaurante_id, data, turno, tipo_equipamento, nome_equipamento,
      temperatura, limite_padrao, conforme, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES (
      v_rest, v_data, 'manha', 'frio', 'Câmara Fria de Carnes & Aves',
      round((1.1 + (d_idx % 4) * 0.4)::numeric, 1), '≤ 4.0°C', true,
      '[' || v_hm1 || '] [SIMULAÇÃO] Aferição matinal de teste de carga QA',
      v_base || CASE WHEN d_idx % 2 = 0 THEN 'sim_02_camara_fria_display_1_3C_conforme.jpg' ELSE 'sim_03_camara_fria_display_2_1C_conforme.jpg' END,
      v_resp, v_ts_m1
    );

    -- Manhã: Geladeira Laticínios
    INSERT INTO public.afericoes_equipamentos (
      restaurante_id, data, turno, tipo_equipamento, nome_equipamento,
      temperatura, limite_padrao, conforme, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES (
      v_rest, v_data, 'manha', 'frio', 'Geladeira de Laticínios e Sobremesas',
      round((0.4 + (d_idx % 5) * 0.6)::numeric, 1), '≤ 4.0°C', true,
      '[' || v_hm2 || '] [SIMULAÇÃO] Geladeira dentro do padrão térmico (teste QA)',
      v_base || CASE WHEN d_idx % 2 = 0 THEN 'sim_01_geladeira_inox_0_2C_conforme.jpg' ELSE 'sim_04_refrigerador_laser_3_3C_conforme.jpg' END,
      v_resp, v_ts_m2
    );

    -- Manhã: Freezer Congelados (com desvio controlado nos dias 3 e 7)
    INSERT INTO public.afericoes_equipamentos (
      restaurante_id, data, turno, tipo_equipamento, nome_equipamento,
      temperatura, limite_padrao, conforme, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES (
      v_rest, v_data, 'manha', 'frio', 'Freezer Vertical de Alimentos Congelados',
      CASE WHEN d_idx IN (2, 6) THEN -16.6 ELSE round((-19.8 + (d_idx % 3) * 0.5)::numeric, 1) END,
      '≤ -18.0°C',
      CASE WHEN d_idx IN (2, 6) THEN false ELSE true END,
      '[' || v_hm3 || '] ' || CASE WHEN d_idx IN (2, 6)
        THEN '[SIMULAÇÃO] Desvio de teste QA: vedação conferida e termostato ajustado'
        ELSE '[SIMULAÇÃO] Congelamento conforme em teste de carga QA' END,
      v_base || 'sim_05_freezer_congelados_-16_6C_desvio.jpg',
      v_resp, v_ts_m3
    );

    -- Tarde: Câmara Fria (com desvio controlado no dia 5)
    INSERT INTO public.afericoes_equipamentos (
      restaurante_id, data, turno, tipo_equipamento, nome_equipamento,
      temperatura, limite_padrao, conforme, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES (
      v_rest, v_data, 'tarde', 'frio', 'Câmara Fria de Carnes & Aves',
      CASE WHEN d_idx = 4 THEN 10.8 ELSE round((2.0 + (d_idx % 4) * 0.4)::numeric, 1) END,
      '≤ 4.0°C',
      CASE WHEN d_idx = 4 THEN false ELSE true END,
      '[' || v_ht1 || '] ' || CASE WHEN d_idx = 4
        THEN '[SIMULAÇÃO] Desvio de teste QA: degelo em curso, insumos transferidos para apoio'
        ELSE '[SIMULAÇÃO] Aferição vespertina de teste de carga QA' END,
      v_base || CASE WHEN d_idx = 4 THEN 'sim_06_equipamento_B1_10_8C_desvio.jpg' ELSE 'sim_03_camara_fria_display_2_1C_conforme.jpg' END,
      v_resp, v_ts_t1
    );

    -- Tarde: Geladeira Laticínios (deixada em aberto apenas hoje d_idx=9 para teste interativo!)
    IF d_idx < 9 THEN
      INSERT INTO public.afericoes_equipamentos (
        restaurante_id, data, turno, tipo_equipamento, nome_equipamento,
        temperatura, limite_padrao, conforme, medida_corretiva, foto_url, responsavel, created_at
      ) VALUES (
        v_rest, v_data, 'tarde', 'frio', 'Geladeira de Laticínios e Sobremesas',
        round((2.6 + (d_idx % 3) * 0.4)::numeric, 1), '≤ 4.0°C', true,
        '[' || v_ht2 || '] [SIMULAÇÃO] Fechamento vespertino conforme (teste QA)',
        v_base || 'sim_04_refrigerador_laser_3_3C_conforme.jpg',
        v_resp, v_ts_t2
      );
    END IF;

    -- Tarde: Freezer Congelados
    INSERT INTO public.afericoes_equipamentos (
      restaurante_id, data, turno, tipo_equipamento, nome_equipamento,
      temperatura, limite_padrao, conforme, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES (
      v_rest, v_data, 'tarde', 'frio', 'Freezer Vertical de Alimentos Congelados',
      round((-19.2 + (d_idx % 3) * 0.4)::numeric, 1), '≤ -18.0°C', true,
      '[' || v_ht3 || '] [SIMULAÇÃO] Aferição vespertina congelados (teste QA)',
      v_base || 'sim_05_freezer_congelados_-16_6C_desvio.jpg',
      v_resp, v_ts_t3
    );

    -- ========================================================================
    -- 2. EXPOSIÇÃO DE ALIMENTOS — BUFFET QUENTE & FRIO (4 registros/dia)
    -- ========================================================================
    INSERT INTO public.afericoes_buffet (
      restaurante_id, data, nome_equipamento, tipo_exposicao, nome_alimento,
      hora_afericao, temp_alimento, validade_limite, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES
    (
      v_rest, v_data, 'Balcão Térmico Quente 01', 'quente',
      CASE WHEN d_idx % 2 = 0 THEN 'Filé de Frango Grelhado [SIMULAÇÃO]' ELSE 'Linguiça Acebolada [SIMULAÇÃO]' END,
      '11:' || lpad((35 + (d_idx * 2) % 20)::text, 2, '0'),
      CASE WHEN d_idx % 2 = 0 THEN 81.2 ELSE 70.3 END,
      '17:45',
      '[SIMULAÇÃO] Exposição quente conforme RDC 216 / VISA-RJ',
      v_base || CASE WHEN d_idx % 2 = 0 THEN 'sim_01_buffet_quente_frango_grelhado_81_2C_conforme.jpg' ELSE 'sim_04_buffet_quente_linguica_70_3C_conforme.jpg' END,
      v_resp,
      (v_data::text || ' 11:42:00-03:00')::timestamptz
    ),
    (
      v_rest, v_data, 'Balcão Térmico Quente 01', 'quente',
      CASE WHEN d_idx % 2 = 0 THEN 'Arroz Branco Soltinho [SIMULAÇÃO]' ELSE 'Espaguete ao Sugo [SIMULAÇÃO]' END,
      '11:' || lpad((40 + (d_idx * 3) % 18)::text, 2, '0'),
      CASE WHEN d_idx % 2 = 0 THEN 76.9 ELSE 82.4 END,
      '17:50',
      '[SIMULAÇÃO] Aferição inicial de pista quente (teste QA)',
      v_base || CASE WHEN d_idx % 2 = 0 THEN 'sim_03_buffet_quente_arroz_branco_76_9C_conforme.jpg' ELSE 'sim_02_buffet_quente_macarrao_82_4C_conforme.jpg' END,
      v_resp,
      (v_data::text || ' 11:48:00-03:00')::timestamptz
    ),
    (
      v_rest, v_data, 'Pista Refrigerada Saladas', 'frio',
      'Salada de Frutas Frescas [SIMULAÇÃO]',
      v_ht1,
      round((5.8 + (d_idx % 3) * 0.4)::numeric, 1),
      '18:00',
      '[SIMULAÇÃO] Pista fria ≤ 10°C (regra S/IVISA-RIO)',
      v_base || 'sim_05_vitrine_fria_salada_frutas_6_6C_conforme.jpg',
      v_resp,
      v_ts_t1 + interval '3 minutes'
    ),
    (
      v_rest, v_data, 'Balcão Térmico Quente 02', 'quente',
      CASE WHEN d_idx IN (1, 5, 8) THEN 'Carnes Grelhadas em Cuba [SIMULAÇÃO]' ELSE 'Pass-Through Estufa Quente [SIMULAÇÃO]' END,
      v_ht2,
      CASE WHEN d_idx IN (1, 5, 8) THEN 40.8 ELSE 63.8 END,
      CASE WHEN d_idx IN (1, 5, 8) THEN '15:30' ELSE '19:00' END,
      CASE WHEN d_idx IN (1, 5, 8)
        THEN '[SIMULAÇÃO] 3 - Reaquecer (> 74°C) imediatamente antes de retornar à pista'
        ELSE '[SIMULAÇÃO] Segunda rodada de exposição vespertina conforme' END,
      v_base || CASE WHEN d_idx IN (1, 5, 8) THEN 'sim_06_buffet_quente_carnes_40_8C_desvio.jpg' ELSE 'sim_02_estufa_pass_through_63_8C_conforme.jpg' END,
      v_resp,
      v_ts_t2 + interval '5 minutes'
    );

    -- ========================================================================
    -- 3. ÓLEO DE FRITURA (2 fritadeiras x 2 turnos/dia; hoje deixa Fritadeira 02
    -- no 2º turno aberta para validação interativa do bloqueio de turno)
    -- ========================================================================
    INSERT INTO public.oleo_fritura (
      restaurante_id, data, turno, fritadeira, temperatura,
      acao_tomada, litros_descartados, foto_url, responsavel, created_at
    ) VALUES
    (
      v_rest, v_data, '1º Turno (Almoço)', 'Fritadeira 01',
      round((154.5 + (d_idx % 5) * 3.2)::numeric, 1),
      '[SIMULAÇÃO] Filtragem matinal — óleo límpido', 0,
      v_base || 'sim_01_oleo_fritura_155_1C_conforme.jpg',
      v_resp, v_ts_m2 + interval '4 minutes'
    ),
    (
      v_rest, v_data, '1º Turno (Almoço)', 'Fritadeira 02',
      round((158.0 + (d_idx % 4) * 3.5)::numeric, 1),
      '[SIMULAÇÃO] Nível completado e aferido (teste QA)', 0,
      v_base || 'sim_01_oleo_fritura_155_1C_conforme.jpg',
      v_resp, v_ts_m3 + interval '4 minutes'
    ),
    (
      v_rest, v_data, '2º Turno (Jantar)', 'Fritadeira 01',
      CASE WHEN d_idx IN (3, 7) THEN 183.5 ELSE round((162.0 + (d_idx % 5) * 2.8)::numeric, 1) END,
      CASE WHEN d_idx IN (3, 7)
        THEN '[SIMULAÇÃO] Descarte ecológico registrado (acima de 180°C)'
        ELSE '[SIMULAÇÃO] Operação vespertina normal ≤ 180°C' END,
      CASE WHEN d_idx IN (3, 7) THEN 18 ELSE 0 END,
      v_base || 'sim_01_oleo_fritura_155_1C_conforme.jpg',
      v_resp, v_ts_t1 + interval '7 minutes'
    );

    IF d_idx < 9 THEN
      INSERT INTO public.oleo_fritura (
        restaurante_id, data, turno, fritadeira, temperatura,
        acao_tomada, litros_descartados, foto_url, responsavel, created_at
      ) VALUES (
        v_rest, v_data, '2º Turno (Jantar)', 'Fritadeira 02',
        round((165.0 + (d_idx % 4) * 2.5)::numeric, 1),
        '[SIMULAÇÃO] Fechamento fritadeira 02 conforme', 0,
        v_base || 'sim_01_oleo_fritura_155_1C_conforme.jpg',
        v_resp, v_ts_t2 + interval '7 minutes'
      );
    END IF;

    -- ========================================================================
    -- 4. HIGIENIZAÇÃO DE HORTIFRÚTI (2 registros/dia pela manhã)
    -- ========================================================================
    INSERT INTO public.higienizacao_hortifruti (
      restaurante_id, data, principio_ativo, produto_comercial, tempo_contato_min,
      concentracao_ppm, responsavel_solucao, nome_alimento, hora_inicio, hora_termino,
      status_medida, medida_corretiva, foto_url, created_at
    ) VALUES
    (
      v_rest, v_data, 'Hipoclorito de Sódio', 'Pastilha Clorada Clor-in', 15,
      '2.5 g/L (100 a 250 ppm)', v_resp,
      'Alface Crespa & Folhosos [SIMULAÇÃO]',
      v_hm1,
      '08:' || lpad(least(59, v_min_m + 15)::text, 2, '0'),
      'Conforme',
      '[SIMULAÇÃO] Imersão 15 min + enxágue potável (teste de carga QA)',
      v_base || 'sim_05_vitrine_fria_salada_frutas_6_6C_conforme.jpg',
      v_ts_m1 + interval '16 minutes'
    ),
    (
      v_rest, v_data, 'Hipoclorito de Sódio', 'Pastilha Clorada Clor-in', 15,
      '2.5 g/L (100 a 250 ppm)', v_resp,
      'Frutas Selecionadas p/ Buffet [SIMULAÇÃO]',
      v_hm2,
      '08:' || lpad(least(59, v_min_m + 18)::text, 2, '0'),
      'Conforme',
      '[SIMULAÇÃO] Sanitização validada com fita de cloro 200 ppm',
      v_base || 'sim_05_vitrine_fria_salada_frutas_6_6C_conforme.jpg',
      v_ts_m2 + interval '16 minutes'
    );

    -- ========================================================================
    -- 5. CONTROLE DE RECEBIMENTO DE MERCADORIAS (2 entregas/dia: manhã e tarde)
    -- ========================================================================
    INSERT INTO public.recebimentos_mercadorias (
      restaurante_id, data, produto, fornecedor, sif, temperatura, lote, data_validade,
      numero_nf, valor_total_nf, quantidade, unidade, custo_unitario,
      condicao_embalagem, status_conformidade, medida_corretiva, foto_url, responsavel, created_at
    ) VALUES
    (
      v_rest, v_data,
      CASE (d_idx % 4)
        WHEN 0 THEN 'Salmão Fresco Inteiro [SIMULAÇÃO]'
        WHEN 1 THEN 'Pescado Fresco no Gelo [SIMULAÇÃO]'
        WHEN 2 THEN 'Peixe Dourado Inteiro [SIMULAÇÃO]'
        ELSE 'Embutidos & Carnes a Vácuo [SIMULAÇÃO]'
      END,
      'Distribuidora Mar & Serra QA (Simulado)',
      'SIF 0412',
      CASE (d_idx % 4) WHEN 0 THEN 2.3 WHEN 1 THEN 0.2 WHEN 2 THEN 2.8 ELSE -0.7 END,
      'SIM-QA-M' || lpad((d_idx + 1)::text, 2, '0'),
      v_data + 12,
      'NF-SIM-' || (1000 + d_idx * 2),
      480.00, 12.0, 'KG', 40.00,
      '1 - Íntegra', 'Conforme',
      '[SIMULAÇÃO] Recebimento matinal aprovado com foto no ato',
      v_base || CASE (d_idx % 4)
        WHEN 0 THEN 'sim_01_recebimento_salmao_fresco_2_3C_aprovado.jpg'
        WHEN 1 THEN 'sim_02_recebimento_pescado_gelo_0_2C_aprovado.jpg'
        WHEN 2 THEN 'sim_03_recebimento_peixe_inteiro_2_8C_aprovado.jpg'
        ELSE 'sim_04_recebimento_embutidos_vacuo_-0_7C_aprovado.jpg'
      END,
      v_resp,
      v_ts_m1 + interval '9 minutes'
    ),
    (
      v_rest, v_data,
      CASE WHEN d_idx IN (2, 7) THEN 'Queijo Cremoso Culinário [SIMULAÇÃO]' ELSE 'Insumos Pesados em Balança [SIMULAÇÃO]' END,
      CASE WHEN d_idx IN (2, 7) THEN 'Laticínios Vale QA (Simulado)' ELSE 'Atacado Foodservice QA (Simulado)' END,
      CASE WHEN d_idx IN (2, 7) THEN 'SIF 1548' ELSE 'SIF 2290' END,
      CASE WHEN d_idx IN (2, 7) THEN 14.2 ELSE 3.4 END,
      'SIM-QA-T' || lpad((d_idx + 1)::text, 2, '0'),
      v_data + 25,
      'NF-SIM-' || (1001 + d_idx * 2),
      360.00, 12.0, 'KG', 30.00,
      CASE WHEN d_idx IN (2, 7) THEN '2 - Temperatura fora do padrão' ELSE '1 - Íntegra' END,
      CASE WHEN d_idx IN (2, 7) THEN 'Não Conforme' ELSE 'Conforme' END,
      CASE WHEN d_idx IN (2, 7)
        THEN '[SIMULAÇÃO] Lote recusado e devolvido no ato (14.2°C > limite refrigerado)'
        ELSE '[SIMULAÇÃO] Conferência de peso (12 kg) e temperatura aprovadas' END,
      v_base || CASE WHEN d_idx IN (2, 7)
        THEN 'sim_05_recebimento_queijo_SIF1548_14_2C_rejeitado.jpg'
        ELSE 'sim_03_balanca_conferencia_12kg.jpg'
      END,
      v_resp,
      v_ts_t3 - interval '4 minutes'
    );

    -- ========================================================================
    -- 6. TELEMETRIA DIÁRIA DO TENANT (para validar painel Super Admin)
    -- ========================================================================
    INSERT INTO public.tenant_usage_metrics (
      tenant_id, periodo, total_requests, bytes_transferred, storage_bytes_used,
      active_users_count, records_created_count, fotos_enviadas,
      checklists_criados, cadastros_realizados, afericoes_temperatura, descartes_registrados
    ) VALUES (
      v_tenant, v_data,
      85 + d_idx * 6,
      1950000 + d_idx * 45000,
      2375065, -- 2.32 MB reais ocupados pelas 20 fotos marcadas no Storage
      2,
      CASE WHEN d_idx = 9 THEN 16 ELSE 18 END,
      CASE WHEN d_idx = 9 THEN 16 ELSE 18 END,
      CASE WHEN d_idx = 9 THEN 14 ELSE 16 END,
      2,
      CASE WHEN d_idx = 9 THEN 9 ELSE 10 END,
      CASE WHEN d_idx IN (3, 7) THEN 1 ELSE 0 END
    )
    ON CONFLICT (tenant_id, periodo) DO UPDATE SET
      total_requests = EXCLUDED.total_requests,
      bytes_transferred = EXCLUDED.bytes_transferred,
      storage_bytes_used = EXCLUDED.storage_bytes_used,
      active_users_count = EXCLUDED.active_users_count,
      records_created_count = EXCLUDED.records_created_count,
      fotos_enviadas = EXCLUDED.fotos_enviadas,
      checklists_criados = EXCLUDED.checklists_criados,
      cadastros_realizados = EXCLUDED.cadastros_realizados,
      afericoes_temperatura = EXCLUDED.afericoes_temperatura,
      descartes_registrados = EXCLUDED.descartes_registrados;

  END LOOP;
END $$;

-- Reabilita todos os triggers de segurança e imutabilidade imediatamente
ALTER TABLE public.afericoes_equipamentos ENABLE TRIGGER trg_timestamp_afericoes;
ALTER TABLE public.afericoes_equipamentos ENABLE TRIGGER trg_telemetria_afericoes;
ALTER TABLE public.afericoes_equipamentos ENABLE TRIGGER trg_proibir_delete_afericoes;

ALTER TABLE public.afericoes_buffet ENABLE TRIGGER trg_timestamp_buffet;
ALTER TABLE public.afericoes_buffet ENABLE TRIGGER trg_proibir_delete_buffet;

ALTER TABLE public.oleo_fritura ENABLE TRIGGER trg_timestamp_oleo;
ALTER TABLE public.oleo_fritura ENABLE TRIGGER trg_telemetria_oleo;
ALTER TABLE public.oleo_fritura ENABLE TRIGGER trg_proibir_delete_oleo;

COMMIT;
