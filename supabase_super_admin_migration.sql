-- ==============================================================================
-- QUALITYCONTROL PRO - MIGRAÇÃO MULTI-TENANT & MÓDULO SUPER ADMIN
-- Arquitetura Zero-Trust, Isolamento Operacional Absoluto & LGPD
-- ==============================================================================

-- 1. Habilitar extensões necessárias
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 2. Tabela de Planos de Assinatura (Configurada rigorosamente conforme diretrizes comerciais)
create table if not exists public.planos (
    id uuid default gen_random_uuid() primary key,
    nome text not null,
    slug text not null unique,
    preco_mensal numeric(10,2) not null,
    preco_loja_adicional numeric(10,2) default 0,
    minimo_lojas integer default 1,
    limite_lojas integer not null, -- Ex: 1, 2, 999
    limite_operadores integer not null, -- Ex: 10, 30, 9999 (ilimitado)
    limite_rts integer not null default 1,
    limite_storage_mb integer not null, -- 3GB = 3072, 15GB = 15360, 30GB = 30720
    modulos_inclusos jsonb not null default '[]'::jsonb,
    ativo boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Inserir / Atualizar os 3 Planos Oficiais
insert into public.planos (id, nome, slug, preco_mensal, preco_loja_adicional, minimo_lojas, limite_lojas, limite_operadores, limite_rts, limite_storage_mb, modulos_inclusos)
values
    (
        '10000000-0000-0000-0000-000000000001',
        'Plano Essencial',
        'essencial',
        149.00,
        0.00,
        1,
        1,
        10,
        1,
        3072, -- 3 GB para fotos
        '["temperaturas_equipamentos", "oleo_fritura", "higienizacao_hortifruti", "documentacao", "estoque_validade_recebimento"]'::jsonb
    ),
    (
        '10000000-0000-0000-0000-000000000002',
        'Plano Profissional',
        'profissional',
        299.00,
        0.00,
        1,
        2,
        30,
        2,
        15360, -- 15 GB para fotos
        '["temperaturas_equipamentos", "oleo_fritura", "higienizacao_hortifruti", "documentacao", "estoque_validade_recebimento", "rendimento_proteinas", "descartes_perdas", "cmv_gestao"]'::jsonb
    ),
    (
        '10000000-0000-0000-0000-000000000003',
        'Plano Premium Enterprise',
        'premium',
        599.00,
        50.00, -- R$ 50,00 por loja adicional além das 5 mínimas
        5,
        999, -- Multilojas
        9999, -- Operadores ilimitados
        9999,
        30720, -- 30 GB para fotos
        '["temperaturas_equipamentos", "oleo_fritura", "higienizacao_hortifruti", "documentacao", "estoque_validade_recebimento", "rendimento_proteinas", "descartes_perdas", "cmv_gestao", "fichas_tecnicas", "rotulagem_anvisa", "checklists_avancados", "manual_boas_praticas_editavel"]'::jsonb
    )
on conflict (slug) do update set
    preco_mensal = excluded.preco_mensal,
    preco_loja_adicional = excluded.preco_loja_adicional,
    minimo_lojas = excluded.minimo_lojas,
    limite_lojas = excluded.limite_lojas,
    limite_operadores = excluded.limite_operadores,
    limite_rts = excluded.limite_rts,
    limite_storage_mb = excluded.limite_storage_mb,
    modulos_inclusos = excluded.modulos_inclusos;

-- 3. Tabela de Tenants (Empresas / CNPJs Matriz)
create table if not exists public.tenants (
    id uuid default gen_random_uuid() primary key,
    razao_social text not null,
    nome_fantasia text not null,
    cnpj varchar(18) not null unique,
    inscricao_estadual text,
    contato_nome text not null,
    contato_email text not null,
    contato_telefone text not null,
    cidade text default 'Rio de Janeiro',
    estado varchar(2) default 'RJ',
    status text check (status in ('trial', 'ativo', 'suspenso', 'cancelado')) default 'trial',
    plano_id uuid references public.planos(id) default '10000000-0000-0000-0000-000000000001',
    lojas_contratadas integer default 1,
    data_adesao timestamp with time zone default timezone('utc'::text, now()) not null,
    trial_expira_em timestamp with time zone,
    bloqueado_inadimplencia boolean default false,
    motivo_bloqueio text,
    is_piloto_gratuito boolean default false, -- Flag especial para validação MVP
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Vincular a Tabela de Restaurantes (Unidades) ao Tenant correspondente
alter table public.restaurantes 
    add column if not exists tenant_id uuid references public.tenants(id) on delete cascade;

-- 5. Atualizar Perfis de Usuários (RBAC com inclusão estrita de 'super_admin')
-- Super Admin NÃO possui restaurante_id nem tenant_id (isolamento absoluto por construção)
alter table public.perfis_usuarios alter column restaurante_id drop default;
alter table public.perfis_usuarios drop constraint if exists perfis_usuarios_role_check;
alter table public.perfis_usuarios 
    add constraint perfis_usuarios_role_check 
    check (role in ('super_admin', 'gestor', 'nutricionista', 'manipulador'));

alter table public.perfis_usuarios 
    add column if not exists tenant_id uuid references public.tenants(id) on delete set null;

alter table public.perfis_usuarios drop constraint if exists perfis_super_admin_isolation_check;
alter table public.perfis_usuarios 
    add constraint perfis_super_admin_isolation_check 
    check ((role = 'super_admin' and restaurante_id is null and tenant_id is null) or role <> 'super_admin');

-- 6. Tabela de Descontos Comerciais Configuráveis por CNPJ
create table if not exists public.tenant_descontos (
    id uuid default gen_random_uuid() primary key,
    tenant_id uuid references public.tenants(id) on delete cascade not null,
    tipo text check (tipo in ('percentual', 'valor_fixo')) not null,
    valor numeric(10,2) not null,
    recorrente boolean default false,
    data_inicio date default current_date not null,
    data_fim date,
    motivo text not null,
    ativo boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Tabela de Faturas e Histórico de Cobrança
create table if not exists public.faturas (
    id uuid default gen_random_uuid() primary key,
    tenant_id uuid references public.tenants(id) on delete cascade not null,
    numero_fatura text not null unique,
    valor_bruto numeric(10,2) not null,
    valor_desconto numeric(10,2) default 0.00,
    valor_liquido numeric(10,2) not null,
    status text check (status in ('em_aberto', 'pago', 'atrasado', 'isento', 'cancelado')) default 'em_aberto',
    data_emissao date default current_date not null,
    data_vencimento date not null,
    data_pagamento timestamp with time zone,
    metodo_pagamento text default 'isento_piloto',
    comprovante_url text,
    observacoes text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Tabela de Telemetria de Uso Orientada à Privacidade (LGPD - Estritamente Volumétrica)
create table if not exists public.tenant_usage_metrics (
    id uuid default gen_random_uuid() primary key,
    tenant_id uuid references public.tenants(id) on delete cascade not null,
    periodo date default current_date not null,
    total_requests integer default 0,
    bytes_transferred bigint default 0,
    storage_bytes_used bigint default 0,
    active_users_count integer default 0,
    records_created_count integer default 0,
    unique(tenant_id, periodo)
);

-- 9. Tabela de Auditoria Imutável do Super Admin
create table if not exists public.admin_audit_logs (
    id uuid default gen_random_uuid() primary key,
    super_admin_id uuid references auth.users(id),
    super_admin_email text not null,
    tenant_id uuid references public.tenants(id) on delete set null,
    acao text not null,
    detalhes jsonb default '{}'::jsonb not null,
    ip_origem text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==============================================================================
-- 10. POLÍTICAS DE ROW LEVEL SECURITY (RLS) - ISOLAMENTO ABSOLUTO
-- ==============================================================================

alter table public.planos enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_descontos enable row level security;
alter table public.faturas enable row level security;
alter table public.tenant_usage_metrics enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Helper Function: Checa se o usuário autenticado é Super Admin
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis_usuarios 
    where id = (select auth.uid()) and role = 'super_admin'
  );
$$;

-- Helper Function: Retorna o tenant_id do usuário autenticado
create or replace function public.get_meu_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select tenant_id from public.perfis_usuarios where id = (select auth.uid())),
    (select tenant_id from public.restaurantes where id = public.get_meu_restaurante_id())
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;
revoke all on function public.get_meu_tenant_id() from public, anon;
grant execute on function public.get_meu_tenant_id() to authenticated;

-- Regras da Tabela de Planos:
drop policy if exists "planos_leitura_geral" on public.planos;
create policy "planos_leitura_geral" on public.planos
for select to authenticated using (true);

drop policy if exists "planos_modificacao_super_admin" on public.planos;
create policy "planos_modificacao_super_admin" on public.planos
for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- Regras da Tabela de Tenants:
drop policy if exists "tenants_super_admin_all" on public.tenants;
create policy "tenants_super_admin_all" on public.tenants
for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "tenants_gestor_select" on public.tenants;
create policy "tenants_gestor_select" on public.tenants
for select to authenticated using (
  id = public.get_meu_tenant_id() and public.get_meu_role() in ('gestor', 'nutricionista')
);

-- Regras da Tabela de Descontos Comerciais:
drop policy if exists "descontos_super_admin_all" on public.tenant_descontos;
create policy "descontos_super_admin_all" on public.tenant_descontos
for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "descontos_gestor_select" on public.tenant_descontos;
create policy "descontos_gestor_select" on public.tenant_descontos
for select to authenticated using (
  tenant_id = public.get_meu_tenant_id() and public.get_meu_role() = 'gestor'
);

-- Políticas de Gerenciamento pelo Super Admin em Restaurantes e Perfis (sem acessar conteúdo operacional)
drop policy if exists "restaurantes_super_admin_insert" on public.restaurantes;
create policy "restaurantes_super_admin_insert" on public.restaurantes
for insert to authenticated with check (public.is_super_admin());

drop policy if exists "restaurantes_super_admin_update" on public.restaurantes;
create policy "restaurantes_super_admin_update" on public.restaurantes
for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "perfis_super_admin_manage" on public.perfis_usuarios;
create policy "perfis_super_admin_manage" on public.perfis_usuarios
for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- Regras da Tabela de Faturas:
drop policy if exists "faturas_super_admin_all" on public.faturas;
create policy "faturas_super_admin_all" on public.faturas
for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "faturas_gestor_select" on public.faturas;
create policy "faturas_gestor_select" on public.faturas
for select to authenticated using (tenant_id = public.get_meu_tenant_id() and public.get_meu_role() in ('gestor', 'super_admin'));

-- Regras da Tabela de Telemetria:
drop policy if exists "metrics_super_admin_all" on public.tenant_usage_metrics;
create policy "metrics_super_admin_all" on public.tenant_usage_metrics
for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "metrics_gestor_select" on public.tenant_usage_metrics;
create policy "metrics_gestor_select" on public.tenant_usage_metrics
for select to authenticated using (
  tenant_id = public.get_meu_tenant_id() and public.get_meu_role() in ('gestor', 'nutricionista')
);

-- Regras de Auditoria:
drop policy if exists "audit_super_admin_select" on public.admin_audit_logs;
create policy "audit_super_admin_select" on public.admin_audit_logs
for select to authenticated using (public.is_super_admin());

drop policy if exists "audit_super_admin_insert" on public.admin_audit_logs;
create policy "audit_super_admin_insert" on public.admin_audit_logs
for insert to authenticated with check (public.is_super_admin());

create or replace trigger trg_proibir_mutacao_admin_audit_logs
before update or delete on public.admin_audit_logs
for each row execute function public.impedir_exclusao_sanitaria();

-- ==============================================================================
-- 11. GARANTIA ABSOLUTA DE ISOLAMENTO OPERACIONAL (SUPER ADMIN NUNCA LÊ OPERAÇÃO)
-- ==============================================================================

-- 12. TRIGGER DE TELEMETRIA SEM VIOLAÇÃO DE PRIVACIDADE
create or replace function public.trigger_telemetria_incremento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_tenant_id uuid;
begin
    select tenant_id into v_tenant_id from public.restaurantes where id = NEW.restaurante_id;
    if v_tenant_id is not null then
        insert into public.tenant_usage_metrics (tenant_id, periodo, records_created_count)
        values (v_tenant_id, current_date, 1)
        on conflict (tenant_id, periodo) do update set
            records_created_count = public.tenant_usage_metrics.records_created_count + 1;
    end if;
    return NEW;
end;
$$;

-- Índices de Performance SaaS Multi-Tenant
create index if not exists idx_tenants_plano_id on public.tenants (plano_id);
create index if not exists idx_tenants_status_created on public.tenants (status, created_at desc);
create index if not exists idx_restaurantes_tenant_id on public.restaurantes (tenant_id);
create index if not exists idx_perfis_tenant_id on public.perfis_usuarios (tenant_id);
create index if not exists idx_tenant_descontos_tenant_id on public.tenant_descontos (tenant_id);
create index if not exists idx_faturas_tenant_id on public.faturas (tenant_id, data_vencimento desc);
create index if not exists idx_admin_audit_tenant_created on public.admin_audit_logs (tenant_id, created_at desc);

-- Acoplamento do trigger às tabelas de aferição para telemetria cega
drop trigger if exists trg_telemetria_afericoes on public.afericoes_equipamentos;
create trigger trg_telemetria_afericoes
after insert on public.afericoes_equipamentos
for each row execute function public.trigger_telemetria_incremento();

drop trigger if exists trg_telemetria_oleo on public.oleo_fritura;
create trigger trg_telemetria_oleo
after insert on public.oleo_fritura
for each row execute function public.trigger_telemetria_incremento();
