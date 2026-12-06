import { TodayOrdersView } from "@/components/kasir/TodayOrdersView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function KasirPesananPage() {
  return (
    <RoleGuard requiredRole="cashier">
      <TodayOrdersView />
    </RoleGuard>
  );
}
