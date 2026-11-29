import Link from "next/link";
import { signIn, signInWithGoogle } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { googleAuthEnabled, passwordResetEnabled } from "@/lib/env";

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-plum">Sign in to Dearly</h1>
      <AuthForm
        action={signIn}
        submitLabel="Sign in"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
      {googleAuthEnabled && (
        <form action={signInWithGoogle}>
          <button className="btn-outline mt-3 w-full">Continue with Google</button>
        </form>
      )}
      <p className="mt-4 flex justify-between text-sm">
        <Link href="/register" className="link">Create an account</Link>
        {passwordResetEnabled && <Link href="/forgot-password" className="link">Forgot password?</Link>}
      </p>
    </>
  );
}
