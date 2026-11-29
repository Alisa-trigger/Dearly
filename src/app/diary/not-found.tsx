import Link from "next/link";

export default function EntryNotFound() {
  return (
    <div className="card">
      <h1 className="text-2xl font-semibold text-plum">Entry not found</h1>
      <p className="mt-2 text-muted">It does not exist, or it is not yours to see.</p>
      <p className="mt-4"><Link href="/diary" className="link">Back to my diary</Link></p>
    </div>
  );
}
