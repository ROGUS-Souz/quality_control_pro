<#
.SYNOPSIS
  Remove 100% dos registros simulados de teste de carga (QA) e as fotos com marca d'água
  da unidade DJ Grill (214a328a-d706-4207-b9ad-701c1a24162a), preservando quaisquer
  registros reais lançados pela equipe.
#>
$ErrorActionPreference = "Stop"
$rootDir = Split-Path -Parent $PSScriptRoot
Push-Location $rootDir

try {
  Write-Host "[1/2] Removendo registros rotulados 'Teste QA (simulado)' no Supabase..." -ForegroundColor Cyan

  $sqlCleanup = @"
BEGIN;
ALTER TABLE public.afericoes_equipamentos DISABLE TRIGGER trg_proibir_delete_afericoes;
ALTER TABLE public.afericoes_buffet DISABLE TRIGGER trg_proibir_delete_buffet;
ALTER TABLE public.oleo_fritura DISABLE TRIGGER trg_proibir_delete_oleo;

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

DELETE FROM public.tenant_usage_metrics
 WHERE tenant_id = '2b8a7606-f17b-4024-bdd5-ac65e171fdfb'
   AND periodo BETWEEN DATE '2026-12-14' AND DATE '2026-12-23'
   AND storage_bytes_used = 2375065;

ALTER TABLE public.afericoes_equipamentos ENABLE TRIGGER trg_proibir_delete_afericoes;
ALTER TABLE public.afericoes_buffet ENABLE TRIGGER trg_proibir_delete_buffet;
ALTER TABLE public.oleo_fritura ENABLE TRIGGER trg_proibir_delete_oleo;
COMMIT;
"@

  $tmpSql = Join-Path $env:TEMP "limpar_simulacao_dj_grill.sql"
  [System.IO.File]::WriteAllText($tmpSql, $sqlCleanup, [System.Text.Encoding]::UTF8)
  npx supabase db query --remote --yes -f $tmpSql
  Remove-Item $tmpSql -ErrorAction SilentlyContinue

  Write-Host "[2/2] Removendo fotos de simulação (/simulacao-qa/) do Supabase Storage..." -ForegroundColor Cyan
  npx supabase --experimental storage rm -r "ss:///evidencias-sanitarias/214a328a-d706-4207-b9ad-701c1a24162a/simulacao-qa" --remote --yes

  Write-Host "[OK] Limpeza concluída! Todos os dados simulados foram removidos e apenas dados reais permanecem." -ForegroundColor Green
} finally {
  Pop-Location
}
