import { Suspense } from "react";
import "@/components/kasir/kasir.css";
import { CashierShell } from "@/components/kasir/CashierShell";

export default function KasirLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <CashierShell>{children}</CashierShell>
    </Suspense>
  );
}
