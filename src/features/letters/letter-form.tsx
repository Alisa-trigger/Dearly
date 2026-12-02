"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { WritingHelp } from "@/features/companion/writing-help";
import { checkRecipient, submitLetter, type LetterState, type RecipientCheck } from "./actions";
import { Paper } from "./paper";

export type LetterDefaults = { id?: string; to?: string; subject?: string; body?: string };

/**
 * Writing, previewing and sending a letter. Saving keeps a private draft. Sending asks for
 * a preview and an explicit confirmation, and the server checks that confirmation again.
 */
export function LetterForm({ values = {}, assistant }: { values?: LetterDefaults; assistant: boolean }) {
  const [state, action, pending] = useActionState<LetterState, FormData>(submitLetter, {});
  const [to, setTo] = useState(values.to ?? "");
  const [subject, setSubject] = useState(values.subject ?? "");
  const [body, setBody] = useState(values.body ?? "");
  const [step, setStep] = useState<"write" | "preview">("write");
  const [check, setCheck] = useState<RecipientCheck | null>(null);
  const [, startCheck] = useTransition();
  const bodyBox = useRef<HTMLTextAreaElement>(null);

  const verify = () => startCheck(async () => setCheck(to.trim() ? await checkRecipient(to) : null));

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={values.id ?? ""} />
      {/* The fields stay in the form on both steps so the server always receives them. */}
      <div className={step === "write" ? "sheet flex flex-col gap-3" : "hidden"}>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">To (their username, or yours to write to yourself)</span>
          <span className="flex flex-wrap items-center gap-2">
            <input
              className="input !w-auto min-w-48 flex-1" name="to" value={to} maxLength={40} autoCapitalize="none" autoComplete="off"
              onChange={(e) => { setTo(e.target.value); setCheck(null); }}
            />
            <button type="button" className="btn-outline" onClick={verify}>Check</button>
          </span>
        </label>
        {check?.status === "ok" && <p role="status" className="tag self-start">Can write to @{check.username} · {check.name}</p>}
        {check?.status === "not_found" && <p role="alert" className="text-sm font-semibold text-red-700">No one you share a space with has that username.</p>}
        {check?.status === "rate_limited" && <p role="alert" className="text-sm font-semibold text-red-700">Too many checks. Please wait a little.</p>}
        <p className="text-sm text-muted">You can leave this empty to keep a private, unsent letter.</p>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Subject (optional)</span>
          <input className="input" name="subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Your letter</span>
          <textarea
            ref={bodyBox} className="input min-h-80 font-display text-xl" name="body" value={body} maxLength={20000}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <WritingHelp
          enabled={assistant}
          tasks={["draft", "polish", "questions"]}
          read={() => bodyBox.current?.value ?? ""}
          apply={(text) => setBody(text)}
        />
      </div>

      {step === "preview" && (
        <>
          <p className="tag self-start">Preview: this is how it will look to the person who receives it</p>
          <Paper subject={subject} body={body} from="you" to={to.trim() || null} />
        </>
      )}

      <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{state.error}</p>
      <p role="status" className="text-sm font-semibold text-plum empty:hidden">{state.saved ? "Draft saved." : ""}</p>

      {step === "write" ? (
        <div className="flex flex-wrap items-center gap-3">
          <button name="intent" value="save" className="btn" disabled={pending}>{pending ? "Saving..." : "Save draft"}</button>
          <button type="button" className="btn-outline" onClick={() => setStep("preview")}>Preview</button>
        </div>
      ) : (
        <div className="sheet flex flex-col gap-3">
          <label className="flex items-start gap-2">
            <input type="checkbox" name="confirm" value="yes" className="mt-1 accent-plum" required />
            <span>
              I want to send this letter{to.trim() ? <> to <strong>@{to.trim()}</strong></> : ""}. I understand it cannot be changed or taken back.
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button name="intent" value="send" className="btn" disabled={pending}>{pending ? "Sending..." : "Send letter"}</button>
            <button name="intent" value="save" className="btn-outline" disabled={pending}>Save draft instead</button>
            <button type="button" className="link cursor-pointer" onClick={() => setStep("write")}>Keep writing</button>
          </div>
        </div>
      )}
    </form>
  );
}
