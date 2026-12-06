import { StockProductionView } from "@/components/pemilik/StockProductionView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function PemilikStokPage() {
  return (
    <RoleGuard requiredRole="owner">
      <StockProductionView />
    </RoleGuard>
  );
}
