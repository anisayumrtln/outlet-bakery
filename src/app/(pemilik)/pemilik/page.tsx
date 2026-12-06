import { OwnerSummaryView } from "@/components/pemilik/OwnerSummaryView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function PemilikPage() {
  return (
    <RoleGuard requiredRole="owner">
      <OwnerSummaryView />
    </RoleGuard>
  );
}
