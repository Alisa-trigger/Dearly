import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[900px] flex-col justify-center px-4 py-8">
      <div className="grid shadow-xl shadow-plum/10 md:grid-cols-2">
        <div className="flex flex-col justify-center bg-plum px-8 py-8 shadow-[inset_-14px_0_22px_-14px_#0007] md:py-16 [&_a]:text-5xl [&_a]:text-ivory">
          <Brand />
          <p className="mt-2 font-display text-2xl text-blush italic">A little world between people.</p>
        </div>
        <div className="border border-line bg-paper p-8">{children}</div>
      </div>
    </main>
  );
}
