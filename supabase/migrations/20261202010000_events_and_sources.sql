-- PROPOSED, forward-only. Follows 20261202000000_reminder_source_links.sql (apply that first).
-- 1. Upcoming Events: personal and shared, separate from reminders.
-- 2. Every source of an event or reminder is kept, not just one page.
-- 3. A reminder can belong to an event.
-- Replaces the reminder functions and policy that used the single source column, and
-- removes that column (it is empty on the live project; its values are copied first).
-- Deletes no other data.
begin;

-- Events -------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  -- Exactly one of these: a personal event, or an event of one space.
  owner_id uuid references public.profiles (id) on delete cascade,
  space_id uuid references public.shared_spaces (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  location text not null default '' check (char_length(location) <= 200),
  category text not null default 'other'
    check (category in ('birthday', 'anniversary', 'exam', 'deadline', 'appointment', 'plan', 'other')),
  starts_on date not null check (starts_on between date '1900-01-01' and date '2200-01-01'),
  -- No time means all day.
  starts_at time,
  timezone text not null,
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  -- Whether the date was stated, or worked out from words like "next Friday".
  date_basis text not null default 'explicit' check (date_basis in ('explicit', 'inferred')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((owner_id is null) <> (space_id is null))
);
create unique index events_no_duplicates on public.events ((coalesce(owner_id, space_id)), lower(title), starts_on, repeat);
create index events_owner_date on public.events (owner_id, starts_on);
create index events_space_date on public.events (space_id, starts_on);
create trigger events_set_updated_at before update on public.events
  for each row execute function private.set_updated_at();

-- What an event or reminder was taken from. A diary entry only for a personal event.
create table public.event_sources (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  entry_id uuid references public.diary_entries (id) on delete cascade,
  page_id uuid references public.book_pages (id) on delete cascade,
  check ((entry_id is null) <> (page_id is null))
);
create unique index event_sources_entry on public.event_sources (event_id, entry_id) where entry_id is not null;
create unique index event_sources_page on public.event_sources (event_id, page_id) where page_id is not null;
create index event_sources_by_page on public.event_sources (page_id) where page_id is not null;
create index event_sources_by_entry on public.event_sources (entry_id) where entry_id is not null;

create table public.reminder_sources (
  reminder_id uuid not null references public.reminders (id) on delete cascade,
  page_id uuid not null references public.book_pages (id) on delete cascade,
  primary key (reminder_id, page_id)
);
create index reminder_sources_by_page on public.reminder_sources (page_id);

insert into public.reminder_sources (reminder_id, page_id)
  select r.id, r.source_page_id from public.reminders r where r.source_page_id is not null;

alter table public.reminders add column event_id uuid references public.events (id) on delete cascade;
create index reminders_by_event on public.reminders (event_id) where event_id is not null;

-- Visibility -----------------------------------------------------------------------
-- A member sees a shared item only if it was made within the history they may read
-- and they may read every page it came from.
create function private.can_see_event(p_event uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.events e
    join public.shared_space_members m on m.space_id = e.space_id and m.user_id = auth.uid() and m.status = 'active'
    where e.id = p_event and (m.history_from is null or e.created_at >= m.history_from)
  ) and not exists (
    select 1 from public.event_sources s join public.book_pages p on p.id = s.page_id
    where s.event_id = p_event and (p.removed_at is not null or not private.can_read_spread(p.spread_id))
  );
$$;

create function private.can_see_reminder(p_reminder uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reminders r
    join public.shared_space_members m on m.space_id = r.space_id and m.user_id = auth.uid() and m.status = 'active'
    where r.id = p_reminder and (m.history_from is null or r.created_at >= m.history_from)
  ) and not exists (
    select 1 from public.reminder_sources s join public.book_pages p on p.id = s.page_id
    where s.reminder_id = p_reminder and (p.removed_at is not null or not private.can_read_spread(p.spread_id))
  );
$$;

alter table public.events enable row level security;
alter table public.event_sources enable row level security;
alter table public.reminder_sources enable row level security;
revoke all on public.events, public.event_sources, public.reminder_sources from anon, authenticated;
grant select on public.events, public.event_sources, public.reminder_sources to authenticated;
grant all on public.events, public.event_sources, public.reminder_sources to service_role;

create policy "events: readable" on public.events for select to authenticated
  using (owner_id = (select auth.uid()) or (space_id is not null and private.can_see_event(id)));
create policy "event sources: readable" on public.event_sources for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id));
create policy "reminder sources: readable" on public.reminder_sources for select to authenticated
  using (exists (select 1 from public.reminders r where r.id = reminder_id));

