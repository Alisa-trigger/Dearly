-- Run in the Supabase SQL Editor. Before the migration: false, 0. After: true, 2.
select
  to_regclass('public.companion_profiles') is not null as companion_table,
  (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('save_companion', 'reset_companion')) as functions;
