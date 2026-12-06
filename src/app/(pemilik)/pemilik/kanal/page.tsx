import { OnlineChannelView } from "@/components/pemilik/OnlineChannelView";
import { RoleGuard } from "@/components/shared/RoleGuard";

export default function PemilikKanalPage() {
  return (
    <RoleGuard requiredRole="owner">
      <OnlineChannelView />
    </RoleGuard>
  );
}
