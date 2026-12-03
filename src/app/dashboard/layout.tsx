import { DeskShell } from "@/components/desk/desk-shell";

/** Today has its own bar down the side, so it does not use the shared top header. */
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <DeskShell bare>{children}</DeskShell>;
}
