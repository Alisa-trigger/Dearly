"use client";

import { useActionState } from "react";
import { chooseUsername } from "./actions";

export function UsernameForm() {
  const [state, action, pending] = useActionState(chooseUsername, {});
  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <label>
        <span className="text-sm font-semibold">Username</span>
        <input className="input" name="username" required minLength={3} maxLength={21} autoCapitalize="none" autoComplete="off" />
      </label>
      <p className="text-sm text-muted">People invite you with this. It cannot be changed in this version.</p>
      <button className="btn self-start" disabled={pending}>{pending ? "Saving..." : "Choose username"}</button>
      <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
    </form>
  );
}
