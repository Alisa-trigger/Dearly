-- PROPOSED, forward-only. Personal and shared reminders with recurrence and history.
-- Adds two tables, their rules and functions, and one trigger on book pages.
-- Changes no existing table and deletes no existing data.
begin;

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  -- Exactly one of these: a personal reminder, or a reminder of one space.
  owner_id uuid references public.profiles (id) on delete cascade,
  space_id uuid references public.shared_spaces (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  notes text not null default '' check (char_length(notes) <= 2000),
  -- The chosen local date and time. Repeats are counted from it, so they never drift.
  anchor_local timestamp not null,
  timezone text not null,
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  occurrence integer not null default 0 check (occurrence >= 0),
  due_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'done')),
  -- Where it came from. A private diary entry can only be linked to a personal reminder.
  source_entry_id uuid references public.diary_entries (id) on delete set null,
  source_page_id uuid references public.book_pages (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((owner_id is null) <> (space_id is null)),
  check (source_entry_id is null or owner_id is not null),
  check (source_page_id is null or space_id is not null)
);
-- The same thing cannot be pending twice.
create unique index reminders_no_duplicates
  on public.reminders ((coalesce(owner_id, space_id)), lower(title), anchor_local, repeat)
  where status = 'active';
create index reminders_owner_due on public.reminders (owner_id, due_at);
create index reminders_space_due on public.reminders (space_id, due_at);
create trigger reminders_set_updated_at before update on public.reminders
  for each row execute function private.set_updated_at();

create table public.reminder_events (
  id uuid primary key default gen_random_uuid(),
  reminder_id uuid not null references public.reminders (id) on delete cascade,
  occurrence integer not null,
  due_at timestamptz not null,
  completed_by uuid references public.profiles (id) on delete set null,
  completed_at timestamptz not null default now(),
  reopened_at timestamptz
);
create index reminder_events_reminder on public.reminder_events (reminder_id, completed_at);

-- A member sees a shared reminder only if it was made within the history they may
-- read, and, when it came from a page, only if they may read that page.
create function private.can_see_shared_reminder(p_space uuid, p_created timestamptz, p_page uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shared_space_members m
    where m.space_id = p_space and m.user_id = auth.uid() and m.status = 'active'
      and (m.history_from is null or p_created >= m.history_from)
  ) and (p_page is null or exists (
    select 1 from public.book_pages p
    where p.id = p_page and p.removed_at is null and private.can_read_spread(p.spread_id)
  ));
$$;

alter table public.reminders enable row level security;
alter table public.reminder_events enable row level security;
revoke all on public.reminders, public.reminder_events from anon, authenticated;
grant select on public.reminders, public.reminder_events to authenticated;
grant all on public.reminders, public.reminder_events to service_role;

create policy "reminders: readable" on public.reminders for select to authenticated
  using (owner_id = (select auth.uid())
         or (space_id is not null and private.can_see_shared_reminder(space_id, created_at, source_page_id)));
-- Follows the reminder's own rule.
create policy "reminder history: readable" on public.reminder_events for select to authenticated
  using (exists (select 1 from public.reminders r where r.id = reminder_id));

create function private.reminder_due(p_anchor timestamp, p_repeat text, p_n integer, p_zone text)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (p_anchor + case p_repeat
      when 'daily' then make_interval(days => p_n)
      when 'weekly' then make_interval(weeks => p_n)
      when 'monthly' then make_interval(months => p_n)
      when 'yearly' then make_interval(years => p_n)
      else interval '0'
    end) at time zone p_zone;
$$;

-- The first repeat at or after p_from that is not before occurrence p_start.
create function private.reminder_next(p_anchor timestamp, p_repeat text, p_start integer, p_zone text, p_from timestamptz)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  n integer := p_start;
begin
  while p_repeat <> 'none' and n < 100000 and private.reminder_due(p_anchor, p_repeat, n, p_zone) < p_from loop
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Creates a reminder, or changes one when p_id is given.
create function public.save_reminder(
  p_id uuid, p_space uuid, p_title text, p_notes text, p_local timestamp, p_timezone text, p_repeat text,
  p_source_entry uuid default null, p_source_page uuid default null)
