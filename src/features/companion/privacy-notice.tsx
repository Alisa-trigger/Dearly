import { aiProvider } from "./core/provider";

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
        {aiProvider() === "developer" && (
          <li>
            <strong>Test mode: use made-up content only.</strong> Google&apos;s free service may use what is sent to improve
            its products, and people at Google may read it. It answers only for designated test accounts, aged 18 or over.
          </li>
        )}
        <li>
          <strong>Your words leave Dearly.</strong> When you ask something, or press Find dates, your question and the
          entries needed are sent to Google&apos;s Gemini models. Google&apos;s terms apply to how it handles that text.
        </li>
        <li>
          <strong>It can read your saved reminders and events</strong> to tell you what is coming up, and sends them to the AI
          when it does.
        </li>
        <li>
          <strong>Writing help sends what you are writing,</strong> even before you save it, and only when you press
          its button. In a shared book it sends your own page, never anyone else&apos;s.
        </li>
        <li>
          <strong>Chats are not saved</strong> by Dearly yet. They disappear when you leave the page.
        </li>
        <li>
          <strong>Other people do not get your diary.</strong> People you share spaces with, and the companion for
          shared spaces, cannot read it.
        </li>
        <li>
          <strong>It cannot save or send anything.</strong> Dates and reminders it suggests are saved only if you press the button.
        </li>
        <li>
          <strong>Deleted entries are no longer read.</strong> Text already sent to Google cannot be called back by
          Dearly.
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
