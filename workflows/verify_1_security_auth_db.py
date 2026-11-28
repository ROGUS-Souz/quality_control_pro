"""
Workflow 1: Revisão de Autenticação, RBAC, Multi-Tenancy, Banco Supabase/RLS e Backend.
Skills mapeadas (ver workflows/skills_mapping.json):
- supabase
- supabase-postgres-best-practices
- ecc:security-review
- ecc:backend-patterns
- ecc:api-design
- ecc:change-impact
"""

FINDING_SCHEMA = {
    "type": "object",
    "properties": {
        "area": {"type": "string"},
        "status": {"type": "string", "enum": ["PASS", "WARN", "FAIL"]},
        "findings": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "severity": {"type": "string", "enum": ["CRITICO", "ALTO", "MEDIO", "BAIXO"]},
                    "file": {"type": "string"},
                    "line": {"type": "string"},
                    "title": {"type": "string"},
                    "evidence": {"type": "string"},
                    "recommendation": {"type": "string"},
                },
                "required": ["severity", "file", "title", "evidence", "recommendation"],
            },
        },
        "summary": {"type": "string"},
    },
    "required": ["area", "status", "findings", "summary"],
}

SUMMARY_SCHEMA = {
    "type": "object",
    "properties": {
        "overall_status": {"type": "string"},
        "critical_count": {"type": "integer"},
        "high_count": {"type": "integer"},
        "medium_count": {"type": "integer"},
        "low_count": {"type": "integer"},
        "top_risks": {"type": "array", "items": {"type": "string"}},
        "action_plan": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["overall_status", "critical_count", "high_count", "top_risks", "action_plan"],
}


async def run():
    phase("1.1 Auth, RBAC, Rotas e Super Admin (Frontend)")
    log("Carregando regras de supabase, security-review e change-impact para auditoria paralela...")

    auth_tasks = [
        {
            "role": "Auditoria AuthContext e LoginPage",
            "prompt": (
                "Auditoria SOMENTE LEITURA (não edite arquivos). Antes de analisar, leia o checklist de segurança em "
                "`.agents/skills/supabase/SKILL.md` (linhas 33-76) e `ECC/.agents/skills/security-review/SKILL.md` (linhas 1-120).\n\n"
                "Inspecione completamente os arquivos:\n"
                "- `frontend/src/context/AuthContext.jsx`\n"
                "- `frontend/src/pages/LoginPage.jsx`\n"
                "- `frontend/src/services/supabase.js`\n\n"
                "Verifique objetivamente com arquivo e número de linha:\n"
                "1. Credenciais ou tokens hardcoded no bundle cliente (ex: senha do Super Admin em texto claro, tokens estáticos).\n"
                "2. Escalada de privilégio via `localStorage` (ex: `qc_super_admin === 'true'` confiável sem validar JWT no servidor).\n"
                "3. Fallback de papel (`role`) quando `perfis_usuarios` falha ou não existe linha no banco.\n"
                "4. Exposição de chaves Supabase, tratamento de sessão (`getSession` vs `getUser`, `onAuthStateChange`) e `user_metadata` vs `app_metadata`.\n"
                "5. Se LoginPage possui qualquer botão fake, pré-preenchimento ou vazamento.\n"
                "Retorne apenas fatos verificados diretamente nos arquivos."
            ),
        },
        {
            "role": "Auditoria Route Guards, Header, Sidebar e XSS",
            "prompt": (
                "Auditoria SOMENTE LEITURA (não edite arquivos). Siga `ECC/.agents/skills/security-review/SKILL.md` e `ECC/.agents/skills/change-impact/SKILL.md`.\n\n"
                "Inspecione completamente os arquivos:\n"
                "- `frontend/src/App.jsx`\n"
                "- `frontend/src/components/layout/Header.jsx`\n"
                "- `frontend/src/components/layout/Sidebar.jsx`\n"
                "- `frontend/src/modules/admin/components/AdminLayout.jsx`\n"
                "- `frontend/src/utils/security.js`\n\n"
                "Verifique objetivamente com arquivo e linha:\n"
                "1. Se `ProtectedRoute` bloqueia acesso não autenticado em TODAS as rotas.\n"
                "2. Se há RBAC por rota operacional (ex: um `manipulador` pode digitar `/dashboard-gestao` ou `/fichas-tecnicas` na URL e acessar?).\n"
                "3. Se planos (Essencial, Profissional, Premium) estão realmente aplicados/bloqueando módulos no `Sidebar.jsx` e nas rotas (Plano Essencial não deveria liberar Fichas Técnicas / CMV / Perdas).\n"
                "4. Se `Header.jsx` e `Sidebar.jsx` ainda possuem qualquer resquício de troca de perfil fake ou referências indefinidas do `useAuth()`.\n"
                "5. Efetividade de `frontend/src/utils/security.js`."
            ),
        },
        {
            "role": "Auditoria Super Admin e Telemetria LGPD",
            "prompt": (
                "Auditoria SOMENTE LEITURA (não edite arquivos). Siga `.agents/skills/supabase/SKILL.md` e `ECC/.agents/skills/security-review/SKILL.md`.\n\n"
                "Inspecione:\n"
                "- `frontend/src/services/adminService.js`\n"
                "- `frontend/src/modules/admin/pages/AdminDashboardPage.jsx`\n"
                "- `frontend/src/modules/admin/pages/AdminTenantsPage.jsx`\n"
                "- `frontend/src/modules/admin/pages/AdminPlansPage.jsx`\n"
                "- `frontend/src/modules/admin/pages/AdminInvoicesPage.jsx`\n"
                "- `frontend/src/modules/admin/pages/AdminTelemetryPage.jsx`\n"
                "- `frontend/src/modules/admin/pages/AdminAuditPage.jsx`\n\n"
                "Verifique objetivamente com arquivo e linha:\n"
                "1. Se os dados do Super Admin são persistidos no Supabase real ou dependem de mocks/seeds em `localStorage` (e se existem CNPJs/tenants ou métricas falsas pré-populados em produção!).\n"
                "2. Se o provisionamento de usuário admin do restaurante realmente cria conta no Supabase Auth ou apenas grava objeto fake.\n"
                "3. Se a telemetria cumpre 100% isolamento LGPD (apenas contadores agregados/volumetria, sem conteúdo operacional do restaurante).\n"
                "4. Se os planos batem exatamente com a regra de negócio definida pelo usuário (Essencial: 1 loja, 10 op + 1 RT, 3GB; Profissional: 2 lojas, 30 op, 15GB; Premium: mín 5 lojas + R$50 loja adicional, ilimitado, 30GB; MVP gratuito)."
            ),
        },
    ]

    frontend_auth_results = await parallel(
        auth_tasks,
        lambda t: agent(t["prompt"], schema=FINDING_SCHEMA, role=t["role"], type_name="self"),
    )
    for res in frontend_auth_results:
        log(f"[{res['area']}] {res['status']} -> {len(res['findings'])} achado(s)")

    phase("1.2 Banco de Dados Supabase, SQL Schemas e Políticas RLS")
    db_result = await agent(
        (
            "Auditoria SOMENTE LEITURA (não edite arquivos). Leia `.agents/skills/supabase-postgres-best-practices/SKILL.md` e `.agents/skills/supabase/SKILL.md`.\n\n"
            "Inspecione os arquivos SQL na raiz:\n"
            "- `supabase_schema.sql`\n"
            "- `supabase_schema_hardening.sql`\n"
            "- `supabase_super_admin_migration.sql`\n\n"
            "E compare com as queries feitas no frontend (`AuthContext.jsx`, `adminService.js`, `EquipamentosChecklistPage.jsx`, `EvidenceUploader.jsx`).\n"
            "Verifique:\n"
            "1. Uso de `auth.role()` depreciado, políticas `TO authenticated` sem filtro de `tenant_id` (risco BOLA/IDOR), ausência de `WITH CHECK` em `UPDATE`, funções `SECURITY DEFINER` expostas em `public`.\n"
            "2. Consistência de nomes de tabelas e colunas entre os 3 SQLs e o código JS (ex: `perfis_usuarios`, `restaurantes`, `tenants`, `plans`, `subscriptions`, `invoices`, `tenant_usage_metrics`, `admin_audit_logs`, `afericoes_equipamentos`).\n"
            "3. Índices em `tenant_id` / `restaurante_id` e isolamento entre Super Admin e tabelas operacionais."
        ),
        schema=FINDING_SCHEMA,
        role="Auditoria Supabase SQL & RLS",
        type_name="self",
    )
    log(f"[{db_result['area']}] {db_result['status']} -> {len(db_result['findings'])} achado(s)")

    phase("1.3 Backend Express, APIs e Segredos no Repositório")
    backend_result = await agent(
        (
            "Auditoria SOMENTE LEITURA (não edite arquivos). Leia `ECC/.agents/skills/backend-patterns/SKILL.md` e `ECC/.agents/skills/security-review/SKILL.md`.\n\n"
            "Inspecione `backend/src/` (todos os arquivos em config, controllers, middleware, models, routes, utils e `server.js`) e `frontend/src/services/api.js`.\n"
            "Também rode `git ls-files \"*env*\"` para verificar se algum `.env` está versionado no Git!\n"
            "Verifique:\n"
            "1. Segurança JWT, fallbacks de segredo (`process.env.JWT_SECRET || 'secret'`), bcrypt, validação de entrada, Mongoose/Express 5 compatibility.\n"
            "2. Isolamento multi-tenant nos controllers/models do backend Express (`restaurantId`/`tenantId` nos filtros ou vazamento cross-tenant).\n"
            "3. Arquivos `.env` versionados ou expostos e divergências entre `frontend/src/services/api.js` e `backend/src/routes/`."
        ),
        schema=FINDING_SCHEMA,
        role="Auditoria Backend Express & Secrets",
        type_name="self",
    )
    log(f"[{backend_result['area']}] {backend_result['status']} -> {len(backend_result['findings'])} achado(s)")

    phase("1.4 Consolidação Workflow 1")
    import json
    all_reports = frontend_auth_results + [db_result, backend_result]
    reports_json = json.dumps(all_reports, ensure_ascii=False, indent=2)
    consolidated = await agent(
        (
            "Consolide os resultados da auditoria de Segurança, Auth, RBAC, Multi-Tenancy, Supabase e Backend sem inventar dados.\n"
            f"Relatórios brutos:\n{reports_json}"
        ),
        schema=SUMMARY_SCHEMA,
        role="Consolidador Workflow 1",
        type_name="self",
    )
    log(f"Workflow 1 Status Geral: {consolidated['overall_status']} | Criticos={consolidated['critical_count']} Altos={consolidated['high_count']}")
    final_payload = {"reports": all_reports, "consolidated": consolidated}
    print(json.dumps(final_payload, ensure_ascii=False, indent=2))
    return final_payload


await run()
