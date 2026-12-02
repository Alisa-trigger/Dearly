import { companionStatus } from "@/features/companion/server/consent";
import { LetterForm } from "@/features/letters/letter-form";

// Drafting help calls the model, which can take a while.
export const maxDuration = 300;

export default async function NewLetterPage() {
  const { enabled } = await companionStatus();
  return (
    <>
      <h1>Write a letter</h1>
      <p className="mt-1 mb-4 text-muted">It stays a private draft until you preview it and confirm sending.</p>
      <LetterForm assistant={enabled} />
    </>
  );
}
