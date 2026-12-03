import { DeskShell } from "@/components/desk/desk-shell";

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <DeskShell>{children}</DeskShell>;
}
