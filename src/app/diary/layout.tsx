import Link from "next/link";
import { DeskShell } from "@/components/desk/desk-shell";
import { Rail } from "@/components/desk/rail";
import { getMyProfile } from "@/features/people/data";

export default async function DiaryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await getMyProfile();
  return (
    <DeskShell>
      <div className="desk">
        <Rail name={profile.displayName ?? ""} />
        <nav className="desk-tabs" aria-label="My Diary">
          <Link href="/diary" aria-current="page">Pages</Link>
          <Link href="/letters">Letters</Link>
          <Link href="/memory-lane">Memory Lane</Link>
        </nav>
        <main className="desk-main">{children}</main>
      </div>
    </DeskShell>
  );
}
