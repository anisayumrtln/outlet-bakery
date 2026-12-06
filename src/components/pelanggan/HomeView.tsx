"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { RevealSection } from "@/components/pelanggan/RevealSection";
import { OUTLET_CONFIG } from "@/config/outlet";
import { useBakery } from "@/context/BakeryContext";
import { FALLBACK_PRODUCTS } from "@/lib/fallbackData";
import { formatRupiah, getStockStatus } from "@/lib/format";
import { getProductVisual } from "@/lib/productVisual";

export function HomeView() {
  const router = useRouter();
  const { products, productsLoading, addOnlineStarterItem } = useBakery();

  const sourceProducts =
    products.length > 0 ? products : productsLoading ? [] : FALLBACK_PRODUCTS;

  const favoriteProducts = sourceProducts
    .filter((product) => product.is_published && product.category !== "Minuman")
    .slice(0, 6);

  const handleOrderProduct = (productId: string) => {
    addOnlineStarterItem(productId);
    router.push("/pesan");
  };

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* 1. HERO LAYAR PENUH */}
      <section className="bg-[#1f5a45] text-[#fbeedd] rounded-[28px] p-6 sm:p-10 lg:p-12 min-h-[calc(100vh-116px)] flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center w-full">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block rounded-full bg-[#fbe6d0]/15 border border-[#fbe6d0]/30 text-[#fbe6d0] px-4 py-1.5 text-xs font-medium tracking-wide">
              Dipanggang segar setiap hari
            </span>

            <h1 className="text-[42px] sm:text-[54px] lg:text-[62px] font-bold leading-[1.04] tracking-tight">
              Roti hangat dari oven, siap dinikmati di rumah.
            </h1>

            <p className="text-base sm:text-[17px] text-[#fbeedd]/90 max-w-[500px] m-0 leading-relaxed">
              Pilih roti dan pastry favoritmu dari rumah, bayar praktis, lalu ambil
              sore di outlet atau minta diantar kurir.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/pesan"
                className="rounded-full px-7 py-3.5 font-semibold text-sm bg-[#fbe6d0] text-[#1f3a2c] no-underline hover:opacity-95 transition-opacity"
              >
                Pesan sekarang
              </Link>
              <Link
                href="/menu"
                className="rounded-full px-7 py-3.5 font-semibold text-sm border-[1.5px] border-[#fbe6d0] text-[#fbeedd] no-underline hover:bg-white/10 transition-colors"
              >
                Lihat menu
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative pb-6 sm:pb-8">
            <div className="relative h-[300px] sm:h-[400px] lg:h-[460px] w-full rounded-[24px] overflow-hidden shadow-2xl border border-white/10">
              <Image
                src="/images/etalase-roti.jpg"
                alt="Etalase roti di Outlet Bakery"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[50%_58%]"
              />
            </div>

            {/* Kartu kecil melayang info singkat */}
            <div className="absolute left-4 sm:left-6 bottom-0 bg-[#fbe6d0] text-[#1f3a2c] rounded-[18px] px-5 py-3.5 shadow-lg border border-black/5 max-w-[280px]">
              <span className="block text-[11px] uppercase tracking-wider font-semibold text-[#6b4423]">
                Jam ambil sore
              </span>
              <strong className="font-display text-[22px] font-bold leading-tight block">
                {OUTLET_CONFIG.pickupWindow}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MENU FAVORIT */}
      <RevealSection>
        <section aria-labelledby="menu-favorit-heading">
          <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--acc)]">
                Pilihan pelanggan
              </span>
              <h2
                id="menu-favorit-heading"
                className="text-[36px] sm:text-[42px] font-bold leading-tight mt-1"
              >
                Menu favorit
              </h2>
            </div>
            <Link href="/menu" className="ob-chip">
              Lihat semua menu
            </Link>
          </div>

          {productsLoading && products.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="ob-card !p-4 animate-pulse"
                  aria-hidden="true"
                >
                  <div className="h-[200px] rounded-[16px] bg-[var(--line)]" />
                  <div className="h-5 w-2/3 rounded bg-[var(--line)] mt-4" />
                  <div className="h-4 w-1/3 rounded bg-[var(--line)] mt-2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {favoriteProducts.map((product) => {
                const stockInfo = getStockStatus(product.stock_left);
                const visual = getProductVisual(product);
                const badgeLabel = stockInfo.isOutOfStock
                  ? "Habis"
                  : visual.badge;

                return (
                  <article
                    key={product.id}
                    className="ob-card !p-3.5 !rounded-[22px] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="relative">
                        <ProductThumbnail
                          product={product}
                          className="aspect-[4/3] w-full rounded-[16px]"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
                        />
                        {badgeLabel && (
                          <span
                            className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold shadow-xs ${
                              stockInfo.isOutOfStock
                                ? "bg-[var(--warn)] text-[var(--ink)]"
                                : "bg-[#fbe6d0] text-[#1f3a2c]"
                            }`}
                          >
                            {badgeLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-3.5 px-1">
                        <h3 className="text-[24px] font-bold leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-[var(--acc)] font-semibold text-base mt-1 mb-0">
                          {formatRupiah(product.price)}
                        </p>
                      </div>
                    </div>

                    <div className="px-1 pb-1">
                      <button
                        type="button"
                        disabled={stockInfo.isOutOfStock}
                        onClick={() => handleOrderProduct(product.id)}
                        className="ob-btn !mt-1 !py-3 text-sm"
                      >
                        {stockInfo.isOutOfStock ? "Stok habis" : "+ Pesan"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </RevealSection>

      {/* 3. BANNER PROMO / INFO */}
      <RevealSection>
        <section
          aria-label="Informasi pemesanan sore"
          className="bg-[var(--acc)] text-[#fbeedd] rounded-[24px] px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
        >
          <p className="font-display text-[26px] sm:text-[32px] font-bold leading-snug m-0 max-w-[680px]">
            Pesan roti favoritmu dari rumah untuk jam ambil sore{" "}
            {OUTLET_CONFIG.pickupWindow}, lalu langsung ambil di outlet tanpa antre.
          </p>
          <Link
            href="/pesan"
            className="rounded-full px-6 py-3 text-sm font-semibold bg-[#fbe6d0] text-[#1f3a2c] no-underline whitespace-nowrap hover:opacity-95"
          >
            Pesan untuk sore ini
          </Link>
        </section>
      </RevealSection>

      {/* 4. SUASANA OUTLET */}
      <RevealSection>
        <section
          aria-labelledby="suasana-outlet-heading"
          className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8 lg:gap-12 items-center"
        >
          <div className="w-full max-w-[400px] mx-auto md:mx-0 md:w-[360px] lg:w-[400px]">
            <div className="relative aspect-[3/4] max-h-[420px] md:max-h-none w-full rounded-[24px] overflow-hidden border border-[var(--line)] shadow-sm">
              <Image
                src="/images/interior-toko.jpg"
                alt="Suasana di dalam Outlet Bakery"
                fill
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-cover object-center"
              />
            </div>
          </div>

          <div className="space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--acc)]">
              Suasana outlet
            </span>
            <h2
              id="suasana-outlet-heading"
              className="text-[36px] sm:text-[42px] font-bold leading-tight"
            >
              {OUTLET_CONFIG.atmosphereTitle}
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--ink)] m-0 max-w-[560px]">
              {OUTLET_CONFIG.atmosphereStory}
            </p>
          </div>
        </section>
      </RevealSection>

      {/* 5. INFO OUTLET */}
      <RevealSection>
        <section aria-labelledby="info-outlet-heading" className="pb-4">
          <div className="mb-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--acc)]">
              Kunjungi atau hubungi kami
            </span>
            <h2
              id="info-outlet-heading"
              className="text-[36px] sm:text-[42px] font-bold leading-tight mt-1"
            >
              Info Outlet
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="ob-card">
              <small className="text-[var(--mut)] block mb-1">Alamat</small>
              <strong className="text-[15px] leading-snug block">
                {OUTLET_CONFIG.address}
              </strong>
            </div>

            <div className="ob-card">
              <small className="text-[var(--mut)] block mb-1">Jam buka</small>
              <strong className="text-[15px] leading-snug block">
                {OUTLET_CONFIG.openingHours}
              </strong>
            </div>

            <div className="ob-card">
              <small className="text-[var(--mut)] block mb-1">WhatsApp</small>
              <a
                href={`https://wa.me/${OUTLET_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-semibold text-[var(--acc)] underline"
              >
                {OUTLET_CONFIG.whatsappDisplay}
              </a>
            </div>

            <div className="ob-card">
              <small className="text-[var(--mut)] block mb-1">Instagram</small>
              <a
                href={OUTLET_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-semibold text-[var(--acc)] underline"
              >
                {OUTLET_CONFIG.instagramHandle}
              </a>
            </div>
          </div>
        </section>
      </RevealSection>
    </div>
  );
}
