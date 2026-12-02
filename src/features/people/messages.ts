const MESSAGES: Record<string, string> = {
  taken: "That username is taken.",
  invalid: "Usernames are 3 to 20 letters, numbers or _, starting with a letter.",
  already_set: "You already have a username.",
  not_found: "That could not be found.",
  self: "You cannot invite yourself.",
  already_member: "They are already in this space.",
  already_invited: "An invitation is already waiting for them.",
  not_allowed: "Only the creator of this space can do that.",
  space_closed: "This space is closing.",
  rate_limited: "Too many attempts. Try again later.",
  not_pending: "That invitation was already answered or withdrawn.",
  expired: "That invitation has expired.",
  invalid_response: "Choose Accept or Decline.",
  too_early: "A space can be deleted a week after you asked to.",
  wrong_name: "That is not the space's exact name.",
  not_requested: "Ask to delete this space first.",
  not_available: "That space cannot be taken over.",
};

export const OK_MESSAGES: Record<string, string> = {
  invited: "Invitation sent.",
  accepted: "You joined the space.",
  declined: "Invitation declined.",
  revoked: "Invitation withdrawn.",
  removed: "Member removed.",
  left: "You left the space.",
  created: "Space created.",
  deletion_requested: "Deletion requested. The space is read-only now and every member can see why. You can cancel at any time.",
  deletion_cancelled: "Deletion cancelled. The space is open again.",
  space_deleted: "The space was deleted.",
  claimed: "You now own this space, and it is open again.",
};

export const peopleMessage = (code: string) => MESSAGES[code] ?? "Something went wrong. Please try again.";
