-- Undoes 20261129020000_spaces_and_invitations.sql. NOT a migration: run by hand,
-- only if that migration causes a problem. It permanently deletes every username,
-- shared space, membership and invitation created since it was applied.
-- Profiles, preferences, diaries and diary entries are not touched.
begin;

drop function if exists
  public.set_username(text), public.find_user(text), public.create_space(text),
  public.send_invitation(uuid, text, boolean), public.respond_invitation(uuid, boolean),
  public.revoke_invitation(uuid), public.remove_member(uuid, text), public.leave_space(uuid),
  public.list_space_members(uuid), public.list_my_invitations();

drop table if exists public.invitations, public.shared_space_members, public.shared_spaces;
drop table if exists private.rate_events;

drop function if exists
  private.is_member(uuid), private.is_owner(uuid),
  private.within_rate(text, integer, interval), private.normalise_username(text),
  private.close_ownerless_space();

alter table public.profiles drop column if exists username;

-- Restore the execution rights that existed before.
revoke usage on schema private from authenticated;
grant execute on all functions in schema private to public;

commit;
