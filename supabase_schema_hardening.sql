-- ==============================================================================
-- QUALITYCONTROL PRO - HARDENING DE SEGURANÇA, LGPD & RASTREABILIDADE RDC 216/04
-- Script de Blindagem para execução no SQL Editor do Supabase (PostgreSQL)
-- ==============================================================================

-- 1. REVOGAÇÃO IMEDIATA DE POLÍTICAS PÚBLICAS PERMISSIVAS (FIM DO "USING TRUE")
drop policy if exists "Acesso livre às tabelas no MVP" on public.restaurantes;
drop policy if exists "Acesso livre aos perfis no MVP" on public.perfis_usuarios;
drop policy if exists "Acesso livre às aferições no MVP" on public.afericoes_equipamentos;
drop policy if exists "Acesso livre ao buffet no MVP" on public.afericoes_buffet;
drop policy if exists "Acesso livre ao óleo no MVP" on public.oleo_fritura;
drop policy if exists "Acesso livre aos parceiros no MVP" on public.parceiros_coleta_oleo;
drop policy if exists "Acesso livre ao mtr no MVP" on public.mtr_coletas;
drop policy if exists "Acesso livre ao estoque no MVP" on public.insumos_estoque;
drop policy if exists "Acesso livre aos lotes no MVP" on public.lotes_validade;
drop policy if exists "Acesso livre às requisições no MVP" on public.requisicoes_cozinha;
drop policy if exists "Acesso livre aos descartes no MVP" on public.descartes_perdas;
drop policy if exists "Upload livre de evidências no MVP" on storage.objects;
drop policy if exists "Visualização livre de evidências" on storage.objects;

-- 2. TABELAS DE AUDITORIA, REGISTRO LEGAL E LGPD
create table if not exists public.audit_logs (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references auth.users(id),
    restaurante_id uuid references public.restaurantes(id),
    table_name text not null,
    action text not null,
    record_id uuid,
    old_data jsonb,
    new_data jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.termos_aceite_lgpd (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references auth.users(id) not null,
    restaurante_id uuid references public.restaurantes(id),
    versao_termo text not null default 'v1.0-2026',
    aceito boolean not null default true,
    data_aceite timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, versao_termo)
);

create table if not exists public.auditorias_sanitarias (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) not null,
    auditor_id uuid references auth.users(id),
    auditor_nome text not null,
    auditor_crn text,
    data_auditoria date default current_date not null,
    pontos_obtidos integer not null,
    pontos_possiveis integer not null,
    percentual_conformidade numeric(5,2) not null,
    classificacao text not null,
    total_conformes integer not null,
    total_nao_conformes integer not null,
    total_nao_aplicaveis integer not null,
    itens_avaliados jsonb not null default '[]'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS nas novas tabelas
alter table public.audit_logs enable row level security;
alter table public.termos_aceite_lgpd enable row level security;
alter table public.auditorias_sanitarias enable row level security;

-- 3. FUNÇÕES DE SUPORTE SECURITY DEFINER PARA ISOLAMENTO MULTI-TENANT
create or replace function public.get_meu_restaurante_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select restaurante_id from public.perfis_usuarios where id = auth.uid();
$$;

create or replace function public.get_meu_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.perfis_usuarios where id = auth.uid();
$$;

-- 4. POLÍTICAS ROW LEVEL SECURITY (RLS) ZERO TRUST GRANULARES

-- Perfis de Usuário: Cada usuário só visualiza seu próprio perfil ou os perfis de sua loja se for Gestor/RT
create policy "perfis_select_proprio_ou_mesma_loja" on public.perfis_usuarios
for select to authenticated using (
  (select auth.uid()) = id or (
    restaurante_id = public.get_meu_restaurante_id() and 
    public.get_meu_role() in ('gestor', 'nutricionista')
  )
);

