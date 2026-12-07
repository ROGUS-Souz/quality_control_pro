do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'restaurantes' and policyname = 'restaurantes_select_propria_unidade'
  ) then
    create policy "restaurantes_select_propria_unidade" on public.restaurantes
    for select to authenticated using (
      id = public.get_meu_restaurante_id() or public.is_super_admin()
    );
  end if;
end $$;;
