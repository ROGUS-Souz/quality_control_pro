<#
.SYNOPSIS
    4D-ACOG Pre-Prompt Optimizer & Subagentic Pipeline Linker.
.DESCRIPTION
    Links the 4D Geodesic Router (agentic_4d_graph), Subagentic Pipeline (workflows/qc_component_pipeline.py),
    and Workspace/ECC Skill Identification into an optimized Pre-Prompt for maximum token economy and AI performance.
.EXAMPLE
    .\preprompt.ps1 "Criar tela de auditoria de lotes com filtros no React"
.EXAMPLE
    .\preprompt.ps1 "Migrar tabela no Supabase e validar regras de segurança" -RunPipeline
.EXAMPLE
    .\preprompt.ps1 -Prompt "Refatorar API de upload" -NoCopy
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $false, Position = 0)]
    [string]$Prompt,

    [switch]$RunPipeline,
    [switch]$NoCopy,
    [switch]$Json,
    [switch]$InstallAlias
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Ensure UTF-8 for Portuguese accents and symbols
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"

$RootDir = $PSScriptRoot
$PythonExe = Join-Path $RootDir "ECC\.venv\Scripts\python.exe"
$PipelineScript = Join-Path $RootDir "workflows\qc_component_pipeline.py"

if ($InstallAlias) {
    $profilePath = $PROFILE
    $profileDir = Split-Path -Parent $profilePath
    if (-not (Test-Path $profileDir)) {
        New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
    }
    $aliasBlock = @"

# >>> 4D-ACOG Pre-Prompt Alias >>>
function Invoke-4DPrePrompt {
    param(
        [Parameter(Mandatory=`$true, Position=0)][string]`$Task,
        [switch]`$RunPipeline,
        [switch]`$NoCopy
    )
    & "$RootDir\preprompt.ps1" -Prompt `$Task -RunPipeline:`$RunPipeline -NoCopy:`$NoCopy
}
Set-Alias -Name preprompt -Value Invoke-4DPrePrompt
# <<< 4D-ACOG Pre-Prompt Alias <<<
"@
    if ((Test-Path $profilePath) -and ((Get-Content $profilePath -Raw) -match "4D-ACOG Pre-Prompt Alias")) {
        Write-Host "[4D-ACOG] Alias 'preprompt' já está instalado em $profilePath" -ForegroundColor Yellow
    } else {
        Add-Content -Path $profilePath -Value $aliasBlock -Encoding UTF8
        Write-Host "[4D-ACOG] Alias 'preprompt' instalado em $profilePath" -ForegroundColor Green
        Write-Host "Reinicie o terminal ou execute: . `$PROFILE" -ForegroundColor Cyan
    }
    if (-not $Prompt) { exit 0 }
}

if (-not $Prompt) {
    Write-Host "Uso: .\preprompt.ps1 `"<descrição da tarefa>`" [-RunPipeline] [-NoCopy] [-Json] [-InstallAlias]" -ForegroundColor Cyan
    exit 1
}

if (-not (Test-Path $PythonExe)) {
    Write-Error "Python venv não encontrado em: $PythonExe. Execute a instalação do ECC primeiro."
    exit 1
}

$env:PYTHONPATH = $RootDir

Write-Host ""
Write-Host "======================================================================" -ForegroundColor DarkCyan
Write-Host "  4D-ACOG :: OTIMIZADOR DE PRÉ-PROMPT & ROTEADOR SUBAGÊNTICO" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor DarkCyan
Write-Host "Analisando intenção no grafo 4D e identificando skills..." -ForegroundColor DarkGray

# 1. Execute 4D Geodesic Router
$rawJson = & $PythonExe -m agentic_4d_graph.cli route $Prompt --json 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "Erro ao executar o roteador 4D:`n$rawJson"
    exit $LASTEXITCODE
}

if ($Json) {
    Write-Output $rawJson
    exit 0
}

$data = $rawJson | ConvertFrom-Json
$plan = $data.plan
$metrics = $data.metrics
$vec = $plan.task_vector
$skills = $data.recommended_skills
$slashCmds = $data.recommended_slash_commands

$d1 = [math]::Round([double]$vec[0], 2)
$d2 = [math]::Round([double]$vec[1], 2)
$d3 = [math]::Round([double]$vec[2], 2)
$d4 = [math]::Round([double]$vec[3], 2)

$domainLabel = if ($d2 -ge 0.65) { "Design / Frontend / UX" } elseif ($d2 -le 0.35) { "Sistemas / Dados / Segurança" } else { "Fullstack / Engenharia Híbrida" }
$gateguardLabel = if ($d4 -ge 0.60 -or $plan.safety_gateguard_verified) { "ATIVADA (D4=$d4)" } else { "PASSIVA (Baixo Risco)" }

# 2. Display Telemetry
Write-Host ""
Write-Host "  [Vetor 4D]  Abstração(D1)=$d1 | Domínio(D2)=$d2 ($domainLabel)" -ForegroundColor Yellow
Write-Host "              Autonomia(D3)=$d3 | Criticidade(D4)=$d4" -ForegroundColor Yellow
Write-Host "  [Economia]  Tokens Poupados: $($plan.tokens_saved_percent)% | Aceleração: $($metrics.latency_reduction_factor)x | Uplift: +$($metrics.overall_performance_uplift_pct)%" -ForegroundColor Green
Write-Host "  [Segurança] Barreira Gateguard: $gateguardLabel" -ForegroundColor $(if ($d4 -ge 0.60) { "Red" } else { "Cyan" })

# 3. Format Geodesic Route Steps
$routeLines = @()
foreach ($s in $plan.steps) {
    $tag = if ($s.is_safety_barrier) { "[GATEGUARD]" } else { "[$($s.action)]" }
    $routeLines += "$($s.step). $($s.name) $tag"
}
$routeSummary = $routeLines -join " -> "

# 4. Format Identified Skills
$skillLines = @()
foreach ($sk in $skills) {
    $skillLines += "- ``$($sk.name)`` ($($sk.type), dist=$($sk.distance))"
}
$skillsBlock = if ($skillLines.Count -gt 0) { $skillLines -join "`n" } else { "- Nenhuma skill específica necessária (execução direta)" }

# 5. Determine Subagentic Pipeline Stages
$pipelineStages = @(
    "1. [Arquiteto] Definir contratos, tipos e limites de esquema (sem carregar arquivos irrelevantes).",
    "2. [Especialista] Implementar seguindo GEMINI.md e apenas as skills listadas acima.",
    "3. [Auditor/QA] Validar com linter (oxlint/pytest) e verificar barreiras de segurança."
) -join "`n"

$slashStr = ($slashCmds -join " ")
$gateguardRule = if ($d4 -ge 0.60) {
    "- OBRIGATÓRIO: Tarefa de criticidade elevada (D4=$d4). Acionar barreira Gateguard / agent-security-hardening antes de mutações."
} else {
    "- Risco controlado (D4=$d4). Manter alterações locais, reversíveis e validadas."
}

# 6. Build the Optimized Pre-Prompt
$prePrompt = @"
### [PRÉ-PROMPT OTIMIZADO :: 4D-ACOG + PIPELINE SUBAGÊNTICO]
**Comando Sugerido:** ``$slashStr``
**Vetor 4D:** ``D=[$d1, $d2, $d3, $d4]`` | **Economia Estimada:** ``$($plan.tokens_saved_percent)% de tokens``

**Tarefa Principal:**
$Prompt

**Rota Geodésica Ótima:**
$routeSummary

**Skills & Subagentes Identificados (Ativar sob demanda):**
$skillsBlock

**Orquestração Subagêntica Recomendada:**
$pipelineStages

**Restrições de Performance & Segurança (GEMINI.md):**
- Leia apenas os trechos necessários dos arquivos alvo (Progressive Disclosure / economia de contexto).
$gateguardRule
- Ao finalizar, execute a verificação (ex: ``npm --prefix frontend run lint`` ou ``pytest``) e reporte apenas resultados observados.
"@

Write-Host ""
Write-Host "----------------------- PRÉ-PROMPT GERADO -----------------------" -ForegroundColor Magenta
Write-Host $prePrompt -ForegroundColor White
Write-Host "-----------------------------------------------------------------" -ForegroundColor Magenta

# 7. Optional Subagentic Pipeline Execution
if ($RunPipeline) {
    if (Test-Path $PipelineScript) {
        Write-Host ""
        Write-Host "[Pipeline] Executando esteira subagêntica (workflows/qc_component_pipeline.py)..." -ForegroundColor Cyan
        & $PythonExe $PipelineScript --feature $Prompt
    } else {
        Write-Warning "Script de pipeline não encontrado em $PipelineScript"
    }
}

# 8. Copy to Clipboard
if (-not $NoCopy) {
    try {
        Set-Clipboard -Value $prePrompt
        Write-Host "`n[✓] Pré-prompt copiado para a área de transferência! Basta colar (Ctrl+V) no chat." -ForegroundColor Green
    } catch {
        Write-Host "`n[!] Não foi possível copiar para a área de transferência automaticamente." -ForegroundColor Yellow
    }
}
