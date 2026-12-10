import { OwnerTransactionsView } from "@/components/pemilik/OwnerTransactionsView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function PemilikTransaksiPage() {
  return (
    <RoleGuard requiredRole="owner">
      <OwnerTransactionsView />
    </RoleGuard>
  );
}
