import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/submit-button";
import { formatEntryDate } from "@/features/diary/format";
import { cancelSpaceDeletion, claimSpace, finishSpaceDeletion, leaveSpace, removeMember, requestSpaceDeletion } from "@/features/people/actions";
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
  const requested = space.deletion_requested_at ?? null;
  const deletableFrom = requested ? new Date(Date.parse(requested) + 7 * 86_400_000) : null;
  const canFinish = space.deletableNow;

  return (
    <>
      <Notices ok={ok} problem={problem} />
      <h1 className="break-words">{space.name}</h1>
      <p className="text-muted">Only members can see this space.</p>
      {requested && deletableFrom && (
        <p role="status" className="notice mt-4">
          The creator has asked to delete this space. It is read-only now, and can be deleted from {formatEntryDate(deletableFrom.toISOString().slice(0, 10))}.
          Dearly cannot export a space yet, so copy anything you want to keep. The creator can still cancel.
        </p>
      )}
      {space.ownerless && !requested && (
        <div className="notice mt-4">
          <p>This space has no owner, so it is read-only. Nothing has been deleted. Any member can take it over to open it again.</p>
          <form action={claimSpace} className="mt-2">
            <input type="hidden" name="spaceId" value={space.id} />
            <SubmitButton className="btn">Take over this space</SubmitButton>
          </form>
        </div>
      )}

      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6 self-start">
          <section className="sheet">
            <h2>Our Diary</h2>
            <p className="mt-2 mb-4 text-muted">Two pages, side by side, written together.</p>
            <Link href={`/our-diary/${space.id}`} className="btn">Open the book</Link>
          </section>
          {space.mine && (
            <section className="sheet" aria-label="Delete this space">
              <h2>Delete this space</h2>
              {!requested ? (
                <details className="mt-2">
                  <summary className="btn-outline list-none">Ask to delete</summary>
                  <form action={requestSpaceDeletion} className="mt-3">
                    <input type="hidden" name="spaceId" value={space.id} />
                    <p className="mb-3 text-sm">
                      The space becomes read-only now and every member is told. Nothing is deleted for a week, and you can cancel. After that you can delete it
                      for good, including every member&apos;s pages, events, reminders and files. Letters people sent are not affected.
                    </p>
                    <button className="btn">Yes, ask to delete this space</button>
                  </form>
                </details>
              ) : (
                <div className="mt-2 flex flex-col gap-3">
                  <p className="text-sm">
                    {canFinish ? "A week has passed. You can delete this space for good." : `You can delete it from ${formatEntryDate(deletableFrom!.toISOString().slice(0, 10))}.`}
                  </p>
                  <form action={cancelSpaceDeletion}>
                    <input type="hidden" name="spaceId" value={space.id} />
                    <SubmitButton className="btn-outline">Cancel deletion</SubmitButton>
                  </form>
                  {canFinish && (
                    <details>
                      <summary className="link cursor-pointer list-none text-sm">Delete for good</summary>
                      <form action={finishSpaceDeletion} className="mt-2 flex flex-col gap-2">
                        <input type="hidden" name="spaceId" value={space.id} />
                        <label className="flex flex-col gap-1">
                          <span className="text-sm font-semibold">Type the space&apos;s name, {space.name}, to confirm</span>
                          <input className="input" name="name" autoComplete="off" required />
                        </label>
                        <button className="btn">Delete this space permanently</button>
                      </form>
                    </details>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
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
