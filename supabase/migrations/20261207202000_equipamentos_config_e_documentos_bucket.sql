-- ==============================================================================
-- Migration:
-- 1. Configuração fixa de equipamentos (frios e óleo) cadastrada por Nutri/Gestor
-- 2. Bucket 'documentos-sanitarios' para upload de PDF, DOCX, Planilhas e Imagens
-- ==============================================================================

alter table public.restaurantes
  add column if not exists config_equipamentos jsonb not null default '{}'::jsonb;

create or replace function public.obter_config_equipamentos_unidade(p_restaurante_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meu_rest uuid;
  v_role text;
  v_cfg jsonb;
begin
  select restaurante_id, role into v_meu_rest, v_role
  from public.perfis_usuarios
  where id = auth.uid();

  if v_role is distinct from 'super_admin' and v_meu_rest is distinct from p_restaurante_id then
    raise exception 'Acesso negado à configuração desta unidade.';
  end if;

  select coalesce(config_equipamentos, '{}'::jsonb) into v_cfg
  from public.restaurantes
  where id = p_restaurante_id;

  return coalesce(v_cfg, '{}'::jsonb);
end;
$$;

create or replace function public.salvar_config_equipamentos_unidade(
  p_restaurante_id uuid,
  p_config jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meu_rest uuid;
  v_role text;
  v_atual jsonb;
  v_novo jsonb;
begin
  select restaurante_id, role into v_meu_rest, v_role
  from public.perfis_usuarios
  where id = auth.uid();

  if v_role not in ('gestor', 'nutricionista', 'super_admin') then
    raise exception 'Apenas Nutricionista ou Gestor pode alterar a lista oficial de equipamentos.';
  end if;

  if v_role is distinct from 'super_admin' and v_meu_rest is distinct from p_restaurante_id then
    raise exception 'Acesso negado à configuração desta unidade.';
  end if;

  select coalesce(config_equipamentos, '{}'::jsonb) into v_atual
  from public.restaurantes
  where id = p_restaurante_id;

  v_novo := coalesce(v_atual, '{}'::jsonb) || coalesce(p_config, '{}'::jsonb);

  update public.restaurantes
  set config_equipamentos = v_novo
  where id = p_restaurante_id;

  return v_novo;
end;
$$;

revoke all on function public.obter_config_equipamentos_unidade(uuid) from public;
grant execute on function public.obter_config_equipamentos_unidade(uuid) to authenticated;

revoke all on function public.salvar_config_equipamentos_unidade(uuid, jsonb) from public;
grant execute on function public.salvar_config_equipamentos_unidade(uuid, jsonb) to authenticated;

-- Bucket privado para Documentos & Alvarás (PDF, DOCX, XLS/XLSX, CSV, Imagens até 20MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documentos-sanitarios',
  'documentos-sanitarios',
  false,
  20971520,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
on conflict (id) do update
  set file_size_limit = 20971520,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists documentos_sanitarios_select on storage.objects;
create policy documentos_sanitarios_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'documentos-sanitarios'
    and (
      (storage.foldername(name))[1] = get_meu_restaurante_id()::text
      or is_super_admin()
    )
  );

drop policy if exists documentos_sanitarios_insert on storage.objects;
create policy documentos_sanitarios_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'documentos-sanitarios'
    and (
      (storage.foldername(name))[1] = get_meu_restaurante_id()::text
      or is_super_admin()
    )
  );

drop policy if exists documentos_sanitarios_delete on storage.objects;
create policy documentos_sanitarios_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'documentos-sanitarios'
    and get_meu_role() in ('gestor', 'nutricionista', 'super_admin')
    and (
      (storage.foldername(name))[1] = get_meu_restaurante_id()::text
      or is_super_admin()
    )
  );
