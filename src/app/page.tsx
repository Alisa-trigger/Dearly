import Link from "next/link";
import { Brand } from "@/components/brand";

const AREAS = [
  { title: "My Diary", text: "A private journal that only you can read.", state: "Available" },
  { title: "Our Diary", text: "An open book where two people write side by side.", state: "Being built" },
  { title: "Our Memories", text: "Ask about a moment and see where it was written.", state: "Being built" },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1040px] px-4 py-6">
      <header className="flex items-center justify-between">
        <Brand />
        <Link href="/login" className="link">Sign in</Link>
      </header>
      <main className="mt-10 grid gap-10 md:grid-cols-[1fr_1fr]">
        <section className="bg-plum px-8 py-14 text-ivory shadow-[inset_14px_0_0_#0002]">
          <h1 className="text-5xl text-ivory">More than a diary.</h1>
          <p className="mt-3 font-display text-2xl text-blush italic">A little world between people.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn bg-paper text-plum hover:bg-blush">Create an account</Link>
            <Link href="/login" className="btn border border-blush bg-transparent">I have an account</Link>
          </div>
        </section>
        <ul>
          {AREAS.map((area) => (
            <li key={area.title} className="border-b border-line py-5">
              <p className="tag">{area.state}</p>
              <h2 className="mt-1">{area.title}</h2>
              <p className="text-muted">{area.text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
