import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { getMyProfile } from "@/features/people/data";
import { SetupPending } from "@/features/people/notices";
import { UsernameForm } from "@/features/people/username-form";

export default async function ChooseUsernamePage() {
  const profile = await getMyProfile();
  if (profile.username) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <Brand />
      {profile.usernamesReady ? (
        <div className="sheet mt-6">
          <h1>Choose your username</h1>
          <UsernameForm />
        </div>
      ) : (
        <div className="mt-6"><SetupPending /></div>
      )}
    </main>
  );
}
