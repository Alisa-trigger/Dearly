"use client";

import { useActionState } from "react";
import type { AuthState } from "./actions";

type Field = { name: string; label: string; type: string; autoComplete: string };

export function AuthForm({
  action,
  fields,
  submitLabel,
}: {
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  fields: Field[];
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      {fields.map((field) => (
        <label key={field.name} className="flex flex-col gap-1">
          <span>{field.label}</span>
          <input
            className="rounded border px-3 py-2"
            name={field.name}
            type={field.type}
            autoComplete={field.autoComplete}
            required
          />
        </label>
      ))}
      <button className="rounded border px-3 py-2 font-medium disabled:opacity-50" disabled={pending}>
        {pending ? "Please wait..." : submitLabel}
      </button>
      <p role="alert" className="text-sm text-red-700">{state.error}</p>
      <p role="status" className="text-sm">{state.message}</p>
    </form>
  );
}
