-- PROPOSED, forward-only. Photos in the private diary.
-- A new private bucket, one record per photo, and functions the server calls. Browsers get
-- no write access to Storage at all: the server checks everything, then uploads. Reading
-- is allowed only for the entry's owner. Deletes no data when applied.
begin;

-- The deletion queue now says which bucket a file is in.
alter table public.media_deletions add column bucket text not null default 'book-media';

do $$
begin
  if to_regclass('storage.objects') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('diary-media', 'diary-media', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
    on conflict (id) do nothing;
  end if;
end;
$$;

create table public.diary_media (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.diary_entries (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'image' check (kind = 'image'),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  caption text not null default '' check (char_length(caption) <= 500),
  -- False until the server has stored the file. Unconfirmed records are never shown.
  uploaded boolean not null default false,
  created_at timestamptz not null default now()
);
create index diary_media_by_entry on public.diary_media (entry_id);
create index diary_media_by_owner on public.diary_media (owner_id);
alter table public.diary_media enable row level security;
revoke all on public.diary_media from anon, authenticated;
grant select on public.diary_media to authenticated;
grant all on public.diary_media to service_role;
create policy "diary media: owner reads" on public.diary_media for select to authenticated
  using (owner_id = (select auth.uid()) and uploaded);

-- Every way a record disappears (photo removed, entry deleted, account deleted) queues the file.
create function private.queue_diary_media_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.media_deletions (path, bucket) values (old.storage_path, 'diary-media')
    on conflict (path) do update set requested_at = now(), deleted_at = null, bucket = 'diary-media';
  return old;
end;
$$;
create trigger diary_media_queue_deletion after delete on public.diary_media
  for each row execute function private.queue_diary_media_deletion();

-- Reading a file: only its owner, only while its record exists.
create function private.diary_media_readable(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.diary_media m
    where m.storage_path = p_name and m.owner_id = auth.uid() and m.uploaded);
$$;

do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists "diary media: owner reads" on storage.objects;
    create policy "diary media: owner reads" on storage.objects for select to authenticated
      using (bucket_id = 'diary-media' and private.diary_media_readable(name));
  end if;
end;
$$;

-- Step 1 of an upload: the server asks. Checks ownership, type, size and limits, and hands
-- back the one path the file may be stored at.
create function public.reserve_diary_media(p_entry uuid, p_mime text, p_size bigint, p_caption text)
returns table (status text, id uuid, path text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  new_id uuid := gen_random_uuid();
  ext text;
begin
  if me is null then return query select 'not_allowed'::text, null::uuid, null::text; return; end if;
  -- One upload at a time per person, so the limits below are exact.
  perform pg_advisory_xact_lock(hashtextextended('diary_media:' || me::text, 0));
  if not exists (select 1 from public.diary_entries e where e.id = p_entry and e.owner_id = me) then
    return query select 'not_found'::text, null::uuid, null::text; return;
  end if;
  ext := case p_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp' when 'image/gif' then 'gif' end;
  if ext is null or p_size is null or p_size not between 1 and 10485760 or char_length(coalesce(p_caption, '')) > 500 then
    return query select 'invalid'::text, null::uuid, null::text; return;
  end if;
  -- Abandoned reservations (the file never arrived) do not count.
  delete from public.diary_media m where m.owner_id = me and not m.uploaded and m.created_at < now() - interval '1 hour';
  if (select count(*) from public.diary_media m where m.entry_id = p_entry) >= 10 then
    return query select 'limit'::text, null::uuid, null::text; return;
  end if;
  if (select coalesce(sum(m.size_bytes), 0) from public.diary_media m where m.owner_id = me) + p_size > 209715200 then
    return query select 'quota'::text, null::uuid, null::text; return;
  end if;
  insert into public.diary_media (id, entry_id, owner_id, storage_path, mime_type, size_bytes, caption)
    values (new_id, p_entry, me, me::text || '/' || p_entry::text || '/' || new_id::text || '.' || ext, p_mime, p_size, coalesce(p_caption, ''));
  return query select 'ok'::text, new_id, (select m.storage_path from public.diary_media m where m.id = new_id);
end;
$$;

-- Step 2: the server stored the file.
create function public.confirm_diary_media(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.diary_media m set uploaded = true where m.id = p_id and m.owner_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

create function public.delete_diary_media(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.diary_media m where m.id = p_id and m.owner_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

create function public.set_diary_media_caption(p_id uuid, p_caption text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if char_length(coalesce(p_caption, '')) > 500 then return 'invalid'; end if;
  update public.diary_media m set caption = coalesce(p_caption, '') where m.id = p_id and m.owner_id = auth.uid() and auth.uid() is not null;
  if not found then return 'not_found'; end if;
  return 'ok';
end;
$$;

revoke execute on function private.queue_diary_media_deletion() from public, anon, authenticated;
revoke execute on function private.diary_media_readable(text) from public, anon;
grant execute on function private.diary_media_readable(text) to authenticated;
revoke execute on function
  public.reserve_diary_media(uuid, text, bigint, text), public.confirm_diary_media(uuid),
  public.delete_diary_media(uuid), public.set_diary_media_caption(uuid, text)
  from public, anon;
grant execute on function
  public.reserve_diary_media(uuid, text, bigint, text), public.confirm_diary_media(uuid),
  public.delete_diary_media(uuid), public.set_diary_media_caption(uuid, text)
  to authenticated;

commit;
