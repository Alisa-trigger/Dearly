import Link from "next/link";
import { SubmitButton } from "@/components/submit-button";
import { createSpace, revokeInvitation, sendInvitation } from "@/features/people/actions";
import { findUser, getMyProfile, listInvitations, listSpaces } from "@/features/people/data";
import { ReceivedInvitation } from "@/features/people/invitation-card";
import { Notices, SetupPending } from "@/features/people/notices";
import { username } from "@/features/people/schemas";

type Search = { q?: string; ok?: string; problem?: string };

function daysLeft(date: string) {
  return Math.max(1, Math.ceil((Date.parse(date) - new Date().getTime()) / 86_400_000));
}

export default async function PeoplePage({ searchParams }: { searchParams: Promise<Search> }) {
  const { q = "", ok, problem } = await searchParams;
  const profile = await getMyProfile();
  if (!profile.usernamesReady) return <SetupPending />;

  const query = q ? username.safeParse(q) : null;
  const [spaces, invitations, found] = await Promise.all([
    listSpaces(),
    listInvitations(),
    query?.success ? findUser(query.data) : null,
  ]);
  const owned = spaces.filter((space) => space.mine);
  const received = invitations.filter((item) => item.direction === "received");
  const sent = invitations.filter((item) => item.direction === "sent");

  return (
    <>
      <Notices ok={ok} problem={problem} />
      <h1>People</h1>
      <p className="text-muted">Your username: <strong>@{profile.username}</strong></p>

      <div className="mt-6 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          <section className="sheet">
            <h2>Invite someone</h2>
            {owned.length === 0 ? (
              <p className="mt-2 text-muted">Create a space first, then search for the person to invite.</p>
            ) : (
              <form className="mt-3 flex flex-wrap items-end gap-3">
                <label className="min-w-48 flex-1">
                  <span className="text-sm font-semibold">Their exact username</span>
                  <input className="input" name="q" defaultValue={q} autoCapitalize="none" autoComplete="off" required />
                </label>
                <button className="btn-outline">Search</button>
              </form>
            )}

            {found?.status === "not_found" && <p role="status" className="mt-4 text-muted">No one has that username.</p>}
            {found?.status === "rate_limited" && (
              <p role="alert" className="mt-4 text-red-700">Too many searches. Please try again later.</p>
            )}
            {found?.status === "ok" && (
              <div className="mt-4 border-t border-line pt-4">
                <p><strong>@{found.username}</strong> · {found.display_name}</p>
                {found.username === profile.username ? (
                  <p className="text-muted">That is you.</p>
                ) : (
                  <form action={sendInvitation} className="mt-3 flex flex-col gap-3">
                    <input type="hidden" name="username" value={found.username} />
                    <label>
                      <span className="text-sm font-semibold">Invite to</span>
                      <select className="input" name="spaceId" required>
                        {owned.map((space) => (
                          <option key={space.id} value={space.id}>{space.name}</option>
                        ))}
                      </select>
                    </label>
                    <fieldset>
                      <legend className="text-sm font-semibold">Can @{found.username} read pages written before joining?</legend>
                      <label className="mt-2 flex gap-2">
                        <input type="radio" name="history" value="new" defaultChecked className="accent-plum" />
                        <span><strong>No, only new pages</strong> (default)</span>
                      </label>
                      <label className="mt-2 flex gap-2">
                        <input type="radio" name="history" value="all" className="accent-plum" />
                        <span><strong>Yes, the whole book</strong>, including what others already wrote</span>
                      </label>
                    </fieldset>
                    <p className="text-sm text-muted">This cannot be changed after they join. The same rule applies to memory search.</p>
                    <SubmitButton className="btn self-start">Send invitation</SubmitButton>
                  </form>
                )}
              </div>
            )}
          </section>

          <section className="mt-8">
            <h2>Sent</h2>
            {sent.length === 0 && <p className="text-muted">You have not invited anyone yet.</p>}
            {sent.map((item) => (
              <div key={item.id} className="rule-row">
                <span>
                  @{item.other_username} · {item.space_name ?? "a shared space"}
                  <span className="block text-sm text-muted">{item.include_history ? "Whole book" : "New pages only"}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="tag">
                    {item.status}
                    {item.status === "pending" && ` · ${daysLeft(item.expires_at)} days left`}
                  </span>
                  {item.status === "pending" && (
                    <form action={revokeInvitation}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="link cursor-pointer text-sm">Withdraw</button>
                    </form>
                  )}
                </span>
              </div>
            ))}
          </section>
        </div>

        <div>
          <section>
            <h2>Received</h2>
            {received.length === 0 && <p className="text-muted">No invitations.</p>}
            {received.map((item) =>
              item.status === "pending" ? (
                <ReceivedInvitation key={item.id} invitation={item} />
              ) : (
                <div key={item.id} className="rule-row">
                  <span>@{item.other_username} · {item.space_name ?? "a shared space"}</span>
                  <span className="tag">{item.status}</span>
                </div>
              ),
            )}
          </section>

          <section className="mt-8">
            <h2>Your spaces</h2>
            {spaces.map((space) => (
              <div key={space.id} className="rule-row">
                <Link href={`/spaces/${space.id}`} className="link">{space.name}</Link>
                <span className="tag">{space.mine ? "Creator" : "Member"}</span>
              </div>
            ))}
            <form action={createSpace} className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-40 flex-1">
                <span className="text-sm font-semibold">New space name</span>
                <input className="input" name="name" required maxLength={80} />
              </label>
              <SubmitButton className="btn">Create space</SubmitButton>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
