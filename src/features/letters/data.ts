import "server-only";
import { requireUser } from "@/lib/auth/require-user";

/** Before the letters migration the table and functions do not exist, so pages explain instead of failing. */
const MISSING = new Set(["PGRST202", "PGRST205", "42883", "42P01"]);

export type MyLetter = {
  id: string; recipient_username: string | null; subject: string; body_text: string;
  status: "draft" | "sent"; sent_at: string | null; updated_at: string; recipient_id: string | null;
};
export type Received = { id: string; sender_username: string | null; subject: string; sent_at: string; opened_at: string | null };

const COLUMNS = "id, recipient_id, recipient_username, subject, body_text, status, sent_at, updated_at";

export async function listMyLetters() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("letters").select(COLUMNS).order("updated_at", { ascending: false }).limit(500);
  if (error) {
    if (error.code && MISSING.has(error.code)) return { ready: false as const, items: [] as MyLetter[] };
    throw new Error("Could not load your letters.");
  }
  return { ready: true as const, items: data as MyLetter[] };
}

/** Returns null for a letter that is missing or not the caller's. */
export async function getMyLetter(id: string): Promise<MyLetter | null> {
  const { supabase } = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await supabase.from("letters").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load this letter.");
  return data as MyLetter | null;
}

export async function listReceived() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("list_received_letters");
  if (error) {
    if (error.code && MISSING.has(error.code)) return { ready: false as const, items: [] as Received[] };
    throw new Error("Could not load your letters.");
  }
  return { ready: true as const, items: data as Received[] };
}
