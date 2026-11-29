import Link from "next/link";

export default function EntryNotFound() {
  return (
    <div className="sheet">
      <h1 className="text-plum-dark">Entry not found</h1>
      <p className="mt-2 text-muted">It does not exist, or it is not yours to see.</p>
      <p className="mt-4"><Link href="/diary" className="link">Back to my diary</Link></p>
    </div>
  );
}
