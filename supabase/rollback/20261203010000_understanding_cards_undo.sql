-- Undoes 20261203010000_understanding_cards.sql. NOT a migration: run by hand, only if that
-- migration causes a problem. It permanently deletes every Understanding Card and share.
begin;

drop function if exists
  public.save_card(uuid, text, text, text), public.delete_card(uuid), public.share_card(uuid, text, uuid),
  public.revoke_share(uuid), public.list_card_shares(uuid), public.list_cards_shared_with_me(), public.list_space_cards(uuid);
drop table if exists public.understanding_shares, public.understanding_cards;

commit;
