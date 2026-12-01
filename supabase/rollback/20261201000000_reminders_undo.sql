-- Undoes 20261201000000_reminders.sql. NOT a migration: run by hand, only if that
-- migration causes a problem. It permanently deletes every reminder and its history.
begin;

drop trigger if exists book_pages_drop_reminders on public.book_pages;
drop function if exists
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid),
  public.complete_reminder(uuid, timestamptz), public.reopen_reminder(uuid), public.delete_reminder(uuid),
  private.drop_page_reminders(), private.reminder_next(timestamp, text, integer, text, timestamptz),
  private.reminder_due(timestamp, text, integer, text);
drop table if exists public.reminder_events, public.reminders;
drop function if exists private.can_see_shared_reminder(uuid, timestamptz, uuid);

commit;
