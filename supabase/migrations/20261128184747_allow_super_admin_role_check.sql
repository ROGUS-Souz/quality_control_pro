alter table public.perfis_usuarios drop constraint if exists perfis_usuarios_role_check;
alter table public.perfis_usuarios add constraint perfis_usuarios_role_check check (role in ('super_admin', 'gestor', 'nutricionista', 'manipulador'));;
