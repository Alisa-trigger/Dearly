/** Dearly's own illustration for a day without a photo. */
export function DayArt() {
  const flowers = Array.from({ length: 240 }, (_, i) => {
    // Scattered the same way every time, so server and browser draw the same picture.
    const spread = (n: number) => { const v = Math.sin(i * n) * 43758.5453; return v - Math.floor(v); };
    const y = 168 + Math.round(spread(12.9898) * 87);
    return <circle key={i} cx={Math.round(spread(78.233) * 207)} cy={y} r={0.8 + (y - 168) / 40} fill={i % 5 ? "#fbd23c" : "#fff3b0"} />;
  });
  return (
    <svg viewBox="0 0 207 255" role="img" aria-label="Someone standing in a field of flowers under a big cloud">
      <rect width="207" height="255" fill="#8cc2ee" />
      <g fill="#fff">
        {[[118, 62, 38], [150, 92, 36], [95, 100, 34], [124, 118, 38], [68, 124, 22], [170, 126, 24]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
      </g>
      <rect y="136" width="207" height="34" fill="#3f86c4" />
      <path d="M0 166Q60 150 120 164T207 158V255H0Z" fill="#5f8a3c" />
      {flowers}
      <path d="M96 150q6-6 10 0l8 30q-12 6-24 0Z" fill="#e8806a" />
      <circle cx="101" cy="142" r="7" fill="#f3c9a8" />
      <path d="M95 141q2-12 13-6l7 9-8-2Z" fill="#6b3b28" />
    </svg>
  );
}
