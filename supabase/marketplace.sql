-- VORTEX Marketplace foundation. Run once in Supabase SQL Editor.
create table if not exists public.marketplace_products (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 3 and 90),
 category text not null check(char_length(category) between 2 and 40),
 description text not null check(char_length(description) between 10 and 1500),
 price bigint not null default 0 check(price between 0 and 100000000),
 stock integer not null default 0 check(stock between 0 and 100000),
 product_type text not null default 'digital' check(product_type in ('digital','service')),
 delivery_note text,
 status text not null default 'draft' check(status in ('draft','active','archived')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.marketplace_orders (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 product_id uuid not null references public.marketplace_products(id),
 quantity integer not null check(quantity between 1 and 20),
 total_amount bigint not null check(total_amount>=0),
 status text not null default 'pending' check(status in ('pending','processing','completed','cancelled','rejected')),
 buyer_note text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.marketplace_products enable row level security;
alter table public.marketplace_orders enable row level security;
revoke all on public.marketplace_products from anon,authenticated;
revoke all on public.marketplace_orders from anon,authenticated;
grant usage on schema public to service_role;
grant all privileges on public.marketplace_products,public.marketplace_orders to service_role;
create index if not exists marketplace_products_status_created_idx on public.marketplace_products(status,created_at desc);
create index if not exists marketplace_orders_user_created_idx on public.marketplace_orders(user_id,created_at desc);
create index if not exists marketplace_orders_status_created_idx on public.marketplace_orders(status,created_at desc);
