-- Undoes 20261207000000_companion_profiles.sql. NOT a migration: run by hand, only if needed.
-- Permanently deletes every person's saved companion.
begin;
drop function if exists public.save_companion(text, text, jsonb), public.reset_companion();
drop table if exists public.companion_profiles;
commit;
