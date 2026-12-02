import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { NavLinks } from "@/components/nav-links";
import { signOut } from "@/features/auth/actions";
import { getMyProfile } from "@/features/people/data";

/** Navigation and width shared by all signed-in areas. */
export async function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await getMyProfile();
  if (profile.usernamesReady && !profile.username) redirect("/welcome/username");

  return (
    <>
      <header className="border-b border-line bg-paper">
        <nav className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Brand />
          {/* On a phone, sign out sits beside the name and the areas get their own line. */}
          <form action={signOut} className="ml-auto text-sm sm:order-3 sm:ml-0">
            <button className="btn-outline !px-3 !py-1">Sign out</button>
          </form>
          <div className="w-full text-sm sm:order-2 sm:ml-auto sm:w-auto">
            <NavLinks />
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-[1040px] px-4 py-8">{children}</main>
    </>
  );
}
