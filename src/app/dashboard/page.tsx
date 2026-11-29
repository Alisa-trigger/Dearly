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
    <main className="mx-auto max-w-xl p-4">
      <h1 className="text-2xl font-semibold">Welcome{profile ? `, ${profile.display_name}` : ""}</h1>
      <p className="mt-2">Signed in as {email}.</p>
      {(error || !profile) && (
        <p role="alert" className="mt-2 text-red-700">Your profile could not be loaded.</p>
      )}
      <p className="mt-4 text-sm">The diary is not built yet.</p>
      <form action={signOut}>
        <button className="mt-4 rounded border px-3 py-2">Sign out</button>
      </form>
    </main>
  );
}
