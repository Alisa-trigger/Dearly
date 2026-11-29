import { updatePassword } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/auth-form";
import { requireUser } from "@/lib/auth/require-user";

export default async function UpdatePasswordPage() {
  await requireUser();
  return (
    <main className="card mx-auto mt-16 max-w-md">
      <h1 className="text-2xl font-semibold text-plum">Choose a new password</h1>
      <AuthForm
        action={updatePassword}
        submitLabel="Save password"
        fields={[
          { name: "password", label: "New password", type: "password", autoComplete: "new-password" },
          { name: "confirmPassword", label: "Repeat new password", type: "password", autoComplete: "new-password" },
        ]}
      />
    </main>
  );
}
