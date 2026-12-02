-- PROPOSED, forward-only. Milestones: a milestone is an event of its own category, so it
-- keeps everything events already have (personal or shared, repeat, sources, deletion with
-- the account, visibility for members). Adds one allowed value; deletes and changes no data.
begin;

alter table public.events drop constraint events_category_check;
alter table public.events add constraint events_category_check
  check (category in ('birthday', 'anniversary', 'exam', 'deadline', 'appointment', 'plan', 'milestone', 'other'));

-- Same function as before, with 'milestone' accepted.
create or replace function public.save_event(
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
     or p_category is null or p_category not in ('birthday', 'anniversary', 'exam', 'deadline', 'appointment', 'plan', 'milestone', 'other')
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

commit;
