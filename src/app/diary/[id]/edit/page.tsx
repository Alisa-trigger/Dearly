import { notFound } from "next/navigation";
import { getEntry } from "@/features/diary/data";
import { EntryForm } from "@/features/diary/entry-form";

export default async function EditEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const entry = await getEntry((await params).id);
  if (!entry) notFound();

  return (
    <>
      <h1 className="text-3xl font-semibold text-plum">Edit entry</h1>
      <EntryForm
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
