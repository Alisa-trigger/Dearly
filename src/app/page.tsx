import Link from "next/link";
import { Brand } from "@/components/brand";

const AREAS = [
  { title: "My Diary", text: "A private journal that only you can read.", state: "Available" },
  { title: "Our Diary", text: "An open book where two people write side by side.", state: "Available" },
  { title: "Our Memories", text: "Ask about a moment and see where it was written.", state: "Available" },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1040px] px-4 py-6">
      <header className="flex items-center justify-between">
        <Brand />
        <Link href="/login" className="link">Sign in</Link>
      </header>
      <main className="mt-12">
        <h1 className="!text-5xl">More than a <em className="text-[#7a4a74] not-italic">diary.</em></h1>
        <p className="mt-2 font-hand text-2xl">A little world between people.</p>
        <p className="mt-6 flex flex-wrap gap-3">
          <Link href="/register" className="btn">Create an account</Link>
          <Link href="/login" className="btn-outline">I have an account</Link>
        </p>
        <ul className="mt-12 grid gap-6 sm:grid-cols-3">
          {AREAS.map((area, i) => (
            <li key={area.title} className={`rounded-[3px_3px_18px_3px] p-5 shadow-md transition hover:scale-[1.03] ${["-rotate-1 bg-[#f6e6c4]", "rotate-1 bg-[#e3d7e4]", "-rotate-[0.5deg] bg-[#dce5d5]"][i]}`}>
              <p className="text-xs font-bold tracking-wider uppercase opacity-60">{area.state}</p>
              <h2 className="mt-2">{area.title}</h2>
              <p className="mt-1 font-hand text-lg">{area.text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
