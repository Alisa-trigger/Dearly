-- Undoes 20261205000000_milestones.sql. NOT a migration: run by hand, only if needed.
-- Milestones become ordinary events (category 'other') so no event is lost.
begin;
update public.events set category = 'other' where category = 'milestone';
alter table public.events drop constraint events_category_check;
alter table public.events add constraint events_category_check
  check (category in ('birthday', 'anniversary', 'exam', 'deadline', 'appointment', 'plan', 'other'));
-- save_event keeps accepting 'milestone' unless the function from 20261202010000 is restored by hand.
commit;
