create table if not exists public.planos (
    id uuid default gen_random_uuid() primary key,
    nome text not null,
    slug text not null unique,
    preco_mensal numeric(10,2) not null,
    preco_loja_adicional numeric(10,2) default 0,
    minimo_lojas integer default 1,
    limite_lojas integer not null,
    limite_operadores integer not null,
    limite_rts integer not null default 1,
    limite_storage_mb integer not null,
    modulos_inclusos jsonb not null default '[]'::jsonb,
    ativo boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);;
