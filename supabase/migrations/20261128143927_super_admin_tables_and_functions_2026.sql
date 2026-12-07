create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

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
        3072,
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
        15360,
        '["temperaturas_equipamentos", "oleo_fritura", "higienizacao_hortifruti", "documentacao", "estoque_validade_recebimento", "rendimento_proteinas", "descartes_perdas", "cmv_gestao"]'::jsonb
    ),
    (
        '10000000-0000-0000-0000-000000000003',
        'Plano Premium Enterprise',
        'premium',
        599.00,
        50.00,
        5,
        999,
        9999,
        9999,
        30720,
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
    is_piloto_gratuito boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.restaurantes 
    add column if not exists tenant_id uuid references public.tenants(id) on delete cascade;

alter table public.perfis_usuarios 
    add column if not exists tenant_id uuid references public.tenants(id) on delete set null;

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

alter table public.planos enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_descontos enable row level security;
alter table public.faturas enable row level security;
alter table public.tenant_usage_metrics enable row level security;
alter table public.admin_audit_logs enable row level security;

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

create index if not exists idx_tenants_plano_id on public.tenants (plano_id);
create index if not exists idx_tenants_status_created on public.tenants (status, created_at desc);
create index if not exists idx_restaurantes_tenant_id on public.restaurantes (tenant_id);
create index if not exists idx_perfis_tenant_id on public.perfis_usuarios (tenant_id);
create index if not exists idx_tenant_descontos_tenant_id on public.tenant_descontos (tenant_id);
create index if not exists idx_faturas_tenant_id on public.faturas (tenant_id, data_vencimento desc);
create index if not exists idx_admin_audit_tenant_created on public.admin_audit_logs (tenant_id, created_at desc);
create index if not exists idx_perfis_restaurante_id on public.perfis_usuarios (restaurante_id);
create index if not exists idx_afericoes_equip_rest_data on public.afericoes_equipamentos (restaurante_id, data desc);
create index if not exists idx_afericoes_buffet_rest_data on public.afericoes_buffet (restaurante_id, data desc);
create index if not exists idx_oleo_fritura_rest_data on public.oleo_fritura (restaurante_id, data desc);
create index if not exists idx_parceiros_oleo_rest_id on public.parceiros_coleta_oleo (restaurante_id);
create index if not exists idx_mtr_coletas_rest_id on public.mtr_coletas (restaurante_id);
create index if not exists idx_insumos_estoque_rest_id on public.insumos_estoque (restaurante_id);
create index if not exists idx_lotes_validade_rest_insumo on public.lotes_validade (restaurante_id, insumo_id);
create index if not exists idx_requisicoes_rest_id on public.requisicoes_cozinha (restaurante_id);
create index if not exists idx_descartes_perdas_rest_data on public.descartes_perdas (restaurante_id, data desc);
create index if not exists idx_auditorias_rest_id on public.auditorias_sanitarias (restaurante_id);
create index if not exists idx_audit_logs_rest_created on public.audit_logs (restaurante_id, created_at desc);;
