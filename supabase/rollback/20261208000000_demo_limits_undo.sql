-- Undoes 20261208000000_demo_limits.sql. NOT a migration: run by hand, only if needed.
-- Removes only the demo usage counts. No diary data is involved.
begin;
drop function if exists public.claim_demo_question();
drop table if exists public.demo_usage;
commit;
