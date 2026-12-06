"use client";

import { useState } from "react";
import { PaymentModal } from "@/components/kasir/PaymentModal";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah } from "@/lib/format";
import type { ProductCategory } from "@/types/bakery";

type FilterCategory = "Semua" | ProductCategory;

const CATEGORIES: FilterCategory[] = ["Semua", "Roti", "Pastry", "Minuman"];

export function PosView() {
  const {
    products,
    productsLoading,
    posCart,
    posCartItems,
    posCartTotal,
    posCartItemCount,
    addPosItem,
    decPosItem,
    removePosItem,
    clearPosCart,
  } = useBakery();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>("Semua");
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "Semua" || product.category === selectedCategory;
    const matchesQuery = product.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_340px] lg:grid-cols-[1fr_370px] gap-4 items-start">
      {/* Kiri: Pencarian, Kategori, dan Grid Produk */}
      <section aria-label="Daftar produk kasir">
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center mb-3">
          <div className="flex-1">
            <label htmlFor="pos-search" className="sr-only">
              Cari produk
            </label>
            <input
              id="pos-search"
              className="ob-input !min-h-[44px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari roti, pastry, atau minuman..."
              aria-label="Cari produk"
            />
          </div>
        </div>

        <div
          className="flex gap-2 mb-3 flex-wrap"
          role="group"
          aria-label="Filter kategori"
        >
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`ob-chip !min-h-[44px] !px-5 ${
                selectedCategory === category ? "on" : ""
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {productsLoading && products.length === 0 ? (
          <div className="ob-card">
            <p className="text-[var(--mut)] m-0">Memuat daftar produk...</p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredProducts.map((product) => {
              const isOut = product.stock_left <= 0;
              const isLow = product.stock_left > 0 && product.stock_left <= 3;
              const inCartQty = posCart[product.id] ?? 0;

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={isOut}
                  onClick={() => addPosItem(product.id)}
                  aria-label={
                    isOut
                      ? `${product.name}, stok habis`
                      : `Tambah ${product.name}, harga ${formatRupiah(product.price)}, sisa ${product.stock_left}`
                  }
                  className={`ob-card !p-2.5 !rounded-[18px] text-left flex flex-col justify-between gap-2 relative cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed ${
                    inCartQty > 0 ? "!border-[var(--acc)] ring-1 ring-[var(--acc)]" : ""
                  }`}
                >
                  {inCartQty > 0 && (
                    <span
                      className="absolute top-2 right-2 z-10 min-w-[26px] h-[26px] px-1.5 rounded-full bg-[var(--acc)] text-white text-xs font-bold grid place-items-center tabular-nums shadow-sm"
                      aria-hidden="true"
                    >
                      {inCartQty}
                    </span>
                  )}

                  <div className="w-full">
                    <ProductThumbnail
                      product={product}
                      className="h-[96px] sm:h-[104px] rounded-[12px] w-full"
                    />
                    <p className="mt-2 mb-0.5 font-semibold text-[14px] leading-snug line-clamp-2 min-h-[38px]">
                      {product.name}
                    </p>
                  </div>

                  <div className="w-full flex items-center justify-between gap-1.5 pt-1 border-t border-[var(--line)]/60">
                    <span className="text-[var(--acc)] font-bold tabular-nums text-[14px]">
                      {formatRupiah(product.price)}
                    </span>
                    <span
                      className={`ob-tag !text-[11px] !px-2 !py-0.5 tabular-nums ${
                        isOut || isLow ? "" : "ok"
                      }`}
                    >
                      {isOut ? "Habis" : `Sisa ${product.stock_left}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="ob-card">
            <p className="text-[var(--mut)] m-0">
              Produk tidak ditemukan. Coba kata kunci atau kategori lain.
            </p>
          </div>
        )}
      </section>

      {/* Kanan: Panel Pesanan Menempel */}
      <aside
        className="ob-card !p-4 md:sticky md:top-4 flex flex-col gap-3"
        aria-label="Keranjang pesanan kasir"
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[24px] font-bold">Pesanan</h1>
          <span className="ob-tag ok tabular-nums">{posCartItemCount} item</span>
        </div>

        <hr className="border-0 border-t border-[var(--line)] m-0" />

        {posCartItems.length > 0 ? (
          <div className="grid gap-2.5 max-h-[42vh] overflow-y-auto pr-0.5">
            {posCartItems.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-2xl border border-[var(--line)] bg-[var(--bg)]/45"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <strong className="block text-[13.5px] leading-snug">
                      {item.name}
                    </strong>
                    <small className="text-[var(--mut)] tabular-nums">
                      {formatRupiah(item.price)} / pcs
                    </small>
                  </div>
                  <strong className="tabular-nums text-[14px] whitespace-nowrap">
                    {formatRupiah(item.price * item.quantity)}
                  </strong>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Kurangi ${item.name}`}
                      onClick={() => decPosItem(item.id)}
                      className="min-w-[44px] min-h-[44px] rounded-full border border-[var(--acc)] bg-[var(--card)] text-[var(--ink)] font-bold text-lg cursor-pointer"
                    >
                      −
                    </button>
                    <span className="min-w-[28px] text-center font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${item.name}`}
                      onClick={() => addPosItem(item.id)}
                      className="min-w-[44px] min-h-[44px] rounded-full border border-[var(--acc)] bg-[var(--acc)] text-white font-bold text-lg cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label={`Hapus ${item.name} dari pesanan`}
                    onClick={() => removePosItem(item.id)}
                    className="ob-chip !min-h-[44px] !px-3 text-xs text-[#8a3f23]"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[var(--mut)] text-[13px] py-6 text-center m-0">
            Belum ada item. Ketuk produk di sebelah kiri untuk menambahkan.
          </p>
        )}

        <hr className="border-0 border-t border-[var(--line)] m-0" />

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[13px] text-[var(--mut)]">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(posCartTotal)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="font-semibold">Total</span>
            <span className="font-display font-bold text-[34px] leading-none tabular-nums">
              {formatRupiah(posCartTotal)}
            </span>
          </div>
        </div>

        <div className="grid gap-2 pt-1">
          <button
            type="button"
            disabled={posCartItemCount === 0}
            onClick={() => setIsPaymentOpen(true)}
            className="ob-btn !mt-0 !min-h-[52px] text-base"
          >
            Bayar
          </button>
          <button
            type="button"
            disabled={posCartItemCount === 0}
            onClick={clearPosCart}
            className="ob-btn alt !mt-0 !min-h-[44px] !py-2.5 text-xs"
          >
            Kosongkan
          </button>
        </div>
      </aside>

      <PaymentModal open={isPaymentOpen} onClose={() => setIsPaymentOpen(false)} />
    </div>
  );
}
