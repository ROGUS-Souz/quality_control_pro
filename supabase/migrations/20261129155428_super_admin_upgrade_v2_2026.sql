insert into public.planos (id, nome, slug, preco_mensal, preco_loja_adicional, minimo_lojas, limite_lojas, limite_operadores, limite_rts, limite_storage_mb, modulos_inclusos)
values (
    '10000000-0000-0000-0000-000000000004',
    'Plano Personalizado',
    'personalizado',
    0.00,
    50.00,
    1,
    999,
    9999,
    9999,
    30720,
    '[]'::jsonb
)
on conflict (slug) do update set
    nome = excluded.nome,
    preco_loja_adicional = excluded.preco_loja_adicional,
    limite_lojas = excluded.limite_lojas,
    limite_operadores = excluded.limite_operadores,
    limite_rts = excluded.limite_rts,
    limite_storage_mb = excluded.limite_storage_mb;

alter table public.tenants
    add column if not exists modulos_customizados jsonb default null;

alter table public.restaurantes
    add column if not exists modulos_customizados jsonb default null;

alter table public.tenant_usage_metrics
    add column if not exists fotos_enviadas integer default 0,
    add column if not exists checklists_criados integer default 0,
    add column if not exists cadastros_realizados integer default 0,
    add column if not exists afericoes_temperatura integer default 0,
    add column if not exists descartes_registrados integer default 0;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'restaurantes' and policyname = 'restaurantes_super_admin_delete'
  ) then
    create policy "restaurantes_super_admin_delete" on public.restaurantes
    for delete to authenticated using (public.is_super_admin());
  end if;
end $$;

create or replace function public.trigger_telemetria_incremento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_tenant_id uuid;
    v_fotos integer := 0;
    v_checklists integer := 0;
    v_cadastros integer := 0;
    v_afericoes integer := 0;
    v_descartes integer := 0;
begin
    select tenant_id into v_tenant_id from public.restaurantes where id = NEW.restaurante_id;
    if v_tenant_id is not null then
        if tg_table_name in ('afericoes_equipamentos', 'afericoes_buffet') then
            v_afericoes := 1;
            v_checklists := 1;
        elsif tg_table_name in ('oleo_fritura', 'auditorias_sanitarias') then
            v_checklists := 1;
        elsif tg_table_name = 'descartes_perdas' then
            v_descartes := 1;
        elsif tg_table_name in ('insumos_estoque', 'perfis_usuarios') then
            v_cadastros := 1;
        end if;

        if to_jsonb(NEW) ? 'foto_url' and (to_jsonb(NEW)->>'foto_url') is not null and (to_jsonb(NEW)->>'foto_url') <> '' then
            v_fotos := 1;
        end if;

        insert into public.tenant_usage_metrics (
            tenant_id, periodo, records_created_count,
            fotos_enviadas, checklists_criados, cadastros_realizados, afericoes_temperatura, descartes_registrados
        )
        values (
            v_tenant_id, current_date, 1,
            v_fotos, v_checklists, v_cadastros, v_afericoes, v_descartes
        )
        on conflict (tenant_id, periodo) do update set
            records_created_count = public.tenant_usage_metrics.records_created_count + 1,
            fotos_enviadas = public.tenant_usage_metrics.fotos_enviadas + v_fotos,
            checklists_criados = public.tenant_usage_metrics.checklists_criados + v_checklists,
            cadastros_realizados = public.tenant_usage_metrics.cadastros_realizados + v_cadastros,
            afericoes_temperatura = public.tenant_usage_metrics.afericoes_temperatura + v_afericoes,
            descartes_registrados = public.tenant_usage_metrics.descartes_registrados + v_descartes;
    end if;
    return NEW;
end;
$$;;
