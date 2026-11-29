-- Profiles and preferences, created automatically for every auth user.

create schema if not exists private;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_path text,
  birthday date,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  timezone text not null default 'UTC',
  keep_audio boolean not null default true,
  show_presence boolean not null default false,
  notification_settings jsonb not null default '{}'::jsonb,
  reminder_lead_days integer not null default 3 check (reminder_lead_days between 0 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger user_preferences_set_updated_at before update on public.user_preferences
  for each row execute function private.set_updated_at();

-- Access: owners read and update their own rows. Rows are created by the
-- signup trigger and removed with the auth user, never by clients.
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;

revoke all on public.profiles, public.user_preferences from anon, authenticated;
grant select on public.profiles, public.user_preferences to authenticated;
grant update (display_name, avatar_path, birthday, onboarded_at) on public.profiles to authenticated;
grant update (timezone, keep_audio, show_presence, notification_settings, reminder_lead_days)
  on public.user_preferences to authenticated;
grant all on public.profiles, public.user_preferences to service_role;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "preferences: read own" on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "preferences: update own" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- user_metadata is user-editable, so it is only used as a display name.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      'New member'
    ), 80)
  );
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Accounts created before this migration.
insert into public.profiles (id, display_name)
  select id, 'New member' from auth.users
  on conflict (id) do nothing;
insert into public.user_preferences (user_id)
  select id from public.profiles
  on conflict (user_id) do nothing;
