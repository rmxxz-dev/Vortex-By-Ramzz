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
