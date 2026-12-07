-- ==============================================================================
-- MIGRATION: Correção de Exclusão (Tenants/Lojas), Confirmação de E-mail no
-- Provisionamento e Gestão de Perfis (Super Admin + Gestor da Matriz)
-- Execute este script no SQL Editor do Supabase (Projeto tdbdxstdmjjodaefiokl).
-- ==============================================================================

-- 1. Adiciona flag is_matriz em restaurantes e marca a unidade matriz de cada tenant
alter table public.restaurantes
  add column if not exists is_matriz boolean not null default false;

with matriz_candidatas as (
  select distinct on (tenant_id) id
  from public.restaurantes
  where tenant_id is not null
  order by tenant_id, (nome ilike '%matriz%') desc, created_at asc, id asc
)
update public.restaurantes r
set is_matriz = true
from matriz_candidatas m
where r.id = m.id
  and not exists (
    select 1 from public.restaurantes r2
    where r2.tenant_id = r.tenant_id and r2.is_matriz = true
  );

-- 2. Confirma imediatamente contas já provisionadas que estavam travadas sem confirmação
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;

-- 3. RPC para confirmar e-mail automaticamente após provisionamento pelo Super Admin ou Gestor Matriz
create or replace function public.admin_confirmar_usuario_email(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_role text;
  v_rest_id uuid;
  v_tenant_id uuid;
  v_is_matriz boolean := false;
begin
  select role, restaurante_id, tenant_id
    into v_role, v_rest_id, v_tenant_id
  from public.perfis_usuarios
  where id = auth.uid();

  if v_role = 'gestor' and v_rest_id is not null then
    select (
      r.is_matriz
      or r.nome ilike '%matriz%'
      or r.id = (
        select r2.id from public.restaurantes r2
        where r2.tenant_id = coalesce(r.tenant_id, v_tenant_id)
        order by r2.created_at asc, r2.id asc
        limit 1
      )
    ) into v_is_matriz
    from public.restaurantes r
    where r.id = v_rest_id;
  end if;

  if v_role is distinct from 'super_admin' and not (v_role = 'gestor' and coalesce(v_is_matriz, false)) then
    raise exception 'Acesso negado para confirmar conta provisionada.';
  end if;

  update auth.users
  set email_confirmed_at = coalesce(email_confirmed_at, now())
  where id = p_user_id;
end;
$$;

revoke all on function public.admin_confirmar_usuario_email(uuid) from public;
grant execute on function public.admin_confirmar_usuario_email(uuid) to authenticated;

-- 4. RPCs de Exclusão Segura (bypassa RLS das tabelas operacionais filhas)
create or replace function public.admin_excluir_restaurante(p_restaurante_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_role text;
  v_qtd_auditorias integer := 0;
begin
  select role into v_caller_role
  from public.perfis_usuarios
  where id = auth.uid();

  if v_caller_role is distinct from 'super_admin' then
    raise exception 'Acesso negado: apenas super_admin pode excluir restaurantes.';
  end if;

  select count(*) into v_qtd_auditorias
  from public.auditorias_sanitarias
  where restaurante_id = p_restaurante_id;

  if v_qtd_auditorias > 0 then
    raise exception 'Violação Sanitária: esta unidade possui auditorias sanitárias imutáveis (RDC 216/04).';
  end if;

  delete from public.afericoes_buffet where restaurante_id = p_restaurante_id;
  delete from public.afericoes_equipamentos where restaurante_id = p_restaurante_id;
  delete from public.audit_logs where restaurante_id = p_restaurante_id;
  delete from public.descartes_perdas where restaurante_id = p_restaurante_id;
  delete from public.insumos_estoque where restaurante_id = p_restaurante_id;
  delete from public.lotes_validade where restaurante_id = p_restaurante_id;
  delete from public.mtr_coletas where restaurante_id = p_restaurante_id;
  delete from public.oleo_fritura where restaurante_id = p_restaurante_id;
  delete from public.parceiros_coleta_oleo where restaurante_id = p_restaurante_id;
  delete from public.requisicoes_cozinha where restaurante_id = p_restaurante_id;
  delete from public.termos_aceite_lgpd where restaurante_id = p_restaurante_id;

  update public.perfis_usuarios
  set restaurante_id = null
  where restaurante_id = p_restaurante_id;

  delete from public.restaurantes
  where id = p_restaurante_id;
end;
$$;

create or replace function public.admin_excluir_tenant(p_tenant_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_role text;
  v_rest record;
begin
  select role into v_caller_role
  from public.perfis_usuarios
  where id = auth.uid();

  if v_caller_role is distinct from 'super_admin' then
    raise exception 'Acesso negado: apenas super_admin pode excluir clientes.';
  end if;

  for v_rest in
    select id from public.restaurantes where tenant_id = p_tenant_id
  loop
    perform public.admin_excluir_restaurante(v_rest.id);
  end loop;

  update public.perfis_usuarios
  set tenant_id = null,
      restaurante_id = null
  where tenant_id = p_tenant_id
    and role = 'super_admin';

  delete from public.perfis_usuarios
  where tenant_id = p_tenant_id
    and role <> 'super_admin';

  delete from public.tenants
  where id = p_tenant_id;
end;
$$;

revoke all on function public.admin_excluir_restaurante(uuid) from public;
grant execute on function public.admin_excluir_restaurante(uuid) to authenticated;

revoke all on function public.admin_excluir_tenant(uuid) from public;
grant execute on function public.admin_excluir_tenant(uuid) to authenticated;

-- 5. RPCs para Gestão de Perfis pelo Gestor EXCLUSIVAMENTE a partir da Matriz (para qualquer loja do tenant)
create or replace function public._validar_gestor_matriz()
returns table (tenant_id uuid, restaurante_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_rest_id uuid;
  v_tenant_id uuid;
  v_is_matriz boolean := false;
begin
  select p.role, p.restaurante_id, coalesce(p.tenant_id, r.tenant_id)
    into v_role, v_rest_id, v_tenant_id
  from public.perfis_usuarios p
  left join public.restaurantes r on r.id = p.restaurante_id
  where p.id = auth.uid();

  if v_role is distinct from 'gestor' or v_rest_id is null or v_tenant_id is null then
    raise exception 'Acesso negado: apenas um Gestor vinculado a uma unidade pode gerenciar a equipe.';
  end if;

  select (
    r.is_matriz
    or r.nome ilike '%matriz%'
    or r.id = (
      select r2.id from public.restaurantes r2
      where r2.tenant_id = v_tenant_id
      order by r2.created_at asc, r2.id asc
      limit 1
    )
  ) into v_is_matriz
  from public.restaurantes r
  where r.id = v_rest_id;

  if not coalesce(v_is_matriz, false) then
    raise exception 'A gestão de perfis só pode ser realizada a partir da unidade Matriz.';
  end if;

  return query select v_tenant_id, v_rest_id;
end;
$$;

create or replace function public.gestor_listar_equipe_tenant()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ctx record;
  v_restaurantes jsonb;
  v_perfis jsonb;
begin
  select * into v_ctx from public._validar_gestor_matriz();

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', r.id,
      'nome', r.nome,
      'cidade', r.cidade,
      'is_matriz', r.is_matriz
    ) order by r.is_matriz desc, r.created_at asc
  ), '[]'::jsonb)
  into v_restaurantes
  from public.restaurantes r
  where r.tenant_id = v_ctx.tenant_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'nome', p.nome,
      'email', p.email,
      'role', p.role,
      'crn', p.crn,
      'restaurante_id', p.restaurante_id,
      'restaurante_nome', r.nome,
      'must_change_password', coalesce(p.must_change_password, false),
      'created_at', p.created_at
    ) order by p.created_at desc
  ), '[]'::jsonb)
  into v_perfis
  from public.perfis_usuarios p
  left join public.restaurantes r on r.id = p.restaurante_id
  where (p.tenant_id = v_ctx.tenant_id or r.tenant_id = v_ctx.tenant_id)
    and p.role <> 'super_admin';

  return jsonb_build_object(
    'tenant_id', v_ctx.tenant_id,
    'restaurantes', v_restaurantes,
    'perfis', v_perfis
  );
