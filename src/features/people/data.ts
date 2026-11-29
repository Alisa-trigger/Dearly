import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/require-user";

export type MyProfile = { displayName: string; username: string | null; usernamesReady: boolean };

/** `usernamesReady` is false until the spaces migration has been applied. */
export const getMyProfile = cache(async (): Promise<MyProfile> => {
  const { supabase, userId } = await requireUser();
  const full = await supabase.from("profiles").select("display_name, username").eq("id", userId).maybeSingle();
  if (!full.error) {
    return {
      displayName: full.data?.display_name ?? "",
      username: full.data?.username ?? null,
      usernamesReady: Boolean(full.data),
    };
  }
  if (full.error.code !== "42703") throw new Error("Could not load your profile.");
  const basic = await supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle();
  return { displayName: basic.data?.display_name ?? "", username: null, usernamesReady: false };
});

export type Space = { id: string; name: string; owner_id: string | null };

export async function listSpaces() {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase.from("shared_spaces").select("id, name, owner_id").order("created_at");
  if (error) throw new Error("Could not load your spaces.");
  return (data as Space[]).map((space) => ({ ...space, mine: space.owner_id === userId }));
}

export type Invitation = {
  id: string;
  direction: "sent" | "received";
  space_id: string;
  /** Null once you can no longer see the space. */
  space_name: string | null;
  other_username: string;
  other_name: string;
  include_history: boolean;
  status: "pending" | "accepted" | "declined" | "revoked" | "expired";
  expires_at: string;
};

export async function listInvitations(): Promise<Invitation[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("list_my_invitations");
  if (error) throw new Error("Could not load invitations.");
  return data as Invitation[];
}

export type Member = { username: string; display_name: string; role: "owner" | "member"; full_history: boolean };

/** Returns null for spaces that do not exist or that the caller does not belong to. */
export async function getSpace(id: string) {
  const { supabase, userId } = await requireUser();
  const space = await supabase.from("shared_spaces").select("id, name, owner_id").eq("id", id).maybeSingle();
  if (space.error) throw new Error("Could not load this space.");
  if (!space.data) return null;
  const members = await supabase.rpc("list_space_members", { p_space: id });
  if (members.error) throw new Error("Could not load the members.");
  return { ...(space.data as Space), mine: space.data.owner_id === userId, members: members.data as Member[] };
}

export type Lookup =
  | { status: "ok"; username: string; display_name: string }
  | { status: "not_found" | "rate_limited" | "not_allowed" };

export async function findUser(name: string): Promise<Lookup> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("find_user", { p_username: name });
  if (error || !data?.[0]) throw new Error("Search is not available right now.");
  return data[0] as Lookup;
}
