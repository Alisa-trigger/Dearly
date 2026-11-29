import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="font-display text-2xl font-semibold text-plum">
      Dearly <span aria-hidden className="text-rose">♥</span>
    </Link>
  );
}
