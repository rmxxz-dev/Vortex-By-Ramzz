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
