import { CompanionPrivacyNotice } from "@/features/companion/privacy-notice";
import { requireUser } from "@/lib/auth/require-user";

export default async function CompanionPage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-2xl">
      <h1>Companion</h1>
      <p className="mt-1 mb-6 text-muted">
        Not available yet. It is switched off for everyone, and nothing from your diary is sent to any AI today.
      </p>
      <CompanionPrivacyNotice />
    </div>
  );
}
