import { OwnerEmployeesView } from "@/components/pemilik/OwnerEmployeesView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function PemilikKaryawanPage() {
  return (
    <RoleGuard requiredRole="owner">
      <OwnerEmployeesView />
    </RoleGuard>
  );
}
