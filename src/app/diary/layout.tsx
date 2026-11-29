import Link from "next/link";
import { Brand } from "@/components/brand";
import { requireUser } from "@/lib/auth/require-user";

export default async function DiaryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireUser();
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <Brand />
        <nav className="flex gap-4">
          <Link href="/dashboard" className="link">Home</Link>
          <Link href="/diary" className="link">My Diary</Link>
        </nav>
      </header>
      <main className="mt-8">{children}</main>
    </div>
  );
}
