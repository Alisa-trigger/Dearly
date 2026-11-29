-- Usernames, shared spaces, memberships and invitations.
-- Adds one nullable column to profiles and creates new objects. Deletes nothing.
-- Wrapped in a transaction: all or nothing.
begin;

-- 1. Usernames --------------------------------------------------------------

alter table public.profiles add column username text;
alter table public.profiles add constraint profiles_username_format
  check (username ~ '^[a-z][a-z0-9_]{2,19}$');
create unique index profiles_username_key on public.profiles (username);
-- Only set_username() may write it. Stated explicitly, not left to column grants elsewhere.
revoke insert (username), update (username) on public.profiles from anon, authenticated;

-- 2. Tables -------------------------------------------------------------------

create table public.shared_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  owner_id uuid references public.profiles (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'closing')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A space can never be active without an owner.
  constraint shared_spaces_ownerless_is_closing check (owner_id is not null or status = 'closing')
);

create table public.shared_space_members (
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  status text not null default 'active' check (status in ('active', 'removed', 'left')),
  joined_at timestamptz not null default now(),
  -- NULL: may read the whole history. Otherwise only what was created from this moment.
  history_from timestamptz,
  space_name_at_exit text,
  primary key (space_id, user_id)
);
create index shared_space_members_user on public.shared_space_members (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  invitee_id uuid not null references public.profiles (id) on delete cascade,
  include_history boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'revoked', 'expired')),
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (inviter_id <> invitee_id)
);
-- At most one open invitation per person and space, even if sent at the same time.
create unique index invitations_one_pending on public.invitations (space_id, invitee_id)
  where status = 'pending';
create index invitations_invitee on public.invitations (invitee_id);

create trigger shared_spaces_set_updated_at before update on public.shared_spaces
  for each row execute function private.set_updated_at();

-- Counts sensitive actions so they cannot be repeated without limit.
create table private.rate_events (
  -- Removed with the account, so no trace of its activity remains.
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  at timestamptz not null default now()
);
create index rate_events_lookup on private.rate_events (user_id, action, at);

-- 3. Helpers (not reachable through the public API) ---------------------------

create function private.is_member(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shared_space_members m
    where m.space_id = p_space and m.user_id = auth.uid() and m.status = 'active'
  );
$$;

create function private.is_owner(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shared_spaces s
    where s.id = p_space and s.owner_id = auth.uid()
  );
$$;

create function private.within_rate(p_action text, p_max integer, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_action, 0));
  delete from private.rate_events e
    where e.user_id = auth.uid() and e.action = p_action and e.at < clock_timestamp() - p_window;
  if (select count(*) from private.rate_events e
      where e.user_id = auth.uid() and e.action = p_action) >= p_max then
    return false;
  end if;
  insert into private.rate_events (user_id, action, at) values (auth.uid(), p_action, clock_timestamp());
  return true;
end;
$$;

create function private.normalise_username(p_value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(btrim(ltrim(btrim(p_value), '@')));
$$;

-- When the creator's account is removed, the space becomes read-only. Nobody is
-- made owner and nothing shared is deleted.
create function private.close_ownerless_space()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is null then
    new.status := 'closing';
  end if;
  return new;
end;
$$;

create trigger shared_spaces_close_when_ownerless
  before insert or update on public.shared_spaces
  for each row execute function private.close_ownerless_space();

-- 4. Row Level Security ---------------------------------------------------------

alter table public.shared_spaces enable row level security;
alter table public.shared_space_members enable row level security;
alter table public.invitations enable row level security;
alter table private.rate_events enable row level security;

revoke all on public.shared_spaces, public.shared_space_members, public.invitations from anon, authenticated;
-- Read only. Every change goes through the checked functions below.
grant select on public.shared_spaces, public.shared_space_members, public.invitations to authenticated;
grant all on public.shared_spaces, public.shared_space_members, public.invitations to service_role;

-- The policies call two helpers in the private schema. Nothing else there is callable,
-- including functions from earlier migrations (triggers still run).
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid), private.is_owner(uuid) to authenticated;

create policy "spaces: members read" on public.shared_spaces
  for select to authenticated using (private.is_member(id));
create policy "members: members read" on public.shared_space_members
  for select to authenticated using (private.is_member(space_id));
