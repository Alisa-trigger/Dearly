import Link from "next/link";

export default function SpaceNotFound() {
  return (
    <div className="sheet">
      <h1>Space not found</h1>
      <p className="mt-2 text-muted">It does not exist, or you are not a member.</p>
      <p className="mt-4"><Link href="/dashboard" className="link">Back home</Link></p>
    </div>
  );
}
