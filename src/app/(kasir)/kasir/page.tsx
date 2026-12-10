
import { PosView } from "@/components/kasir/PosView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function KasirPage() {
  return (
    <RoleGuard requiredRole="cashier">
      <PosView />
    </RoleGuard>
  );
}