end;
$$;

create or replace function public.gestor_atualizar_perfil(
  p_perfil_id uuid,
  p_nome text,
  p_role text,
  p_crn text,
  p_restaurante_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ctx record;
  v_target_tenant uuid;
  v_target_role text;
  v_rest_tenant uuid;
begin
  select * into v_ctx from public._validar_gestor_matriz();

  if p_role not in ('gestor', 'nutricionista', 'manipulador') then
    raise exception 'Cargo inválido para gestão da loja.';
  end if;

  select coalesce(p.tenant_id, r.tenant_id), p.role
    into v_target_tenant, v_target_role
  from public.perfis_usuarios p
  left join public.restaurantes r on r.id = p.restaurante_id
  where p.id = p_perfil_id;

  if v_target_tenant is distinct from v_ctx.tenant_id or v_target_role = 'super_admin' then
    raise exception 'Perfil não pertence ao seu contrato ou não pode ser alterado.';
  end if;

  select tenant_id into v_rest_tenant
  from public.restaurantes
  where id = p_restaurante_id;

  if v_rest_tenant is distinct from v_ctx.tenant_id then
    raise exception 'A loja selecionada não pertence ao seu contrato.';
  end if;

  update public.perfis_usuarios
  set nome = trim(p_nome),
      role = p_role,
      crn = nullif(trim(coalesce(p_crn, '')), ''),
      restaurante_id = p_restaurante_id,
      tenant_id = v_ctx.tenant_id
  where id = p_perfil_id;
end;
$$;

create or replace function public.gestor_excluir_perfil(p_perfil_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ctx record;
  v_target_tenant uuid;
  v_target_role text;
begin
  select * into v_ctx from public._validar_gestor_matriz();

  if p_perfil_id = auth.uid() then
    raise exception 'Você não pode excluir o seu próprio perfil.';
  end if;

  select coalesce(p.tenant_id, r.tenant_id), p.role
    into v_target_tenant, v_target_role
  from public.perfis_usuarios p
  left join public.restaurantes r on r.id = p.restaurante_id
  where p.id = p_perfil_id;

  if v_target_tenant is distinct from v_ctx.tenant_id or v_target_role = 'super_admin' then
    raise exception 'Perfil não pertence ao seu contrato ou não pode ser excluído.';
  end if;

  delete from public.perfis_usuarios
  where id = p_perfil_id;
end;
$$;

-- Permite que Gestor da Matriz também insira novos perfis em perfis_usuarios para qualquer loja do seu tenant
drop policy if exists perfis_gestor_matriz_insert on public.perfis_usuarios;
create policy perfis_gestor_matriz_insert
  on public.perfis_usuarios
  for insert
  to authenticated
  with check (
    role in ('gestor', 'nutricionista', 'manipulador')
    and exists (
      select 1 from public._validar_gestor_matriz() ctx
      where ctx.tenant_id = coalesce(perfis_usuarios.tenant_id, (select r.tenant_id from public.restaurantes r where r.id = perfis_usuarios.restaurante_id))
    )
  );

revoke all on function public.gestor_listar_equipe_tenant() from public;
grant execute on function public.gestor_listar_equipe_tenant() to authenticated;

revoke all on function public.gestor_atualizar_perfil(uuid, text, text, text, uuid) from public;
grant execute on function public.gestor_atualizar_perfil(uuid, text, text, text, uuid) to authenticated;

revoke all on function public.gestor_excluir_perfil(uuid) from public;
grant execute on function public.gestor_excluir_perfil(uuid) to authenticated;

-- 6. Reset de Senha Temporária com Troca Obrigatória no Próximo Login
alter table public.perfis_usuarios
  add column if not exists must_change_password boolean not null default false;

create or replace function public.admin_definir_senha_temporaria(
  p_user_id uuid,
  p_senha_temporaria text
)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_caller_role text;
  v_ctx record;
  v_target_tenant uuid;
  v_target_role text;
begin
  if length(trim(coalesce(p_senha_temporaria, ''))) < 8 then
    raise exception 'A senha temporária deve ter no mínimo 8 caracteres.';
  end if;

  select role into v_caller_role
  from public.perfis_usuarios
  where id = auth.uid();

  select coalesce(p.tenant_id, r.tenant_id), p.role
    into v_target_tenant, v_target_role
  from public.perfis_usuarios p
  left join public.restaurantes r on r.id = p.restaurante_id
  where p.id = p_user_id;

  if v_target_role = 'super_admin' then
    raise exception 'Não é permitido resetar senha de Super Admin por este fluxo.';
  end if;

  if v_caller_role is distinct from 'super_admin' then
    select * into v_ctx from public._validar_gestor_matriz();
    if v_target_tenant is distinct from v_ctx.tenant_id then
      raise exception 'Perfil não pertence ao seu contrato.';
    end if;
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_senha_temporaria, extensions.gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"must_change_password": true}'::jsonb,
      updated_at = now()
  where id = p_user_id;

  if not found then
    raise exception 'Usuário não encontrado no Auth.';
  end if;

  update public.perfis_usuarios
  set must_change_password = true
  where id = p_user_id;
end;
$$;

create or replace function public.concluir_troca_senha_obrigatoria()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado.';
  end if;

  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"must_change_password": false}'::jsonb,
      updated_at = now()
  where id = auth.uid();

  update public.perfis_usuarios
  set must_change_password = false
  where id = auth.uid();
end;
$$;

revoke all on function public.admin_definir_senha_temporaria(uuid, text) from public;
grant execute on function public.admin_definir_senha_temporaria(uuid, text) to authenticated;

revoke all on function public.concluir_troca_senha_obrigatoria() from public;
grant execute on function public.concluir_troca_senha_obrigatoria() to authenticated;
