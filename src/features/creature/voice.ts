/**
 * What a companion says. Pure and deterministic given a roll, with no access to any diary text,
 * event title or other private content: it only knows which kind of moment this is, plus
 * counts the caller chooses to pass. Traits decide the tone, the length and how often it speaks.
 */
import type { Expression } from "./parts";

export type Traits = { personality?: string; energy?: string; communication?: string; behaviour?: string };
export type Moment = "welcome" | "writing" | "saved" | "photo" | "lane" | "soon" | "shared" | "idle" | "preview";
export type Tone = "gentle" | "playful" | "quiet" | "curious" | "thoughtful" | "mischievous" | "encouraging";

/** One tone per companion, chosen from its traits. */
export function toneOf(t: Traits): Tone {
  if (t.personality === "gentle" || t.personality === "quiet" || t.personality === "playful" || t.personality === "curious" || t.personality === "thoughtful" || t.personality === "mischievous") {
    return t.personality;
  }
  if (t.personality === "energetic") return "playful";
  if (t.behaviour === "encouraging") return "encouraging";
  if (t.behaviour === "mischievous") return "mischievous";
  if (t.behaviour === "observant") return "curious";
  return "gentle";
}

const LINES: Record<Moment, Record<Tone, string[]>> = {
  welcome: {
    gentle: ["Hello. I'm glad you're here.", "Welcome back. No rush today."],
    playful: ["You're back! Hi hi hi!", "Oh! It's you! Let's do something nice."],
    quiet: ["...hi.", "Oh. Hello."],
    curious: ["Hello! What shall we find today?", "Hi! I wonder what you'll write about."],
    thoughtful: ["Welcome back. I hope today was kind to you.", "Hello. Take your time."],
    mischievous: ["Look who's back. I kept your seat warm.", "Psst. Hello."],
    encouraging: ["You came back. That's a good habit.", "Hi! Every page counts."],
  },
  writing: {
    gentle: ["I'll sit right here while you write.", "Take your time."],
    playful: ["Ooh, a blank page! Fun!", "I'll cheer from this corner."],
    quiet: ["...I'm here.", "I'll be quiet."],
    curious: ["I wonder what goes on this page.", "Is it a good day to write?"],
    thoughtful: ["Write what feels true.", "There's no wrong way to start."],
    mischievous: ["I won't peek. Much.", "Write something brave."],
    encouraging: ["You've got this.", "One sentence is enough to begin."],
  },
  saved: {
    gentle: ["That's kept safe now.", "Saved. Thank you for sharing it with the page."],
    playful: ["Saved! Yay!", "A new memory! Hooray!"],
    quiet: ["Saved.", "...kept."],
    curious: ["Another memory, tucked away.", "I like that one. Whatever it was."],
    thoughtful: ["Some days are worth keeping.", "That one will be nice to find later."],
    mischievous: ["Locked away. Our little secret.", "Safe with me. Probably."],
    encouraging: ["Well done for writing it down.", "That took care. Proud of you."],
  },
  photo: {
    gentle: ["What a lovely keepsake.", "I'll keep an eye on it."],
    playful: ["A photo! Let me see!", "Ooh, pretty!"],
    quiet: ["...nice.", "Mm."],
    curious: ["Where was this one taken?", "I'd like to hear the story."],
    thoughtful: ["Pictures hold more than we notice.", "A good one to keep."],
    mischievous: ["Is that your best side?", "Framed it in my head."],
    encouraging: ["Great addition!", "Memories look good with photos."],
  },
  lane: {
    gentle: ["Let's walk through them slowly.", "So many days, all yours."],
    playful: ["Memory lane! Let's go!", "Race you to last spring!"],
    quiet: ["...I'll walk with you.", "Quietly, now."],
    curious: ["Look how things changed.", "I wonder what we'll find."],
    thoughtful: ["It's good to look back, gently.", "You've come a long way."],
    mischievous: ["Let's see what you forgot.", "Any embarrassing ones? Kidding."],
    encouraging: ["Look how much you've kept.", "You've done a lot."],
  },
  soon: {
    gentle: ["{what}. Just a soft reminder.", "{what}. You've got time."],
    playful: ["{what}! Exciting!", "{what}! Get ready!"],
    quiet: ["{what}.", "...{what}."],
    curious: ["{what}. Will you be ready?", "{what}. Want to look at it?"],
    thoughtful: ["{what}. Worth a moment's thought.", "{what}. Maybe plan a little."],
    mischievous: ["{what}. Don't forget. I will remind you again.", "{what}. Tick tock."],
    encouraging: ["{what}. You can do it.", "{what}. You're prepared."],
  },
  shared: {
    gentle: ["Writing together is nice.", "I'll keep out of the way."],
    playful: ["A shared book! Fun!", "Two pages, two friends."],
    quiet: ["...", "Together."],
    curious: ["I wonder what they'll write.", "Two voices on one spread."],
    thoughtful: ["Shared pages are a kind of gift.", "Be kind and honest."],
    mischievous: ["I promise I'm not reading over anyone's shoulder.", "Behave, you two."],
    encouraging: ["Making memories together is great.", "Your words matter here."],
  },
  idle: {
    gentle: ["Resting my eyes for a bit.", "It's calm here."],
    playful: ["Bored! Wanna write something?", "I made a tiny hat out of nothing."],
    quiet: ["...", "Zzz."],
    curious: ["I wonder what's behind that door.", "Exploring a little."],
    thoughtful: ["Just thinking.", "A quiet moment."],
    mischievous: ["I may have moved your pen.", "Heh."],
    encouraging: ["Whenever you're ready.", "No pressure."],
  },
  preview: {
    gentle: ["Hello. This is how I'd say hi.", "I'll be gentle with your pages."],
    playful: ["Hi hi hi! This is me!", "Let's be friends!"],
    quiet: ["...hi. That's me.", "I'm here."],
    curious: ["Hello! What shall we explore?", "Hi! What's your name?"],
    thoughtful: ["Hello. I'll be thoughtful with you.", "Nice to meet you."],
    mischievous: ["Hi. I behave. Mostly.", "Psst. Hello."],
    encouraging: ["Hi! I'll cheer you on.", "Let's do this."],
  },
};

