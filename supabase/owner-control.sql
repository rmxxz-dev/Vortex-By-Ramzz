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
