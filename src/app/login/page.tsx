import { Suspense } from "react";
import { LoginView } from "@/components/shared/LoginView";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-5">
          <div className="ob-card w-full max-w-[440px]">
            <p className="text-[var(--mut)] m-0">Memuat halaman login...</p>
          </div>
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
