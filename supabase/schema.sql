-- VORTEX account foundation. Run once in Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  email text unique not null,
  avatar_url text,
  role text not null default 'member' check (role in ('owner','admin','member')),
  premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[A-Za-z0-9_]{3,20}$')
);

alter table public.profiles enable row level security;

create policy "Profiles are readable by authenticated users"
on public.profiles for select to authenticated using (auth.uid() = id);

create or replace function public.handle_new_vortex_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', 'user_' || substr(new.id::text, 1, 8)),
    new.email
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_vortex on auth.users;
create trigger on_auth_user_created_vortex
after insert on auth.users
for each row execute procedure public.handle_new_vortex_user();

-- Restrict role changes: members cannot promote themselves.
revoke update (role, premium_until) on public.profiles from anon, authenticated;

-- Allow members to edit only their own public profile fields.
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

grant select on public.profiles to authenticated;
grant update (username, avatar_url, updated_at) on public.profiles to authenticated;
revoke update (role, premium_until, email, id, created_at) on public.profiles from anon, authenticated;