const EXPRESSION: Record<Moment, Record<Tone, Expression>> = {
  welcome: { gentle: "happy", playful: "happy", quiet: "neutral", curious: "surprised", thoughtful: "neutral", mischievous: "happy", encouraging: "happy" },
  writing: { gentle: "neutral", playful: "happy", quiet: "neutral", curious: "thinking", thoughtful: "thinking", mischievous: "happy", encouraging: "happy" },
  saved: { gentle: "happy", playful: "surprised", quiet: "neutral", curious: "happy", thoughtful: "happy", mischievous: "happy", encouraging: "happy" },
  photo: { gentle: "happy", playful: "surprised", quiet: "neutral", curious: "surprised", thoughtful: "thinking", mischievous: "happy", encouraging: "happy" },
  lane: { gentle: "neutral", playful: "happy", quiet: "neutral", curious: "surprised", thoughtful: "thinking", mischievous: "happy", encouraging: "happy" },
  soon: { gentle: "neutral", playful: "surprised", quiet: "neutral", curious: "thinking", thoughtful: "thinking", mischievous: "happy", encouraging: "happy" },
  shared: { gentle: "neutral", playful: "happy", quiet: "neutral", curious: "thinking", thoughtful: "neutral", mischievous: "happy", encouraging: "happy" },
  idle: { gentle: "sleepy", playful: "neutral", quiet: "sleepy", curious: "thinking", thoughtful: "thinking", mischievous: "happy", encouraging: "neutral" },
  preview: { gentle: "happy", playful: "happy", quiet: "neutral", curious: "surprised", thoughtful: "happy", mischievous: "happy", encouraging: "happy" },
};

export type Reaction = { line: string | null; expression: Expression };

/**
 * `roll` is a number in [0, 1) the caller supplies, so tests are exact. `last` is the line said
 * just before, so the same words are never repeated back to back. `what` fills the "soon" lines
 * with a count such as "2 things today", never a title.
 */
export function react(moment: Moment, traits: Traits, roll: number, opts: { last?: string | null; what?: string } = {}): Reaction {
  const tone = toneOf(traits);
  const expression: Expression = traits.energy === "sleepy" && moment === "idle" ? "sleepy" : EXPRESSION[moment][tone];
  // A reserved companion speaks only some of the time (never when the person asked, i.e. preview).
  const chance = moment === "preview" ? 1 : traits.communication === "reserved" ? 0.35 : traits.communication === "talkative" ? 0.95 : 0.7;
  if (roll >= chance) return { line: null, expression };
  const pool = LINES[moment][tone].map((l) => l.replace("{what}", opts.what ?? "Something is coming up")).filter((l) => l !== opts.last);
  const pickAt = Math.floor((roll / chance) * pool.length) % pool.length;
  let line = pool[pickAt] ?? null;
  if (line && traits.communication === "talkative" && moment !== "soon" && moment !== "idle") {
    const extra = LINES.welcome[tone][0];
    if (extra !== line && moment !== "welcome") line = `${line} ${extra}`;
  }
  return { line, expression };
}

/** How the companion paces itself: at most one line every 90 s, a moment not twice in 10 min, six per visit. */
export type Pace = { lastAt: number; said: number; moments: Record<string, number> };
export const freshPace = (): Pace => ({ lastAt: 0, said: 0, moments: {} });
export function mayTalk(pace: Pace, moment: Moment, now: number): boolean {
  if (moment === "preview") return true;
  if (pace.said >= 6 || now - pace.lastAt < 90_000) return false;
  return now - (pace.moments[moment] ?? 0) >= 600_000;
}
export function spoke(pace: Pace, moment: Moment, now: number): Pace {
  return { lastAt: now, said: pace.said + 1, moments: { ...pace.moments, [moment]: now } };
}

/** The count line for upcoming events, with no titles. */
export function soonWhat(today: number, tomorrow: number): string | null {
  const parts = [today > 0 ? `${today} ${today === 1 ? "thing" : "things"} today` : null, tomorrow > 0 ? `${tomorrow} ${tomorrow === 1 ? "thing" : "things"} tomorrow` : null].filter(Boolean);
  return parts.length ? parts.join(" and ") : null;
}
