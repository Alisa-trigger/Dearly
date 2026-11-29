-- Our Diary: shared books, two-page spreads, live writing, pause, history, media
-- and "Add to memories". Creates new objects only. All or nothing.
begin;

-- 1. Tables -------------------------------------------------------------------

create table public.books (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces (id) on delete cascade,
  title text not null default 'Our Diary' check (char_length(title) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, space_id)
);
create index books_space on public.books (space_id);

create table public.book_spreads (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null,
  space_id uuid not null,
  spread_date date not null,
  title text check (char_length(title) <= 120),
  position integer not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (book_id, space_id) references public.books (id, space_id) on delete cascade,
  unique (book_id, position),
  unique (id, space_id)
);

create table public.book_pages (
  id uuid primary key default gen_random_uuid(),
  spread_id uuid not null,
  space_id uuid not null,
  author_id uuid references public.profiles (id) on delete set null,
  body_text text not null default '' check (char_length(body_text) <= 20000),
  yjs_state bytea check (octet_length(yjs_state) <= 524288),
  through_seq integer not null default 0,
  version integer not null default 0,
  paused boolean not null default false,
  edited_at timestamptz,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (spread_id, space_id) references public.book_spreads (id, space_id) on delete cascade,
  unique (spread_id, author_id)
);
create index book_pages_space on public.book_pages (space_id);

-- Each stored change, delivered live to the other person.
create table public.page_updates (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.book_pages (id) on delete cascade,
  spread_id uuid not null,
  space_id uuid not null,
  seq integer not null,
  update_data bytea not null check (octet_length(update_data) <= 65536),
  created_at timestamptz not null default now(),
  unique (page_id, seq)
);
create index page_updates_spread on public.page_updates (spread_id);

-- Text written while paused. Only its author can ever read it.
create table public.page_drafts (
  page_id uuid primary key references public.book_pages (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body_text text not null check (char_length(body_text) <= 20000),
  yjs_state bytea check (octet_length(yjs_state) <= 524288),
  updated_at timestamptz not null default now()
);

create table public.page_revisions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.book_pages (id) on delete cascade,
  spread_id uuid not null,
  space_id uuid not null,
  author_id uuid references public.profiles (id) on delete set null,
  body_text text not null,
  written_at timestamptz not null
);
create index page_revisions_page on public.page_revisions (page_id, written_at);

create table public.page_presence (
  spread_id uuid not null references public.book_spreads (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  space_id uuid not null,
  typing boolean not null default false,
  last_seen timestamptz not null default now(),
  primary key (spread_id, user_id)
);

create table public.page_media (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.book_pages (id) on delete cascade,
  spread_id uuid not null,
  space_id uuid not null,
  uploaded_by uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('image', 'video', 'audio', 'note')),
  storage_path text unique,
  caption text check (char_length(caption) <= 500),
  mime_type text,
  size_bytes bigint check (size_bytes between 0 and 52428800),
  created_at timestamptz not null default now(),
  check ((kind = 'note') = (storage_path is null))
);
create index page_media_page on public.page_media (page_id);

-- The author's permission for the Shared Memory Companion to read one page.
create table public.memory_consents (
  page_id uuid primary key references public.book_pages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  consented_version integer not null,
  status text not null default 'active' check (status in ('active', 'needs_update')),
  granted_at timestamptz not null default now()
);

-- 2. Helpers -------------------------------------------------------------------

-- Active membership AND the history rule: everything, or only spreads created since joining.
create function private.can_read_spread(p_spread uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.book_spreads s
    join public.shared_space_members m on m.space_id = s.space_id
    where s.id = p_spread and m.user_id = auth.uid() and m.status = 'active'
      and (m.history_from is null or s.created_at >= m.history_from)
  );
$$;

create function private.space_is_open(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.shared_spaces s where s.id = p_space and s.status = 'active');
$$;

