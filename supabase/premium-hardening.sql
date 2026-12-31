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
