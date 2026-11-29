-- Private diary: one diary per person, and its entries. Owner access only.
-- Creates new objects only. Wrapped in a transaction: all or nothing.
begin;

create table public.diaries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  title text not null default 'My Diary' check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  diary_id uuid not null,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text check (char_length(title) <= 200),
  body_text text not null check (char_length(body_text) between 1 and 50000),
  entry_date date not null default current_date,
  mood text check (char_length(mood) <= 40),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- An entry can only sit in its own owner's diary.
  foreign key (diary_id, owner_id) references public.diaries (id, owner_id) on delete cascade
);

create index diary_entries_owner_date on public.diary_entries (owner_id, entry_date desc, created_at desc);

create trigger diaries_set_updated_at before update on public.diaries
  for each row execute function private.set_updated_at();
create trigger diary_entries_set_updated_at before update on public.diary_entries
  for each row execute function private.set_updated_at();

-- Put each new entry in its owner's diary.
create function private.set_entry_diary()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select id into new.diary_id from public.diaries where owner_id = new.owner_id;
  return new;
end;
$$;

create trigger diary_entries_set_diary before insert on public.diary_entries
  for each row execute function private.set_entry_diary();

-- Give every new profile a diary.
create function private.create_diary()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.diaries (owner_id) values (new.id);
  return new;
end;
$$;

create trigger profiles_create_diary after insert on public.profiles
  for each row execute function private.create_diary();

-- Diaries for people who registered before this migration.
insert into public.diaries (owner_id)
  select id from public.profiles
  on conflict (owner_id) do nothing;

alter table public.diaries enable row level security;
alter table public.diary_entries enable row level security;

revoke all on public.diaries, public.diary_entries from anon, authenticated;
grant select on public.diaries to authenticated;
grant select, delete on public.diary_entries to authenticated;
-- Clients cannot choose id, owner, diary or timestamps.
grant insert (title, body_text, entry_date, mood, tags) on public.diary_entries to authenticated;
grant update (title, body_text, entry_date, mood, tags) on public.diary_entries to authenticated;
grant all on public.diaries, public.diary_entries to service_role;

create policy "diaries: read own" on public.diaries
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy "entries: read own" on public.diary_entries
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "entries: create own" on public.diary_entries
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "entries: update own" on public.diary_entries
  for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "entries: delete own" on public.diary_entries
  for delete to authenticated using ((select auth.uid()) = owner_id);

commit;
