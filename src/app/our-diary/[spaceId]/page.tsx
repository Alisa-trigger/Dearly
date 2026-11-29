import { notFound } from "next/navigation";
import { OpenBook } from "@/features/book/open-book";
import { getMyProfile, getSpace } from "@/features/people/data";
import { uuid } from "@/features/people/schemas";
import { requireUser } from "@/lib/auth/require-user";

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

  return (
    <OpenBook
      spaceId={space.id}
      spaceName={space.name}
      userId={userId}
      me={profile.username}
      initialSpread={uuid.safeParse(spread).success ? spread! : null}
    />
  );
}
