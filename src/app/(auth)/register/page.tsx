import Link from "next/link";
import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { passwordResetEnabled } from "@/lib/env";

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-plum-dark">Create your Dearly account</h1>
      <AuthForm
        action={signUp}
        submitLabel="Create account"
        fields={[
          { name: "username", label: "Username (people invite you with this)", type: "text", autoComplete: "off" },
          { name: "displayName", label: "Your name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password (8 characters or more)", type: "password", autoComplete: "new-password" },
        ]}
      />
      {!passwordResetEnabled && <p className="mt-3 text-sm text-muted">Keep your password somewhere safe. It can&apos;t be reset yet.</p>}
      <p className="mt-4 text-sm">
        <Link href="/login" className="link">I already have an account</Link>
      </p>
    </>
  );
}
