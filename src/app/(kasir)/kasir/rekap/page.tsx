import { DailyRecapView } from "@/components/kasir/DailyRecapView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function KasirRekapPage() {
  return (
    <RoleGuard requiredRole="cashier">
      <DailyRecapView />
    </RoleGuard>
  );
}
