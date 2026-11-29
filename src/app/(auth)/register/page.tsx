import Link from "next/link";
import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { allowUnconfirmedSignups } from "@/lib/env";

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-plum-dark">Create your Dearly account</h1>
      {allowUnconfirmedSignups && (
        <p className="mt-3 notice text-sm">
          Demo environment: email addresses are not verified, and password reset is not available.
        </p>
      )}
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
      <p className="mt-4 text-sm">
        <Link href="/login" className="link">I already have an account</Link>
      </p>
    </>
  );
}
