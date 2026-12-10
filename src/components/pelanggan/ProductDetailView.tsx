"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { apiFetch } from "@/lib/api/laravelClient";
import { formatRupiah, getStockStatus } from "@/lib/format";
import type { Product } from "@/types/bakery";

export function ProductDetailView({ productId }: { productId: string }) {
  const router = useRouter();
  const { products, addOnlineStarterItem, showToast } = useBakery();

  const cached = products.find((p) => p.id === productId) ?? null;
  const [product, setProduct] = useState<Product | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [notFound, setNotFound] = useState(false);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await apiFetch<{ product: Product }>(
          `/api/v1/products/${productId}`
        );
        if (mounted) {
          setProduct(res.product);
          setNotFound(false);
        }
      } catch {
        if (mounted && !cached) setNotFound(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [cached, productId]);

  if (loading) {
    return (
      <div className="ob-card max-w-[820px] mx-auto">
        <p className="text-[var(--mut)] m-0">Memuat detail produk...</p>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="ob-card max-w-[640px] mx-auto space-y-3">
        <h1 className="text-[28px] font-bold">Produk tidak ditemukan</h1>
        <p className="text-[var(--mut)] m-0">
          Produk mungkin sudah tidak tersedia di katalog.
        </p>
        <Link href="/menu" className="ob-chip inline-flex no-underline">
          ← Kembali ke menu
        </Link>
      </div>
    );
  }

  const stockInfo = getStockStatus(product.stock_left);

  const handleAddToCart = (goToCheckout: boolean) => {
    if (stockInfo.isOutOfStock) return;
    addOnlineStarterItem(product.id, qty);
    showToast(`${qty} x ${product.name} masuk ke keranjang`);
    if (goToCheckout) {
      router.push("/pesan");
    }
  };

  return (
    <div className="max-w-[900px] mx-auto space-y-4">
      <Link href="/menu" className="ob-chip inline-flex text-xs no-underline">
        ← Kembali ke katalog menu
      </Link>

      <article className="ob-card !p-5 sm:!p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-6">
          <ProductThumbnail
            product={product}
            className="aspect-[4/3] w-full rounded-[18px]"
            sizes="(max-width: 768px) 100vw, 440px"
          />
        </div>

        <div className="md:col-span-6 space-y-4">
          <div>
            <span className="ob-tag">{product.category}</span>
            <h1 className="text-[36px] font-bold leading-tight mt-2">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <strong className="font-display text-[30px] text-[var(--acc)] tabular-nums">
                {formatRupiah(product.price)}
              </strong>
              <span className={`ob-tag ${stockInfo.isOk ? "ok" : ""}`}>
                {stockInfo.isOutOfStock
                  ? "Stok habis"
                  : `${stockInfo.label} · Sisa ${product.stock_left} pcs`}
              </span>
            </div>
          </div>

          <p className="text-[var(--mut)] text-sm leading-relaxed m-0">
            {product.description ||
              "Roti dan pastry segar dipanggang setiap hari di dapur Outlet Bakery."}
          </p>

          <div className="pt-2 border-t border-[var(--line)] space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">Jumlah:</span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={qty <= 1 || stockInfo.isOutOfStock}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-full border border-[var(--acc)] bg-[var(--card)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
                >
                  −
                </button>
                <span className="min-w-[24px] text-center font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={stockInfo.isOutOfStock || qty >= product.stock_left}
                  onClick={() => setQty((q) => Math.min(product.stock_left, q + 1))}
                  className="w-9 h-9 rounded-full border border-[var(--acc)] bg-[var(--acc)] text-white cursor-pointer disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={stockInfo.isOutOfStock}
                onClick={() => handleAddToCart(false)}
                className="ob-btn alt !mt-0 flex-1"
              >
                + Tambah ke Keranjang
              </button>
              <button
                type="button"
                disabled={stockInfo.isOutOfStock}
                onClick={() => handleAddToCart(true)}
                className="ob-btn !mt-0 flex-1"
              >
                {stockInfo.isOutOfStock ? "Stok Habis" : "Pesan Sekarang"}
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
