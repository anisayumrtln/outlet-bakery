import { Suspense } from "react";
import { ProductDetailView } from "@/components/pelanggan/ProductDetailView";

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailView productId={id} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="ob-card max-w-[820px] mx-auto">
          <p className="text-[var(--mut)] m-0">Memuat detail produk...</p>
        </div>
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
