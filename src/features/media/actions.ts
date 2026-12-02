"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteQueuedMedia } from "@/features/book/server/media-cleanup";
import { requireUser } from "@/lib/auth/require-user";
import { createAdminClient } from "@/lib/supabase/admin";

const ids = z.object({ id: z.uuid(), entry: z.uuid() });

/** Removes a photo: the record first (only its owner can), then the file straight away. The daily job catches any miss. */
export async function deleteDiaryPhoto(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const parsed = ids.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/diary");
  const { error } = await supabase.rpc("delete_diary_media", { p_id: parsed.data.id });
  if (!error) await deleteQueuedMedia(createAdminClient()).catch(() => undefined);
  revalidatePath(`/diary/${parsed.data.entry}`);
  redirect(`/diary/${parsed.data.entry}${error ? "?photo=failed" : ""}`);
}
