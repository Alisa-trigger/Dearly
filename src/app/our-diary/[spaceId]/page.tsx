import { notFound } from "next/navigation";
import { OpenBook } from "@/features/book/open-book";
import { companionStatus } from "@/features/companion/server/consent";
import { SharedChat } from "@/features/companion/shared-chat";
import { getMyProfile, getSpace } from "@/features/people/data";
import { uuid } from "@/features/people/schemas";
import { requireUser } from "@/lib/auth/require-user";

// Model calls can take a while.
export const maxDuration = 300;

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ spaceId: string }>;
  searchParams: Promise<{ spread?: string }>;
}) {
  const [{ spaceId }, { spread }, { userId }, profile] = await Promise.all([params, searchParams, requireUser(), getMyProfile()]);
  const space = uuid.safeParse(spaceId).success ? await getSpace(spaceId) : null;
  if (!space || !profile.username) notFound();
  const { enabled } = await companionStatus();

  const chosen = uuid.safeParse(spread).success ? spread! : null;

  return (
    <>
      <OpenBook
        key={chosen ?? "latest"}
        spaceId={space.id}
        spaceName={space.name}
        userId={userId}
        me={profile.username}
        initialSpread={chosen}
        assistant={enabled}
      />
      <SharedChat spaceId={space.id} enabled={enabled} />
    </>
  );
}
