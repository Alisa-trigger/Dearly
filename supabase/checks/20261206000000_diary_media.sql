-- Run in the Supabase SQL Editor. Before the migration: false, 0, false. After: true, 4, true.
select
  to_regclass('public.diary_media') is not null as media_table,
  (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
     and p.proname in ('reserve_diary_media', 'confirm_diary_media', 'delete_diary_media', 'set_diary_media_caption')) as functions,
  exists (select 1 from storage.buckets b where b.id = 'diary-media' and b.public = false) as private_bucket;