-- The caller's own page, only while they may read it and the space accepts writing.
create function private.writable_page(p_page uuid)
returns public.book_pages
language sql
security definer
set search_path = ''
as $$
  select p.* from public.book_pages p
  where p.id = p_page and p.author_id = auth.uid() and p.removed_at is null
    and private.can_read_spread(p.spread_id) and private.space_is_open(p.space_id)
  for update;
$$;

-- Keeps the earlier text when a new writing session starts.
create function private.keep_revision(p public.book_pages)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.page_revisions (page_id, spread_id, space_id, author_id, body_text, written_at)
  select p.id, p.spread_id, p.space_id, p.author_id, p.body_text, p.updated_at
  where p.body_text <> '' and p.updated_at < now() - interval '5 minutes';
$$;

create function private.create_default_book()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.books (space_id) values (new.id);
  return new;
end;
$$;

create trigger shared_spaces_create_book after insert on public.shared_spaces
  for each row execute function private.create_default_book();
insert into public.books (space_id) select id from public.shared_spaces;

-- Any change to a remembered page withdraws it until the author updates permission.
create function private.suspend_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.memory_consents c set status = 'needs_update' where c.page_id = new.id and c.status = 'active';
  return new;
end;
$$;

create trigger book_pages_suspend_consent after update of body_text on public.book_pages
  for each row when (old.body_text is distinct from new.body_text)
  execute function private.suspend_consent();

-- 3. Row Level Security -----------------------------------------------------------

alter table public.books enable row level security;
alter table public.book_spreads enable row level security;
alter table public.book_pages enable row level security;
alter table public.page_updates enable row level security;
alter table public.page_drafts enable row level security;
alter table public.page_revisions enable row level security;
alter table public.page_presence enable row level security;
alter table public.page_media enable row level security;
alter table public.memory_consents enable row level security;

revoke all on public.books, public.book_spreads, public.book_pages, public.page_updates, public.page_drafts,
  public.page_revisions, public.page_presence, public.page_media, public.memory_consents
  from anon, authenticated;
-- Read only for signed-in users. Every write goes through a checked function.
grant select on public.books, public.book_spreads, public.book_pages, public.page_updates, public.page_drafts,
  public.page_revisions, public.page_presence, public.page_media, public.memory_consents
  to authenticated;
grant all on public.books, public.book_spreads, public.book_pages, public.page_updates, public.page_drafts,
  public.page_revisions, public.page_presence, public.page_media, public.memory_consents
  to service_role;

create policy "books: members read" on public.books
  for select to authenticated using (private.is_member(space_id));
create policy "spreads: readable" on public.book_spreads
  for select to authenticated using (private.can_read_spread(id));
create policy "pages: readable" on public.book_pages
  for select to authenticated using (private.can_read_spread(spread_id));
create policy "updates: readable" on public.page_updates
  for select to authenticated using (private.can_read_spread(spread_id));
create policy "revisions: readable" on public.page_revisions
  for select to authenticated using (private.can_read_spread(spread_id));
create policy "presence: readable" on public.page_presence
  for select to authenticated using (private.can_read_spread(spread_id));
create policy "media: readable" on public.page_media
  for select to authenticated using (private.can_read_spread(spread_id));
create policy "drafts: author only" on public.page_drafts
  for select to authenticated using ((select auth.uid()) = author_id);
create policy "consents: own" on public.memory_consents
  for select to authenticated using ((select auth.uid()) = user_id);

-- 4. Writing functions --------------------------------------------------------------

