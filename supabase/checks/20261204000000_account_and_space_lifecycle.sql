-- Run in the Supabase SQL Editor. Before the migration: false, 0, false.
-- After the migration: true, 6, true.
select
  to_regclass('public.deletion_audit') is not null as audit_table,
  (select count(*) from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('account_deletion_preview', 'delete_my_account', 'request_space_deletion',
                        'cancel_space_deletion', 'finish_space_deletion', 'claim_closed_space')) as functions,
  exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'shared_spaces' and column_name = 'deletion_requested_at') as deletion_column;
