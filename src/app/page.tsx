import Link from "next/link";
import { Brand } from "@/components/brand";
import { FeatureCards } from "@/components/feature-cards";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <header className="flex items-center justify-between">
        <Brand />
        <Link href="/login" className="link">Sign in</Link>
      </header>
      <main>
        <section className="my-10 rounded-3xl bg-gradient-to-br from-blush to-cream px-6 py-14 text-center">
          <h1 className="text-4xl font-semibold text-plum sm:text-5xl">More than a diary.</h1>
          <p className="mt-3 font-display text-xl text-rose">A little world between people.</p>
          <p className="mx-auto mt-4 max-w-md text-muted">
            Write, remember and stay close to the people who matter.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn">Create an account</Link>
            <Link href="/login" className="btn-outline">I have an account</Link>
          </div>
        </section>
        <FeatureCards />
      </main>
    </div>
  );
}
