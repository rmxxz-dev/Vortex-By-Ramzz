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
