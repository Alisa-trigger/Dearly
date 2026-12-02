import Link from "next/link";
import { disableCompanion, enableCompanion } from "@/features/companion/actions";
import { CompanionChat } from "@/features/companion/chat";
import { CompanionPrivacyNotice } from "@/features/companion/privacy-notice";
import { companionStatus } from "@/features/companion/server/consent";

// Model calls can take a while.
export const maxDuration = 300;

export default async function CompanionPage({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const [{ problem }, { enabled }] = await Promise.all([searchParams, companionStatus()]);

  return (
    <div className="mx-auto max-w-2xl">
      <h1>Companion</h1>
      <p className="mt-1"><Link href="/companion/creator" className="link">Make or change your companion&apos;s look and personality</Link></p>
      {problem === "confirm" && <p role="alert" className="mt-2 text-red-700">Tick the box to turn your companion on.</p>}
      {problem === "save" && <p role="alert" className="mt-2 text-red-700">That could not be saved. Please try again.</p>}

      {enabled ? (
        <>
          <p className="mt-1 mb-4 text-muted">An AI, not a person. It reads only your own saved diary, and can be wrong.</p>
          <CompanionChat />
          <details className="mt-8">
            <summary className="link cursor-pointer">Privacy and turning it off</summary>
            <div className="mt-3">
              <CompanionPrivacyNotice />
              <form action={disableCompanion} className="mt-3">
                <button className="btn-outline">Turn my companion off</button>
              </form>
            </div>
          </details>
        </>
      ) : (
        <>
          <p className="mt-1 mb-6 text-muted">Switched off. Nothing from your diary is sent to any AI.</p>
          <CompanionPrivacyNotice />
          <form action={enableCompanion} className="sheet mt-4 flex flex-col gap-3">
            <label className="flex gap-2">
              <input type="checkbox" name="understood" value="yes" required className="accent-plum" />
              <span>I have read this, and I want my companion to be able to read my diary.</span>
            </label>
            <button className="btn self-start">Turn my companion on</button>
          </form>
        </>
      )}
    </div>
  );
}
