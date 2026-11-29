import { AppShell } from "@/components/app-shell";

export default function DiaryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AppShell>{children}</AppShell>;
}
