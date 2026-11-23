# GEMINI.md - Quality Control Pro Operating Standard

Bem-vindo ao projeto **Quality Control Pro (ADS - SITE)**.
Este arquivo estabelece os padrões arquiteturais, regras de execução, diretrizes de segurança e convenções para o agente autônomo.

---

## 1. Stack Tecnológica e Arquitetura

O projeto é estruturado em duas camadas principais:

### Frontend (`frontend/`)
* **Framework:** React 19 (`react`, `react-dom`) com Vite.
* **Estilização:** Tailwind CSS v4 (`@tailwindcss/vite`) + `clsx` + `tailwind-merge`.
* **Roteamento:** React Router DOM v7 (`react-router-dom`).
* **Estado & Backend-as-a-Service:** Supabase Client (`@supabase/supabase-js`).
* **Visualização 3D & Ícones:** Three.js (`three`) e Lucide React (`lucide-react`).
* **Qualidade de Código:** Oxlint (`oxlint`).
* **Hospedagem / Edge:** Cloudflare Pages com Wrangler (`wrangler.toml`).

### Backend (`backend/`)
* **Ambiente:** Node.js com Express 5 (`express`).
* **Banco de Dados:** MongoDB com Mongoose 8 (`mongoose`), integrado ao schema relacional Supabase (`supabase_schema.sql`).
* **Autenticação:** JWT (`jsonwebtoken`) e Hash Bcrypt (`bcryptjs`).
* **Uploads e Mídia:** Cloudinary com Multer (`multer-storage-cloudinary`).
* **Automação:** Tarefas agendadas com Node-cron (`node-cron`).
* **Documentos:** Geração de relatórios com PDFKit (`pdfkit`).

---

## 2. Princípios de Execução e Qualidade de Código ("Anti-Slop")

1. **Design Editorial e Moderno (Sem Interfaces Genéricas de IA):**
   * Ao criar componentes visuais, respeite a paleta escura/moderna, tipografia calibrada, espaçamentos generosos e hierarquia nítida.
   * Evite layouts clichês de IA (cards aninhados excessivamente, gradientes roxos sem contraste).
   * Utilize as skills de frontend disponíveis no workspace (`design-taste-frontend`, `high-end-visual-design`).

2. **Imutabilidade e Segurança:**
   * Nunca faça hardcode de segredos, URLs privadas, tokens ou senhas (`.env` sempre).
   * Todas as consultas e mutações em bancos de dados (MongoDB ou Supabase) devem ter validação de esquema nos limites da aplicação.
   * Validação de permissões e controle de acesso estrito antes de mutações de dados de controle de qualidade.

3. **Ciclo de Entrega e Verificação Contínua (TDD):**
   * Antes de considerar uma tarefa como concluída, execute o linter (`npm --prefix frontend run lint`) ou os testes aplicáveis.
   * Mensagens de erro devem ser claras e falhar deliberadamente (*fail-fast*) em vez de engolir exceções em silêncio.

---

## 3. Estrutura de Pastas e Convenções

```
ADS - SITE/
├── frontend/             # Single-Page Application (React 19 + Vite)
│   ├── src/              # Componentes, páginas, hooks e serviços
│   └── wrangler.toml     # Configuração de deploy Cloudflare Pages
├── backend/              # API REST (Express 5 + MongoDB/Supabase)
│   └── src/server.js     # Entrypoint da aplicação backend
├── ECC/                  # Harness OS & Automação Agêntica
└── agentic_4d_graph/     # Motor de Roteamento Geodésico 4D
```

---

## 4. Roteamento Agêntico e Segurança (Zero-Trust Gateguard)

* Para mutações de banco de dados, migrações de schema ou alterações de autenticação, o agente **deve** acionar a Barreira de Segurança Gateguard ou a skill `agent-security-hardening` antes de persistir alterações destrutivas.
* Mudanças estruturais em múltiplos componentes devem passar por planejamento prévio (`/plan`).
