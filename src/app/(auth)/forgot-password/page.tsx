import Link from "next/link";
import { requestPasswordReset } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Reset your password</h1>
      <AuthForm
        action={requestPasswordReset}
        submitLabel="Send reset link"
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
      />
      <p className="mt-4 text-sm underline">
        <Link href="/login">Back to sign in</Link>
      </p>
    </>
  );
}
