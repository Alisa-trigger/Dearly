import Link from "next/link";
import { listSpaces } from "@/features/people/data";

export default async function OurDiaryPage() {
  const spaces = await listSpaces();
  // Each space is a folder, and so is everything else that belongs to "us".
  const folders = [
    ...spaces.map((space) => ({ href: `/our-diary/${space.id}`, tab: space.name, note: "Open the book" })),
    { href: "/understanding", tab: "Understanding cards", note: "How to care for each other" },
    { href: "/letters", tab: "Letters", note: "Said, and not yet said" },
    { href: "/people", tab: "People", note: spaces.length ? "Invitations and spaces" : "Create a space or answer an invitation" },
  ];

  return (
    <div className="stage stage-folders">
      <h1>Our Diary</h1>
      <p>A shared book for each of your spaces.</p>
      {spaces.length === 0 && <p className="folder-card">You have no shared spaces yet.</p>}
      <ul className="folders">
        {folders.map((folder) => (
          <li key={folder.href}>
            <Link href={folder.href} className="folder">
              <span className="folder-tab">{folder.tab}</span>
              <span className="folder-body">{folder.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
