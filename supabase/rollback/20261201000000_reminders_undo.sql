-- Undoes 20261201000000_reminders.sql. NOT a migration: run by hand, only if that
-- migration causes a problem. It permanently deletes every reminder and its history,
-- and also every event, if the events migration (20261202010000) has been applied.
begin;

drop trigger if exists book_pages_drop_reminders on public.book_pages;
drop trigger if exists diary_entries_drop_events on public.diary_entries;

-- Functions of this migration and of the later reminder and event migrations, if present.
drop function if exists
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid),
  public.save_reminder(uuid, uuid, text, text, timestamp, text, text, uuid, uuid[], uuid),
  public.complete_reminder(uuid, timestamptz), public.reopen_reminder(uuid), public.delete_reminder(uuid),
  public.detach_reminder_source(uuid),
  public.save_event(uuid, uuid, text, text, text, text, date, time, text, text, text, uuid[], uuid[]),
  public.delete_event(uuid), public.detach_event_sources(uuid), public.list_event_occurrences(date, date, uuid, text),
  private.drop_page_reminders(), private.drop_entry_events(),
  private.reminder_next(timestamp, text, integer, text, timestamptz), private.reminder_due(timestamp, text, integer, text);

-- Reminders reference events, so they go first.
drop table if exists public.reminder_events, public.reminder_sources, public.reminders;
drop table if exists public.event_sources, public.events;

drop function if exists private.can_see_shared_reminder(uuid, timestamptz, uuid);
drop function if exists private.can_see_reminder(uuid), private.can_see_event(uuid), private.member_username(uuid, uuid);

commit;
