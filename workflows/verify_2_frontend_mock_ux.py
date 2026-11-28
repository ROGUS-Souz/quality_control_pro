"""
Workflow 2: Revisão de Dados Zerados de Produção, Dashboards, Checklists, UI/UX e Three.js.
Skills mapeadas (ver workflows/skills_mapping.json):
- redesign-existing-projects
- frontend-design
- design-taste-frontend
- high-end-visual-design
- modern-web-guidance
- threejs-fundamentals
- threejs-performance
- ecc:frontend-patterns
- full-output-enforcement
"""

AUDIT_SCHEMA = {
    "type": "object",
    "properties": {
        "module_group": {"type": "string"},
        "production_ready": {"type": "boolean"},
        "issues": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "severity": {"type": "string", "enum": ["CRITICO", "ALTO", "MEDIO", "BAIXO"]},
                    "file": {"type": "string"},
                    "line": {"type": "string"},
                    "category": {
                        "type": "string",
                        "enum": [
                            "FAKE_DATA_REMAINING",
                            "BROKEN_HOOK_OR_RUNTIME",
                            "UX_ALERT_OR_STATE",
                            "DESIGN_OR_A11Y",
                            "THREEJS_MEMORY_OR_PERF",
                            "INCOMPLETE_OR_TODO",
                        ],
                    },
                    "detail": {"type": "string"},
                    "fix_hint": {"type": "string"},
                },
                "required": ["severity", "file", "category", "detail", "fix_hint"],
            },
        },
        "verified_clean_files": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["module_group", "production_ready", "issues", "verified_clean_files"],
}

