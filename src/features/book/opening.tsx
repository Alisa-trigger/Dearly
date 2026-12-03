"use client";

import { useEffect, useState } from "react";

/** Says so, and offers another try, when the book does not arrive. */
export function Opening() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 12_000);
    return () => clearTimeout(timer);
  }, []);

  if (!slow) return <p role="status" className="sheet animate-pulse text-muted">Opening the book...</p>;
  return (
    <div role="alert" className="sheet">
      <p>The book is taking too long to open. Your connection may be blocking it.</p>
      <button type="button" className="btn mt-3" onClick={() => location.reload()}>Try again</button>
    </div>
  );
}
