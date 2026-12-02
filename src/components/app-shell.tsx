import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { NavLinks } from "@/components/nav-links";
import { signOut } from "@/features/auth/actions";
import { CompanionDock } from "@/features/creature/dock";
import { getCompanion, upcomingCounts } from "@/features/creature/data";
import { shiftDate } from "@/features/events/format";
import { getMyProfile } from "@/features/people/data";

/** Navigation and width shared by all signed-in areas. */
export async function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await getMyProfile();
  if (profile.usernamesReady && !profile.username) redirect("/welcome/username");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  const { companion } = await getCompanion().catch(() => ({ companion: null }));
  const soon = companion ? await upcomingCounts(today, shiftDate(today, 1)).catch(() => ({ today: 0, tomorrow: 0 })) : { today: 0, tomorrow: 0 };

  return (
    <>
      <header className="border-b border-line bg-paper">
        <nav className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Brand />
          {/* On a phone, sign out sits beside the name and the areas get their own line. */}
          <div className="ml-auto flex items-center gap-2 text-sm sm:order-3 sm:ml-0">
            <Link href="/account" className="btn-outline !px-3 !py-1">Account</Link>
            <form action={signOut}>
              <button className="btn-outline !px-3 !py-1">Sign out</button>
            </form>
          </div>
          <div className="w-full text-sm sm:order-2 sm:ml-auto sm:w-auto">
            <NavLinks />
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-[1040px] px-4 py-8">{children}</main>
      {companion && <CompanionDock companion={companion} soon={soon} />}
    </>
  );
}
