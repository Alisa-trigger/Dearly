import Link from "next/link";
import { listSpaces } from "@/features/people/data";

export default async function OurDiaryPage() {
  const spaces = await listSpaces();

  return (
    <>
      <h1>Our Diary</h1>
      <p className="text-muted">A shared book for each of your spaces.</p>
      {spaces.length === 0 ? (
        <div className="sheet mt-6">
          <p>You have no shared spaces yet.</p>
          <p className="mt-3"><Link href="/people" className="link">Create a space or answer an invitation</Link></p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-wrap gap-5">
          {spaces.map((space) => (
            <li key={space.id}>
              <Link
                href={`/our-diary/${space.id}`}
                className="flex h-48 w-36 flex-col justify-between rounded-l-sm rounded-r-lg bg-rose-ink p-4 text-ivory shadow-[inset_8px_0_0_#0000002a,0_10px_16px_-10px_#0008] transition-transform hover:-translate-y-1"
              >
                <span className="font-display text-xl leading-tight font-semibold break-words">{space.name}</span>
                <span className="text-sm opacity-85">Open the book</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
