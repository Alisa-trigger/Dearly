-- Undoes the events part of 20261202010000_events_and_sources.sql. NOT a migration: run by
-- hand, only if that migration causes a problem. It permanently deletes every event.
-- Reminders and their source pages are kept. The multiple-source tables and the reminder
-- functions that use them stay: they are the current design, and the old single-page
-- column is not restored.
begin;

drop trigger if exists diary_entries_drop_events on public.diary_entries;
create or replace function private.drop_page_reminders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.reminders r where r.id in (select s.reminder_id from public.reminder_sources s where s.page_id = new.id);
  return new;
end;
$$;
drop function if exists
  public.list_event_occurrences(date, date, uuid, text), public.detach_event_sources(uuid), public.delete_event(uuid),
  public.save_event(uuid, uuid, text, text, text, text, date, time, text, text, text, uuid[], uuid[]),
  private.drop_entry_events();
alter table public.reminders drop column if exists event_id;
-- Tables first: their policies use can_see_event.
drop table if exists public.event_sources, public.events;
drop function if exists private.can_see_event(uuid), private.member_username(uuid, uuid);

commit;
