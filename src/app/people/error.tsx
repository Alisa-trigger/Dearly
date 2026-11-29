"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="sheet">
      <h1>This page could not be opened</h1>
      <p className="mt-2 text-muted">Check your connection and try again.</p>
      <button className="btn mt-4" onClick={reset}>Try again</button>
    </div>
  );
}
