const FEATURES = [
  { title: "My Diary", text: "A private place to write what matters to you." },
  { title: "Our Memories", text: "Shared spaces for the people you love." },
  { title: "Memory Finder", text: "Ask about a moment and see where you wrote it." },
];

/** Describes planned features. Deliberately not clickable until they exist. */
export function FeatureCards({ omit }: { omit?: string }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {FEATURES.filter((feature) => feature.title !== omit).map((feature) => (
        <li key={feature.title} className="card">
          <span className="badge">{feature.title === "My Diary" ? "Private" : "Coming soon"}</span>
          <h2 className="mt-3 text-lg font-semibold text-plum">{feature.title}</h2>
          <p className="mt-1 text-sm text-muted">{feature.text}</p>
        </li>
      ))}
    </ul>
  );
}
