-- Tabela persistente de Controle de Recebimento de Mercadorias com foto de evidência (RDC 216/04)
create table if not exists public.recebimentos_mercadorias (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references public.restaurantes(id) on delete cascade,
  data date not null default current_date,
  produto text not null,
  fornecedor text not null,
  sif text,
  temperatura numeric,
  lote text not null,
  data_validade date not null,
  numero_nf text,
  valor_total_nf numeric default 0,
  quantidade numeric default 0,
  unidade text default 'kg',
  custo_unitario numeric default 0,
  condicao_embalagem text default '1 - Íntegra',
  status_conformidade text default 'Conforme',
  medida_corretiva text,
  foto_url text,
  responsavel text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_recebimentos_mercadorias_restaurante_data
  on public.recebimentos_mercadorias (restaurante_id, data);

alter table public.recebimentos_mercadorias enable row level security;

drop policy if exists "recebimentos_select_mesma_unidade" on public.recebimentos_mercadorias;
create policy "recebimentos_select_mesma_unidade"
  on public.recebimentos_mercadorias
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.perfis_usuarios p
      join public.restaurantes r on r.id = recebimentos_mercadorias.restaurante_id
      where p.id = auth.uid()
        and (
          p.role = 'super_admin'
          or p.restaurante_id = recebimentos_mercadorias.restaurante_id
          or (p.tenant_id is not null and p.tenant_id = r.tenant_id)
        )
    )
  );

drop policy if exists "recebimentos_insert_mesma_unidade" on public.recebimentos_mercadorias;
create policy "recebimentos_insert_mesma_unidade"
  on public.recebimentos_mercadorias
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.perfis_usuarios p
      join public.restaurantes r on r.id = recebimentos_mercadorias.restaurante_id
      where p.id = auth.uid()
        and (
          p.role = 'super_admin'
          or p.restaurante_id = recebimentos_mercadorias.restaurante_id
          or (p.tenant_id is not null and p.tenant_id = r.tenant_id)
        )
    )
  );
