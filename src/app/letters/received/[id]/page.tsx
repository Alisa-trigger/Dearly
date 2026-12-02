import Link from "next/link";
import { notFound } from "next/navigation";
import { OpenableLetter } from "@/features/letters/envelope";
import { listReceived } from "@/features/letters/data";

export default async function ReceivedLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { items } = await listReceived();
  // The list holds only the caller's own letters, without their words.
  const letter = items.find((item) => item.id === id);
  if (!letter) notFound();
  return (
    <>
      <p><Link href="/letters" className="link">All letters</Link></p>
      <h1 className="mt-2 mb-4">A letter for you</h1>
      <OpenableLetter id={letter.id} sender={letter.sender_username} subject={letter.subject} wasOpened={Boolean(letter.opened_at)} />
    </>
  );
}
