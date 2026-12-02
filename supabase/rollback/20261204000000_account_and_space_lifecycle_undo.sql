-- Undoes 20261204000000_account_and_space_lifecycle.sql. NOT a migration: run by hand, only
-- if that migration causes a problem. It removes the functions and the audit table. It does
-- NOT bring back anything a person has already deleted through them.
begin;

drop function if exists
  public.account_deletion_preview(), public.delete_my_account(text), public.request_space_deletion(uuid),
  public.cancel_space_deletion(uuid), public.finish_space_deletion(uuid, text), public.claim_closed_space(uuid);
alter table public.shared_spaces drop column if exists deletion_requested_at;
drop table if exists public.deletion_audit;

commit;
