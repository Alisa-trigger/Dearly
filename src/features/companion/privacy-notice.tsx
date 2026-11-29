/**
 * Shown before the Personal AI Companion can be enabled. The enable control, when
 * built, must appear after this notice and require an explicit confirmation.
 */
export function CompanionPrivacyNotice() {
  return (
    <section aria-labelledby="companion-privacy" className="sheet">
      <p className="tag">Read this before turning your companion on</p>
      <h2 id="companion-privacy" className="mt-1">Your companion can read your private diary</h2>
      <p className="mt-3">
        Your Personal AI Companion can access the entries you have saved in My Diary. You will not be asked
        entry by entry.
      </p>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>
          <strong>Your words leave Dearly.</strong> Text from your diary is sent to Google&apos;s Gemini models to
          answer you, find memories and notice dates. Google&apos;s terms apply to how it handles that text.
        </li>
        <li>
          <strong>A searchable index is made</strong> from your entries so that memories can be found.
        </li>
        <li>
          <strong>Other people do not get your diary.</strong> People you share spaces with, and the companion for
          shared spaces, cannot read it.
        </li>
        <li>
          <strong>It asks first</strong> before saving a date it noticed or creating a reminder.
        </li>
        <li>
          <strong>Deleting an entry</strong> removes it from the index. Text already sent to Google cannot be
          called back by Dearly.
        </li>
        <li>
          <strong>It can be wrong.</strong> Check the original entry it shows you. It is an AI, not a person.
        </li>
        <li>
          <strong>It is your choice.</strong> The companion stays off until you turn it on, and your diary works
          without it.
        </li>
      </ul>
    </section>
  );
}