create policy "perfis_update_proprio" on public.perfis_usuarios
for update to authenticated using ((select auth.uid()) = id)
with check (
  (select auth.uid()) = id and 
  -- Impede auto-escalada de privilégios (role, restaurante_id e tenant_id são imutáveis pelo próprio usuário)
  role is not distinct from (select p.role from public.perfis_usuarios p where p.id = (select auth.uid())) and
  restaurante_id is not distinct from (select p.restaurante_id from public.perfis_usuarios p where p.id = (select auth.uid())) and
  tenant_id is not distinct from (select p.tenant_id from public.perfis_usuarios p where p.id = (select auth.uid()))
);

-- Restaurantes: Apenas leitura da própria unidade homologada
create policy "restaurantes_select_propria_unidade" on public.restaurantes
for select to authenticated using (
  id = public.get_meu_restaurante_id()
);

-- Aferições de Temperatura (Frio e Quente): Leitura e Inserção isoladas por estabelecimento
create policy "afericoes_select_mesma_unidade" on public.afericoes_equipamentos
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "afericoes_insert_mesma_unidade" on public.afericoes_equipamentos
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

-- Buffet de Distribuição: Isolamento multi-tenant
create policy "buffet_select_mesma_unidade" on public.afericoes_buffet
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "buffet_insert_mesma_unidade" on public.afericoes_buffet
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

-- Óleo de Fritura, Parceiros e MTR: Isolamento multi-tenant
create policy "oleo_select_mesma_unidade" on public.oleo_fritura
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "oleo_insert_mesma_unidade" on public.oleo_fritura
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "parceiros_oleo_select_mesma_unidade" on public.parceiros_coleta_oleo
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "parceiros_oleo_mutate_gestao" on public.parceiros_coleta_oleo
for all to authenticated using (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
)
with check (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
);

create policy "mtr_select_mesma_unidade" on public.mtr_coletas
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "mtr_insert_mesma_unidade" on public.mtr_coletas
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

-- Estoque, Validades (FEFO) e Requisições: Isolamento multi-tenant
create policy "estoque_select_mesma_unidade" on public.insumos_estoque
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "estoque_mutate_gestao" on public.insumos_estoque
for all to authenticated using (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
)
with check (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
);

create policy "lotes_select_mesma_unidade" on public.lotes_validade
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "lotes_insert_mesma_unidade" on public.lotes_validade
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "requisicoes_select_mesma_unidade" on public.requisicoes_cozinha
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "requisicoes_insert_mesma_unidade" on public.requisicoes_cozinha
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "requisicoes_update_gestao" on public.requisicoes_cozinha
for update to authenticated using (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
)
with check (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
);

-- Descartes e Perdas: Isolamento multi-tenant
create policy "descartes_select_mesma_unidade" on public.descartes_perdas
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "descartes_insert_mesma_unidade" on public.descartes_perdas
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id()
);

-- Auditorias Sanitárias (Simulador VISA-RIO): Leitura pela loja, inserção restrita a Nutri/Gestor
create policy "auditorias_select_mesma_unidade" on public.auditorias_sanitarias
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id()
);

create policy "auditorias_insert_gestao" on public.auditorias_sanitarias
for insert to authenticated with check (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
);

-- Termos LGPD: Cada usuário acessa e grava seu próprio consentimento
create policy "termos_lgpd_proprio" on public.termos_aceite_lgpd
for all to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Audit Logs: Apenas leitura para Gestor/RT e inserção via triggers do sistema
create policy "audit_logs_select_gestao" on public.audit_logs
for select to authenticated using (
  restaurante_id = public.get_meu_restaurante_id() and
  public.get_meu_role() in ('gestor', 'nutricionista')
);

-- 5. BLINDAGEM SANITÁRIA (RDC 216/04): IMUTABILIDADE & CARIMBO DE TEMPO CONFIÁVEL

