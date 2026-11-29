import Link from "next/link";
import { notFound } from "next/navigation";
import { requestPasswordReset } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { passwordResetEnabled } from "@/lib/env";

export default function ForgotPasswordPage() {
  if (!passwordResetEnabled) notFound();

  return (
    <>
      <h1 className="text-2xl font-semibold text-plum">Reset your password</h1>
      <AuthForm
        action={requestPasswordReset}
        submitLabel="Send reset link"
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
      />
      <p className="mt-4 text-sm">
        <Link href="/login" className="link">Back to sign in</Link>
      </p>
    </>
  );
}