returns table (status text, id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  old public.reminders;
  clean text := btrim(coalesce(p_title, ''));
  n integer;
  new_id uuid;
begin
  if me is null then return query select 'not_allowed'::text, null::uuid; return; end if;
  if char_length(clean) not between 1 and 200 or char_length(coalesce(p_notes, '')) > 2000
     or p_local is null or p_local < timestamp '1900-01-01' or p_local > timestamp '2200-01-01'
     or p_repeat is null or p_repeat not in ('none', 'daily', 'weekly', 'monthly', 'yearly')
     or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_timezone) then
    return query select 'invalid'::text, null::uuid; return;
  end if;

  if p_id is not null then
    select * into old from public.reminders r where r.id = p_id for update;
    -- coalesce: a shared reminder has no owner_id, and "unknown" must mean refused.
    if old.id is null or not coalesce(
         old.owner_id = me
         or (old.space_id is not null
             and private.can_see_shared_reminder(old.space_id, old.created_at, old.source_page_id)
             and private.space_is_open(old.space_id)
             and (old.created_by = me or private.is_owner(old.space_id))), false) then
      return query select 'not_found'::text, null::uuid; return;
    end if;
    begin
      if (p_local, p_timezone, p_repeat) is distinct from (old.anchor_local, old.timezone, old.repeat) then
        -- A new schedule starts again from the new date.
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

  if p_space is not null then
    if not private.is_member(p_space) or not private.space_is_open(p_space) or p_source_entry is not null then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
    if p_source_page is not null and not exists (
         select 1 from public.book_pages p
         where p.id = p_source_page and p.space_id = p_space and p.removed_at is null
           and private.can_read_spread(p.spread_id)) then
      return query select 'not_allowed'::text, null::uuid; return;
    end if;
  else
    if p_source_page is not null or (p_source_entry is not null and not exists (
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
                                  occurrence, due_at, source_entry_id, source_page_id)
      values (case when p_space is null then me end, p_space, me, clean, coalesce(p_notes, ''), p_local, p_timezone,
              p_repeat, n, private.reminder_due(p_local, p_repeat, n, p_timezone), p_source_entry, p_source_page)
      returning reminders.id into new_id;
  exception when unique_violation then
    return query select 'duplicate'::text, null::uuid; return;
  end;
  return query select 'ok'::text, new_id;
end;
$$;

-- Completes the occurrence the person is looking at. Pressing twice does nothing more.
create function public.complete_reminder(p_id uuid, p_due timestamptz)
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
       or (item.space_id is not null
           and private.can_see_shared_reminder(item.space_id, item.created_at, item.source_page_id)
           and private.space_is_open(item.space_id)), false) then
    return 'not_found';
  end if;
  if item.status <> 'active' or item.due_at is distinct from p_due then return 'stale'; end if;
  insert into public.reminder_events (reminder_id, occurrence, due_at, completed_by)
    values (item.id, item.occurrence, item.due_at, auth.uid());
  if item.repeat = 'none' then
    update public.reminders r set status = 'done' where r.id = item.id;
  else
    -- The next repeat that is still ahead; missed ones are not piled up.
    n := private.reminder_next(item.anchor_local, item.repeat, item.occurrence + 1, item.timezone,
                               greatest(now(), item.due_at));
    update public.reminders r set occurrence = n,
           due_at = private.reminder_due(item.anchor_local, item.repeat, n, item.timezone)
      where r.id = item.id;
  end if;
  return 'ok';
end;
$$;

-- Undoes the latest completion. The history keeps both facts.
create function public.reopen_reminder(p_id uuid)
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
       or (item.space_id is not null
           and private.can_see_shared_reminder(item.space_id, item.created_at, item.source_page_id)
           and private.space_is_open(item.space_id)), false) then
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

-- Your own; or, in a space, one you made or any if you created the space. Someone who
-- left may still delete what they made.
create function public.delete_reminder(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.reminders r
    where r.id = p_id and auth.uid() is not null
      and (r.owner_id = auth.uid()
           or (r.space_id is not null and (r.created_by = auth.uid() or private.is_owner(r.space_id))));
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- Removing a page also removes the dates taken from it.
create function private.drop_page_reminders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.reminders r where r.source_page_id = new.id;
  return new;
end;
$$;
create trigger book_pages_drop_reminders after update of removed_at on public.book_pages
  for each row when (old.removed_at is null and new.removed_at is not null)
  execute function private.drop_page_reminders();

revoke execute on function
  private.can_see_shared_reminder(uuid, timestamptz, uuid), private.reminder_due(timestamp, text, integer, text),
  private.reminder_next(timestamp, text, integer, text, timestamptz), private.drop_page_reminders()
  from public, anon, authenticated;
grant execute on function private.can_see_shared_reminder(uuid, timestamptz, uuid) to authenticated;
revoke execute on function
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid),
  public.complete_reminder(uuid, timestamptz), public.reopen_reminder(uuid), public.delete_reminder(uuid)
  from public, anon;
grant execute on function
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid),
  public.complete_reminder(uuid, timestamptz), public.reopen_reminder(uuid), public.delete_reminder(uuid)
  to authenticated;

commit;
