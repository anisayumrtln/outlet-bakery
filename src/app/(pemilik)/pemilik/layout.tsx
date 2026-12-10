import { Suspense } from "react";
import { OwnerShell } from "@/components/pemilik/OwnerShell";

export default function PemilikLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <OwnerShell>{children}</OwnerShell>
    </Suspense>
  );
}
