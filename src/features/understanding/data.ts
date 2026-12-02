import "server-only";
import { requireUser } from "@/lib/auth/require-user";
import type { Kind } from "./schemas";

const MISSING = new Set(["PGRST202", "PGRST205", "42883", "42P01"]);

export type MyCard = { id: string; kind: Kind; prompt: string; answer: string; updated_at: string };
export type CardShare = { share_id: string; with_person: string | null; with_space: string | null; space_id: string | null; shared_at: string };
export type SharedCard = { card_id: string; owner_username: string; kind: Kind; prompt: string; answer: string; via_space: string | null; shared_at: string; updated_at: string };

/** Your own cards, each with who it is shared with. `ready` is false until the migration is applied. */
export async function listMyCards() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("understanding_cards").select("id, kind, prompt, answer, updated_at").order("updated_at", { ascending: false }).limit(100);
  if (error) {
    if (error.code && MISSING.has(error.code)) return { ready: false as const, cards: [] as (MyCard & { shares: CardShare[] })[] };
    throw new Error("Could not load your cards.");
  }
  const cards = data as MyCard[];
  const shares = await Promise.all(cards.map(async (card) => {
    const result = await supabase.rpc("list_card_shares", { p_card: card.id });
    return (result.data ?? []) as CardShare[];
  }));
  return { ready: true as const, cards: cards.map((card, i) => ({ ...card, shares: shares[i] })) };
}

export async function listSharedWithMe() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("list_cards_shared_with_me");
  if (error) {
    if (error.code && MISSING.has(error.code)) return { ready: false as const, cards: [] as SharedCard[] };
    throw new Error("Could not load shared cards.");
  }
  return { ready: true as const, cards: data as SharedCard[] };
}
