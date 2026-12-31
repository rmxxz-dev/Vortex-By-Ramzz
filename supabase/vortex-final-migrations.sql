-- VORTEX FINAL FEATURE MIGRATIONS
-- Run this complete file in Supabase SQL Editor after schema.sql.
-- It does not change any existing account role or Owner assignment.
-- Safe to re-run: policies are replaced, tables and indexes are created if absent.

-- =========================================
-- PROFILE AVATARS
-- =========================================
-- VORTEX profile photo storage. Run once in Supabase SQL Editor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-avatars', 'profile-avatars', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Members upload own VORTEX avatar" on storage.objects;
create policy "Members upload own VORTEX avatar"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Members update own VORTEX avatar" on storage.objects;
create policy "Members update own VORTEX avatar"
on storage.objects for update to authenticated
using (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'profile-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Public can view VORTEX avatars" on storage.objects;
create policy "Public can view VORTEX avatars"
on storage.objects for select to public
using (bucket_id = 'profile-avatars');

-- =========================================
-- PREMIUM ORDERS & REVIEW
-- =========================================
-- VORTEX Premium purchases and private payment proofs.
-- Run this migration in Supabase SQL Editor after schema.sql.

create table if not exists public.premium_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_days integer not null check (package_days in (7,30,90,365)),
  amount integer not null check (amount in (4000,8000,12000,20000)),
  payment_method text not null check (payment_method in ('qris','dana','gopay')),
  proof_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);

create index if not exists premium_orders_user_created_idx
  on public.premium_orders(user_id, created_at desc);
create index if not exists premium_orders_status_created_idx
  on public.premium_orders(status, created_at desc);

-- One pending Premium payment per member; prevents duplicate concurrent submissions.
create unique index if not exists premium_orders_one_pending_per_user_idx
  on public.premium_orders(user_id) where status = 'pending';

alter table public.premium_orders enable row level security;
drop policy if exists "Users can read their own premium orders" on public.premium_orders;
create policy "Users can read their own premium orders"
  on public.premium_orders for select to authenticated
  using (auth.uid() = user_id);
revoke all on public.premium_orders from anon, authenticated;
grant select on public.premium_orders to authenticated;

-- Private bucket: proof files are never publicly accessible.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('premium-proofs', 'premium-proofs', false, 5242880,
  array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf'];

drop policy if exists "Members upload own premium proofs" on storage.objects;
create policy "Members upload own premium proofs"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'premium-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Members read own premium proofs" on storage.objects;
create policy "Members read own premium proofs"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'premium-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Called only by the server after it has authenticated an Owner.
create or replace function public.review_vortex_premium_order(
  p_order_id uuid,
  p_action text,
  p_reviewer_id uuid
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.premium_orders%rowtype;
  v_role text;
  v_until timestamptz;
begin
  if p_action not in ('approve','reject') then
    raise exception 'Invalid review action';
  end if;

  select role into v_role
  from public.profiles
  where id = p_reviewer_id;

  if v_role is distinct from 'owner' then
    raise exception 'Owner access required';
  end if;

  select * into v_order
  from public.premium_orders
  where id = p_order_id
  for update;

  if not found then raise exception 'Order not found'; end if;
  if v_order.status <> 'pending' then raise exception 'Order already reviewed'; end if;

  if p_action = 'reject' then
    update public.premium_orders
      set status = 'rejected', reviewed_at = now(), reviewed_by = p_reviewer_id
      where id = p_order_id;
    return null;
  end if;

  select greatest(coalesce(premium_until, now()), now())
    into v_until
    from public.profiles
    where id = v_order.user_id
    for update;

  if not found then raise exception 'Member profile not found'; end if;

  v_until := v_until + make_interval(days => v_order.package_days);

  update public.profiles
    set premium_until = v_until, updated_at = now()
    where id = v_order.user_id;

  update public.premium_orders
    set status = 'approved', reviewed_at = now(), reviewed_by = p_reviewer_id
    where id = p_order_id;

  return v_until;
end;
$$;

revoke all on function public.review_vortex_premium_order(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.review_vortex_premium_order(uuid,text,uuid) to service_role;

-- =========================================
-- PREMIUM HARDENING
-- =========================================
-- VORTEX Premium hardening. Run once after premium.sql.
-- Prevent duplicate pending requests without failing if old duplicate pending orders exist.
do $vortex$
begin
  if not exists (
    select 1 from public.premium_orders
    where status = 'pending'
    group by user_id having count(*) > 1
  ) then
    execute 'create unique index if not exists premium_orders_one_pending_per_user on public.premium_orders(user_id) where status = ''pending''';
  end if;
end
$vortex$;

grant usage on schema public to service_role;
grant all privileges on table public.premium_orders to service_role;

-- =========================================
-- ANNOUNCEMENTS
-- =========================================
-- VORTEX announcements and member notifications
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 90),
  body text not null check (char_length(body) between 1 and 1200),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;
drop policy if exists "Authenticated users can read announcements" on public.announcements;
create policy "Authenticated users can read announcements"
on public.announcements for select to authenticated using (true);

revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to authenticated;
-- Inserts and deletes are performed only by the server after verifying the Owner role.

-- Server-side routes use the service role for Owner publishing and member reads.
grant usage on schema public to service_role;
grant all privileges on table public.announcements to service_role;

-- =========================================
-- OWNER CONTROLS & AUDIT LOG
-- =========================================
-- VORTEX Owner operational controls.
-- Run once in Supabase SQL Editor after schema.sql.
create table if not exists public.site_control (
  id integer primary key check (id = 1),
  is_active boolean not null default true,
  reason text not null default 'Maintenance' check (reason in ('Maintenance','Update','Perbaikan','Sedang Ada Gangguan')),
  message text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.site_control enable row level security;
revoke all on public.site_control from anon, authenticated;
grant all privileges on public.site_control to service_role;

insert into public.site_control (id, is_active, reason, message)
values (1, true, 'Maintenance', '')
on conflict (id) do nothing;

grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles to service_role;

create table if not exists public.owner_activity_logs (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 action text not null,
 target_type text,
 target_id text,
 details text,
 created_at timestamptz not null default now()
);
alter table public.owner_activity_logs enable row level security;
revoke all on public.owner_activity_logs from anon,authenticated;
grant all privileges on public.owner_activity_logs to service_role;
create index if not exists owner_activity_logs_created_idx on public.owner_activity_logs(created_at desc);

-- =========================================
-- MARKETPLACE
-- =========================================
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
