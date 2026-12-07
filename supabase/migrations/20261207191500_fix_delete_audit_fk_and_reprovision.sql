-- ==============================================================================
-- Migration:
-- 1. Remove FK admin_audit_logs_tenant_id_fkey (evita ON DELETE SET NULL disparar
--    trigger imutável trg_proibir_mutacao_admin_audit_logs ao excluir tenant)
-- 2. Corrige ordem de exclusão lotes_validade -> insumos_estoque em admin_excluir_restaurante
-- 3. Cria RPC admin_vincular_usuario_existente para evitar perfis_usuarios_id_fkey
--    quando o e-mail já existe no auth.users (ex.: perfil removido e recriado)
-- ==============================================================================

-- 1. Mantém admin_audit_logs 100% imutável ao excluir um tenant
alter table public.admin_audit_logs
  drop constraint if exists admin_audit_logs_tenant_id_fkey;

-- 2. Corrige ordem de exclusão (lotes_validade antes de insumos_estoque)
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
  delete from public.lotes_validade where restaurante_id = p_restaurante_id;
  delete from public.insumos_estoque where restaurante_id = p_restaurante_id;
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

-- 3. Re-vincula usuário já existente no auth.users (evita perfis_usuarios_id_fkey)
create or replace function public.admin_vincular_usuario_existente(
  p_email text,
  p_password text,
  p_nome text,
  p_role text,
  p_crn text,
  p_restaurante_id uuid,
  p_tenant_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  v_caller_role text;
  v_ctx record;
  v_user_id uuid;
  v_existing_role text;
  v_rest_tenant uuid;
begin
  if p_role not in ('gestor', 'nutricionista', 'manipulador') then
    raise exception 'Cargo inválido para provisionamento.';
  end if;

  if length(trim(coalesce(p_password, ''))) < 8 then
    raise exception 'A senha deve ter no mínimo 8 caracteres.';
  end if;

  select role into v_caller_role
  from public.perfis_usuarios
  where id = auth.uid();

  if v_caller_role is distinct from 'super_admin' then
    select * into v_ctx from public._validar_gestor_matriz();
    if p_tenant_id is distinct from v_ctx.tenant_id then
      raise exception 'Acesso negado: contrato divergente.';
    end if;
  end if;

  select tenant_id into v_rest_tenant
  from public.restaurantes
  where id = p_restaurante_id;

  if v_rest_tenant is distinct from p_tenant_id then
    raise exception 'Unidade não pertence ao contrato informado.';
  end if;

  select id into v_user_id
  from auth.users
  where lower(email) = lower(trim(p_email))
  limit 1;

  if v_user_id is null then
    raise exception 'Usuário não encontrado no Auth para re-vinculação.';
  end if;

  select role into v_existing_role
  from public.perfis_usuarios
  where id = v_user_id;

  if v_existing_role = 'super_admin' then
    raise exception 'Não é permitido sobrescrever uma conta Super Admin.';
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('name', trim(p_nome), 'must_change_password', false),
      updated_at = now()
  where id = v_user_id;

  insert into public.perfis_usuarios (id, nome, email, role, crn, restaurante_id, tenant_id, must_change_password)
  values (
    v_user_id,
    trim(p_nome),
    lower(trim(p_email)),
    p_role,
    nullif(trim(coalesce(p_crn, '')), ''),
    p_restaurante_id,
    p_tenant_id,
    false
  )
  on conflict (id) do update
    set nome = excluded.nome,
        email = excluded.email,
        role = excluded.role,
        crn = excluded.crn,
        restaurante_id = excluded.restaurante_id,
        tenant_id = excluded.tenant_id,
        must_change_password = false;

  return v_user_id;
end;
$$;

revoke all on function public.admin_vincular_usuario_existente(text, text, text, text, text, uuid, uuid) from public;
grant execute on function public.admin_vincular_usuario_existente(text, text, text, text, text, uuid, uuid) to authenticated;
