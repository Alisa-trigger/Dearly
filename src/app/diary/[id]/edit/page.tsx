import { notFound } from "next/navigation";
import { companionStatus } from "@/features/companion/server/consent";
import { getEntry } from "@/features/diary/data";
import { EntryForm } from "@/features/diary/entry-form";

export const maxDuration = 300;

export default async function EditEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const entry = await getEntry((await params).id);
  if (!entry) notFound();
  const { enabled } = await companionStatus();

  return (
    <>
      <h1 className="text-plum-dark">Edit entry</h1>
      <EntryForm
        assistant={enabled}
        entry={{
          id: entry.id,
          title: entry.title ?? "",
          body_text: entry.body_text,
          entry_date: entry.entry_date,
          mood: entry.mood ?? "",
          tags: entry.tags.join(", "),
        }}
      />
    </>
  );
}