drop policy "reminders: readable" on public.reminders;
create policy "reminders: readable" on public.reminders for select to authenticated
  using (owner_id = (select auth.uid()) or (space_id is not null and private.can_see_reminder(id)));

-- Reminder functions, now using every source --------------------------------------
drop function public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid);

create function public.save_reminder(
  p_id uuid, p_space uuid, p_title text, p_notes text, p_local timestamp, p_timezone text, p_repeat text,
  p_source_entry uuid default null, p_source_pages uuid[] default null, p_event uuid default null)
returns table (status text, id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  old public.reminders;
  ev public.events;
  clean text := btrim(coalesce(p_title, ''));
  pages uuid[];
  n integer;
  new_id uuid;
begin
  if me is null then return query select 'not_allowed'::text, null::uuid; return; end if;
  if char_length(clean) not between 1 and 200 or char_length(coalesce(p_notes, '')) > 2000
     or p_local is null or p_local < timestamp '1900-01-01' or p_local > timestamp '2200-01-01'
     or p_repeat is null or p_repeat not in ('none', 'daily', 'weekly', 'monthly', 'yearly')
     or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_timezone)
     or coalesce(array_length(p_source_pages, 1), 0) > 20 then
    return query select 'invalid'::text, null::uuid; return;
  end if;

  if p_id is not null then
    select * into old from public.reminders r where r.id = p_id for update;
    if old.id is null or not coalesce(
         old.owner_id = me
         or (old.space_id is not null
             and private.can_see_reminder(old.id)
             and private.space_is_open(old.space_id)
             and (old.created_by = me or private.is_owner(old.space_id))), false) then
      return query select 'not_found'::text, null::uuid; return;
    end if;
    begin
      if (p_local, p_timezone, p_repeat) is distinct from (old.anchor_local, old.timezone, old.repeat) then
        n := private.reminder_next(p_local, p_repeat, 0, p_timezone, now());
        update public.reminders r set title = clean, notes = coalesce(p_notes, ''), anchor_local = p_local,
               timezone = p_timezone, repeat = p_repeat, occurrence = n,
               due_at = private.reminder_due(p_local, p_repeat, n, p_timezone), status = 'active'
          where r.id = old.id;
      else
        update public.reminders r set title = clean, notes = coalesce(p_notes, '') where r.id = old.id;
      end if;
    exception when unique_violation then
      return query select 'duplicate'::text, null::uuid; return;
    end;
    return query select 'ok'::text, old.id; return;
  end if;

  select coalesce(array_agg(distinct x), '{}') into pages from unnest(coalesce(p_source_pages, '{}')) x;

  if p_event is not null then
    select * into ev from public.events e where e.id = p_event;
    -- The reminder belongs to the same person or space as its event, which must be visible.
    if ev.id is null or p_source_entry is not null
       or ev.space_id is distinct from p_space
       or (ev.space_id is null and ev.owner_id is distinct from me)
       or (ev.space_id is not null and not private.can_see_event(ev.id)) then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
    if ev.space_id is not null then
      select coalesce(array_agg(distinct x), '{}') into pages
        from unnest(pages || coalesce((select array_agg(s.page_id) from public.event_sources s where s.event_id = ev.id and s.page_id is not null), '{}')) x;
    end if;
  end if;

  if p_space is not null then
    if not private.is_member(p_space) or not private.space_is_open(p_space) or p_source_entry is not null then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
    if exists (
         select 1 from unnest(pages) pg
         where not exists (select 1 from public.book_pages p
                           where p.id = pg and p.space_id = p_space and p.removed_at is null
                             and private.can_read_spread(p.spread_id))) then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
  else
    if cardinality(pages) > 0 or (p_source_entry is not null and not exists (
         select 1 from public.diary_entries e where e.id = p_source_entry and e.owner_id = me)) then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
  end if;
  if (select count(*) from public.reminders r
      where coalesce(r.owner_id, r.space_id) = coalesce(p_space, me)) >= 500 then
    return query select 'limit'::text, null::uuid; return;
  end if;

  n := private.reminder_next(p_local, p_repeat, 0, p_timezone, now());
  begin
    insert into public.reminders (owner_id, space_id, created_by, title, notes, anchor_local, timezone, repeat,
                                  occurrence, due_at, source_entry_id, event_id)
      values (case when p_space is null then me end, p_space, me, clean, coalesce(p_notes, ''), p_local, p_timezone,
              p_repeat, n, private.reminder_due(p_local, p_repeat, n, p_timezone), p_source_entry, p_event)
      returning reminders.id into new_id;
  exception when unique_violation then
    return query select 'duplicate'::text, null::uuid; return;
  end;
  insert into public.reminder_sources (reminder_id, page_id) select new_id, pg from unnest(pages) pg;
  return query select 'ok'::text, new_id;
