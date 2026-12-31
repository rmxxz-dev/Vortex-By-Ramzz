-- VORTEX Premium hardening. Run once after premium.sql.
-- Prevent duplicate pending requests even if a member submits twice at the same moment.
create unique index if not exists premium_orders_one_pending_per_user
on public.premium_orders(user_id)
where status = 'pending';

grant usage on schema public to service_role;
grant all privileges on table public.premium_orders to service_role;
