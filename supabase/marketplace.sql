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

-- Atomic stock reservation when an order is created.
create or replace function public.create_vortex_marketplace_order(
 p_user_id uuid, p_product_id uuid, p_quantity integer
) returns table(id uuid, quantity integer, total_amount bigint, status text, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_product public.marketplace_products%rowtype;
begin
 if p_quantity is null or p_quantity < 1 or p_quantity > 20 then
   raise exception 'invalid quantity';
 end if;
 select * into v_product from public.marketplace_products
 where id=p_product_id and status='active' for update;
 if not found then raise exception 'product not available'; end if;
 if v_product.stock < p_quantity then raise exception 'insufficient stock'; end if;
 update public.marketplace_products set stock=stock-p_quantity,updated_at=now()
 where marketplace_products.id=p_product_id;
 return query
 insert into public.marketplace_orders(user_id,product_id,quantity,total_amount,status)
 values(p_user_id,p_product_id,p_quantity,v_product.price*p_quantity,'pending')
 returning marketplace_orders.id,marketplace_orders.quantity,marketplace_orders.total_amount,marketplace_orders.status,marketplace_orders.created_at;
end;
$$;
revoke all on function public.create_vortex_marketplace_order(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.create_vortex_marketplace_order(uuid,uuid,integer) to service_role;

-- Restore reserved stock when an unfinished order is cancelled or rejected.
create or replace function public.update_vortex_marketplace_order_status(
 p_order_id uuid, p_status text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_order public.marketplace_orders%rowtype;
begin
 if p_status not in ('processing','completed','cancelled','rejected') then
   raise exception 'invalid status';
 end if;
 select * into v_order from public.marketplace_orders where id=p_order_id for update;
 if not found then raise exception 'order not found'; end if;
 if v_order.status not in ('pending','processing') then raise exception 'already finalized'; end if;
 if p_status in ('cancelled','rejected') then
   update public.marketplace_products set stock=stock+v_order.quantity,updated_at=now()
   where id=v_order.product_id;
 end if;
 update public.marketplace_orders set status=p_status,updated_at=now() where id=p_order_id;
end;
$$;
revoke all on function public.update_vortex_marketplace_order_status(uuid,text) from public,anon,authenticated;
grant execute on function public.update_vortex_marketplace_order_status(uuid,text) to service_role;

alter table public.marketplace_orders add column if not exists delivery_details text;
