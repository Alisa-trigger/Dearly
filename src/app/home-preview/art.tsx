/** Hand-drawn pieces for the board. All original artwork. */

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ICONS = {
  today: "M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5",
  diary: "M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1ZM5 17.5A2 2 0 0 1 7 16h11M9 8h5",
  us: "M12 19s-7-4.4-7-9.4A3.6 3.6 0 0 1 12 7a3.6 3.6 0 0 1 7 2.6c0 5-7 9.4-7 9.4Z",
  plans: "M5 6h14v13H5zM5 10h14M9 4v4M15 4v4M9 14.5l2 2 4-4",
  companion: "M12 5c4.4 0 7 3 7 7.5S16 19 12 19s-7-2-7-6.5S7.6 5 12 5ZM9.5 11.5v.1M14.5 11.5v.1M10 15q2 1.4 4 0M12 5V3",
  dots: "M6 12h.01M12 12h.01M18 12h.01",
  pointer: "M6 4l13 6.5-5.6 1.7L11 18z",
  pen: "M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3",
  undo: "M9 7 4 11.5 9 16M4.5 11.5H14a5 5 0 0 1 0 10h-2",
  trash: "M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13",
} as const;

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...line}>
      <path d={ICONS[name]} />
    </svg>
  );
}

export function Doodle({ kind, className }: { kind: "loop" | "swirl" | "underline" | "circle" | "spark"; className?: string }) {
  const paths = {
    loop: ["0 0 90 50", "M4 38C24 46 52 36 48 22S26 14 34 30s36 8 50-18M72 12l12 0 0 12"],
    swirl: ["0 0 80 30", "M3 18c8-18 20 12 28-2s20 12 28-2 14 2 18 4"],
    underline: ["0 0 220 16", "M3 10C60 3 130 3 217 8M24 14c50-5 110-5 160-2"],
    circle: ["0 0 120 50", "M60 5C20 3 3 15 6 27s32 20 62 17 50-14 46-26S78 2 44 7"],
    spark: ["0 0 30 30", "M15 3v8M15 19v8M3 15h8M19 15h8"],
  } as const;
  return (
    <svg viewBox={paths[kind][0]} className={className} aria-hidden="true" {...line} strokeWidth={2}>
      <path d={paths[kind][1]} />
    </svg>
  );
}

export function Sticker({ kind }: { kind: "cat" | "sun" | "cherry" | "flower" }) {
  if (kind === "cat")
    return (
      <svg viewBox="0 0 64 60" aria-hidden="true">
        <path d="M8 6l15 10h18L56 6l-2 26c0 14-10 24-22 24S10 46 10 32Z" fill="#8c4a52" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="32" cy="38" rx="15" ry="13" fill="#fdf3ea" />
        <path d="M25 34v3M39 34v3M29 43q3 3 6 0" stroke="#4a2530" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  if (kind === "sun")
    return (
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <rect width="60" height="60" fill="#fbe3c6" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M30 30 25-12h10Z" fill="#ee7b4f" transform={`rotate(${i * 30} 30 30)`} />
        ))}
        <circle cx="30" cy="30" r="9" fill="#fbe3c6" />
      </svg>
    );
  if (kind === "cherry")
    return (
      <svg viewBox="0 0 50 50" aria-hidden="true">
        <path d="M16 32Q20 10 36 6Q30 20 34 34" fill="none" stroke="#5f8a4a" strokeWidth="2.4" />
        <path d="M36 6q10-2 10 8-9 2-10-8Z" fill="#7fae5f" />
        <circle cx="15" cy="37" r="9" fill="#d9435a" />
        <circle cx="35" cy="39" r="9" fill="#c22f49" />
        <path d="M11 34q2-3 5-2M31 36q2-3 5-2" stroke="#ffc2cb" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 50 50" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((turn) => (
        <ellipse key={turn} cx="25" cy="12" rx="8.5" ry="11" fill="#f7b7cf" stroke="#fff" strokeWidth="2" transform={`rotate(${turn} 25 25)`} />
      ))}
      <circle cx="25" cy="25" r="7" fill="#ffd76a" />
    </svg>
  );
}

export function Picture({ of }: { of: "tea" | "hills" | "window" }) {
  if (of === "tea")
    return (
      <svg viewBox="0 0 120 90" role="img" aria-label="A cup of tea on a pink cloth">
        <rect width="120" height="90" fill="#f1d9d2" />
        <ellipse cx="60" cy="52" rx="38" ry="30" fill="#fffaf3" />
        <circle cx="60" cy="48" r="24" fill="#e9e1d6" />
        <circle cx="60" cy="48" r="19" fill="#a8bd6a" />
        <path d="M60 41c9-8 18 4 0 15-18-11-9-23 0-15Z" fill="#eef3d4" />
        <path d="M83 42q15 0 10 11-4 6-13 3" fill="none" stroke="#e9e1d6" strokeWidth="6" />
      </svg>
    );
  if (of === "hills")
    return (
      <svg viewBox="0 0 120 90" role="img" aria-label="Green hills under a pale sky">
        <rect width="120" height="90" fill="#bfdcf2" />
        <circle cx="92" cy="22" r="11" fill="#fff1b8" />
        <path d="M0 58Q30 30 62 56T120 48V90H0Z" fill="#8fb27a" />
        <path d="M0 72Q40 52 76 72T120 68V90H0Z" fill="#628a56" />
        <path d="M28 24q6-9 15-3 9-3 11 6H24q0-3 4-3Z" fill="#fff" />
      </svg>
    );
  return (
    <svg viewBox="0 0 120 90" role="img" aria-label="Evening light through a window with a plant">
      <rect width="120" height="90" fill="#6b5a7e" />
      <rect x="22" y="10" width="76" height="62" fill="#f6b98f" />
      <circle cx="60" cy="52" r="15" fill="#fbe0a6" />
      <path d="M22 62q38-14 76 0v10H22Z" fill="#a8667f" />
      <path d="M60 10v62M22 40h76" stroke="#f4ece4" strokeWidth="4" />
      <path d="M92 90V70q-12-2-14-14 14-2 14 12 0-18 16-18 0 18-14 20v20Z" fill="#4f7a58" />
    </svg>
  );
}
