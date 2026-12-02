-- PROPOSED, forward-only. A person's own companion: its name, creature and traits.
-- This is identity and appearance only. It holds no diary text and is read by no AI agent,
-- so a companion's look or personality can never widen what any agent may see.
-- Visible to its owner alone. Deletes no data when applied.
begin;

create table public.companion_profiles (
  owner_id uuid primary key references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  species text not null check (species ~ '^[a-z_]{2,24}$'),
  -- Appearance, accessories and traits. The app validates the exact choices so new forms and
  -- accessories need no database change; the database bounds its size and shape.
  config jsonb not null check (jsonb_typeof(config) = 'object' and pg_column_size(config) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger companion_profiles_set_updated_at before update on public.companion_profiles
  for each row execute function private.set_updated_at();
alter table public.companion_profiles enable row level security;
revoke all on public.companion_profiles from anon, authenticated;
grant select on public.companion_profiles to authenticated;
grant all on public.companion_profiles to service_role;
create policy "companion: owner reads" on public.companion_profiles for select to authenticated
  using (owner_id = (select auth.uid()));

-- Create or change the caller's companion. One row per person, written only here.
create function public.save_companion(p_name text, p_species text, p_config jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  clean text := btrim(coalesce(p_name, ''));
begin
  if me is null then return 'not_allowed'; end if;
  if char_length(clean) not between 1 and 24 or p_species is null or p_species !~ '^[a-z_]{2,24}$'
     or p_config is null or jsonb_typeof(p_config) <> 'object' or pg_column_size(p_config) > 4000 then
    return 'invalid';
  end if;
  insert into public.companion_profiles (owner_id, name, species, config) values (me, clean, p_species, p_config)
    on conflict (owner_id) do update set name = excluded.name, species = excluded.species, config = excluded.config;
  return 'ok';
end;
$$;

-- Start over: removes the companion so the creator opens fresh.
create function public.reset_companion()
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.companion_profiles c where c.owner_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

revoke execute on function public.save_companion(text, text, jsonb), public.reset_companion() from public, anon;
grant execute on function public.save_companion(text, text, jsonb), public.reset_companion() to authenticated;

commit;
