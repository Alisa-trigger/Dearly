import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-xl p-4">
      <h1 className="text-3xl font-semibold">Dearly</h1>
      <p className="mt-2">More than a diary. A little world between people.</p>
      <p className="mt-6 flex gap-4 underline">
        <Link href="/register">Create an account</Link>
        <Link href="/login">Sign in</Link>
      </p>
      <p className="mt-6 text-sm">In development. The diary is not available yet.</p>
    </main>
  );
}
