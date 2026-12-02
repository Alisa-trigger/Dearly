"use client";

import { useActionState, useMemo, useState } from "react";
import { Creature } from "./creature";
import { saveCompanion, type SaveState } from "./actions";
import { BODIES, EARS, EXPRESSIONS, EYES, GLASSES, HATS, MARKINGS, NECKS, PALETTE, SPECIES, TAILS, TRAITS, UNLOCKS, WINGS, type Expression, type TraitGroup, unlockedBy } from "./parts";
import { defaultConfig, type Companion, type CreatureConfig } from "./schema";
import { react } from "./voice";

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TABS = ["Creature", "Colours", "Parts", "Accessories", "Personality", "Name"] as const;

function Chips<T extends string>({ name, value, options, onPick, locked }: { name: string; value: T; options: readonly T[]; onPick: (v: T) => void; locked?: (v: T) => string | null }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const why = locked?.(o) ?? null;
        return (
          <button key={o} type="button" role="radio" aria-checked={value === o} disabled={!!why} title={why ?? undefined} onClick={() => onPick(o)}
            className={`border-2 border-edge px-2.5 py-1 text-sm font-bold ${value === o ? "bg-plum text-white shadow-[3px_3px_0_var(--color-edge)]" : "bg-paper hover:bg-blush"} disabled:opacity-50`}>
            {label(o)}{why ? " 🔒" : ""}
          </button>
        );
      })}
    </div>
  );
}

function Swatches({ name, value, colors, onPick }: { name: string; value: string; colors: readonly string[]; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={name}>
      {colors.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={`${name} ${c}`} onClick={() => onPick(c)}
          className={`h-8 w-8 border-2 border-edge ${value === c ? "shadow-[3px_3px_0_var(--color-edge)] outline outline-2 outline-offset-2 outline-plum" : ""}`} style={{ background: c }} />
      ))}
      <input type="color" aria-label={`Pick your own ${name} colour`} value={value} onChange={(e) => onPick(e.target.value)} className="h-8 w-10 cursor-pointer border-2 border-edge bg-paper" />
    </div>
  );
}

