-- Forward-only corrections to 20261130000000_shared_books.sql.
-- Changes functions and one storage policy, adds one table. Deletes no data.
begin;

-- 1. A draft is never discarded by resuming. -------------------------------------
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
  page := private.writable_page(p_page);
  if page.id is null then return query select 'not_allowed'::text, null::integer; return; end if;
  if p_base_version is distinct from page.version then return query select 'stale'::text, page.version; return; end if;
  latest := page.version;
  -- Resuming with nothing to publish while a draft exists would lose the draft.
  if (p_update is null or p_body is null)
     and exists (select 1 from public.page_drafts d where d.page_id = page.id) then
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

-- 2. Removed files are queued, then deleted from Storage by the server. -----------
-- (Storage objects must be deleted through the Storage API, not with SQL.)
create table public.media_deletions (
  path text primary key,
  requested_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.media_deletions enable row level security;
revoke all on public.media_deletions from anon, authenticated;
grant all on public.media_deletions to service_role;

-- Covers every way a media record disappears: page removal, space or account deletion.
create function private.queue_media_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.storage_path is not null then
    insert into public.media_deletions (path) values (old.storage_path) on conflict (path) do nothing;
  end if;
  return old;
end;
$$;
create trigger page_media_queue_deletion after delete on public.page_media
  for each row execute function private.queue_media_deletion();

-- Also catches files uploaded without a record, when a page is removed.
create function private.queue_page_files()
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
      on conflict (path) do nothing;
  end if;
  return new;
end;
$$;
create trigger book_pages_queue_files after update of removed_at on public.book_pages
  for each row when (old.removed_at is null and new.removed_at is not null)
  execute function private.queue_page_files();

-- 3. No uploads to a paused page, and at most 20 files per page. ------------------
create function private.media_upload_allowed(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  parts text[] := string_to_array(p_name, '/');
begin
  if not private.media_access(p_name, true) or parts[3] !~ '^[A-Za-z0-9._-]{1,120}$' or parts[3] in ('.', '..') then
    return false;
  end if;
  if exists (select 1 from public.book_pages p where p.id = parts[2]::uuid and p.paused) then
    return false;
  end if;
  return (select count(*) from storage.objects o
          where o.bucket_id = 'book-media' and o.name like parts[1] || '/' || parts[2] || '/%') < 20;
end;
$$;

revoke execute on function private.queue_media_deletion(), private.queue_page_files(), private.media_upload_allowed(text)
  from public, anon, authenticated;
grant execute on function private.media_upload_allowed(text) to authenticated;

do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists "book media: author uploads" on storage.objects;
    create policy "book media: author uploads" on storage.objects for insert to authenticated
      with check (bucket_id = 'book-media' and private.media_upload_allowed(name));
  end if;
end;
$$;

commit;
