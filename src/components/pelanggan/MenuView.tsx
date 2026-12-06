"use client";

import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { FALLBACK_PRODUCTS } from "@/lib/fallbackData";
import { formatRupiah, getStockStatus } from "@/lib/format";

export function MenuView() {
  const router = useRouter();
  const { products, productsLoading, addOnlineStarterItem } = useBakery();

  const sourceProducts =
    products.length > 0 ? products : productsLoading ? [] : FALLBACK_PRODUCTS;

  const bakeryItems = sourceProducts.filter(
    (product) => product.is_published && product.category !== "Minuman"
  );

  const handleOrder = (productId: string) => {
    addOnlineStarterItem(productId);
    router.push("/pesan");
  };

  if (productsLoading && products.length === 0) {
    return (
      <div className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat daftar menu...</p>
      </div>
    );
  }

  return (
    <div>
      {bakeryItems.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
          {bakeryItems.map((product) => {
            const stockInfo = getStockStatus(product.stock_left);

            return (
              <article key={product.id} className="ob-card !p-2.5 !rounded-[18px]">
                <ProductThumbnail
                  product={product}
                  className="aspect-[4/3] w-full rounded-[12px]"
                  sizes="(max-width: 640px) 50vw, 220px"
                />
                <p className="mt-2 mb-1 font-medium min-h-[42px]">{product.name}</p>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[var(--acc)] font-semibold">
                    {formatRupiah(product.price)}
                  </span>
                  <span className={`ob-tag ${stockInfo.isOk ? "ok" : ""}`}>
                    {stockInfo.label}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={stockInfo.isOutOfStock}
                  onClick={() => handleOrder(product.id)}
                  className="ob-chip w-full mt-2"
                >
                  {stockInfo.isOutOfStock ? "Stok habis" : "Pesan"}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ob-card">
          <p className="text-[var(--mut)] m-0">
            Belum ada produk yang tersedia di katalog online saat ini.
          </p>
        </div>
      )}

      <div className="bg-[var(--soft)] rounded-[18px] p-[18px] mt-4">
        <strong className="block">Pesan dari rumah, ambil tanpa antre</strong>
        <p className="mt-1 mb-0">
          Pilih jam ambil 15.00-18.00, lalu bayar lewat QRIS atau di toko.
        </p>
      </div>
    </div>
  );
}
