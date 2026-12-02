-- Undoes 20261203000000_letters.sql. NOT a migration: run by hand, only if that migration
-- causes a problem. It permanently deletes every letter, original and received copy.
begin;

drop function if exists
  public.find_letter_recipient(text), public.save_letter(uuid, text, text, text), public.send_letter(uuid),
  public.delete_letter(uuid), public.list_received_letters(), public.open_received_letter(uuid),
  public.delete_received_letter(uuid);
drop table if exists public.sent_letters, public.letters;
drop function if exists private.can_write_to(uuid);

commit;
