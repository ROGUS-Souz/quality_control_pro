-- ==============================================================================
-- QUALITYCONTROL PRO - SCHEMA DO BANCO DE DADOS (SUPABASE POSTGRESQL)
-- Executar no SQL Editor do painel Supabase (https://supabase.com/dashboard)
-- ==============================================================================

-- 1. Habilitar extensão UUID
create extension if not exists "uuid-ossp";

-- 2. Tabela de Restaurantes / Unidades
create table if not exists public.restaurantes (
    id uuid default gen_random_uuid() primary key,
    nome text not null,
    cnpj text,
    cidade text default 'Rio de Janeiro - RJ',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Inserir restaurante inicial de teste (Piloto)
insert into public.restaurantes (id, nome, cnpj, cidade)
values 
    ('11111111-1111-1111-1111-111111111111', 'Restaurante Piloto 01 - Centro', '12.345.678/0001-90', 'Rio de Janeiro - RJ')
on conflict (id) do nothing;

-- 3. Tabela de Perfis de Usuário (vinculados à autenticação do Supabase)
create table if not exists public.perfis_usuarios (
    id uuid references auth.users on delete cascade primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    nome text not null,
    email text not null,
    role text not null check (role in ('gestor', 'nutricionista', 'manipulador')),
    crn text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Tabela de Aferições de Temperatura (Equipamentos de Frio e Quente)
create table if not exists public.afericoes_equipamentos (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    data date default current_date not null,
    turno text check (turno in ('manha', 'tarde')) not null,
    tipo_equipamento text check (tipo_equipamento in ('frio', 'quente')) not null,
    nome_equipamento text not null,
    temperatura numeric(4,1) not null,
    limite_padrao text,
    conforme boolean default true,
    medida_corretiva text,
    foto_url text,
    responsavel text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Tabela de Exposição de Alimentos no Buffet
create table if not exists public.afericoes_buffet (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    data date default current_date not null,
    nome_equipamento text not null,
    tipo_exposicao text check (tipo_exposicao in ('quente', 'frio')) not null,
    nome_alimento text not null,
    hora_afericao text not null,
    temp_alimento numeric(4,1) not null,
    validade_limite text not null,
    medida_corretiva text,
    responsavel text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Tabela de Monitoramento do Óleo de Fritura
create table if not exists public.oleo_fritura (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    data date default current_date not null,
    turno text,
    fritadeira text not null,
    temperatura numeric(4,1) not null,
    compostos_polares numeric(4,1),
    acao_tomada text,
    litros_descartados numeric(6,1) default 0,
    responsavel text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Tabela de Parceiros Homologados de Coleta de Óleo
create table if not exists public.parceiros_coleta_oleo (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    tipo text check (tipo in ('coletor', 'destinatario')) not null,
    nome_fantasia text not null,
    cnpj text not null,
    licenca_ambiental text not null,
    veiculo_transporte text,
    placa text,
    motorista text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Inserir parceiros padrão
insert into public.parceiros_coleta_oleo (tipo, nome_fantasia, cnpj, licenca_ambiental, veiculo_transporte, placa, motorista)
values 
    ('coletor', 'PAC Óleo Reciclagem e Coleta Ambiental', '12.345.678/0001-90', 'IN054921/2024 - INEA', 'Caminhão VUC Baú Isotérmico', 'RIO-2A19', 'Sebastião Mendonça'),
    ('destinatario', 'Reveg Biodiesel e Saboaria Industrial S/A', '33.987.654/0001-22', 'LO-029410/2024 - INEA', null, null, null)
on conflict do nothing;

-- 8. Tabela de Manifestos de Coleta (MTR)
create table if not exists public.mtr_coletas (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    numero_mtr text not null,
    data_coleta date default current_date not null,
    volume_litros numeric(6,1) not null,
    transportador text not null,
    cnpj_transportador text,
    licenca_inea text,
    veiculo_transporte text,
    placa text,
    motorista text,
    destinatario_final text not null,
    responsavel text not null,
    comprovante_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 9. Tabela de Insumos do Estoque
create table if not exists public.insumos_estoque (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    nome text not null,
    categoria text not null,
    unidade text not null,
    estoque_minimo numeric(10,2) default 0,
    estoque_atual numeric(10,2) default 0,
    custo_unitario numeric(10,2) default 0,
    local_armazenamento text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Inserir insumos iniciais padrão
insert into public.insumos_estoque (nome, categoria, unidade, estoque_minimo, estoque_atual, custo_unitario, local_armazenamento)
values 
    ('Filé Mignon Bovino Peça', 'carnes', 'KG', 10.0, 14.5, 58.90, 'Câmara Frigorífica de Carnes (-1°C a 3°C)'),
    ('Salmão Fresco Eviscerado', 'pescados', 'KG', 5.0, 6.8, 68.00, 'Geladeira de Pescados (com gelo 0°C a 2°C)'),
    ('Queijo Muçarela Barra', 'laticinios', 'KG', 8.0, 3.2, 34.50, 'Câmara de Laticínios (2°C a 4°C)'),
    ('Tomate Italiano para Salada', 'hortifruti', 'KG', 15.0, 22.0, 6.80, 'Geladeira de Hortifrúti (8°C a 10°C)'),
    ('Óleo de Algodão para Fritura', 'mercearia', 'L', 10.0, 4.0, 12.40, 'Estoque Seco / Despensa Climatizada')
on conflict do nothing;

-- 10. Tabela de Lotes e Planilha de Validade (FEFO)
create table if not exists public.lotes_validade (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    insumo_id uuid references public.insumos_estoque(id),
    numero_lote text not null,
    data_validade date not null,
    quantidade numeric(10,2) not null,
    sif text,
    fornecedor text,
    status text default 'ativo',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. Tabela de Requisições da Cozinha (Workflow)
create table if not exists public.requisicoes_cozinha (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    numero_requisicao text not null,
    solicitante text not null,
    setor_destino text not null,
    status text default 'pendente' check (status in ('pendente', 'despachado', 'recebido')),
    itens jsonb not null default '[]'::jsonb,
    despachado_por text,
    data_despacho timestamp with time zone,
    recebido_por text,
    data_recebimento_cozinha timestamp with time zone,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 12. Tabela de Planilha de Descarte & Perdas
create table if not exists public.descartes_perdas (
    id uuid default gen_random_uuid() primary key,
    restaurante_id uuid references public.restaurantes(id) default '11111111-1111-1111-1111-111111111111',
    data date default current_date not null,
    item text not null,
    categoria text not null,
    quantidade numeric(10,2) not null,
    unidade text not null,
    custo_total numeric(10,2) not null,
    motivo_id text not null,
    motivo_descricao text not null,
    responsavel text not null,
    acao_preventiva text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 13. Habilitar Row Level Security (RLS) para proteção multi-tenant
alter table public.restaurantes enable row level security;
alter table public.perfis_usuarios enable row level security;
alter table public.afericoes_equipamentos enable row level security;
alter table public.afericoes_buffet enable row level security;
alter table public.oleo_fritura enable row level security;
alter table public.parceiros_coleta_oleo enable row level security;
alter table public.mtr_coletas enable row level security;
alter table public.insumos_estoque enable row level security;
alter table public.lotes_validade enable row level security;
alter table public.requisicoes_cozinha enable row level security;
alter table public.descartes_perdas enable row level security;

-- Políticas de acesso público para o MVP (acesso via anon key)
create policy "Acesso livre às tabelas no MVP" on public.restaurantes for all using (true);
create policy "Acesso livre aos perfis no MVP" on public.perfis_usuarios for all using (true);
create policy "Acesso livre às aferições no MVP" on public.afericoes_equipamentos for all using (true);
create policy "Acesso livre ao buffet no MVP" on public.afericoes_buffet for all using (true);
create policy "Acesso livre ao óleo no MVP" on public.oleo_fritura for all using (true);
create policy "Acesso livre aos parceiros no MVP" on public.parceiros_coleta_oleo for all using (true);
create policy "Acesso livre ao mtr no MVP" on public.mtr_coletas for all using (true);
create policy "Acesso livre ao estoque no MVP" on public.insumos_estoque for all using (true);
create policy "Acesso livre aos lotes no MVP" on public.lotes_validade for all using (true);
create policy "Acesso livre às requisições no MVP" on public.requisicoes_cozinha for all using (true);
create policy "Acesso livre aos descartes no MVP" on public.descartes_perdas for all using (true);

-- 14. Criar Bucket de Armazenamento para Fotos e Laudos (Storage)
insert into storage.buckets (id, name, public) 
values ('evidencias-sanitarias', 'evidencias-sanitarias', true)
on conflict (id) do nothing;

create policy "Upload livre de evidências no MVP" on storage.objects for insert with check (bucket_id = 'evidencias-sanitarias');
create policy "Visualização livre de evidências" on storage.objects for select using (bucket_id = 'evidencias-sanitarias');
