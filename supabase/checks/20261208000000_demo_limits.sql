-- Run in the Supabase SQL Editor. Before the migration: false, 0, false. After: true, 1, true.
select
  to_regclass('public.demo_usage') is not null as usage_table,
  (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname = 'claim_demo_question') as functions,
  coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.demo_usage')), false) as rls_on;
