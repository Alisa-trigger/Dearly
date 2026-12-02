-- PROPOSED, forward-only. Letters: a private original for the sender, and an independent
-- copy for the recipient made when the letter is sent (docs/DELETION_AND_LETTERS.md, section 3).
-- Adds two tables, their rules and functions. Changes no existing table; deletes no data.
begin;

-- The sender's own record: drafts, unsent letters, and letters already sent.
create table public.letters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid references public.profiles (id) on delete set null,
  -- Who it is for, as chosen. For the sender's own view only; the copy never carries it.
  recipient_username text,
  subject text not null default '' check (char_length(subject) <= 200),
  body_text text not null default '' check (char_length(body_text) <= 20000),
  status text not null default 'draft' check (status in ('draft', 'sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'sent') = (sent_at is not null))
);
create index letters_owner on public.letters (owner_id, status, updated_at desc);
create trigger letters_set_updated_at before update on public.letters
  for each row execute function private.set_updated_at();

-- What the recipient holds. Nothing links it to the original: not a key, not an id.
-- The sender goes to null if their account is deleted; the letter stays.
create table public.sent_letters (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  subject text not null check (char_length(subject) <= 200),
  body_text text not null check (char_length(body_text) between 1 and 20000),
  sent_at timestamptz not null default now(),
  opened_at timestamptz
);
create index sent_letters_recipient on public.sent_letters (recipient_id, sent_at desc);

alter table public.letters enable row level security;
alter table public.sent_letters enable row level security;
revoke all on public.letters, public.sent_letters from anon, authenticated;
-- The sender reads their own originals. Recipients read only through the functions below,
-- so the sender's id is never exposed.
grant select on public.letters to authenticated;
grant all on public.letters, public.sent_letters to service_role;
create policy "letters: owner reads" on public.letters for select to authenticated
  using (owner_id = (select auth.uid()));

-- Someone the caller may write to: themselves, or a current member of a space they are in.
create function private.can_write_to(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user is not null and auth.uid() is not null and (
    p_user = auth.uid()
    or exists (
      select 1 from public.shared_space_members a
      join public.shared_space_members b on b.space_id = a.space_id
      where a.user_id = auth.uid() and a.status = 'active' and b.user_id = p_user and b.status = 'active'
    )
  );
$$;

-- Exact username only. Someone the caller cannot write to looks the same as no one.
create function public.find_letter_recipient(p_username text)
returns table (status text, username text, display_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := private.normalise_username(p_username);
  found_id uuid;
begin
  if auth.uid() is null then
    return query select 'not_allowed'::text, null::text, null::text;
    return;
  end if;
  if not private.within_rate('letter_lookup_minute', 20, interval '1 minute')
     or not private.within_rate('letter_lookup_day', 200, interval '1 day') then
    return query select 'rate_limited'::text, null::text, null::text;
    return;
  end if;
  select p.id into found_id from public.profiles p where p.username = wanted;
  if found_id is null or not private.can_write_to(found_id) then
    return query select 'not_found'::text, null::text, null::text;
    return;
  end if;
  return query select 'ok'::text, p.username, p.display_name from public.profiles p where p.id = found_id;
end;
$$;

-- Creates a draft, or changes one. A sent letter can no longer be changed.
create function public.save_letter(p_id uuid, p_to text, p_subject text, p_body text)
returns table (status text, id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  target uuid;
  target_name text;
  old public.letters;
  new_id uuid;
begin
  if me is null then return query select 'not_allowed'::text, null::uuid; return; end if;
  if char_length(coalesce(p_subject, '')) > 200 or char_length(coalesce(p_body, '')) > 20000 then
    return query select 'invalid'::text, null::uuid; return;
  end if;
  if btrim(coalesce(p_to, '')) <> '' then
    select p.id, p.username into target, target_name from public.profiles p where p.username = private.normalise_username(p_to);
    if target is null or not private.can_write_to(target) then
      return query select 'not_eligible'::text, null::uuid; return;
    end if;
  end if;

  if p_id is not null then
    select * into old from public.letters l where l.id = p_id and l.owner_id = me for update;
    if old.id is null then return query select 'not_found'::text, null::uuid; return; end if;
    if old.status <> 'draft' then return query select 'locked'::text, old.id; return; end if;
    update public.letters l set recipient_id = target, recipient_username = target_name,
           subject = coalesce(p_subject, ''), body_text = coalesce(p_body, '')
      where l.id = old.id;
    return query select 'ok'::text, old.id; return;
  end if;

  if (select count(*) from public.letters l where l.owner_id = me) >= 500 then
    return query select 'limit'::text, null::uuid; return;
  end if;
  insert into public.letters (owner_id, recipient_id, recipient_username, subject, body_text)
    values (me, target, target_name, coalesce(p_subject, ''), coalesce(p_body, ''))
    returning letters.id into new_id;
  return query select 'ok'::text, new_id;
end;
$$;

-- Sends a draft: one copy for the recipient, and the original is locked. All or nothing,
-- and pressing it twice sends once.
create function public.send_letter(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  item public.letters;
  to_name text;
begin
  if me is null then return 'not_found'; end if;
  select * into item from public.letters l where l.id = p_id and l.owner_id = me for update;
  if item.id is null then return 'not_found'; end if;
  if item.status = 'sent' then return 'already_sent'; end if;
  if item.recipient_id is null then return 'no_recipient'; end if;
  if btrim(item.body_text) = '' then return 'empty'; end if;
  if not private.can_write_to(item.recipient_id) then return 'not_eligible'; end if;
  if not private.within_rate('send_letter', 20, interval '1 hour') then return 'rate_limited'; end if;

  select p.username into to_name from public.profiles p where p.id = item.recipient_id;
  insert into public.sent_letters (recipient_id, sender_id, subject, body_text)
    values (item.recipient_id, me, item.subject, item.body_text);
  update public.letters l set status = 'sent', sent_at = now(), recipient_username = to_name where l.id = item.id;
  return 'ok';
end;
$$;

-- Deletes the caller's own original. The recipient's copy is not touched.
create function public.delete_letter(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.letters l where l.id = p_id and l.owner_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- What the recipient may see in their list. No body, and no ids of the sender.
create function public.list_received_letters()
returns table (id uuid, sender_username text, subject text, sent_at timestamptz, opened_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, (select p.username from public.profiles p where p.id = s.sender_id), s.subject, s.sent_at, s.opened_at
  from public.sent_letters s
  where s.recipient_id = auth.uid()
  order by s.sent_at desc
  limit 200;
$$;

-- Opening marks it read and returns it. Only the recipient can.
create function public.open_received_letter(p_id uuid)
returns table (id uuid, sender_username text, subject text, body_text text, sent_at timestamptz, opened_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sent_letters s set opened_at = coalesce(s.opened_at, now())
    where s.id = p_id and s.recipient_id = auth.uid() and auth.uid() is not null;
  return query
    select s.id, (select p.username from public.profiles p where p.id = s.sender_id), s.subject, s.body_text, s.sent_at, s.opened_at
    from public.sent_letters s where s.id = p_id and s.recipient_id = auth.uid();
end;
$$;

-- Deletes the recipient's own copy. The sender's original is not touched.
create function public.delete_received_letter(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.sent_letters s where s.id = p_id and s.recipient_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

revoke execute on function private.can_write_to(uuid) from public, anon, authenticated;
revoke execute on function
  public.find_letter_recipient(text), public.save_letter(uuid, text, text, text), public.send_letter(uuid),
  public.delete_letter(uuid), public.list_received_letters(), public.open_received_letter(uuid),
  public.delete_received_letter(uuid)
  from public, anon;
grant execute on function
  public.find_letter_recipient(text), public.save_letter(uuid, text, text, text), public.send_letter(uuid),
  public.delete_letter(uuid), public.list_received_letters(), public.open_received_letter(uuid),
  public.delete_received_letter(uuid)
  to authenticated;

commit;
