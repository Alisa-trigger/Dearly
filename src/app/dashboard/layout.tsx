import { Delius, Plus_Jakarta_Sans } from "next/font/google";
import { redirect } from "next/navigation";
import { CompanionDock } from "@/features/creature/dock";
import { getCompanion, upcomingCounts } from "@/features/creature/data";
import { shiftDate } from "@/features/events/format";
import { getMyProfile } from "@/features/people/data";

const script = Delius({ subsets: ["latin"], weight: "400", variable: "--font-note" });
const title = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-title" });

/** Today has its own bar down the side, so it does not use the shared top header. */
export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await getMyProfile();
  if (profile.usernamesReady && !profile.username) redirect("/welcome/username");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  const { companion } = await getCompanion().catch(() => ({ companion: null }));
  const soon = companion ? await upcomingCounts(today, shiftDate(today, 1)).catch(() => ({ today: 0, tomorrow: 0 })) : { today: 0, tomorrow: 0 };

  return (
    <div className={`${script.variable} ${title.variable}`}>
      {children}
      {companion && <CompanionDock companion={companion} soon={soon} />}
    </div>
  );
}
