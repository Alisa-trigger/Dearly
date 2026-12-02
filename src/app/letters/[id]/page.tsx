import Link from "next/link";
import { notFound } from "next/navigation";
import { companionStatus } from "@/features/companion/server/consent";
import { deleteLetter } from "@/features/letters/actions";
import { getMyLetter } from "@/features/letters/data";
import { LetterForm } from "@/features/letters/letter-form";
import { Paper } from "@/features/letters/paper";
import { OK_MESSAGES } from "@/features/letters/schemas";

export const maxDuration = 300;

export default async function MyLetterPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const [{ id }, { ok }] = await Promise.all([params, searchParams]);
  const letter = await getMyLetter(id);
  if (!letter) notFound();
  const { enabled } = await companionStatus();

  const remove = (
    <details className="mt-6">
      <summary className="btn-outline list-none">Delete</summary>
      <form action={deleteLetter} className="sheet mt-3">
        <input type="hidden" name="id" value={letter.id} />
        <p className="mb-3">
          {letter.status === "sent"
            ? "Delete your record of this letter? The person you sent it to keeps their copy."
            : "Delete this draft for good? This cannot be undone."}
        </p>
        <button className="btn">Yes, delete it</button>
      </form>
    </details>
  );

  return (
    <>
      {ok && OK_MESSAGES[ok] && <p role="status" className="notice mb-4">{OK_MESSAGES[ok]}</p>}
      <p><Link href={`/letters?tab=${letter.status === "sent" ? "sent" : "drafts"}`} className="link">All letters</Link></p>
      {letter.status === "draft" ? (
        <>
          <h1 className="mt-2">{letter.recipient_id ? "Draft" : "Unsent letter"}</h1>
          <p className="mt-1 mb-4 text-muted">Only you can see this.</p>
          <LetterForm assistant={enabled} values={{ id: letter.id, to: letter.recipient_username ?? "", subject: letter.subject, body: letter.body_text }} />
          {remove}
        </>
      ) : (
        <>
          <h1 className="mt-2">Sent letter</h1>
          <p className="mt-1 mb-4 text-muted">Sent. It cannot be changed or taken back.</p>
          <Paper subject={letter.subject} body={letter.body_text} from="you" to={letter.recipient_username} sentAt={letter.sent_at} />
          {remove}
        </>
      )}
    </>
  );
}