create policy "invitations: parties read" on public.invitations
  for select to authenticated
  using ((select auth.uid()) in (invitee_id, inviter_id));

-- 5. Functions the app may call ---------------------------------------------------

create function public.set_username(p_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := private.normalise_username(p_username);
begin
  if auth.uid() is null then return 'not_allowed'; end if;
  if exists (select 1 from public.profiles p where p.id = auth.uid() and p.username is not null) then
    return 'already_set';
  end if;
  if wanted is null or wanted !~ '^[a-z][a-z0-9_]{2,19}$'
     or wanted = any (array['admin','dearly','support','help','root','system','official','moderator','null','everyone']) then
    return 'invalid';
  end if;
  -- "taken" reveals that a name exists, so attempts are limited. Counted outside the
  -- block below: its exception handler would otherwise undo the count.
  if not private.within_rate('set_username', 10, interval '1 day') then return 'rate_limited'; end if;
  begin
    update public.profiles set username = wanted where id = auth.uid() and username is null;
    -- No row changed: a simultaneous request set a name first, or there is no profile.
    if not found then
      return 'already_set';
    end if;
  exception when unique_violation then
    return 'taken';
  end;
  return 'ok';
end;
$$;

-- Exact match only. Only people who can actually invite may search, within limits,
-- and only the username and display name are returned.
create function public.find_user(p_username text)
returns table (status text, username text, display_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := private.normalise_username(p_username);
begin
  if auth.uid() is null or not exists (
    select 1 from public.shared_spaces s where s.owner_id = auth.uid() and s.status = 'active'
  ) then
    return query select 'not_allowed'::text, null::text, null::text;
    return;
  end if;
  if not private.within_rate('lookup_minute', 10, interval '1 minute')
     or not private.within_rate('lookup_day', 50, interval '1 day') then
    return query select 'rate_limited'::text, null::text, null::text;
    return;
  end if;
  return query
    select 'ok'::text, p.username, p.display_name from public.profiles p where p.username = wanted;
  if not found then
    return query select 'not_found'::text, null::text, null::text;
  end if;
end;
$$;

create function public.create_space(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.username is not null) then
    raise exception 'username required';
  end if;
  if not private.within_rate('create_space', 20, interval '1 hour') then
    raise exception 'rate limited';
  end if;
  insert into public.shared_spaces (name, owner_id) values (btrim(p_name), auth.uid())
    returning id into new_id;
  insert into public.shared_space_members (space_id, user_id, role) values (new_id, auth.uid(), 'owner');
  return new_id;
end;
$$;

create function public.send_invitation(p_space uuid, p_username text, p_include_history boolean default false)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  -- The same answer for a missing space and for a space the caller does not own.
  if not private.is_owner(p_space) or not private.is_member(p_space) then return 'not_allowed'; end if;
  if exists (select 1 from public.shared_spaces s where s.id = p_space and s.status <> 'active') then
    return 'space_closed';
  end if;
  -- This also reveals whether a name exists, so it shares the daily lookup limit.
  if not private.within_rate('send_invitation', 20, interval '1 hour')
     or not private.within_rate('lookup_day', 50, interval '1 day') then
    return 'rate_limited';
  end if;

  select p.id into target from public.profiles p where p.username = private.normalise_username(p_username);
  if target is null then return 'not_found'; end if;
  if target = auth.uid() then return 'self'; end if;
  if exists (select 1 from public.shared_space_members m
             where m.space_id = p_space and m.user_id = target and m.status = 'active') then
    return 'already_member';
  end if;

  update public.invitations i set status = 'expired'
    where i.space_id = p_space and i.invitee_id = target and i.status = 'pending' and i.expires_at <= now();
  begin
    insert into public.invitations (space_id, inviter_id, invitee_id, include_history)
      values (p_space, auth.uid(), target, coalesce(p_include_history, false));
  exception when unique_violation then
    return 'already_invited';
  end;
  return 'ok';
end;
$$;

-- Membership is created here and nowhere else.
create function public.respond_invitation(p_invitation uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite public.invitations%rowtype;
begin
  -- An empty answer is neither yes nor no. Without this check it would count as yes.
  if p_accept is null then return 'invalid_response'; end if;

  select * into invite from public.invitations i
    where i.id = p_invitation and i.invitee_id = auth.uid()
    for update;
  if not found then return 'not_found'; end if;
  if invite.status <> 'pending' then return 'not_pending'; end if;
  if invite.expires_at <= now() then
    update public.invitations i set status = 'expired' where i.id = invite.id;
    return 'expired';
  end if;

  if p_accept is false then
    update public.invitations i set status = 'declined', responded_at = now() where i.id = invite.id;
    return 'ok';
  end if;

  if not exists (select 1 from public.shared_spaces s where s.id = invite.space_id and s.status = 'active') then
    return 'space_closed';
  end if;

  insert into public.shared_space_members as m (space_id, user_id, history_from)
    values (invite.space_id, auth.uid(), case when invite.include_history then null else now() end)
    on conflict (space_id, user_id) do update
      set status = 'active', role = 'member', joined_at = now(),
          history_from = excluded.history_from, space_name_at_exit = null
      where m.status <> 'active';
  update public.invitations i set status = 'accepted', responded_at = now() where i.id = invite.id;
  return 'ok';
end;
$$;

create function public.revoke_invitation(p_invitation uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invitations i set status = 'revoked', responded_at = now()
    where i.id = p_invitation and i.status = 'pending' and private.is_owner(i.space_id);
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

create function public.remove_member(p_space uuid, p_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if not private.is_owner(p_space) then return 'not_allowed'; end if;
  select p.id into target from public.profiles p where p.username = private.normalise_username(p_username);
  update public.shared_space_members m
    set status = 'removed',
        space_name_at_exit = (select s.name from public.shared_spaces s where s.id = p_space)
    where m.space_id = p_space and m.user_id = target and m.status = 'active' and m.role <> 'owner';
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

create function public.leave_space(p_space uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.shared_space_members m
    set status = 'left',
        space_name_at_exit = (select s.name from public.shared_spaces s where s.id = p_space)
    where m.space_id = p_space and m.user_id = auth.uid() and m.status = 'active' and m.role <> 'owner';
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- Names of fellow members, without opening up the profiles table.
create function public.list_space_members(p_space uuid)
returns table (username text, display_name text, role text, joined_at timestamptz, full_history boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username, p.display_name, m.role, m.joined_at, m.history_from is null
  from public.shared_space_members m
  join public.profiles p on p.id = m.user_id
  where m.space_id = p_space and m.status = 'active' and private.is_member(p_space)
  order by m.joined_at;
$$;

-- The space name is shown only to current members, and to an invitee while the
-- invitation is still open. Declined, revoked, expired and removed people get none.
create function public.list_my_invitations()
returns table (
  id uuid, direction text, space_id uuid, space_name text, other_username text, other_name text,
  include_history boolean, status text, expires_at timestamptz, created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select i.*,
           case when i.invitee_id = auth.uid() then 'received' else 'sent' end as direction,
           case when i.status = 'pending' and i.expires_at <= now() then 'expired' else i.status end as state
    from public.invitations i
    where auth.uid() in (i.invitee_id, i.inviter_id)
  ), shown as (
    select m.*,
           private.is_member(m.space_id) as member,
           m.direction = 'received' and m.state = 'pending' as open_to_me
    from mine m
  )
  select x.id, x.direction, x.space_id,
         case when x.member or x.open_to_me then s.name end,
         p.username,
         case when x.member or x.open_to_me then p.display_name end,
         x.include_history, x.state, x.expires_at, x.created_at
  from shown x
  join public.shared_spaces s on s.id = x.space_id
  join public.profiles p
    on p.id = case when x.direction = 'received' then x.inviter_id else x.invitee_id end
  order by x.created_at desc;
$$;

-- Signed-in users only. (Supabase grants new functions to anon by default.)
revoke execute on function
  public.set_username(text), public.find_user(text), public.create_space(text),
  public.send_invitation(uuid, text, boolean), public.respond_invitation(uuid, boolean),
  public.revoke_invitation(uuid), public.remove_member(uuid, text), public.leave_space(uuid),
  public.list_space_members(uuid), public.list_my_invitations()
  from public, anon;
grant execute on function
  public.set_username(text), public.find_user(text), public.create_space(text),
  public.send_invitation(uuid, text, boolean), public.respond_invitation(uuid, boolean),
  public.revoke_invitation(uuid), public.remove_member(uuid, text), public.leave_space(uuid),
  public.list_space_members(uuid), public.list_my_invitations()
  to authenticated;

commit;
