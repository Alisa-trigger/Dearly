import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="mx-auto max-w-sm p-4">
      <h1 className="text-2xl font-semibold">That link did not work</h1>
      <p className="mt-2">It may have expired or already been used.</p>
      <p className="mt-4 underline">
        <Link href="/login">Back to sign in</Link>
      </p>
    </main>
  );
}
