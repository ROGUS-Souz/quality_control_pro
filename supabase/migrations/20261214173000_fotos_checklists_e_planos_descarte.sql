-- Adiciona coluna foto_url em afericoes_buffet e oleo_fritura,
-- cria tabela higienizacao_hortifruti com RLS e foto_url,
-- e restringe o módulo descartes_perdas apenas ao plano mais completo (premium) ou personalizado.

alter table public.afericoes_buffet
  add column if not exists foto_url text;

alter table public.oleo_fritura
  add column if not exists foto_url text;

create table if not exists public.higienizacao_hortifruti (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references public.restaurantes(id) on delete cascade,
  data date not null default current_date,
  principio_ativo text not null,
  produto_comercial text not null,
  tempo_contato_min integer not null default 15,
  concentracao_ppm text,
  responsavel_solucao text,
  nome_alimento text not null,
  hora_inicio text,
  hora_termino text,
  status_medida text not null default 'Conforme',
  medida_corretiva text,
  foto_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_higienizacao_hortifruti_restaurante_data
  on public.higienizacao_hortifruti (restaurante_id, data);

alter table public.higienizacao_hortifruti enable row level security;

drop policy if exists "hortifruti_select_mesma_unidade" on public.higienizacao_hortifruti;
create policy "hortifruti_select_mesma_unidade"
  on public.higienizacao_hortifruti
  for select
  to authenticated
  using (
    exists (
      select 1 from public.perfis_usuarios p
      where p.id = auth.uid()
        and (p.role = 'super_admin' or p.restaurante_id = higienizacao_hortifruti.restaurante_id)
    )
  );

drop policy if exists "hortifruti_insert_mesma_unidade" on public.higienizacao_hortifruti;
create policy "hortifruti_insert_mesma_unidade"
  on public.higienizacao_hortifruti
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.perfis_usuarios p
      where p.id = auth.uid()
        and (p.role = 'super_admin' or p.restaurante_id = higienizacao_hortifruti.restaurante_id)
    )
  );

-- Remove descartes_perdas do Plano Profissional (mantendo apenas no Premium e Personalizado)
update public.planos
set modulos_inclusos = coalesce(modulos_inclusos, '[]'::jsonb) - 'descartes_perdas'
where slug = 'profissional';
