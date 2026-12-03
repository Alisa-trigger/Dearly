import { DeskShell } from "@/components/desk/desk-shell";

export default function DiaryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <DeskShell>{children}</DeskShell>;
}
