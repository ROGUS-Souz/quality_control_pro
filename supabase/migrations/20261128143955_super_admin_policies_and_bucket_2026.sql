do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='planos' and policyname='planos_leitura_geral') then
    create policy "planos_leitura_geral" on public.planos for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='planos' and policyname='planos_modificacao_super_admin') then
    create policy "planos_modificacao_super_admin" on public.planos for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tenants' and policyname='tenants_super_admin_all') then
    create policy "tenants_super_admin_all" on public.tenants for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tenants' and policyname='tenants_gestor_select') then
    create policy "tenants_gestor_select" on public.tenants for select to authenticated using (id = public.get_meu_tenant_id() and public.get_meu_role() in ('gestor', 'nutricionista'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tenant_descontos' and policyname='descontos_super_admin_all') then
    create policy "descontos_super_admin_all" on public.tenant_descontos for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tenant_descontos' and policyname='descontos_gestor_select') then
    create policy "descontos_gestor_select" on public.tenant_descontos for select to authenticated using (tenant_id = public.get_meu_tenant_id() and public.get_meu_role() = 'gestor');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='restaurantes' and policyname='restaurantes_super_admin_insert') then
    create policy "restaurantes_super_admin_insert" on public.restaurantes for insert to authenticated with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='restaurantes' and policyname='restaurantes_super_admin_update') then
    create policy "restaurantes_super_admin_update" on public.restaurantes for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='perfis_usuarios' and policyname='perfis_super_admin_manage') then
    create policy "perfis_super_admin_manage" on public.perfis_usuarios for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='faturas' and policyname='faturas_super_admin_all') then
    create policy "faturas_super_admin_all" on public.faturas for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='faturas' and policyname='faturas_gestor_select') then
    create policy "faturas_gestor_select" on public.faturas for select to authenticated using (tenant_id = public.get_meu_tenant_id() and public.get_meu_role() in ('gestor', 'super_admin'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tenant_usage_metrics' and policyname='metrics_super_admin_all') then
    create policy "metrics_super_admin_all" on public.tenant_usage_metrics for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='tenant_usage_metrics' and policyname='metrics_gestor_select') then
    create policy "metrics_gestor_select" on public.tenant_usage_metrics for select to authenticated using (tenant_id = public.get_meu_tenant_id() and public.get_meu_role() in ('gestor', 'nutricionista'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_audit_logs' and policyname='audit_super_admin_select') then
    create policy "audit_super_admin_select" on public.admin_audit_logs for select to authenticated using (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_audit_logs' and policyname='audit_super_admin_insert') then
    create policy "audit_super_admin_insert" on public.admin_audit_logs for insert to authenticated with check (public.is_super_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='parceiros_coleta_oleo' and policyname='parceiros_oleo_select_mesma_unidade') then
    create policy "parceiros_oleo_select_mesma_unidade" on public.parceiros_coleta_oleo for select to authenticated using (restaurante_id = public.get_meu_restaurante_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='parceiros_coleta_oleo' and policyname='parceiros_oleo_mutate_gestao') then
    create policy "parceiros_oleo_mutate_gestao" on public.parceiros_coleta_oleo for all to authenticated using (restaurante_id = public.get_meu_restaurante_id() and public.get_meu_role() in ('gestor', 'nutricionista')) with check (restaurante_id = public.get_meu_restaurante_id() and public.get_meu_role() in ('gestor', 'nutricionista'));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='requisicoes_cozinha' and policyname='requisicoes_select_mesma_unidade') then
    create policy "requisicoes_select_mesma_unidade" on public.requisicoes_cozinha for select to authenticated using (restaurante_id = public.get_meu_restaurante_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='requisicoes_cozinha' and policyname='requisicoes_insert_mesma_unidade') then
    create policy "requisicoes_insert_mesma_unidade" on public.requisicoes_cozinha for insert to authenticated with check (restaurante_id = public.get_meu_restaurante_id());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='requisicoes_cozinha' and policyname='requisicoes_update_gestao') then
    create policy "requisicoes_update_gestao" on public.requisicoes_cozinha for update to authenticated using (restaurante_id = public.get_meu_restaurante_id() and public.get_meu_role() in ('gestor', 'nutricionista')) with check (restaurante_id = public.get_meu_restaurante_id() and public.get_meu_role() in ('gestor', 'nutricionista'));
  end if;
end $$;

create or replace trigger trg_proibir_mutacao_admin_audit_logs
before update or delete on public.admin_audit_logs
for each row execute function public.impedir_exclusao_sanitaria();

create or replace trigger trg_telemetria_afericoes
after insert on public.afericoes_equipamentos
for each row execute function public.trigger_telemetria_incremento();

create or replace trigger trg_telemetria_oleo
after insert on public.oleo_fritura
for each row execute function public.trigger_telemetria_incremento();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
values ('evidencias-sanitarias', 'evidencias-sanitarias', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
    public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];;
