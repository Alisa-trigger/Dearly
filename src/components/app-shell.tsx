import Link from "next/link";
import { redirect } from "next/navigation";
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
      <header className="shell-head">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/dashboard" className="font-display text-3xl text-plum italic">Dearly</Link>
          <div className="ml-auto flex items-center gap-4 text-sm font-semibold sm:order-3">
            <Link href="/account">Account</Link>
            <form action={signOut}>
              <button className="cursor-pointer">Sign out</button>
            </form>
          </div>
          <NavLinks />
        </div>
      </header>
      <main className="shell-main mx-auto max-w-[1120px] px-4 py-6">{children}</main>
      {companion && <CompanionDock companion={companion} soon={soon} />}
    </>
  );
}
