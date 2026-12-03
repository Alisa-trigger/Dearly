import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4">
      <div className="sheet text-center">
        <h1>This page is not here</h1>
        <p className="mt-2 text-muted">It may have been removed, or it was never yours to open.</p>
        <p className="mt-4"><Link href="/dashboard" className="btn">Back to Today</Link></p>
      </div>
    </main>
  );
}
