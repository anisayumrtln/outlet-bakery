import { OwnerProductsView } from "@/components/pemilik/OwnerProductsView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function PemilikProdukPage() {
  return (
    <RoleGuard requiredRole="owner">
      <OwnerProductsView />
    </RoleGuard>
  );
}
