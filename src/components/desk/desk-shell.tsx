import { redirect } from "next/navigation";
import { Rail } from "@/components/desk/rail";
import { Tabs } from "@/components/desk/tabs";
import { CompanionDock } from "@/features/creature/dock";
import { getCompanion, upcomingCounts } from "@/features/creature/data";
import { shiftDate } from "@/features/events/format";
import { getMyProfile } from "@/features/people/data";

/**
 * Every signed-in page: the sign-in checks, the side bar, the dotted paper and the companion.
 * Today draws its own paper and bar, so it asks for them to be left out.
 */
export async function DeskShell({ children, bare }: Readonly<{ children: React.ReactNode; bare?: boolean }>) {
  const profile = await getMyProfile();
  if (profile.usernamesReady && !profile.username) redirect("/welcome/username");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  const { companion } = await getCompanion().catch(() => ({ companion: null }));
  const soon = companion ? await upcomingCounts(today, shiftDate(today, 1)).catch(() => ({ today: 0, tomorrow: 0 })) : { today: 0, tomorrow: 0 };

  return (
    <>
      {bare ? children : (
        <div className="desk">
          <Rail name={profile.displayName ?? ""} />
          <Tabs />
          <main className="desk-main">{children}</main>
        </div>
      )}
      {companion && <CompanionDock companion={companion} soon={soon} />}
    </>
  );
}
