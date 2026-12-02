-- PROPOSED, forward-only. Follows 20261201000000_reminders.sql, which stays as applied.
-- A reminder is deleted with the diary entry it came from, unless the owner detaches
-- it first. Replaces one foreign key and adds one function. Deletes no data.
begin;

-- Was "on delete set null": the reminder survived, unlinked. Now it goes with the entry.
do $$
declare
  existing text;
begin
  select c.conname into existing
  from pg_constraint c
  where c.conrelid = 'public.reminders'::regclass and c.confrelid = 'public.diary_entries'::regclass and c.contype = 'f';
  if existing is not null then
    execute format('alter table public.reminders drop constraint %I', existing);
  end if;
end;
$$;
alter table public.reminders
  add constraint reminders_source_entry_id_fkey
  foreign key (source_entry_id) references public.diary_entries (id) on delete cascade;

-- Makes a reminder independent of the entry or page it came from, so deleting that
-- source no longer deletes it. Allowed to whoever may edit the reminder.
create function public.detach_reminder_source(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  item public.reminders;
begin
  select * into item from public.reminders r where r.id = p_id for update;
  if item.id is null or not coalesce(
       item.owner_id = auth.uid()
       or (item.space_id is not null
           and private.can_see_shared_reminder(item.space_id, item.created_at, item.source_page_id)
           and private.space_is_open(item.space_id)
           and (item.created_by = auth.uid() or private.is_owner(item.space_id))), false) then
    return 'not_found';
  end if;
  if item.source_entry_id is null and item.source_page_id is null then return 'nothing'; end if;
  update public.reminders r set source_entry_id = null, source_page_id = null where r.id = item.id;
  return 'ok';
end;
$$;

revoke execute on function public.detach_reminder_source(uuid) from public, anon;
grant execute on function public.detach_reminder_source(uuid) to authenticated;

commit;
