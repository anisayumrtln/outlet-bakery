"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { QuantityStepper } from "@/components/ui/Stepper";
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
      <div className="w-full bakery-pattern-bg min-h-[70vh] py-10 px-4">
        <div className="max-w-[880px] mx-auto">
          <Card>
            <p className="text-[var(--bakery-muted)] m-0">Memuat detail produk...</p>
          </Card>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="w-full bakery-pattern-bg min-h-[70vh] py-10 px-4">
        <div className="max-w-[640px] mx-auto">
          <Card className="space-y-4">
            <h1 className="font-display text-[32px] font-bold">
              Produk tidak ditemukan
            </h1>
            <p className="text-[var(--bakery-muted)] m-0">
              Produk mungkin sudah tidak tersedia di katalog.
            </p>
            <Button href="/menu" variant="outline" size="sm">
              ← Kembali ke daftar menu
            </Button>
          </Card>
        </div>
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
    <div className="w-full bakery-pattern-bg min-h-[calc(100vh-76px)] py-8 sm:py-12">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-5">
        <Button href="/menu" variant="outline" size="sm">
          ← Kembali ke daftar menu
        </Button>

        <Card padding="lg" className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-6">
            <ProductThumbnail
              product={product}
              className="aspect-[4/3] w-full rounded-[18px] border-2 border-[var(--bakery-ink)]"
              sizes="(max-width: 768px) 100vw, 440px"
            />
          </div>

          <div className="md:col-span-6 space-y-4">
            <div>
              <Badge tone="pastel">{product.category}</Badge>
              <h1 className="font-display text-[38px] sm:text-[42px] font-bold leading-tight mt-2 text-[var(--bakery-ink)]">
                {product.name}
              </h1>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <strong className="font-display text-[32px] text-[var(--bakery-caramel)] tabular-nums">
                  {formatRupiah(product.price)}
                </strong>
                <Badge
                  tone={
                    stockInfo.isOutOfStock
                      ? "danger"
                      : stockInfo.isOk
                        ? "primary"
                        : "pastel"
                  }
                >
                  {stockInfo.isOutOfStock
                    ? "Stok habis"
                    : `${stockInfo.label} · Sisa ${product.stock_left} pcs`}
                </Badge>
              </div>
            </div>

            <p className="text-[var(--bakery-muted)] text-sm leading-relaxed m-0">
              {product.description ||
                "Roti dan pastry segar dipanggang setiap hari di dapur Outlet Bakery."}
            </p>

            <div className="pt-3 border-t-2 border-dashed border-[var(--bakery-ink)]/20 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">Jumlah:</span>
                <QuantityStepper
                  value={qty}
                  min={1}
                  max={Math.max(1, product.stock_left)}
                  itemName={product.name}
                  disabled={stockInfo.isOutOfStock}
                  onDecrement={() => setQty((q) => Math.max(1, q - 1))}
                  onIncrement={() =>
                    setQty((q) => Math.min(product.stock_left, q + 1))
                  }
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={stockInfo.isOutOfStock}
                  onClick={() => handleAddToCart(false)}
                  className="flex-1"
                >
                  + Tambah ke Keranjang
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  disabled={stockInfo.isOutOfStock}
                  onClick={() => handleAddToCart(true)}
                  className="flex-1"
                >
                  {stockInfo.isOutOfStock ? "Stok Habis" : "Pesan Sekarang"}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
