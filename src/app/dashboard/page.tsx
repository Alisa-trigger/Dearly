import Link from "next/link";
import { getMyProfile, listInvitations, listSpaces } from "@/features/people/data";
import { ReceivedInvitation } from "@/features/people/invitation-card";

const SPINES = ["bg-rose-ink", "bg-taupe", "bg-plum-dark"];

function Book({ href, title, note, tone }: { href: string; title: string; note: string; tone: string }) {
  return (
    <li>
      <Link
        href={href}
        className={`flex h-48 w-36 flex-col justify-between rounded-l-sm rounded-r-lg p-4 text-ivory shadow-[inset_8px_0_0_#0000002a,0_10px_16px_-10px_#0008] transition-transform hover:-translate-y-1 ${tone}`}
      >
        <span className="font-display text-xl leading-tight font-semibold break-words">{title}</span>
        <span className="text-sm opacity-85">{note}</span>
      </Link>
    </li>
  );
}

export default async function DashboardPage() {
  const profile = await getMyProfile();
  const [spaces, invitations] = profile.usernamesReady
    ? await Promise.all([listSpaces(), listInvitations()])
    : [[], []];
  const pending = invitations.filter((item) => item.direction === "received" && item.status === "pending");
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Karachi" });

  return (
    <>
      <p className="tag">{today.format(new Date())}</p>
      <h1>Welcome{profile.displayName ? `, ${profile.displayName}` : ""}</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <section>
          <h2>Your books</h2>
          <ul className="mt-4 flex flex-wrap gap-5">
            <Book href="/diary" title="My Diary" note="Only you" tone="bg-plum" />
            {spaces.map((space, index) => (
              <Book
                key={space.id}
                href={`/spaces/${space.id}`}
                title={space.name}
                note={space.mine ? "Created by you" : "Shared with you"}
                tone={SPINES[index % SPINES.length]}
              />
            ))}
          </ul>
          <p className="mt-4"><Link href="/people" className="link">Create a space or invite someone</Link></p>
        </section>
        <section>
          <h2>Invitations</h2>
          {pending.length === 0 && <p className="mt-2 text-muted">Nothing waiting for you.</p>}
          {pending.map((invitation) => (
            <ReceivedInvitation key={invitation.id} invitation={invitation} />
          ))}
        </section>
      </div>
    </>
  );
}
