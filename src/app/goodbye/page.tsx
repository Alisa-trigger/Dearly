import Link from "next/link";

export default function GoodbyePage() {
  return (
    <main className="sheet mx-auto mt-16 max-w-md">
      <h1>Your account is deleted</h1>
      <p className="mt-3">Your diary, letters, cards, events, reminders and sign-in are gone. Thank you for being here.</p>
      <p className="mt-4"><Link href="/" className="link">Back to the start</Link></p>
    </main>
  );
}
