import { respondToInvitation } from "./actions";
import type { Invitation } from "./data";

/** What the person agrees to is stated before they answer. */
export function ReceivedInvitation({ invitation }: { invitation: Invitation }) {
  return (
    <div className="sheet mt-3">
      <p>
        <strong>@{invitation.other_username}</strong> invited you to “{invitation.space_name ?? "a shared space"}”.
      </p>
      <p className="mt-1 text-sm text-muted">
        {invitation.include_history
          ? "Accepting lets you write in this space and read everything in it, including earlier pages."
          : "Accepting lets you write in this space and read pages created from the day you join. Earlier pages are not included."}
      </p>
      <p className="mt-1 text-sm text-muted">
        In shared books, everyone with access to a page can see its history, including sentences that were removed.
      </p>
      <form action={respondToInvitation} className="mt-3 flex gap-3">
        <input type="hidden" name="id" value={invitation.id} />
        <button className="btn" name="answer" value="accept">Accept</button>
        <button className="btn-outline" name="answer" value="decline">Decline</button>
      </form>
    </div>
  );
}
