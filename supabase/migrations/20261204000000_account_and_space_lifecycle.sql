-- PROPOSED, forward-only. Account deletion and shared-space deletion, following
-- docs/DELETION_AND_LETTERS.md. Adds one table and one column, and seven functions.
-- Deletes no existing data when applied; the functions delete data only when a person
-- calls them for their own account or their own space.
--
-- Account deletion removes the login from inside the database, so the Supabase secret
-- key does not have to be deployed. Files in Storage are queued for removal by the
-- existing triggers; the worker that processes that queue is not part of this migration.
begin;

-- What was deleted, with no email, no name and no content. The subject is a hash of the id.
create table public.deletion_audit (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('account', 'space')),
  subject text not null,
  choice text check (choice in ('delete', 'keep')),
  details jsonb not null default '{}',
  completed_at timestamptz not null default now()
);
alter table public.deletion_audit enable row level security;
revoke all on public.deletion_audit from anon, authenticated;
grant all on public.deletion_audit to service_role;

-- Set when the owner has asked to delete the space. Members see it and are told.
alter table public.shared_spaces add column deletion_requested_at timestamptz;

-- What deleting the account would do, in numbers, for the confirmation screen.
create function public.account_deletion_preview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then return null; end if;
  return jsonb_build_object(
    'diary_entries', (select count(*) from public.diary_entries e where e.owner_id = me),
    'letters_written', (select count(*) from public.letters l where l.owner_id = me),
    'letters_received', (select count(*) from public.sent_letters s where s.recipient_id = me),
    'cards', (select count(*) from public.understanding_cards c where c.owner_id = me),
    'personal_events', (select count(*) from public.events e where e.owner_id = me),
    'personal_reminders', (select count(*) from public.reminders r where r.owner_id = me),
    'shared_pages', (select count(*) from public.book_pages p where p.author_id = me and p.removed_at is null),
    'shared_events_and_reminders',
      (select count(*) from public.events e where e.created_by = me and e.space_id is not null)
      + (select count(*) from public.reminders r where r.created_by = me and r.space_id is not null),
    'spaces_deleted', coalesce((
      select jsonb_agg(s.name order by s.name) from public.shared_spaces s
      where exists (select 1 from public.shared_space_members m where m.space_id = s.id and m.user_id = me and m.status = 'active')
        and not exists (select 1 from public.shared_space_members o where o.space_id = s.id and o.user_id <> me and o.status = 'active')), '[]'::jsonb),
    'spaces_closed', coalesce((
      select jsonb_agg(s.name order by s.name) from public.shared_spaces s
      where s.owner_id = me
        and exists (select 1 from public.shared_space_members o where o.space_id = s.id and o.user_id <> me and o.status = 'active')), '[]'::jsonb)
  );
end;
$$;

