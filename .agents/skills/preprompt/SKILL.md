---
name: preprompt
description: >-
  Executa o otimizador de pré-prompt 4D-ACOG (`preprompt.ps1`) diretamente pelo chat quando o usuário acionar `/preprompt <tarefa>`. Identifica as melhores skills, subagentes e rota geodésica 4D antes de executar a tarefa.
---

# Skill `/preprompt` — Roteador 4D-ACOG & Otimizador de Pré-Prompt

Sempre que o usuário acionar `/preprompt <descrição da tarefa>` (ou pedir para rodar o `preprompt.ps1` sobre um pedido):

1. **Executar o script na raiz do workspace** usando `run_command`:
   - Se o usuário apenas passou a tarefa:
     ```powershell
     .\preprompt.ps1 "<descrição exata da tarefa>" -NoCopy
     ```
   - Se o usuário pediu explicitamente para rodar o pipeline completo (`-RunPipeline` / `pipeline`):
     ```powershell
     .\preprompt.ps1 "<descrição exata da tarefa>" -RunPipeline -NoCopy
     ```

2. **Ler as skills recomendadas:**
   - Verifique as skills listadas na saída do `preprompt.ps1` (ex.: `design-taste-frontend`, `supabase`, `webapp-testing`, etc.).
   - Leia o `SKILL.md` das skills relevantes antes de iniciar a implementação.

3. **Executar com base no pré-prompt otimizado:**
   - Utilize o plano de rota 4D, os subagentes indicados e as restrições de segurança/qualidade retornadas pelo script para executar a tarefa solicitada pelo usuário (ou apresente o pré-prompt otimizado caso o usuário tenha pedido apenas a geração do prompt).
