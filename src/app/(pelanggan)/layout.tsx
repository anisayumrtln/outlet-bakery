import { Suspense } from "react";
import "@/components/pelanggan/pelanggan.css";
import { CustomerShell } from "@/components/pelanggan/CustomerShell";

export default function PelangganLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <CustomerShell>{children}</CustomerShell>
    </Suspense>
  );
}
