import Link from "next/link";
import { signUp } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Create your Dearly account</h1>
      <AuthForm
        action={signUp}
        submitLabel="Create account"
        fields={[
          { name: "displayName", label: "Your name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password (8 characters or more)", type: "password", autoComplete: "new-password" },
        ]}
      />
      <p className="mt-4 text-sm underline">
        <Link href="/login">I already have an account</Link>
      </p>
    </>
  );
}
