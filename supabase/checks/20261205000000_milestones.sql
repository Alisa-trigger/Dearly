-- Run in the Supabase SQL Editor. Before the migration: false. After: true.
select pg_get_constraintdef(c.oid) like '%milestone%' as milestone_allowed
from pg_constraint c
where c.conrelid = 'public.events'::regclass and c.conname = 'events_category_check';
