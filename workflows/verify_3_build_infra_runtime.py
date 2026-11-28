"""
Workflow 3: Verificação de Build, Lint, Submódulos Git, Cloudflare Pages, PDF e Smoke Runtime.
Skills mapeadas (ver workflows/skills_mapping.json):
- ecc:verification-loop
- ecc:module-regression
- wrangler
- cloudflare
- frameworks-on-cloudflare
- webapp-testing
- web-perf
- a11y-debugging
- pdf
"""

CHECK_RESULT_SCHEMA = {
    "type": "object",
    "properties": {
        "check_name": {"type": "string"},
        "status": {"type": "string", "enum": ["PASS", "WARN", "FAIL"]},
        "metrics": {"type": "object"},
        "issues": {"type": "array", "items": {"type": "string"}},
        "details": {"type": "string"},
    },
    "required": ["check_name", "status", "issues", "details"],
}

FINAL_W3_SCHEMA = {
    "type": "object",
    "properties": {
        "deploy_ready": {"type": "boolean"},
        "lint_errors": {"type": "integer"},
        "lint_warnings": {"type": "integer"},
        "build_passed": {"type": "boolean"},
        "git_clean_no_submodules": {"type": "boolean"},
        "runtime_smoke_passed": {"type": "boolean"},
        "blocking_issues": {"type": "array", "items": {"type": "string"}},
        "non_blocking_warnings": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "deploy_ready",
        "lint_errors",
        "lint_warnings",
        "build_passed",
        "git_clean_no_submodules",
        "runtime_smoke_passed",
        "blocking_issues",
    ],
}


