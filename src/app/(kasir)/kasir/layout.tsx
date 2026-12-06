import "@/components/kasir/kasir.css";
import { CashierShell } from "@/components/kasir/CashierShell";

export default function KasirLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CashierShell>{children}</CashierShell>;
}
