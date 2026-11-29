-- PROPOSED, forward-only. Follows 20261130010000_book_fixes.sql, which stays as applied.
-- Replaces functions, removes two storage policies and one helper, adds one trigger.
-- Deletes no data and changes no table.
--
-- Until server-side uploads are built, nobody can add or delete a file from a browser.
-- Upload reservations, expiry, cancellation, attachment deletion and retry tracking
-- come in a later migration, together with that server code.
-- Account deletion is unchanged here; the choice to delete one's contributions is
-- still to be built.
begin;

-- 1. Resuming publishes exactly the saved draft, or nothing. ---------------------
create or replace function public.resume_page(p_page uuid, p_update text, p_body text, p_base_version integer)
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
  -- Locks the page row, so a draft cannot be saved while this runs.
  page := private.writable_page(p_page);
  if page.id is null then return query select 'not_allowed'::text, null::integer; return; end if;
  if p_base_version is distinct from page.version then return query select 'stale'::text, page.version; return; end if;
  latest := page.version;
  -- If another device saved a different draft, the caller must merge it first.
  if exists (select 1 from public.page_drafts d
             where d.page_id = page.id
               and (p_update is null or p_body is null or d.body_text is distinct from p_body)) then
    return query select 'draft_unpublished'::text, latest;
    return;
  end if;
  update public.book_pages b set paused = false where b.id = page.id;
  if p_update is not null and p_body is not null then
    select r.status, r.version into outcome, latest from public.save_page(p_page, p_update, p_body, p_base_version) r;
  end if;
  if outcome = 'ok' then
    delete from public.page_drafts d where d.page_id = page.id;
  else
    update public.book_pages b set paused = true where b.id = page.id;
  end if;
  return query select outcome, latest;
end;
$$;

-- 2. A badly formed path is simply refused. ---------------------------------------
create or replace function private.media_access(p_name text, p_write boolean)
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
  if array_length(parts, 1) is distinct from 3
     or parts[2] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  select * into page from public.book_pages p where p.id = parts[2]::uuid;
  if page.id is null or page.space_id::text <> parts[1] or page.removed_at is not null then return false; end if;
  if p_write then
    return page.author_id = auth.uid() and private.can_read_spread(page.spread_id)
      and private.space_is_open(page.space_id);
  end if;
  return private.can_read_spread(page.spread_id);
end;
$$;

-- 3. Browsers can no longer write or delete files directly. -----------------------
-- With no insert, update or delete policy, upload, upsert, signed upload links, move
-- and copy are all refused. The read policy is not touched.
do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists "book media: author uploads" on storage.objects;
    drop policy if exists "book media: author deletes" on storage.objects;
  end if;
end;
$$;
drop function if exists private.media_upload_allowed(text);

-- Text notes only, so a browser cannot create a record that claims to be a file.
create or replace function public.add_page_note_or_media(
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
  -- The row lock makes simultaneous requests wait, so the count below is exact.
  page := private.writable_page(p_page);
  if page.id is null or page.paused or p_kind is distinct from 'note' or p_path is not null then
    raise exception 'not allowed';
  end if;
  if (select count(*) from public.page_media m where m.page_id = page.id) >= 20 then
    raise exception 'too many attachments';
  end if;
  insert into public.page_media (page_id, spread_id, space_id, uploaded_by, kind, caption)
    values (page.id, page.spread_id, page.space_id, auth.uid(), 'note', p_caption)
    returning id into new_id;
  return new_id;
end;
$$;

-- 4. Nothing slips out of the deletion queue. -------------------------------------
-- A path that was already processed is queued again if it reappears.
create or replace function private.queue_media_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.storage_path is not null then
    insert into public.media_deletions (path) values (old.storage_path)
      on conflict (path) do update set requested_at = now(), deleted_at = null;
  end if;
  return old;
end;
$$;

create or replace function private.queue_page_files()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if to_regclass('storage.objects') is not null then
    insert into public.media_deletions (path)
      select o.name from storage.objects o
      where o.bucket_id = 'book-media' and o.name like new.space_id::text || '/' || new.id::text || '/%'
      on conflict (path) do update set requested_at = now(), deleted_at = null;
  end if;
  return new;
end;
$$;

create function private.queue_deleted_page_files()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if to_regclass('storage.objects') is not null then
    insert into public.media_deletions (path)
      select o.name from storage.objects o
      where o.bucket_id = 'book-media' and o.name like old.space_id::text || '/' || old.id::text || '/%'
      on conflict (path) do update set requested_at = now(), deleted_at = null;
  end if;
  return old;
end;
$$;
-- Covers pages deleted along with their space, including files with no record.
create trigger book_pages_queue_on_delete before delete on public.book_pages
  for each row execute function private.queue_deleted_page_files();

revoke execute on function private.queue_deleted_page_files() from public, anon, authenticated;

commit;
