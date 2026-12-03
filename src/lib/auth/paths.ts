const PROTECTED = ["/dashboard", "/account", "/diary", "/people", "/spaces", "/welcome", "/companion", "/our-diary", "/reminders", "/events", "/letters", "/understanding", "/try-ai"];
const GUEST_ONLY = ["/login", "/register"];

const matches = (pathname: string, bases: string[]) =>
  bases.some((base) => pathname === base || pathname.startsWith(`${base}/`));

export const isProtectedPath = (pathname: string) => matches(pathname, PROTECTED);
export const isGuestOnlyPath = (pathname: string) => matches(pathname, GUEST_ONLY);