create function public.create_spread(p_space uuid, p_date date, p_title text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  book uuid;
  new_id uuid;
begin
  if not private.is_member(p_space) or not private.space_is_open(p_space) then
    raise exception 'not allowed';
  end if;
  if not private.within_rate('create_spread', 30, interval '1 hour') then
    raise exception 'rate limited';
  end if;
  -- Locking the book keeps two simultaneous new spreads from taking the same number.
  select b.id into book from public.books b where b.space_id = p_space order by b.created_at limit 1 for update;
  insert into public.book_spreads (book_id, space_id, spread_date, title, position, created_by)
  values (book, p_space, p_date, nullif(btrim(p_title), ''),
          coalesce((select max(s.position) from public.book_spreads s where s.book_id = book), 0) + 1, auth.uid())
  returning id into new_id;
  return new_id;
end;
$$;

-- The caller's page on a spread, created the first time it is needed.
create function public.open_page(p_spread uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  space uuid;
  page uuid;
begin
  if not private.can_read_spread(p_spread) then return null; end if;
  select s.space_id into space from public.book_spreads s where s.id = p_spread;
  select p.id into page from public.book_pages p where p.spread_id = p_spread and p.author_id = auth.uid();
  if page is not null or not private.space_is_open(space) then return page; end if;
  insert into public.book_pages (spread_id, space_id, author_id) values (p_spread, space, auth.uid())
    on conflict (spread_id, author_id) do nothing;
  select p.id into page from public.book_pages p where p.spread_id = p_spread and p.author_id = auth.uid();
  return page;
end;
$$;

-- Stores one change. 'stale' means another of the author's devices saved first:
-- fetch the newer updates, merge, and send again. Nothing is overwritten.
create function public.save_page(p_page uuid, p_update text, p_body text, p_base_version integer)
returns table (status text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
begin
  page := private.writable_page(p_page);
  if page.id is null then return query select 'not_allowed'::text, null::integer; return; end if;
  if page.paused then return query select 'paused'::text, page.version; return; end if;
  if p_base_version is distinct from page.version then return query select 'stale'::text, page.version; return; end if;
  if p_update is null or p_body is null then return query select 'invalid'::text, page.version; return; end if;
  if not private.within_rate('save_page', 240, interval '1 minute') then
    return query select 'rate_limited'::text, page.version; return;
  end if;

  perform private.keep_revision(page);
  insert into public.page_updates (page_id, spread_id, space_id, seq, update_data)
    values (page.id, page.spread_id, page.space_id, page.version + 1, decode(p_update, 'base64'));
  update public.book_pages b set
    body_text = p_body,
    version = b.version + 1,
    updated_at = now(),
    edited_at = case when exists (
      select 1 from public.book_spreads mine join public.book_spreads newer
        on newer.book_id = mine.book_id and newer.position > mine.position
      where mine.id = b.spread_id) then now() else b.edited_at end
    where b.id = page.id;
  return query select 'ok'::text, page.version + 1;
end;
$$;

-- Folds stored changes into one state so the list of changes does not grow without end.
create function public.compact_page(p_page uuid, p_state text, p_through integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
begin
  page := private.writable_page(p_page);
  if page.id is null then return 'not_allowed'; end if;
  if p_state is null or p_through is null or p_through > page.version or p_through <= page.through_seq then
    return 'ignored';
  end if;
  update public.book_pages b set yjs_state = decode(p_state, 'base64'), through_seq = p_through where b.id = page.id;
  delete from public.page_updates u where u.page_id = page.id and u.seq <= p_through;
  return 'ok';
end;
$$;

create function public.pause_page(p_page uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
begin
  page := private.writable_page(p_page);
  if page.id is null then return 'not_allowed'; end if;
  update public.book_pages b set paused = true where b.id = page.id;
  return 'ok';
end;
$$;

create function public.save_draft(p_page uuid, p_state text, p_body text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
begin
  page := private.writable_page(p_page);
  if page.id is null then return 'not_allowed'; end if;
  if not page.paused then return 'not_paused'; end if;
  if p_body is null then return 'invalid'; end if;
  insert into public.page_drafts (page_id, author_id, body_text, yjs_state)
    values (page.id, auth.uid(), p_body, decode(p_state, 'base64'))
    on conflict (page_id) do update
      set body_text = excluded.body_text, yjs_state = excluded.yjs_state, updated_at = now();
  return 'ok';
end;
$$;

-- Unpauses and publishes in one step, so a draft cannot be lost between the two.
create function public.resume_page(p_page uuid, p_update text, p_body text, p_base_version integer)
returns table (status text, version integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
  outcome text := 'ok';
  latest integer;
begin
  page := private.writable_page(p_page);
  if page.id is null then return query select 'not_allowed'::text, null::integer; return; end if;
  if p_base_version is distinct from page.version then return query select 'stale'::text, page.version; return; end if;
  latest := page.version;
  update public.book_pages b set paused = false where b.id = page.id;
  if p_update is not null and p_body is not null then
    select r.status, r.version into outcome, latest from public.save_page(p_page, p_update, p_body, p_base_version) r;
  end if;
  if outcome = 'ok' then
    delete from public.page_drafts d where d.page_id = page.id;
  else
    -- Publishing failed: stay paused and keep the draft.
    update public.book_pages b set paused = true where b.id = page.id;
  end if;
  return query select outcome, latest;
end;
$$;

-- Erases a page's content. The author may do this even after leaving the space.
create function public.remove_page(p_page uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.book_pages b set body_text = '', yjs_state = null, paused = false, removed_at = now(),
         version = b.version + 1, through_seq = b.version + 1, updated_at = now()
    where b.id = p_page and b.author_id = auth.uid() and b.removed_at is null;
  if not found then return 'not_found'; end if;
  delete from public.page_updates u where u.page_id = p_page;
  delete from public.page_drafts d where d.page_id = p_page;
  delete from public.page_revisions r where r.page_id = p_page;
  delete from public.page_media m where m.page_id = p_page;
  delete from public.memory_consents c where c.page_id = p_page;
  return 'ok';
end;
$$;

create function public.set_presence(p_spread uuid, p_typing boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  space uuid;
begin
  if not private.can_read_spread(p_spread) then return 'not_allowed'; end if;
  select s.space_id into space from public.book_spreads s where s.id = p_spread;
  insert into public.page_presence (spread_id, user_id, space_id, typing)
    values (p_spread, auth.uid(), space, coalesce(p_typing, false))
    on conflict (spread_id, user_id) do update set typing = excluded.typing, last_seen = now();
  return 'ok';
end;
$$;

create function public.add_page_note_or_media(
  p_page uuid, p_kind text, p_path text, p_caption text, p_mime text, p_size bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
  new_id uuid;
begin
  page := private.writable_page(p_page);
  if page.id is null or page.paused then raise exception 'not allowed'; end if;
  if (select count(*) from public.page_media m where m.page_id = page.id) >= 20 then
    raise exception 'too many attachments';
  end if;
  -- A file must sit in this page's own folder.
  if p_path is not null and p_path !~ ('^' || page.space_id || '/' || page.id || '/[A-Za-z0-9._-]{1,120}$') then
    raise exception 'invalid path';
  end if;
  insert into public.page_media (page_id, spread_id, space_id, uploaded_by, kind, storage_path, caption, mime_type, size_bytes)
    values (page.id, page.spread_id, page.space_id, auth.uid(), p_kind, p_path, p_caption, p_mime, p_size)
    returning id into new_id;
  return new_id;
end;
$$;

-- 5. Memory consent and the only way the Shared Companion reads pages ---------------

create function public.add_to_memories(p_page uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  page public.book_pages;
begin
  page := private.writable_page(p_page);
  if page.id is null then return 'not_allowed'; end if;
  if page.body_text = '' then return 'empty'; end if;
  insert into public.memory_consents (page_id, user_id, consented_version)
    values (page.id, auth.uid(), page.version)
    on conflict (page_id) do update
      set consented_version = excluded.consented_version, status = 'active', granted_at = now();
  return 'ok';
end;
$$;

-- Works at any time, also after leaving. Takes effect on the next question.
create function public.remove_from_memories(p_page uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.memory_consents c where c.page_id = p_page and c.user_id = auth.uid();
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

create function public.list_shared_memories(p_space uuid, p_from date default null, p_to date default null)
returns table (page_id uuid, spread_id uuid, spread_date date, title text, author_username text, body_text text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, s.id, s.spread_date, s.title, a.username, p.body_text
  from public.book_pages p
  join public.book_spreads s on s.id = p.spread_id
  join public.memory_consents c on c.page_id = p.id
  join public.profiles a on a.id = p.author_id
  where p.space_id = p_space
    and private.can_read_spread(s.id)
    and c.status = 'active' and c.consented_version = p.version and c.user_id = p.author_id
    and p.removed_at is null and p.body_text <> ''
    and (p_from is null or s.spread_date >= p_from)
    and (p_to is null or s.spread_date <= p_to)
  order by s.spread_date desc, s.position desc
  limit 500;
$$;

-- Execution rights: private helpers stay closed except the one policies need.
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_member(uuid), private.is_owner(uuid), private.can_read_spread(uuid) to authenticated;

revoke execute on function
  public.create_spread(uuid, date, text), public.open_page(uuid), public.save_page(uuid, text, text, integer),
  public.compact_page(uuid, text, integer), public.pause_page(uuid), public.save_draft(uuid, text, text),
  public.resume_page(uuid, text, text, integer), public.remove_page(uuid), public.set_presence(uuid, boolean),
  public.add_page_note_or_media(uuid, text, text, text, text, bigint), public.add_to_memories(uuid),
  public.remove_from_memories(uuid), public.list_shared_memories(uuid, date, date)
  from public, anon;
grant execute on function
  public.create_spread(uuid, date, text), public.open_page(uuid), public.save_page(uuid, text, text, integer),
  public.compact_page(uuid, text, integer), public.pause_page(uuid), public.save_draft(uuid, text, text),
  public.resume_page(uuid, text, text, integer), public.remove_page(uuid), public.set_presence(uuid, boolean),
  public.add_page_note_or_media(uuid, text, text, text, text, bigint), public.add_to_memories(uuid),
  public.remove_from_memories(uuid), public.list_shared_memories(uuid, date, date)
  to authenticated;

-- 6. Live delivery (Row Level Security is checked for each subscriber) -------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.page_updates, public.book_pages, public.page_presence;
  end if;
end;
$$;

-- 7. Private file storage for page photos, video and audio --------------------------
create function private.media_access(p_name text, p_write boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  parts text[] := string_to_array(p_name, '/');
  page public.book_pages;
begin
  if array_length(parts, 1) <> 3 or parts[2] !~ '^[0-9a-f-]{36}$' then return false; end if;
  select * into page from public.book_pages p where p.id = parts[2]::uuid;
  if page.id is null or page.space_id::text <> parts[1] or page.removed_at is not null then return false; end if;
  if p_write then
    return page.author_id = auth.uid() and private.can_read_spread(page.spread_id)
      and private.space_is_open(page.space_id);
  end if;
  return private.can_read_spread(page.spread_id);
end;
$$;
revoke execute on function private.media_access(text, boolean) from public, anon;
grant execute on function private.media_access(text, boolean) to authenticated;

do $$
begin
  if to_regclass('storage.objects') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('book-media', 'book-media', false, 52428800,
      array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','audio/webm','audio/mp4','audio/mpeg','audio/ogg'])
    on conflict (id) do nothing;
    create policy "book media: read" on storage.objects for select to authenticated
      using (bucket_id = 'book-media' and private.media_access(name, false));
    create policy "book media: author uploads" on storage.objects for insert to authenticated
      with check (bucket_id = 'book-media' and private.media_access(name, true));
    create policy "book media: author deletes" on storage.objects for delete to authenticated
      using (bucket_id = 'book-media' and private.media_access(name, true));
  end if;
end;
$$;

commit;
