import Link from "next/link";
import { notFound } from "next/navigation";
import { leaveSpace, removeMember } from "@/features/people/actions";
import { getSpace } from "@/features/people/data";
import { Notices } from "@/features/people/notices";
import { uuid } from "@/features/people/schemas";

export default async function SpacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; problem?: string }>;
}) {
  const [{ id }, { ok, problem }] = await Promise.all([params, searchParams]);
  const space = uuid.safeParse(id).success ? await getSpace(id) : null;
  if (!space) notFound();

  return (
    <>
      <Notices ok={ok} problem={problem} />
      <h1 className="break-words">{space.name}</h1>
      <p className="text-muted">Only members can see this space.</p>

      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <section className="sheet self-start">
          <h2>Our Diary</h2>
          <p className="mt-2 mb-4 text-muted">Two pages, side by side, written together.</p>
          <Link href={`/our-diary/${space.id}`} className="btn">Open the book</Link>
        </section>
        <section>
          <h2>Members</h2>
          {space.members.map((member) => (
            <div key={member.username} className="rule-row">
              <span>
                <strong>@{member.username}</strong> · {member.display_name}
                <span className="block text-sm text-muted">
                  {member.role === "owner" ? "Creator" : member.full_history ? "Reads the whole book" : "Reads pages from joining onwards"}
                </span>
              </span>
              {space.mine && member.role !== "owner" && (
                <details>
                  <summary className="link cursor-pointer list-none text-sm">Remove</summary>
                  <form action={removeMember} className="mt-2">
                    <input type="hidden" name="spaceId" value={space.id} />
                    <input type="hidden" name="username" value={member.username} />
                    <button className="btn">Yes, remove @{member.username}</button>
                  </form>
                </details>
              )}
            </div>
          ))}
          {space.mine ? (
            <p className="mt-4"><Link href="/people" className="link">Invite someone</Link></p>
          ) : (
            <details className="mt-6">
              <summary className="btn-outline list-none">Leave this space</summary>
              <form action={leaveSpace} className="sheet mt-3">
                <input type="hidden" name="spaceId" value={space.id} />
                <p className="mb-3">You will lose access. A new invitation is needed to return.</p>
                <button className="btn">Yes, leave</button>
              </form>
            </details>
          )}
        </section>
      </div>
    </>
  );
}
