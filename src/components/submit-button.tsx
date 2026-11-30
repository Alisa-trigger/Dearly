"use client";

import { useFormStatus } from "react-dom";

/** Stops a second click from sending the same form twice. */
export function SubmitButton({ className, children }: { className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} aria-busy={pending}>
      {children}
    </button>
  );
}
