import { OwnerShell } from "@/components/pemilik/OwnerShell";

export default function PemilikLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <OwnerShell>{children}</OwnerShell>;
}
