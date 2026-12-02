import Link from "next/link";
import { accountPreview } from "@/features/account/actions";
import { DeleteAccountForm } from "@/features/account/delete-form";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function DeleteAccountPage() {
  const preview = await accountPreview();
  if (!preview) {
    return (
      <div className="sheet">
        <h1>Account deletion is not set up yet</h1>
        <p className="mt-2 text-muted">The database update for account deletion has not been applied.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <p><Link href="/account" className="link">Your account</Link></p>
      <h1 className="mt-2">Delete your account</h1>
      <p className="mt-1 text-muted">Please read this. It cannot be undone.</p>

      <section className="sheet mt-5">
        <h2>Deleted in every case</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>{plural(preview.diary_entries, "private diary entry", "private diary entries")}</li>
          <li>{plural(preview.letters_written, "letter you wrote", "letters you wrote")} (your own record of them)</li>
          <li>{plural(preview.letters_received, "letter you received", "letters you received")}</li>
          <li>{plural(preview.cards, "Understanding Card", "Understanding Cards")}, and everything they were shared with</li>
          <li>{plural(preview.personal_events, "personal event", "personal events")} and {plural(preview.personal_reminders, "personal reminder", "personal reminders")}</li>
          <li>Your sign-in, your username, and your companion settings</li>
          {preview.spaces_deleted.length > 0 && <li>Spaces nobody else is in: {preview.spaces_deleted.map((n) => `“${n}”`).join(", ")}</li>}
        </ul>
      </section>

      <section className="sheet mt-5">
        <h2>What stays</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Letters you already sent. The people you sent them to keep their own copies, shown as from a former member.</li>
          <li>Other people&apos;s pages, events and reminders in shared spaces.</li>
          <li>You have {plural(preview.shared_pages, "page", "pages")} and {plural(preview.shared_events_and_reminders, "event or reminder", "events and reminders")} in shared spaces. You choose below what happens to them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted">
          Names, faces or voices inside text or photos that stay are not removed. Copies other people already saved cannot be taken back, and
          backups may keep data for a limited time.
        </p>
      </section>

      <div className="mt-5">
        <DeleteAccountForm hasSharedWork={preview.shared_pages + preview.shared_events_and_reminders > 0} spacesClosed={preview.spaces_closed} />
      </div>
    </div>
  );
}
