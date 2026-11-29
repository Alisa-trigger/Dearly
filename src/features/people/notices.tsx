import { OK_MESSAGES, peopleMessage } from "./messages";

export function Notices({ ok, problem }: { ok?: string; problem?: string }) {
  return (
    <>
      {ok && OK_MESSAGES[ok] && <p role="status" className="notice mb-4">{OK_MESSAGES[ok]}</p>}
      {problem && <p role="alert" className="mb-4 text-red-700">{peopleMessage(problem)}</p>}
    </>
  );
}

export function SetupPending() {
  return (
    <div className="sheet">
      <h2>Shared spaces are not set up yet</h2>
      <p className="mt-2 text-muted">The database update for usernames and invitations has not been applied.</p>
    </div>
  );
}
