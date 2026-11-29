const MESSAGES: Record<string, string> = {
  invalid_credentials: "The email or password is incorrect.",
  email_not_confirmed: "Confirm your email address first. Check your inbox.",
  weak_password: "Choose a stronger password.",
  same_password: "Choose a password you have not just used.",
  over_email_send_rate_limit: "Too many emails were requested. Try again later.",
  over_request_rate_limit: "Too many attempts. Wait a moment and try again.",
  signup_disabled: "New accounts are currently disabled.",
  user_already_exists: "Could not create the account. If you already have one, sign in.",
  email_address_not_authorized: "Email cannot be sent to this address.",
};

/** Never show provider error text to users. */
export function authErrorMessage(code: string | undefined): string {
  return (code && MESSAGES[code]) || "Something went wrong. Please try again.";
}