end;
$$;

create or replace function public.complete_reminder(p_id uuid, p_due timestamptz)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.reminders;
  n integer;
begin
  select * into item from public.reminders r where r.id = p_id for update;
  if item.id is null or auth.uid() is null or not coalesce(
       item.owner_id = auth.uid()
       or (item.space_id is not null and private.can_see_reminder(item.id) and private.space_is_open(item.space_id)), false) then
    return 'not_found';
  end if;
  if item.status <> 'active' or item.due_at is distinct from p_due then return 'stale'; end if;
  insert into public.reminder_events (reminder_id, occurrence, due_at, completed_by)
    values (item.id, item.occurrence, item.due_at, auth.uid());
  if item.repeat = 'none' then
    update public.reminders r set status = 'done' where r.id = item.id;
  else
    n := private.reminder_next(item.anchor_local, item.repeat, item.occurrence + 1, item.timezone,
                               greatest(now(), item.due_at));
    update public.reminders r set occurrence = n,
           due_at = private.reminder_due(item.anchor_local, item.repeat, n, item.timezone)
      where r.id = item.id;
  end if;
  return 'ok';
end;
$$;

create or replace function public.reopen_reminder(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.reminders;
  last public.reminder_events;
begin
  select * into item from public.reminders r where r.id = p_id for update;
  if item.id is null or auth.uid() is null or not coalesce(
       item.owner_id = auth.uid()
       or (item.space_id is not null and private.can_see_reminder(item.id) and private.space_is_open(item.space_id)), false) then
    return 'not_found';
  end if;
  select * into last from public.reminder_events e
    where e.reminder_id = item.id and e.reopened_at is null order by e.occurrence desc, e.completed_at desc limit 1;
  if last.id is null then return 'nothing'; end if;
  begin
    update public.reminders r set status = 'active', occurrence = last.occurrence, due_at = last.due_at
      where r.id = item.id;
  exception when unique_violation then
    return 'duplicate';
  end;
  update public.reminder_events e set reopened_at = now() where e.id = last.id;
  return 'ok';
end;
$$;

-- Makes a reminder independent of everything it came from.
create or replace function public.detach_reminder_source(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.reminders;
begin
  select * into item from public.reminders r where r.id = p_id for update;
  if item.id is null or not coalesce(
       item.owner_id = auth.uid()
       or (item.space_id is not null
           and private.can_see_reminder(item.id)
           and private.space_is_open(item.space_id)
           and (item.created_by = auth.uid() or private.is_owner(item.space_id))), false) then
    return 'not_found';
  end if;
  if item.source_entry_id is null and not exists (select 1 from public.reminder_sources s where s.reminder_id = item.id) then
    return 'nothing';
  end if;
  delete from public.reminder_sources s where s.reminder_id = item.id;
  update public.reminders r set source_entry_id = null where r.id = item.id;
  return 'ok';
end;
$$;

-- Removing a page removes what was taken from it, whichever of several sources it was.
create or replace function private.drop_page_reminders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.reminders r where r.id in (select s.reminder_id from public.reminder_sources s where s.page_id = new.id);
  delete from public.events e where e.id in (select s.event_id from public.event_sources s where s.page_id = new.id);
  return new;
end;
$$;

-- Deleting a private diary entry deletes the events taken from it.
create function private.drop_entry_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.events e where e.id in (select s.event_id from public.event_sources s where s.entry_id = old.id);
  return old;
end;
$$;
create trigger diary_entries_drop_events before delete on public.diary_entries
  for each row execute function private.drop_entry_events();

drop function private.can_see_shared_reminder(uuid, timestamptz, uuid);
alter table public.reminders drop column source_page_id;

-- Event functions -----------------------------------------------------------------
create function public.save_event(
  p_id uuid, p_space uuid, p_title text, p_description text, p_location text, p_category text,
  p_date date, p_time time, p_timezone text, p_repeat text, p_basis text,
  p_entries uuid[] default null, p_pages uuid[] default null)
returns table (status text, id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  old public.events;
  clean text := btrim(coalesce(p_title, ''));
  entries uuid[];
  pages uuid[];
  new_id uuid;
begin
  if me is null then return query select 'not_allowed'::text, null::uuid; return; end if;
  if char_length(clean) not between 1 and 200 or char_length(coalesce(p_description, '')) > 2000
     or char_length(coalesce(p_location, '')) > 200
     or p_category is null or p_category not in ('birthday', 'anniversary', 'exam', 'deadline', 'appointment', 'plan', 'other')
     or p_date is null or p_date < date '1900-01-01' or p_date > date '2200-01-01'
     or p_repeat is null or p_repeat not in ('none', 'daily', 'weekly', 'monthly', 'yearly')
     or p_basis is null or p_basis not in ('explicit', 'inferred')
     or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_timezone)
     or coalesce(array_length(p_entries, 1), 0) > 20 or coalesce(array_length(p_pages, 1), 0) > 20 then
    return query select 'invalid'::text, null::uuid; return;
  end if;

  if p_id is not null then
    select * into old from public.events e where e.id = p_id for update;
    if old.id is null or not coalesce(
         old.owner_id = me
         or (old.space_id is not null
             and private.can_see_event(old.id)
             and private.space_is_open(old.space_id)
             and (old.created_by = me or private.is_owner(old.space_id))), false) then
      return query select 'not_found'::text, null::uuid; return;
    end if;
    begin
      update public.events e set title = clean, description = coalesce(p_description, ''), location = coalesce(p_location, ''),
             category = p_category, starts_on = p_date, starts_at = p_time, timezone = p_timezone,
             repeat = p_repeat, date_basis = p_basis
        where e.id = old.id;
    exception when unique_violation then
      return query select 'duplicate'::text, null::uuid; return;
    end;
    return query select 'ok'::text, old.id; return;
  end if;

  select coalesce(array_agg(distinct x), '{}') into entries from unnest(coalesce(p_entries, '{}')) x;
  select coalesce(array_agg(distinct x), '{}') into pages from unnest(coalesce(p_pages, '{}')) x;
  if p_space is not null then
    if not private.is_member(p_space) or not private.space_is_open(p_space) or cardinality(entries) > 0
       or exists (select 1 from unnest(pages) pg
                  where not exists (select 1 from public.book_pages p
                                    where p.id = pg and p.space_id = p_space and p.removed_at is null
                                      and private.can_read_spread(p.spread_id))) then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
  elsif cardinality(pages) > 0
        or exists (select 1 from unnest(entries) en
                   where not exists (select 1 from public.diary_entries d where d.id = en and d.owner_id = me)) then
    return query select 'not_allowed'::text, null::uuid; return;
  end if;
  if (select count(*) from public.events e where coalesce(e.owner_id, e.space_id) = coalesce(p_space, me)) >= 1000 then
    return query select 'limit'::text, null::uuid; return;
  end if;

  begin
    insert into public.events (owner_id, space_id, created_by, title, description, location, category,
                               starts_on, starts_at, timezone, repeat, date_basis)
      values (case when p_space is null then me end, p_space, me, clean, coalesce(p_description, ''), coalesce(p_location, ''),
              p_category, p_date, p_time, p_timezone, p_repeat, p_basis)
      returning events.id into new_id;
  exception when unique_violation then
    return query select 'duplicate'::text, null::uuid; return;
  end;
  insert into public.event_sources (event_id, entry_id) select new_id, en from unnest(entries) en;
  insert into public.event_sources (event_id, page_id) select new_id, pg from unnest(pages) pg;
  return query select 'ok'::text, new_id;
end;
$$;

-- Deleting an event also deletes its reminders (the reminders page says so first).
create function public.delete_event(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.events e
    where e.id = p_id and auth.uid() is not null
      and (e.owner_id = auth.uid()
           or (e.space_id is not null and (e.created_by = auth.uid() or private.is_owner(e.space_id))));
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- Makes an event independent of its sources, so deleting them no longer deletes it.
create function public.detach_event_sources(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.events;
begin
  select * into item from public.events e where e.id = p_id for update;
  if item.id is null or not coalesce(
       item.owner_id = auth.uid()
       or (item.space_id is not null
           and private.can_see_event(item.id)
           and private.space_is_open(item.space_id)
           and (item.created_by = auth.uid() or private.is_owner(item.space_id))), false) then
    return 'not_found';
  end if;
  if not exists (select 1 from public.event_sources s where s.event_id = item.id) then return 'nothing'; end if;
  delete from public.event_sources s where s.event_id = item.id;
  return 'ok';
end;
$$;

-- The username of a current member of a space the caller belongs to; nothing otherwise.
create function private.member_username(p_space uuid, p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.username from public.profiles p
  join public.shared_space_members m on m.user_id = p.id and m.status = 'active'
  where m.space_id = p_space and p.id = p_user and private.is_member(p_space);
$$;

-- Every occurrence of the caller's visible events between two dates, repeats included.
-- Runs as the caller, so the table's row rules decide what is returned.
create function public.list_event_occurrences(p_from date, p_to date, p_space uuid default null, p_category text default null)
returns table (
  event_id uuid, on_date date, starts_at time, title text, description text, location text, category text,
  repeat text, date_basis text, timezone text, space_id uuid, space_name text, created_by_username text,
  source_count integer, reminder_count integer)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 800 then
    raise exception 'invalid range';
  end if;
  return query
  select e.id, o.on_date, e.starts_at, e.title, e.description, e.location, e.category, e.repeat, e.date_basis,
         e.timezone, e.space_id,
         (select sp.name from public.shared_spaces sp where sp.id = e.space_id),
         case when e.space_id is not null then private.member_username(e.space_id, e.created_by) end,
         (select count(*)::integer from public.event_sources s where s.event_id = e.id),
         (select count(*)::integer from public.reminders r where r.event_id = e.id)
  from public.events e
  cross join lateral (
    select (e.starts_on + case e.repeat
              when 'daily' then make_interval(days => n)
              when 'weekly' then make_interval(weeks => n)
              when 'monthly' then make_interval(months => n)
              when 'yearly' then make_interval(years => n)
              else interval '0' end)::date as on_date
    from generate_series(
      case e.repeat when 'none' then 0
        when 'daily' then greatest(p_from - e.starts_on - 1, 0)
        when 'weekly' then greatest((p_from - e.starts_on) / 7 - 1, 0)
        when 'monthly' then greatest((extract(year from p_from)::int - extract(year from e.starts_on)::int) * 12
                                    + extract(month from p_from)::int - extract(month from e.starts_on)::int - 1, 0)
        else greatest(extract(year from p_from)::int - extract(year from e.starts_on)::int - 1, 0) end,
      case e.repeat when 'none' then 0
        when 'daily' then greatest(p_to - e.starts_on, 0)
        when 'weekly' then greatest((p_to - e.starts_on) / 7, 0)
        when 'monthly' then greatest((extract(year from p_to)::int - extract(year from e.starts_on)::int) * 12
                                    + extract(month from p_to)::int - extract(month from e.starts_on)::int, 0)
        else greatest(extract(year from p_to)::int - extract(year from e.starts_on)::int, 0) end) n
  ) o
  where o.on_date between p_from and p_to
    and (p_space is null or e.space_id = p_space)
    and (p_category is null or e.category = p_category)
  order by o.on_date, e.starts_at nulls first, e.title;
end;
$$;

revoke execute on function
  private.can_see_event(uuid), private.can_see_reminder(uuid), private.drop_entry_events(),
  private.member_username(uuid, uuid)
  from public, anon, authenticated;
-- The listing runs as the caller; each of these checks membership itself.
grant execute on function private.can_see_event(uuid), private.can_see_reminder(uuid), private.member_username(uuid, uuid) to authenticated;
revoke execute on function
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid[], uuid),
  public.save_event(uuid, uuid, text, text, text, text, date, time, text, text, text, uuid[], uuid[]),
  public.delete_event(uuid), public.detach_event_sources(uuid), public.list_event_occurrences(date, date, uuid, text)
  from public, anon;
grant execute on function
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid[], uuid),
  public.save_event(uuid, uuid, text, text, text, text, date, time, text, text, text, uuid[], uuid[]),
  public.delete_event(uuid), public.detach_event_sources(uuid), public.list_event_occurrences(date, date, uuid, text)
  to authenticated;

commit;
