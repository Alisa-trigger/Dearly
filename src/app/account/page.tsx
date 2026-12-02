import Link from "next/link";
import { requireUser } from "@/lib/auth/require-user";

export default async function AccountPage() {
  const { email } = await requireUser();
  return (
    <div className="mx-auto max-w-2xl">
      <h1>Your account</h1>
      <p className="mt-1 text-muted">Signed in as {email}.</p>
      <section className="sheet mt-6">
        <h2>Password</h2>
        <p className="mt-1 text-muted">Choose a new password. Your other devices are signed out.</p>
        <p className="mt-3"><Link href="/account/update-password" className="btn-outline">Change password</Link></p>
      </section>
      <section className="sheet mt-6">
        <h2>Delete your account</h2>
        <p className="mt-1 text-muted">Removes your diary, letters, cards, events, reminders and sign-in. You choose what happens to what you wrote in shared spaces. It cannot be undone.</p>
        <p className="mt-3"><Link href="/account/delete" className="btn-outline">Review and delete</Link></p>
      </section>
    </div>
  );
}
