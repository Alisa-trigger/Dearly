import Link from "next/link";
import { Brand } from "@/components/brand";
import { FeatureCards } from "@/components/feature-cards";
import { signOut } from "@/features/auth/actions";
import { requireUser } from "@/lib/auth/require-user";

export default async function DashboardPage() {
  const { supabase, userId, email } = await requireUser();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <Brand />
        <form action={signOut}>
          <button className="btn-outline">Sign out</button>
        </form>
      </header>
      <main>
        <section className="my-8 rounded-3xl bg-gradient-to-br from-blush to-cream px-6 py-10">
          <h1 className="text-3xl font-semibold text-plum">
            Welcome{profile ? `, ${profile.display_name}` : ""}
          </h1>
          <p className="mt-2 break-words text-muted">Signed in as {email}</p>
          {(error || !profile) && (
            <p role="alert" className="mt-2 text-red-700">Your profile could not be loaded.</p>
          )}
        </section>
        <Link href="/diary" className="card mb-4 block transition-colors hover:border-rose">
          <h2 className="text-xl font-semibold text-plum">Open My Diary</h2>
          <p className="mt-1 text-sm text-muted">Write something only you can see.</p>
        </Link>
        <FeatureCards omit="My Diary" />
      </main>
    </div>
  );
}
