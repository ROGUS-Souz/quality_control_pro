-- Persistência da documentação sanitária por unidade (Documentos, Extintores, Manipuladores/ASOs, MTRs)
alter table public.restaurantes
  add column if not exists documentacao_unidade jsonb not null default '{}'::jsonb;

create or replace function public.obter_documentacao_unidade(p_restaurante_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doc jsonb;
begin
  if not exists (
    select 1 from public.perfis_usuarios p
    where p.id = auth.uid()
      and (p.role = 'super_admin' or p.restaurante_id = p_restaurante_id)
  ) then
    raise exception 'Acesso negado à documentação desta unidade.';
  end if;

  select coalesce(r.documentacao_unidade, '{}'::jsonb)
    into v_doc
  from public.restaurantes r
  where r.id = p_restaurante_id;

  return coalesce(v_doc, '{}'::jsonb);
end;
$$;

create or replace function public.salvar_documentacao_unidade(p_restaurante_id uuid, p_dados jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated jsonb;
begin
  if not exists (
    select 1 from public.perfis_usuarios p
    where p.id = auth.uid()
      and (p.role = 'super_admin' or (p.restaurante_id = p_restaurante_id and p.role in ('gestor', 'nutricionista')))
  ) then
    raise exception 'Permissão insuficiente para salvar documentação da unidade.';
  end if;

  update public.restaurantes
  set documentacao_unidade = coalesce(documentacao_unidade, '{}'::jsonb) || coalesce(p_dados, '{}'::jsonb)
  where id = p_restaurante_id
  returning documentacao_unidade into v_updated;

  return coalesce(v_updated, '{}'::jsonb);
end;
$$;
