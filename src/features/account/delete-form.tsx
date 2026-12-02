"use client";

import { useActionState } from "react";
import { deleteAccount, type DeleteState } from "./actions";

/** The last step. Nothing here is selected for the person, and the button says what it does. */
export function DeleteAccountForm({ hasSharedWork, spacesClosed }: { hasSharedWork: boolean; spacesClosed: string[] }) {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});

  return (
    <form action={action} className="sheet flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="text-lg font-bold">What should happen to what you wrote in shared spaces?</legend>
        <label className="flex items-start gap-2">
          <input type="radio" name="choice" value="delete" defaultChecked={state.choice === "delete"} className="mt-1 accent-plum" required />
          <span>
            <strong>Delete it.</strong> Your pages become &ldquo;This contribution was removed&rdquo;, and the events and reminders you added to shared spaces are deleted.
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="radio" name="choice" value="keep" defaultChecked={state.choice === "keep"} className="mt-1 accent-plum" required />
          <span>
            <strong>Keep it, without my name.</strong> Your pages and shared events stay for the people in those spaces, shown as written by a former member.
            {hasSharedWork ? " The AI can no longer use them." : ""}
          </span>
        </label>
      </fieldset>
      {spacesClosed.length > 0 && (
        <p className="notice text-sm">
          You created {spacesClosed.map((name) => `“${name}”`).join(", ")}. {spacesClosed.length === 1 ? "It" : "They"} will become read-only for the other members, and any of them can take {spacesClosed.length === 1 ? "it" : "them"} over.
        </p>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Your password</span>
        <input className="input" type="password" name="password" autoComplete="current-password" required />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Type DELETE to confirm</span>
        <input className="input" name="confirm" defaultValue={state.confirm ?? ""} autoComplete="off" autoCapitalize="characters" required />
      </label>
      <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{state.error}</p>
      <button className="btn self-start" disabled={pending}>{pending ? "Deleting..." : "Delete my account permanently"}</button>
    </form>
  );
}
