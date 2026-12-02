-- PROPOSED, forward-only. Understanding Cards: things a person chooses to tell others about
-- themselves. Private until the owner shares a card with one person or one space, and the
-- owner can stop sharing at any time. Adds two tables and their functions. Changes no
-- existing table and deletes no data.
begin;

create table public.understanding_cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in (
    'communication', 'appreciation', 'upset', 'dislikes', 'favourites', 'disagreements', 'working_on', 'understand', 'other')),
  prompt text not null check (char_length(prompt) between 1 and 200),
  answer text not null check (char_length(answer) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index understanding_cards_owner on public.understanding_cards (owner_id, updated_at desc);
create trigger understanding_cards_set_updated_at before update on public.understanding_cards
  for each row execute function private.set_updated_at();

-- One row per explicit act of sharing, with one person or with one space.
create table public.understanding_shares (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.understanding_cards (id) on delete cascade,
  recipient_id uuid references public.profiles (id) on delete cascade,
  space_id uuid references public.shared_spaces (id) on delete cascade,
  shared_at timestamptz not null default now(),
  check ((recipient_id is null) <> (space_id is null))
);
create unique index understanding_shares_person on public.understanding_shares (card_id, recipient_id) where recipient_id is not null;
create unique index understanding_shares_space on public.understanding_shares (card_id, space_id) where space_id is not null;
create index understanding_shares_recipient on public.understanding_shares (recipient_id) where recipient_id is not null;
create index understanding_shares_space_idx on public.understanding_shares (space_id) where space_id is not null;

alter table public.understanding_cards enable row level security;
alter table public.understanding_shares enable row level security;
revoke all on public.understanding_cards, public.understanding_shares from anon, authenticated;
-- Owners read their own cards and who they are shared with. Everyone else reads only
-- through the functions below, which never return an id of the owner.
grant select on public.understanding_cards, public.understanding_shares to authenticated;
grant all on public.understanding_cards, public.understanding_shares to service_role;
create policy "cards: owner reads" on public.understanding_cards for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "shares: owner reads" on public.understanding_shares for select to authenticated
  using (exists (select 1 from public.understanding_cards c where c.id = card_id and c.owner_id = (select auth.uid())));

create function public.save_card(p_id uuid, p_kind text, p_prompt text, p_answer text)
returns table (status text, id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  clean_prompt text := btrim(coalesce(p_prompt, ''));
  clean_answer text := btrim(coalesce(p_answer, ''));
  old public.understanding_cards;
  new_id uuid;
begin
  if me is null then return query select 'not_allowed'::text, null::uuid; return; end if;
  if char_length(clean_prompt) not between 1 and 200 or char_length(clean_answer) not between 1 and 2000
     or p_kind is null or p_kind not in ('communication', 'appreciation', 'upset', 'dislikes', 'favourites', 'disagreements', 'working_on', 'understand', 'other') then
    return query select 'invalid'::text, null::uuid; return;
  end if;
  if p_id is not null then
    select * into old from public.understanding_cards c where c.id = p_id and c.owner_id = me for update;
    if old.id is null then return query select 'not_found'::text, null::uuid; return; end if;
    update public.understanding_cards c set kind = p_kind, prompt = clean_prompt, answer = clean_answer where c.id = old.id;
    return query select 'ok'::text, old.id; return;
  end if;
  if (select count(*) from public.understanding_cards c where c.owner_id = me) >= 100 then
    return query select 'limit'::text, null::uuid; return;
  end if;
  insert into public.understanding_cards (owner_id, kind, prompt, answer) values (me, p_kind, clean_prompt, clean_answer)
    returning understanding_cards.id into new_id;
  return query select 'ok'::text, new_id;
end;
$$;

-- Deleting a card ends every share of it.
create function public.delete_card(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.understanding_cards c where c.id = p_id and c.owner_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- Shares one of your own cards with one person you may write to, or one space you belong to.
-- Nothing is shared unless this is called. Sharing twice changes nothing.
create function public.share_card(p_id uuid, p_username text default null, p_space uuid default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  target uuid;
begin
  if me is null or (p_username is null) = (p_space is null) then return 'invalid'; end if;
  perform 1 from public.understanding_cards c where c.id = p_id and c.owner_id = me for update;
  if not found then return 'not_found'; end if;
  if (select count(*) from public.understanding_shares s where s.card_id = p_id) >= 50 then return 'limit'; end if;
  if p_username is not null then
    select p.id into target from public.profiles p where p.username = private.normalise_username(p_username);
    if target is null or target = me or not private.can_write_to(target) then return 'not_eligible'; end if;
    insert into public.understanding_shares (card_id, recipient_id) values (p_id, target) on conflict do nothing;
  else
    if not private.is_member(p_space) then return 'not_eligible'; end if;
    insert into public.understanding_shares (card_id, space_id) values (p_id, p_space) on conflict do nothing;
  end if;
  return 'ok';
end;
$$;

-- Stops sharing. Takes effect at once: the next read returns nothing.
create function public.revoke_share(p_share uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.understanding_shares s
    where s.id = p_share and auth.uid() is not null
      and exists (select 1 from public.understanding_cards c where c.id = s.card_id and c.owner_id = auth.uid());
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

-- Who one of your cards is shared with.
create function public.list_card_shares(p_card uuid)
returns table (share_id uuid, with_person text, with_space text, space_id uuid, shared_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id,
         (select p.username from public.profiles p where p.id = s.recipient_id),
         (select sp.name from public.shared_spaces sp where sp.id = s.space_id),
         s.space_id, s.shared_at
  from public.understanding_shares s
  join public.understanding_cards c on c.id = s.card_id
  where s.card_id = p_card and c.owner_id = auth.uid()
  order by s.shared_at;
$$;

-- Cards other people shared with the caller, or with a space the caller belongs to.
-- A space share counts only while its owner is still a member, and follows the caller's
-- history access. The owner's id is never returned.
create function public.list_cards_shared_with_me()
returns table (card_id uuid, owner_username text, kind text, prompt text, answer text, via_space text, shared_at timestamptz, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, p.username, c.kind, c.prompt, c.answer, null::text, s.shared_at, c.updated_at
  from public.understanding_shares s
  join public.understanding_cards c on c.id = s.card_id
  join public.profiles p on p.id = c.owner_id
  where s.recipient_id = auth.uid() and c.owner_id <> auth.uid()
    and private.can_write_to(c.owner_id)
  union all
  select c.id, p.username, c.kind, c.prompt, c.answer, sp.name, s.shared_at, c.updated_at
  from public.understanding_shares s
  join public.understanding_cards c on c.id = s.card_id
  join public.profiles p on p.id = c.owner_id
  join public.shared_spaces sp on sp.id = s.space_id
  join public.shared_space_members me on me.space_id = s.space_id and me.user_id = auth.uid() and me.status = 'active'
  join public.shared_space_members own on own.space_id = s.space_id and own.user_id = c.owner_id and own.status = 'active'
  where c.owner_id <> auth.uid() and (me.history_from is null or s.shared_at >= me.history_from)
  order by 7 desc;
$$;

-- The cards shared with one space, for that space's members and its Shared Memory Agent.
-- Includes the caller's own cards that they shared there.
create function public.list_space_cards(p_space uuid)
returns table (card_id uuid, owner_username text, kind text, prompt text, answer text, shared_at timestamptz, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, p.username, c.kind, c.prompt, c.answer, s.shared_at, c.updated_at
  from public.understanding_shares s
  join public.understanding_cards c on c.id = s.card_id
  join public.profiles p on p.id = c.owner_id
  join public.shared_space_members me on me.space_id = s.space_id and me.user_id = auth.uid() and me.status = 'active'
  join public.shared_space_members own on own.space_id = s.space_id and own.user_id = c.owner_id and own.status = 'active'
  where s.space_id = p_space and (me.history_from is null or s.shared_at >= me.history_from or c.owner_id = auth.uid())
  order by s.shared_at desc
  limit 200;
$$;

revoke execute on function
  public.save_card(uuid, text, text, text), public.delete_card(uuid), public.share_card(uuid, text, uuid),
  public.revoke_share(uuid), public.list_card_shares(uuid), public.list_cards_shared_with_me(), public.list_space_cards(uuid)
  from public, anon;
grant execute on function
  public.save_card(uuid, text, text, text), public.delete_card(uuid), public.share_card(uuid, text, uuid),
  public.revoke_share(uuid), public.list_card_shares(uuid), public.list_cards_shared_with_me(), public.list_space_cards(uuid)
  to authenticated;

commit;
