import "@/components/pelanggan/pelanggan.css";
import { CustomerShell } from "@/components/pelanggan/CustomerShell";

export default function PelangganLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CustomerShell>{children}</CustomerShell>;
}