FINAL_W2_SCHEMA = {
    "type": "object",
    "properties": {
        "overall_readiness": {"type": "string"},
        "mock_data_leaks": {"type": "array", "items": {"type": "string"}},
        "runtime_bug_risks": {"type": "array", "items": {"type": "string"}},
        "ux_threejs_findings": {"type": "array", "items": {"type": "string"}},
        "priority_fixes": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["overall_readiness", "mock_data_leaks", "runtime_bug_risks", "priority_fixes"],
}


async def run():
    phase("2.1 Auditoria de Zeroing de Dados Fake & Estados de Produção")
    log("Disparando auditoria paralela com redesign-existing-projects, frontend-patterns e full-output-enforcement...")

    module_groups = [
        {
            "role": "Auditoria Checklists Diários (Frio, Quente, Hortifruti, Óleo)",
            "prompt": (
                "Auditoria SOMENTE LEITURA (não edite arquivos). Siga `.agents/skills/redesign-existing-projects/SKILL.md` "
                "(seções Interactivity/States e Content) e `ECC/.agents/skills/frontend-patterns/SKILL.md`.\n\n"
                "Inspecione TODOS os arquivos de checklist:\n"
                "- `frontend/src/modules/checklists/pages/EquipamentosChecklistPage.jsx`\n"
                "- `frontend/src/modules/checklists/pages/EquipamentosQuentesPage.jsx`\n"
                "- `frontend/src/modules/checklists/pages/HigienizacaoHortifrutiPage.jsx`\n"
                "- `frontend/src/modules/checklists/pages/HortifrutiChecklistPage.jsx`\n"
                "- `frontend/src/modules/checklists/pages/OleoChecklistPage.jsx`\n"
                "- `frontend/src/modules/checklists/pages/DescartePage.jsx`\n\n"
                "Verifique:\n"
                "1. Se ainda existem dados fictícios pré-preenchidos (nomes de pessoas fake como João Silva/Carlos Souza/Maria Oliveira, CNPJs/licenças ambientais inventadas em `OleoChecklistPage`, temperaturas fake, datas de 2026 hardcoded).\n"
                "2. Se páginas como `HortifrutiChecklistPage.jsx` estão órfãs (sem rota no App.jsx) ou contêm dados fake.\n"
                "3. Se algum checklist ainda usa `window.alert()` ou `console.log` no lugar de feedback inline e persistência real no Supabase.\n"
                "4. Bugs sutis de JS/React (ex: propriedades com acento como `responsável` vs `responsavel`, referências indefinidas do `useAuth()`)."
            ),
        },
        {
            "role": "Auditoria Dashboards, Auditoria & Documentos",
            "prompt": (
                "Auditoria SOMENTE LEITURA (não edite arquivos). Siga `.agents/skills/redesign-existing-projects/SKILL.md` e `.agents/skills/full-output-enforcement/SKILL.md`.\n\n"
                "Inspecione:\n"
                "- `frontend/src/modules/dashboard/pages/DashboardGestaoPage.jsx`\n"
                "- `frontend/src/modules/dashboard/pages/DashboardQualidadePage.jsx`\n"
                "- `frontend/src/modules/dashboard/pages/DashboardPage.jsx`\n"
                "- `frontend/src/modules/audit/pages/SimuladorFiscalizacaoPage.jsx`\n"
                "- `frontend/src/modules/documents/pages/DocumentosPage.jsx`\n"
                "- `frontend/src/modules/reports/pages/RelatoriosPage.jsx`\n\n"
                "Verifique:\n"
                "1. Quais dashboards ou páginas ainda exibem números financeiros, CMVs, notas de conformidade, laudos, ASOs de funcionários fictícios (ex: `Lucas Silveira`, `Ipanema Gourmet`, `R$ 285.400`, `96.2%`) em vez de estarem zerados para um cliente novo em produção.\n"
                "2. Se existem propriedades do `useAuth()` que foram removidas na refatoração e ainda são chamadas nesses arquivos (ex: `alternarRestaurante`, `restaurantesRede`, `alternarPerfil`).\n"
                "3. Se existem botões mortos (`#` ou sem `onClick`), `alert()`, dados hardcoded de datas/meses (`Outubro/2026`) ou se o estado vazio tem CTA real."
            ),
        },
        {
            "role": "Auditoria Estoque, Receitas, Fichas Técnicas e Componentes",
            "prompt": (
                "Auditoria SOMENTE LEITURA (não edite arquivos). Siga `.agents/skills/redesign-existing-projects/SKILL.md` e `ECC/.agents/skills/frontend-patterns/SKILL.md`.\n\n"
                "Inspecione:\n"
                "- `frontend/src/modules/inventory/pages/EstoquePage.jsx`\n"
                "- `frontend/src/modules/recipes/pages/FichasTecnicasPage.jsx`\n"
                "- `frontend/src/modules/recipes/pages/RendimentoProteinasPage.jsx`\n"
                "- `frontend/src/modules/recipes/components/BancoInsumosTab.jsx`\n"
                "- `frontend/src/modules/checklists/components/CalibracaoEquipamentosCard.jsx`\n"
                "- `frontend/src/modules/checklists/components/EvidenceUploader.jsx`\n\n"
                "Verifique:\n"
                "1. Se `EstoquePage`, `FichasTecnicasPage`, `RendimentoProteinasPage` ou `CalibracaoEquipamentosCard` iniciam com itens fictícios de restaurante (carnes, salmão, lotes fake, receitas fake, certificados falsos) em vez de zerados para produção.\n"
                "2. Se `EvidenceUploader.jsx` funciona com Supabase Storage / fallback seguro e validação de tamanho/tipo de arquivo.\n"
                "3. Se há problemas de persistência ou `useAuth()` quebrado."
            ),
        },
    ]

    module_results = await parallel(
        module_groups,
        lambda g: agent(g["prompt"], schema=AUDIT_SCHEMA, role=g["role"], type_name="self"),
    )
    for r in module_results:
        log(f"[{r['module_group']}] ready={r['production_ready']} | issues={len(r['issues'])}")

    phase("2.2 Auditoria Three.js 3D, UI/UX Design System & Web Moderno")
    ux_3d_result = await agent(
        (
            "Auditoria SOMENTE LEITURA (não edite arquivos). Leia `.agents/skills/threejs-fundamentals/SKILL.md`, "
            "`.agents/skills/threejs-performance/SKILL.md` (primeiras 150 linhas) e `.agents/skills/high-end-visual-design/SKILL.md`.\n\n"
            "Inspecione:\n"
            "- `frontend/src/components/3d/KitchenCanvas3D.jsx`\n"
            "- `frontend/src/components/presentation/RoadShowModal.jsx`\n"
            "- `frontend/src/hooks/useImageCompressor.js`\n"
            "- `frontend/src/index.css`\n"
            "- `frontend/src/App.css`\n\n"
            "Verifique:\n"
            "1. WebGL & Three.js: cleanup adequado no `useEffect` (`cancelAnimationFrame`, `removeEventListener('resize')`, `renderer.dispose()`, `geometry.dispose()`, `material.dispose()`, `texture.dispose()`), `pixelRatio` limitado, uso de CPU/GPU e riscos de memory leak.\n"
            "2. UI/UX & Mobile-First: `min-h-[100dvh]` vs `h-screen`, touch targets >= 44px em checklists de cozinha, contraste de cores, scroll horizontal em tabelas, uso excessivo de `backdrop-blur` em containers com scroll, e acessibilidade de modais/botões sem label.\n"
            "3. Se `RoadShowModal.jsx` está sendo usado ou ficou como código morto / apresentação mockada."
        ),
        schema=AUDIT_SCHEMA,
        role="Auditoria Three.js 3D & UI/UX",
        type_name="self",
    )
    log(f"[{ux_3d_result['module_group']}] ready={ux_3d_result['production_ready']} | issues={len(ux_3d_result['issues'])}")

    phase("2.3 Consolidação Workflow 2")
    import json
    all_w2 = module_results + [ux_3d_result]
    reports_json = json.dumps(all_w2, ensure_ascii=False, indent=2)
    consolidated = await agent(
        (
            "Consolide todas as descobertas de produção zeroed-out, dados fake remanescentes, bugs de runtime e UI/UX/3D.\n"
            f"Resultados:\n{reports_json}"
        ),
        schema=FINAL_W2_SCHEMA,
        role="Consolidador Workflow 2",
        type_name="self",
    )
    log(f"Workflow 2 Readiness: {consolidated['overall_readiness']} | Vazamentos mock: {len(consolidated['mock_data_leaks'])}")
    final_payload = {"reports": all_w2, "consolidated": consolidated}
    print(json.dumps(final_payload, ensure_ascii=False, indent=2))
    return final_payload


await run()
