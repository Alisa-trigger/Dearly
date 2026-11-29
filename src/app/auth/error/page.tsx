import Link from "next/link";

export default function AuthErrorPage() {
  return (
    <main className="card mx-auto mt-16 max-w-md">
      <h1 className="text-2xl font-semibold text-plum">That link did not work</h1>
      <p className="mt-2">It may have expired or already been used.</p>
      <p className="mt-4">
        <Link href="/login" className="link">Back to sign in</Link>
      </p>
    </main>
  );
}
