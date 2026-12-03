import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[900px] flex-col justify-center px-4 py-8">
      <div className="grid items-center gap-6 md:grid-cols-2">
        <div className="flex -rotate-1 flex-col justify-center rounded-[3px_3px_22px_3px] bg-[#f2d3ce] px-8 py-8 shadow-lg md:py-16 [&_a]:text-5xl">
          <Brand />
          <p className="mt-2 font-hand text-2xl">A little world between people.</p>
        </div>
        <div className="sheet !p-8">{children}</div>
      </div>
    </main>
  );
}
