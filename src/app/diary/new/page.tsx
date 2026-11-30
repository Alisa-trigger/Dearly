import { companionStatus } from "@/features/companion/server/consent";
import { EntryForm } from "@/features/diary/entry-form";

export const maxDuration = 300;

export default async function NewEntryPage() {
  const { enabled } = await companionStatus();

  return (
    <>
      <h1 className="text-plum-dark">New entry</h1>
      <EntryForm assistant={enabled} />
    </>
  );
}