async def run():
    phase("3.1 Quality Gates Estáticos (Git, Oxlint, Vite Build, Node Check, Pytest)")
    log("Executando verificação estilo ecc:verification-loop...")

    static_checks = [
        {
            "role": "Gate Lint, Build Frontend e Bundle Size",
            "prompt": (
                "Leia `ECC/.agents/skills/verification-loop/SKILL.md`. NÃO modifique código.\n"
                "Execute via `run_command`:\n"
                "1. `npm --prefix frontend run lint` (observe contagem exata de warnings e errors, e liste os principais arquivos/tipos de warning como react(purity), react-hooks, no-unused-vars).\n"
                "2. `npm --prefix frontend run build` (observe tamanho exato do JS/CSS gerado e warnings de chunk > 500kB).\n"
                "3. Procure usos de `localhost` ou `127.0.0.1` no código de produção em `frontend/src/` via `git grep -n \"localhost\" frontend/src`.\n"
                "Retorne apenas os resultados reais observados."
            ),
        },
        {
            "role": "Gate Git Submódulos, Secrets e Backend/Python Tests",
            "prompt": (
                "Leia `ECC/.agents/skills/verification-loop/SKILL.md`. NÃO modifique código.\n"
                "Execute via `run_command`:\n"
                "1. `git status` e `git ls-files --stage` filtrado por `160000` (confirmar ausência total de gitlinks/submódulos quebrados no Cloudflare).\n"
                "2. Verifique se algum `.env` com credenciais reais está rastreado no git (`git ls-files \"*.env*\"`) ou contém segredos.\n"
                "3. Rode checagem de sintaxe Node no backend (`node --check backend/src/server.js` e demais arquivos em `backend/src/`).\n"
                "4. Rode `python -m pytest tests/test_4d_graph.py -v`.\n"
                "Retorne exatamente o que cada comando retornou."
            ),
        },
    ]

    static_results = await parallel(
        static_checks,
        lambda c: agent(c["prompt"], schema=CHECK_RESULT_SCHEMA, role=c["role"], type_name="self"),
    )
    for r in static_results:
        log(f"[{r['check_name']}] {r['status']} -> {len(r['issues'])} problema(s)")

    phase("3.2 Auditoria Cloudflare Pages/Workers, Configs, API e PDFKit")
    infra_result = await agent(
        (
            "Auditoria SOMENTE LEITURA (não edite arquivos). Leia `.agents/skills/pdf/SKILL.md` (topo), "
            "`C:\\Users\\rodri\\.gemini\\config\\plugins\\cloudflare\\skills\\wrangler\\SKILL.md` e `frameworks-on-cloudflare/SKILL.md`.\n\n"
            "Inspecione:\n"
            "- `wrangler.toml` (raiz)\n"
            "- `frontend/wrangler.toml`\n"
            "- `frontend/vite.config.js`\n"
            "- `frontend/public/_headers`\n"
            "- `frontend/index.html`\n"
            "- `frontend/src/services/api.js`\n"
            "- `backend/src/utils/pdfGenerator.js`\n"
            "- `package.json` (raiz) e `frontend/package.json`\n\n"
            "Verifique:\n"
            "1. Conflito ou divergência entre `wrangler.toml` raiz (`./frontend/dist`) e `frontend/wrangler.toml` (`./dist`), e se `compatibility_date` está atualizada.\n"
            "2. Configuração do Vite (`vite.config.js`), code-splitting (bundle > 1.8 MB!), headers de segurança CSP/HSTS/CORS em `frontend/public/_headers` (atenção: CSP bloqueia Supabase/Three.js/Google Fonts?).\n"
            "3. `api.js` (URL base configurada para produção ou apontando para localhost?).\n"
            "4. `pdfGenerator.js` (validação de erro, encoding UTF-8/fontes, memória)."
        ),
        schema=CHECK_RESULT_SCHEMA,
        role="Auditoria Cloudflare & Infra & PDF",
        type_name="self",
    )
    log(f"[{infra_result['check_name']}] {infra_result['status']} -> {len(infra_result['issues'])} problema(s)")

    phase("3.3 Smoke Test Runtime do Build de Produção (Vite Preview)")
    runtime_result = await agent(
        (
            "Leia `.agents/skills/webapp-testing/SKILL.md` (e note `web-perf` e `a11y-debugging`). NÃO edite arquivos.\n"
            "Realize um teste real de runtime sobre o build `frontend/dist`:\n"
            "1. Verifique se Playwright (`python -c \"import playwright\"` ou `npx playwright --version`) está instalado com browser disponível.\n"
            "2. Em um ÚNICO script Python/Node temporário executado inline (que encerra o subprocesso `vite preview` no bloco `finally` para não deixar processo zumbi!), suba `npm --prefix frontend run preview -- --port 4173 --strictPort`, aguarde responder, e teste:\n"
            "   - HTTP GET `/` retorna 200 e HTML válido do Vite;\n"
            "   - Se Playwright/Chromium estiver disponível no sistema: abra `/` em headless Chromium, capture erros de `console` e `pageerror`, verifique se `/` redireciona automaticamente para `/login`, verifique ausência de botões fake de perfil na tela de login, preencha login inválido e verifique mensagem de erro, e verifique carregamento do Canvas 3D.\n"
            "   - Se Playwright NÃO estiver instalado, teste via HTTP (`urllib.request` em Python) os endpoints de assets JS/CSS do `dist/index.html` e reporte exatamente que o browser headless não pôde ser executado por ausência do binário, sem fingir execução.\n"
            "Garanta que a porta 4173 esteja encerrada ao terminar."
        ),
        schema=CHECK_RESULT_SCHEMA,
        role="Smoke Test Runtime Vite Preview",
        type_name="self",
    )
    log(f"[{runtime_result['check_name']}] {runtime_result['status']} -> {len(runtime_result['issues'])} problema(s)")

    phase("3.4 Consolidação Workflow 3")
    import json
    all_w3 = static_results + [infra_result, runtime_result]
    reports_json = json.dumps(all_w3, ensure_ascii=False, indent=2)
    consolidated = await agent(
        (
            "Consolide rigorosamente apenas os fatos observados nas saídas de comando e leituras de arquivo.\n"
            f"Resultados:\n{reports_json}"
        ),
        schema=FINAL_W3_SCHEMA,
        role="Consolidador Workflow 3",
        type_name="self",
    )
    log(f"Workflow 3 Deploy Ready={consolidated['deploy_ready']} | Lint Errors={consolidated['lint_errors']} | Build={consolidated['build_passed']}")
    final_payload = {"reports": all_w3, "consolidated": consolidated}
    print(json.dumps(final_payload, ensure_ascii=False, indent=2))
    return final_payload


await run()
