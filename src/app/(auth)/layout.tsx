export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="mx-auto max-w-sm p-4">{children}</main>;
}