export function CompanionCreator({ initial, entries, hasSaved }: { initial: Companion | null; entries: number; hasSaved: boolean }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [species, setSpecies] = useState<string>(initial?.species ?? "chick");
  const [config, setConfig] = useState<CreatureConfig>(initial?.config ?? defaultConfig("chick"));
  const [tab, setTab] = useState<(typeof TABS)[number]>("Creature");
  const [expression, setExpression] = useState<Expression>("neutral");
  const [said, setSaid] = useState<string | null>(null);
  const [state, action, pending] = useActionState<SaveState, FormData>(saveCompanion, {});

  const set = <K extends keyof CreatureConfig>(key: K, value: CreatureConfig[K]) => setConfig((c) => ({ ...c, [key]: value }));
  const lock = (item: string) => (item in UNLOCKS && !unlockedBy(item, entries) ? `Write ${UNLOCKS[item]} diary entries to unlock` : null);
  const payload = useMemo(() => JSON.stringify({ name, species, config }), [name, species, config]);

  function chooseSpecies(id: string) {
    // A new creature form brings its own starting look; the person's name and personality stay.
    setSpecies(id);
    setConfig((c) => ({ ...defaultConfig(id), traits: c.traits }));
  }
  function hear() {
    const r = react("preview", config.traits, Math.random(), { last: said });
    setSaid(r.line);
    setExpression(r.expression);
  }

  return (
    <form action={action} className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
      <input type="hidden" name="companion" value={payload} />
      <div className="sheet self-start md:sticky md:top-4">
        <div className="flex justify-center py-2"><Creature config={config} species={species} expression={expression} animated size={220} label={name ? `${name}, your companion` : "Your companion"} /></div>
        <p className="mt-1 text-center text-lg font-bold">{name || "Unnamed"}</p>
        {said && <p role="status" className="notice mt-2 text-sm">{said}</p>}
        <div className="mt-3 flex flex-wrap justify-center gap-1" role="group" aria-label="Try an expression">
          {EXPRESSIONS.map((x) => (
            <button key={x} type="button" aria-pressed={expression === x} onClick={() => setExpression(x)}
              className={`border-2 border-edge px-2 py-0.5 text-xs font-bold ${expression === x ? "bg-plum text-white" : "bg-paper hover:bg-blush"}`}>{label(x)}</button>
          ))}
        </div>
        <button type="button" className="btn-outline mt-3 w-full" onClick={hear}>Hear it say hello</button>
      </div>

      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="Customise" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`border-2 border-edge px-3 py-1 text-sm font-bold ${tab === t ? "bg-plum text-white shadow-[3px_3px_0_var(--color-edge)]" : "bg-paper hover:bg-blush"}`}>{t}</button>
          ))}
        </div>

        <section className="sheet flex flex-col gap-4" role="tabpanel" aria-label={tab}>
          {tab === "Creature" && (
            <>
              <h2>Who is it?</h2>
              <div className="flex flex-wrap gap-3">
                {SPECIES.map((s) => (
                  <button key={s.id} type="button" aria-pressed={species === s.id} onClick={() => chooseSpecies(s.id)}
                    className={`flex flex-col items-center border-2 border-edge p-2 ${species === s.id ? "bg-blush shadow-[3px_3px_0_var(--color-edge)]" : "bg-paper hover:bg-blush"}`}>
                    <Creature config={{ ...defaultConfig(s.id), colors: { ...defaultConfig(s.id).colors } }} species={s.id} size={72} label={s.label} />
                    <span className="text-sm font-bold">{s.label}</span>
                  </button>
                ))}
              </div>
              <h3>Body shape</h3>
              <Chips name="Body shape" value={config.body} options={BODIES.map((b) => b.id)} onPick={(v) => set("body", v)} />
            </>
          )}
          {tab === "Colours" && (
            <>
              <h2>Colours</h2>
              {(["body", "cheeks", "outline", "accent"] as const).map((k) => (
                <div key={k}>
                  <h3 className="mb-1">{label(k === "accent" ? "accent (markings, hats, bows)" : k)}</h3>
                  <Swatches name={k} value={config.colors[k]} colors={PALETTE[k]} onPick={(v) => set("colors", { ...config.colors, [k]: v })} />
                </div>
              ))}
            </>
          )}
          {tab === "Parts" && (
            <>
              <h2>Parts</h2>
              {([["Ears", "ears", EARS], ["Tail", "tail", TAILS], ["Wings", "wings", WINGS], ["Markings", "marking", MARKINGS], ["Eyes", "eyes", EYES]] as const).map(([title, key, options]) => (
                <div key={key}><h3 className="mb-1">{title}</h3>
                  <Chips name={title} value={config[key] as string} options={options as readonly string[]} onPick={(v) => set(key, v as never)} />
                </div>
              ))}
            </>
          )}
          {tab === "Accessories" && (
            <>
              <h2>Accessories</h2>
              <p className="text-sm text-muted">You have written {entries} diary {entries === 1 ? "entry" : "entries"}. Some items unlock as you write.</p>
              {([["Hat", "hat", HATS], ["Glasses", "glasses", GLASSES], ["Neck", "neck", NECKS]] as const).map(([title, key, options]) => (
                <div key={key}><h3 className="mb-1">{title}</h3>
                  <Chips name={title} value={config[key] as string} options={options as readonly string[]} onPick={(v) => set(key, v as never)} locked={lock} />
                </div>
              ))}
            </>
          )}
          {tab === "Personality" && (
            <>
              <h2>Personality</h2>
              <p className="text-sm text-muted">These shape how it talks, moves and reacts. You can change them any time. They do not change what it can see.</p>
              {(Object.keys(TRAITS) as TraitGroup[]).map((group) => (
                <div key={group}><h3 className="mb-1">{TRAITS[group].label}</h3>
                  <Chips name={TRAITS[group].label} value={(config.traits[group] ?? "") as string} options={TRAITS[group].options as readonly string[]}
                    onPick={(v) => set("traits", { ...config.traits, [group]: config.traits[group] === v ? undefined : v })} />
                </div>
              ))}
            </>
          )}
          {tab === "Name" && (
            <>
              <h2>Name</h2>
              <label className="flex flex-col gap-1">
                <span className="text-sm font-semibold">What is it called?</span>
                <input className="input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoComplete="off" />
              </label>
            </>
          )}
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button className="btn" disabled={pending || !name.trim()}>{pending ? "Saving..." : hasSaved ? "Save changes" : "Meet your companion"}</button>
          {!name.trim() && <span className="text-sm text-muted">Give it a name first (Name tab).</span>}
        </div>
        <p role="alert" className="text-sm font-semibold text-red-700 empty:hidden">{state.error}</p>
      </div>
    </form>
  );
}
