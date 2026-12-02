"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { peopleMessage } from "./messages";
import { invitationAnswer, invitationInput, spaceName, username, uuid } from "./schemas";

export type PeopleState = { error?: string };

// Every action runs as the signed-in user. The database functions make the decisions.

export async function chooseUsername(_state: PeopleState, formData: FormData): Promise<PeopleState> {
  const { supabase } = await requireUser();
  const parsed = username.safeParse(formData.get("username"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { data, error } = await supabase.rpc("set_username", { p_username: parsed.data });
  if (error) return { error: peopleMessage("error") };
  if (data !== "ok" && data !== "already_set") return { error: peopleMessage(data) };
  redirect("/dashboard");
}

function done(path: string, result: string, success: string): never {
  revalidatePath("/people");
  revalidatePath("/dashboard");
  redirect(`${path}?${result === "ok" ? `ok=${success}` : `problem=${encodeURIComponent(result)}`}`);
}

export async function createSpace(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const name = spaceName.safeParse(formData.get("name"));
  if (!name.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("create_space", { p_name: name.data });
  if (error || !data) done("/people", "error", "");
  done(`/spaces/${data}`, "ok", "created");
}

export async function sendInvitation(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const input = invitationInput.safeParse(Object.fromEntries(formData));
  if (!input.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("send_invitation", {
    p_space: input.data.spaceId,
    p_username: input.data.username,
    p_include_history: input.data.history === "all",
  });
  done("/people", error ? "error" : data, "invited");
}

export async function respondToInvitation(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const id = uuid.safeParse(formData.get("id"));
  const answer = invitationAnswer.safeParse(formData.get("answer"));
  if (!id.success) done("/people", "error", "");
  // A missing or unknown answer is rejected, never guessed.
  if (!answer.success) done("/people", "invalid_response", "");
  const accept = answer.data === "accept";
  const { data, error } = await supabase.rpc("respond_invitation", { p_invitation: id.data, p_accept: accept });
  done("/people", error ? "error" : data, accept ? "accepted" : "declined");
}

export async function revokeInvitation(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("revoke_invitation", { p_invitation: id.data });
  done("/people", error ? "error" : data, "revoked");
}

export async function removeMember(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const space = uuid.safeParse(formData.get("spaceId"));
  const name = username.safeParse(formData.get("username"));
  if (!space.success || !name.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("remove_member", { p_space: space.data, p_username: name.data });
  done(`/spaces/${space.data}`, error ? "error" : data, "removed");
}

export async function leaveSpace(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const space = uuid.safeParse(formData.get("spaceId"));
  if (!space.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("leave_space", { p_space: space.data });
  done("/people", error ? "error" : data, "left");
}

/** Asks to delete a space. It becomes read-only now; nothing is deleted for a week. */
export async function requestSpaceDeletion(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const space = uuid.safeParse(formData.get("spaceId"));
  if (!space.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("request_space_deletion", { p_space: space.data });
  done(`/spaces/${space.data}`, error || !data ? "not_allowed" : "ok", "deletion_requested");
}

export async function cancelSpaceDeletion(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const space = uuid.safeParse(formData.get("spaceId"));
  if (!space.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("cancel_space_deletion", { p_space: space.data });
  done(`/spaces/${space.data}`, error ? "error" : data, "deletion_cancelled");
}

/** Deletes the space for good: only the owner, only a week after asking, only with its exact name. */
export async function finishSpaceDeletion(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const space = uuid.safeParse(formData.get("spaceId"));
  const name = typeof formData.get("name") === "string" ? (formData.get("name") as string) : "";
  if (!space.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("finish_space_deletion", { p_space: space.data, p_name: name });
  const status: string = error ? "error" : data;
  done(status === "ok" ? "/people" : `/spaces/${space.data}`, status, "space_deleted");
}

/** A member takes over a space with no owner. The first to ask wins. */
export async function claimSpace(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const space = uuid.safeParse(formData.get("spaceId"));
  if (!space.success) done("/people", "error", "");
  const { data, error } = await supabase.rpc("claim_closed_space", { p_space: space.data });
  done(`/spaces/${space.data}`, error ? "error" : data, "claimed");
}
