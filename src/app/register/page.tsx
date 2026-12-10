import { Suspense } from "react";
import { RegisterView } from "@/components/shared/RegisterView";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-5">
          <div className="ob-card w-full max-w-[460px]">
            <p className="text-[var(--mut)] m-0">Memuat halaman pendaftaran...</p>
          </div>
        </div>
      }
    >
      <RegisterView />
    </Suspense>
  );
}