-- A. Forçar carimbo de tempo real do servidor (impede fraude de relógio no celular)
create or replace function public.forcar_timestamp_servidor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := timezone('utc'::text, now());
  if tg_op = 'INSERT' and exists (
    select 1 from information_schema.columns 
    where table_schema = tg_table_schema and table_name = tg_table_name and column_name = 'data'
  ) then
    new.data := current_date;
  end if;
  return new;
end;
$$;

create or replace trigger trg_timestamp_afericoes
before insert on public.afericoes_equipamentos
for each row execute function public.forcar_timestamp_servidor();

create or replace trigger trg_timestamp_buffet
before insert on public.afericoes_buffet
for each row execute function public.forcar_timestamp_servidor();

create or replace trigger trg_timestamp_oleo
before insert on public.oleo_fritura
for each row execute function public.forcar_timestamp_servidor();

create or replace trigger trg_timestamp_descartes
before insert on public.descartes_perdas
for each row execute function public.forcar_timestamp_servidor();

-- B. Bloqueio absoluto de DELETE em registros sanitários legais (Imutabilidade RDC 216/04)
create or replace function public.impedir_exclusao_sanitaria()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Violação Sanitária RDC 216/04: Registros metrológicos e de auditoria são imutáveis e não podem ser excluídos.';
end;
$$;

create or replace trigger trg_proibir_delete_afericoes
before delete on public.afericoes_equipamentos
for each row execute function public.impedir_exclusao_sanitaria();

create or replace trigger trg_proibir_delete_buffet
before delete on public.afericoes_buffet
for each row execute function public.impedir_exclusao_sanitaria();

create or replace trigger trg_proibir_delete_oleo
before delete on public.oleo_fritura
for each row execute function public.impedir_exclusao_sanitaria();

create or replace trigger trg_proibir_delete_descartes
before delete on public.descartes_perdas
for each row execute function public.impedir_exclusao_sanitaria();

create or replace trigger trg_proibir_delete_auditorias
before delete on public.auditorias_sanitarias
for each row execute function public.impedir_exclusao_sanitaria();

-- C. Trilha de Auditoria Automática (Audit Logs) para Alterações
create or replace function public.gravar_trilha_auditoria()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_logs (
    user_id,
    restaurante_id,
    table_name,
    action,
    record_id,
    old_data,
    new_data
  ) values (
    auth.uid(),
    coalesce(new.restaurante_id, old.restaurante_id),
    tg_table_name,
    tg_op,
    coalesce(new.id, old.id),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end
  );
  return new;
end;
$$;

create or replace trigger trg_audit_afericoes
after update on public.afericoes_equipamentos
for each row execute function public.gravar_trilha_auditoria();

create or replace trigger trg_audit_descartes
after update on public.descartes_perdas
for each row execute function public.gravar_trilha_auditoria();

create or replace trigger trg_proibir_mutacao_audit_logs
before update or delete on public.audit_logs
for each row execute function public.impedir_exclusao_sanitaria();

-- 6. BLINDAGEM DO SUPABASE STORAGE (BUCKET 'evidencias-sanitarias')
create policy "storage_upload_evidencias_seguro" on storage.objects
for insert to authenticated with check (
  bucket_id = 'evidencias-sanitarias' and
  (lower(storage.extension(name)) in ('webp', 'jpg', 'jpeg', 'png')) and
  (storage.foldername(name))[1] = public.get_meu_restaurante_id()::text
);

create policy "storage_select_evidencias_mesma_unidade" on storage.objects
for select to authenticated using (
  bucket_id = 'evidencias-sanitarias' and
  (storage.foldername(name))[1] = public.get_meu_restaurante_id()::text
);

-- Proibir expressamente remoção de evidências fotográficas anexadas a laudos
create policy "storage_proibir_delete_evidencias" on storage.objects
for delete to authenticated using (false);

-- 7. ÍNDICES DE PERFORMANCE MULTI-TENANT (RDC 216/04)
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
create index if not exists idx_audit_logs_rest_created on public.audit_logs (restaurante_id, created_at desc);
