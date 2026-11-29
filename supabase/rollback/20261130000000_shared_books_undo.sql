-- Undoes 20261130000000_shared_books.sql. NOT a migration: run by hand, only if that
-- migration causes a problem. It permanently deletes every book, spread, page, history,
-- attachment record and memory permission. Diaries, spaces and members are not touched.
-- Uploaded files must be removed from the 'book-media' bucket in the dashboard first.
begin;

do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists "book media: read" on storage.objects;
    drop policy if exists "book media: author uploads" on storage.objects;
    drop policy if exists "book media: author deletes" on storage.objects;
    delete from storage.buckets b where b.id = 'book-media'
      and not exists (select 1 from storage.objects o where o.bucket_id = 'book-media');
  end if;
end;
$$;

drop trigger if exists shared_spaces_create_book on public.shared_spaces;

drop function if exists
  public.create_spread(uuid, date, text), public.open_page(uuid), public.save_page(uuid, text, text, integer),
  public.compact_page(uuid, text, integer), public.pause_page(uuid), public.save_draft(uuid, text, text),
  public.resume_page(uuid, text, text, integer), public.remove_page(uuid), public.set_presence(uuid, boolean),
  public.add_page_note_or_media(uuid, text, text, text, text, bigint), public.add_to_memories(uuid),
  public.remove_from_memories(uuid), public.list_shared_memories(uuid, date, date);

-- Objects added by 20261130010000_book_fixes.sql, if applied.
drop trigger if exists page_media_queue_deletion on public.page_media;
drop trigger if exists book_pages_queue_files on public.book_pages;
drop function if exists private.queue_media_deletion(), private.queue_page_files(), private.media_upload_allowed(text);
drop table if exists public.media_deletions;

-- Objects added by 20261130020000_book_media_hardening.sql, if applied.
drop trigger if exists book_pages_queue_on_delete on public.book_pages;
drop function if exists private.queue_deleted_page_files(), public.reserve_page_upload(uuid, text, bigint, text),
  public.queue_orphan_media(interval);

-- Functions that use the page type go before the table.
drop function if exists private.writable_page(uuid), private.keep_revision(public.book_pages);

drop table if exists
  public.memory_consents, public.page_media, public.page_presence, public.page_revisions,
  public.page_drafts, public.page_updates, public.book_pages, public.book_spreads, public.books;

drop function if exists
  private.media_access(text, boolean), private.can_read_spread(uuid), private.space_is_open(uuid),
  private.create_default_book(), private.suspend_consent();

commit;