-- Deletes the caller's account. All or nothing: either everything below happens, or nothing.
--   p_choice 'delete': what you wrote in shared spaces is removed too.
--   p_choice 'keep':   what you wrote stays, with no name, and is no longer available to the AI.
-- Either way your private diary, letters you wrote, letters you received, cards, personal
-- events and reminders and your sign-in are deleted, and letters others received from you stay.
create function public.delete_my_account(p_choice text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  rec record;
  pages_removed integer := 0;
  spaces_deleted integer := 0;
  spaces_closed integer := 0;
begin
  if me is null then return 'not_allowed'; end if;
  if p_choice is null or p_choice not in ('delete', 'keep') then return 'invalid'; end if;
  -- A repeated request waits for the first, then finds nothing left to do.
  perform pg_advisory_xact_lock(hashtextextended('delete_account:' || me::text, 0));
  if not exists (select 1 from auth.users u where u.id = me) then return 'not_found'; end if;

  -- Spaces where nobody else is an active member have no one to keep them for.
  for rec in
    select s.id from public.shared_spaces s
    where exists (select 1 from public.shared_space_members m where m.space_id = s.id and m.user_id = me and m.status = 'active')
      and not exists (select 1 from public.shared_space_members o where o.space_id = s.id and o.user_id <> me and o.status = 'active')
  loop
    delete from public.shared_spaces s where s.id = rec.id;
    spaces_deleted := spaces_deleted + 1;
  end loop;

  if p_choice = 'delete' then
    for rec in select p.id from public.book_pages p where p.author_id = me and p.removed_at is null loop
      perform public.remove_page(rec.id);
      pages_removed := pages_removed + 1;
    end loop;
    delete from public.events e where e.created_by = me and e.space_id is not null;
    delete from public.reminders r where r.created_by = me and r.space_id is not null;
  end if;

  -- Spaces they own with other members become read-only; a member may later claim them.
  update public.shared_spaces s set deletion_requested_at = null where s.owner_id = me;
  select count(*)::integer into spaces_closed from public.shared_spaces s where s.owner_id = me;

  insert into public.deletion_audit (kind, subject, choice, details)
    values ('account', encode(sha256(convert_to(me::text, 'UTF8')), 'hex'), p_choice,
            jsonb_build_object('pages_removed', pages_removed, 'spaces_deleted', spaces_deleted, 'spaces_closed', spaces_closed));

  -- Everything else follows from this: the profile, diary, letters, cards, events,
  -- reminders, memberships, and the sign-in with all its sessions.
  delete from auth.users u where u.id = me;
  return 'ok';
end;
$$;

-- The owner asks to delete a space. It becomes read-only now, every member can see why, and
-- nothing is deleted until the owner confirms after a week. The owner can cancel meanwhile.
create function public.request_space_deletion(p_space uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.shared_spaces;
begin
  select * into s from public.shared_spaces x where x.id = p_space and x.owner_id = auth.uid() and auth.uid() is not null for update;
  if s.id is null then return null; end if;
  update public.shared_spaces x set status = 'closing', deletion_requested_at = coalesce(x.deletion_requested_at, now()) where x.id = s.id;
  return (select x.deletion_requested_at + interval '7 days' from public.shared_spaces x where x.id = s.id);
end;
$$;

create function public.cancel_space_deletion(p_space uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.shared_spaces s set status = 'active', deletion_requested_at = null
    where s.id = p_space and s.owner_id = auth.uid() and auth.uid() is not null and s.deletion_requested_at is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- Deletes the space for good: pages, history, files (queued), memories, events, reminders,
-- shared cards and invitations. Only the owner, only a week after asking, only with the
-- space's exact name. Letters are independent and are not touched.
create function public.finish_space_deletion(p_space uuid, p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.shared_spaces;
  members integer;
begin
  select * into s from public.shared_spaces x where x.id = p_space and x.owner_id = auth.uid() and auth.uid() is not null for update;
  if s.id is null then return 'not_found'; end if;
  if s.deletion_requested_at is null then return 'not_requested'; end if;
  if s.deletion_requested_at > now() - interval '7 days' then return 'too_early'; end if;
  if p_name is distinct from s.name then return 'wrong_name'; end if;
  select count(*)::integer into members from public.shared_space_members m where m.space_id = s.id and m.status = 'active';
  insert into public.deletion_audit (kind, subject, details)
    values ('space', encode(sha256(convert_to(s.id::text, 'UTF8')), 'hex'), jsonb_build_object('members', members));
  delete from public.shared_spaces x where x.id = s.id;
  return 'ok';
end;
$$;

-- A member takes over a space with no owner, which reopens it. The first to ask wins.
create function public.claim_closed_space(p_space uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.shared_spaces;
begin
  select * into s from public.shared_spaces x where x.id = p_space for update;
  if s.id is null or s.owner_id is not null or s.status <> 'closing' or not private.is_member(p_space) then
    return 'not_available';
  end if;
  update public.shared_spaces x set owner_id = auth.uid(), status = 'active', deletion_requested_at = null where x.id = s.id;
  return 'ok';
end;
$$;

revoke execute on function
  public.account_deletion_preview(), public.delete_my_account(text), public.request_space_deletion(uuid),
  public.cancel_space_deletion(uuid), public.finish_space_deletion(uuid, text), public.claim_closed_space(uuid)
  from public, anon;
grant execute on function
  public.account_deletion_preview(), public.delete_my_account(text), public.request_space_deletion(uuid),
  public.cancel_space_deletion(uuid), public.finish_space_deletion(uuid, text), public.claim_closed_space(uuid)
  to authenticated;

commit;
