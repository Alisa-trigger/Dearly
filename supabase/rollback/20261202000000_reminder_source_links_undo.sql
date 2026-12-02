-- Undoes 20261202000000_reminder_source_links.sql. NOT a migration: run by hand, only if
-- that migration causes a problem. Reminders are kept; entries' reminders go back to
-- surviving unlinked when an entry is deleted.
begin;

drop function if exists public.detach_reminder_source(uuid);
alter table public.reminders drop constraint if exists reminders_source_entry_id_fkey;
alter table public.reminders
  add constraint reminders_source_entry_id_fkey
  foreign key (source_entry_id) references public.diary_entries (id) on delete set null;

commit;
