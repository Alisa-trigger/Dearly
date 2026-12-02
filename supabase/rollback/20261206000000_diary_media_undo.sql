-- Undoes 20261206000000_diary_media.sql. NOT a migration: run by hand, only if needed.
-- Permanently deletes every diary photo record; files are queued for removal by the cleanup job.
begin;
do $$ begin
  if to_regclass('storage.objects') is not null then drop policy if exists "diary media: owner reads" on storage.objects; end if;
end $$;
drop function if exists
  public.reserve_diary_media(uuid, text, bigint, text), public.confirm_diary_media(uuid),
  public.delete_diary_media(uuid), public.set_diary_media_caption(uuid, text);
drop table if exists public.diary_media;
drop function if exists private.diary_media_readable(text), private.queue_diary_media_deletion();
alter table public.media_deletions drop column if exists bucket;
commit;
