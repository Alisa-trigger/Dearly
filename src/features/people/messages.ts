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
};

export const OK_MESSAGES: Record<string, string> = {
  invited: "Invitation sent.",
  accepted: "You joined the space.",
  declined: "Invitation declined.",
  revoked: "Invitation withdrawn.",
  removed: "Member removed.",
  left: "You left the space.",
  created: "Space created.",
};

export const peopleMessage = (code: string) => MESSAGES[code] ?? "Something went wrong. Please try again.";
