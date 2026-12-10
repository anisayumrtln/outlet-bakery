"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah, getStockStatus } from "@/lib/format";

export function MenuView() {
  const router = useRouter();
  const {
    categories,
    products,
    productsLoading,
    addOnlineStarterItem,
    showToast,
  } = useBakery();

  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const categoryNames = ["Semua", ...categories.map((c) => c.name)];

  const filteredProducts = products.filter((product) => {
    if (!product.is_published) return false;
    const matchCategory =
      selectedCategory === "Semua" || product.category === selectedCategory;
    const matchQuery = product.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    return matchCategory && matchQuery;
  });

  const handleAddAndOrder = (productId: string, name: string) => {
    addOnlineStarterItem(productId);
    showToast(`${name} ditambahkan ke keranjang`);
  };

  if (productsLoading && products.length === 0) {
    return (
      <div className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat daftar menu...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-bold">Katalog Menu</h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Pilih roti, pastry, atau minuman segar dengan informasi ketersediaan stok real-time.
          </p>
        </div>

        <div className="sm:w-[260px]">
          <label htmlFor="menu-search" className="sr-only">
            Cari menu
          </label>
          <input
            id="menu-search"
            className="ob-input !min-h-[44px]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari menu roti..."
          />
        </div>
      </div>

      <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter kategori">
        {categoryNames.map((catName) => (
          <button
            key={catName}
            type="button"
            onClick={() => setSelectedCategory(catName)}
            className={`ob-chip !min-h-[42px] !px-4 ${
              selectedCategory === catName ? "on" : ""
            }`}
          >
            {catName}
          </button>
        ))}
      </div>

      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((product) => {
            const stockInfo = getStockStatus(product.stock_left);

            return (
              <article
                key={product.id}
                className="ob-card !p-3.5 !rounded-[20px] flex flex-col justify-between gap-3"
              >
                <div>
                  <Link href={`/menu/${product.id}`} className="block">
                    <ProductThumbnail
                      product={product}
                      className="aspect-[4/3] w-full rounded-[14px]"
                      sizes="(max-width: 640px) 100vw, 320px"
                    />
                  </Link>
                  <div className="mt-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--mut)]">
                      {product.category}
                    </span>
                    <Link
                      href={`/menu/${product.id}`}
                      className="text-[var(--ink)] no-underline hover:underline"
                    >
                      <h2 className="text-[22px] font-bold leading-snug mt-0.5">
                        {product.name}
                      </h2>
                    </Link>
                    {product.description && (
                      <p className="text-xs text-[var(--mut)] mt-1 mb-0 line-clamp-2">
                        {product.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[var(--line)]/60">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[var(--acc)] font-bold text-base tabular-nums">
                      {formatRupiah(product.price)}
                    </span>
                    <span className={`ob-tag ${stockInfo.isOk ? "ok" : ""}`}>
                      {stockInfo.isOutOfStock
                        ? "Habis"
                        : `${stockInfo.label} (${product.stock_left})`}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/menu/${product.id}`}
                      className="ob-chip !min-h-[42px] !px-3.5 text-xs no-underline"
                    >
                      Detail
                    </Link>
                    <button
                      type="button"
                      disabled={stockInfo.isOutOfStock}
                      onClick={() => {
                        handleAddAndOrder(product.id, product.name);
                        router.push("/pesan");
                      }}
                      className="ob-chip on !min-h-[42px] flex-1 text-xs"
                    >
                      {stockInfo.isOutOfStock ? "Stok habis" : "+ Pesan"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ob-card">
          <p className="text-[var(--mut)] m-0">
            Produk tidak ditemukan untuk kategori atau kata kunci ini.
          </p>
        </div>
      )}

      <div className="bg-[var(--soft)] rounded-[18px] p-[18px] mt-4">
        <strong className="block">Pesan dari rumah, ambil tanpa antre</strong>
        <p className="mt-1 mb-0 text-sm">
          Pilih jam ambil di toko (09.00–18.00 WIB) atau layanan antar kurir, lalu bayar lewat QRIS, E-wallet, atau Bayar di toko.
        </p>
      </div>
    </div>
  );
}
