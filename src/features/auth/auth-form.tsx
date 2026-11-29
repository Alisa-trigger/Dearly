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
          <span className="text-sm font-medium">{field.label}</span>
          <input
            className="input"
            name={field.name}
            type={field.type}
            autoComplete={field.autoComplete}
            required
          />
        </label>
      ))}
      <button className="btn" disabled={pending}>
        {pending ? "Please wait..." : submitLabel}
      </button>
      <p role="alert" className="text-sm text-red-700 empty:hidden">{state.error}</p>
      <p role="status" className="text-sm text-plum empty:hidden">{state.message}</p>
    </form>
  );
}
