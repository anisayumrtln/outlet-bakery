"use client";

import { useState } from "react";
import Link from "next/link";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { Badge } from "@/components/ui/Badge";
import {
  BagIcon,
  BreadLogoIcon,
  WheatDoodle,
} from "@/components/ui/BakeryDoodles";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { QuantityStepper } from "@/components/ui/Stepper";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah, getStockStatus } from "@/lib/format";
import type { Product } from "@/types/bakery";

const BOARD_TINTS = [
  "bg-[#F8E7D8]/88",
  "bg-[#E5ECE6]/88",
  "bg-[#F4ECDC]/88",
  "bg-[#FCE2D2]/82",
];

const CATEGORY_SUBTITLES: Record<string, string> = {
  "Roti manis": "Roti manis empuk dengan isian dan taburan favorit",
  "Roti gurih": "Roti gurih hangat & sourdough fermentasi 24 jam",
  "Pastry & kue": "Pastry berlapis mentega, cheesecake, dan brownies fudgy",
  Minuman: "Kopi, teh tarik, cokelat hangat, dan minuman segar",
};

export function MenuView() {
  const {
    categories,
    products,
    productsLoading,
    productsError,
    onlineDraft,
    setOnlineQty,
    showToast,
  } = useBakery();

  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const categoryNames = ["Semua", ...categories.map((c) => c.name)];

  const publishedProducts = products.filter((p) => p.is_published);
  const filteredProducts = publishedProducts.filter((product) => {
    const matchCategory =
      selectedCategory === "Semua" || product.category === selectedCategory;
    const matchQuery = product.name
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    return matchCategory && matchQuery;
  });

  const orderedCategoryGroups: Array<{
    name: string;
    subtitle: string;
    items: Product[];
  }> = [];

  const categoryOrder = categories.map((c) => c.name);
  const seenCategories = new Set<string>();

  for (const catName of categoryOrder) {
    const items = filteredProducts.filter((p) => p.category === catName);
    if (items.length > 0) {
      orderedCategoryGroups.push({
        name: catName,
        subtitle:
          categories.find((c) => c.name === catName)?.description ||
          CATEGORY_SUBTITLES[catName] ||
          "Sajian segar Outlet Bakery",
        items,
      });
      seenCategories.add(catName);
    }
  }

  for (const p of filteredProducts) {
    if (!seenCategories.has(p.category)) {
      const existing = orderedCategoryGroups.find((g) => g.name === p.category);
      if (existing) {
        existing.items.push(p);
      } else {
        orderedCategoryGroups.push({
          name: p.category,
          subtitle: CATEGORY_SUBTITLES[p.category] || "Sajian segar B3 Bakery",
          items: [p],
        });
      }
    }
  }

  const cartItemCount = Object.values(onlineDraft.quantities).reduce(
    (sum, q) => sum + (q > 0 ? q : 0),
    0
  );
  const cartTotal = publishedProducts.reduce(
    (sum, p) => sum + p.price * (onlineDraft.quantities[p.id] ?? 0),
    0
  );

  if (productsLoading && products.length === 0) {
    return (
      <div className="w-full bakery-pattern-bg min-h-[70vh] py-10 px-4">
        <div className="max-w-[920px] mx-auto">
          <Card>
            <p className="text-[var(--bakery-muted)] m-0">
              Memuat papan menu Outlet Bakery...
            </p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bakery-pattern-bg min-h-[calc(100vh-76px)] py-8 sm:py-12 pb-28">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-7">
        {/* Header Editorial ala Loaf & Purr "The menu" */}
        <header className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <span className="bakery-kicker text-[var(--bakery-caramel)] block">
                Fresh from Oven
              </span>
              <h1 className="font-display text-[46px] sm:text-[58px] font-bold leading-[0.98] text-[var(--bakery-ink)]">
                The{" "}
                <span className="relative inline-block italic text-[var(--bakery-caramel)]">
                  menu
                  <svg
                    viewBox="0 0 120 14"
                    fill="none"
                    aria-hidden="true"
                    className="w-full h-3 -mt-1 block text-[var(--bakery-caramel)]"
                  >
                    <path
                      d="M2 8c18-6 38 6 58 0s40 6 58-2"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>
              <p className="text-sm sm:text-[15px] text-[var(--bakery-muted)] max-w-[540px] m-0 leading-relaxed">
                Roti, pastry, kue, sampai minuman, semuanya dibuat segar tiap hari
                di dapur kami. Bukan stok kemarin, bukan stok minggu lalu.
                Pilih favoritmu, ambil sore atau biar kurir yang antar.
              </p>
            </div>

            <div
              aria-hidden="true"
              className="hidden sm:grid place-items-center w-16 h-16 rounded-2xl bg-[var(--bakery-pastel)] border-2 border-[var(--bakery-ink)] shadow-[var(--bakery-shadow-sm)] text-[var(--bakery-ink)] shrink-0"
            >
              <WheatDoodle className="w-8 h-8" />
            </div>
          </div>

          {/* Garis Gelombang Pembatas */}
          <svg
            viewBox="0 0 800 16"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="w-full h-3 text-[var(--bakery-primary)]/65"
          >
            <path
              d="M0 8 Q 25 2, 50 8 T 100 8 T 150 8 T 200 8 T 250 8 T 300 8 T 350 8 T 400 8 T 450 8 T 500 8 T 550 8 T 600 8 T 650 8 T 700 8 T 750 8 T 800 8"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
          </svg>

          {/* Pencarian & Chip Kategori */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              className="flex gap-2 flex-wrap"
              role="group"
              aria-label="Filter kategori menu"
            >
              {categoryNames.map((catName) => (
                <Pill
                  key={catName}
                  active={selectedCategory === catName}
                  onClick={() => setSelectedCategory(catName)}
                >
                  {catName}
                </Pill>
              ))}
            </div>

            <div className="sm:w-[250px]">
              <label htmlFor="menu-search" className="sr-only">
                Cari roti atau minuman
              </label>
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu roti, kue, minum..."
                className="w-full min-h-[44px] px-4 py-2 rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm placeholder:text-[var(--bakery-muted)] shadow-[2px_2px_0px_var(--bakery-ink)]"
              />
            </div>
          </div>
        </header>

        {/* Papan Menu Tinted Semi-Transparan Per Kategori */}
        {orderedCategoryGroups.length === 0 ? (
          <Card>
            <p className="text-[var(--bakery-muted)] m-0">
              {productsError
                ? `Gagal memuat menu: ${productsError}`
                : "Menu tidak ditemukan untuk pencarian atau kategori tersebut."}
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            {orderedCategoryGroups.map((group, groupIdx) => {
              const cardTint = BOARD_TINTS[groupIdx % BOARD_TINTS.length];

              return (
                <section
                  key={group.name}
                  aria-labelledby={`kat-${group.name}`}
                  className={`${cardTint} backdrop-blur-[1px] rounded-[var(--bakery-radius-lg)] bakery-sticker px-5 sm:px-8 py-6`}
                >
                  {/* Judul Kategori di Dalam Kartu */}
                  <div className="flex items-center justify-between gap-3 flex-wrap pb-3 mb-1">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[var(--bakery-surface)] border-2 border-[var(--bakery-ink)] grid place-items-center shrink-0 shadow-[2px_2px_0px_var(--bakery-ink)]">
                        <BreadLogoIcon className="w-5 h-5" />
                      </span>
                      <div>
                        <h2
                          id={`kat-${group.name}`}
                          className="font-display text-[28px] sm:text-[32px] font-bold leading-none text-[var(--bakery-ink)]"
                        >
                          {group.name}
                        </h2>
                        <p className="text-xs text-[var(--bakery-muted)] mt-1 mb-0">
                          {group.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Item Menu (Garis Pemisah Putus-Putus seperti Daftar Menu) */}
                  <div className="divide-y divide-dashed divide-[var(--bakery-ink)]/25">
                    {group.items.map((product) => {
                      const stockInfo = getStockStatus(product.stock_left);
                      const qty = onlineDraft.quantities[product.id] ?? 0;

                      return (
                        <article
                          key={product.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <Link
                              href={`/menu/${product.id}`}
                              className="shrink-0 block"
                              aria-label={`Lihat detail ${product.name}`}
                            >
                              <ProductThumbnail
                                product={product}
                                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 border-[var(--bakery-ink)]"
                                sizes="56px"
                              />
                            </Link>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Link
                                  href={`/menu/${product.id}`}
                                  className="text-[var(--bakery-ink)] no-underline hover:underline"
                                >
                                  <h3 className="font-sans text-[15px] sm:text-base font-bold leading-snug m-0">
                                    {product.name}
                                  </h3>
                                </Link>
                                {(stockInfo.isOutOfStock || !stockInfo.isOk) && (
                                  <Badge
                                    tone={
                                      stockInfo.isOutOfStock ? "danger" : "pastel"
                                    }
                                  >
                                    {stockInfo.isOutOfStock
                                      ? "Habis"
                                      : stockInfo.label}
                                  </Badge>
                                )}
                              </div>

                              <p className="text-xs sm:text-[13px] text-[var(--bakery-muted)] mt-0.5 mb-0 leading-snug">
                                {product.description ||
                                  "Roti segar panggang harian khas B3 Bakery."}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <span className="font-sans font-bold text-sm sm:text-base text-[var(--bakery-caramel)] tabular-nums">
                              {formatRupiah(product.price)}
                            </span>

                            {qty > 0 ? (
                              <QuantityStepper
                                value={qty}
                                min={0}
                                max={product.stock_left}
                                itemName={product.name}
                                onDecrement={() => setOnlineQty(product.id, -1)}
                                onIncrement={() => setOnlineQty(product.id, 1)}
                              />
                            ) : (
                              <Button
                                type="button"
                                variant={stockInfo.isOutOfStock ? "outline" : "primary"}
                                size="sm"
                                disabled={stockInfo.isOutOfStock}
                                onClick={() => {
                                  setOnlineQty(product.id, 1);
                                  showToast(`${product.name} masuk keranjang`);
                                }}
                              >
                                {stockInfo.isOutOfStock ? "Habis" : "+ Tambah"}
                              </Button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Kartu Catatan di Bawah Papan Menu (mirip referensi) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <Card tone="surface" padding="sm" className="max-w-[540px]">
            <p className="text-xs text-[var(--bakery-muted)] m-0 leading-relaxed">
              Semua produk dipanggang segar setiap pagi. Pilih{" "}
              <strong className="text-[var(--bakery-ink)]">ambil di toko</strong>{" "}
              sesuai slot jam ambil atau{" "}
              <strong className="text-[var(--bakery-ink)]">antar kurir</strong>{" "}
              saat checkout.
            </p>
          </Card>

          <Button href="/pesan" variant="caramel" size="lg">
            KE KERANJANG &amp; CHECKOUT
          </Button>
        </div>
      </div>

      {/* Bar Keranjang Mengambang */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-4 inset-x-0 px-4 z-30 pointer-events-none">
          <div className="max-w-[680px] mx-auto pointer-events-auto rounded-full bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] border-2 border-[var(--bakery-ink)] shadow-[var(--bakery-shadow-lg)] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-[var(--bakery-pastel)] text-[var(--bakery-ink)] border-2 border-[var(--bakery-ink)] grid place-items-center shrink-0">
                <BagIcon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block text-xs opacity-90 truncate">
                  {cartItemCount} item di keranjang
                </span>
                <strong className="font-display text-[20px] font-bold leading-none tabular-nums">
                  {formatRupiah(cartTotal)}
                </strong>
              </div>
            </div>

            <Button href="/pesan" variant="pastel" size="sm">
              Checkout →
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
