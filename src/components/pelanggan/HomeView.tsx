"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { RevealSection } from "@/components/pelanggan/RevealSection";
import { Badge } from "@/components/ui/Badge";
import {
  BreadLogoIcon,
  SparkleDoodle,
  WheatDoodle,
} from "@/components/ui/BakeryDoodles";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Marquee } from "@/components/ui/Marquee";
import { OUTLET_CONFIG } from "@/config/outlet";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah, getStockStatus } from "@/lib/format";

const HOW_IT_WORKS_STEPS = [
  {
    num: "01",
    title: "Pilih roti favorit",
    desc: "Cek stok harian langsung dari etalase online, lalu pilih roti, pastry, atau minuman yang Anda inginkan.",
    tone: "primary" as const,
    numClass: "text-[var(--bakery-pastel)]",
  },
  {
    num: "02",
    title: "Atur ambil atau antar",
    desc: "Pilih ambil sendiri sesuai jam ambil sore (15.00–18.00 WIB) tanpa antre, atau diantar kurir ke alamat Anda.",
    tone: "pastel" as const,
    numClass: "text-[var(--bakery-caramel)]",
  },
  {
    num: "03",
    title: "Bayar & nikmati hangat",
    desc: "Selesaikan pembayaran praktis lewat QRIS, E-wallet Midtrans, atau bayar langsung di kasir outlet.",
    tone: "caramel" as const,
    numClass: "text-[var(--bakery-pastel)]",
  },
];

const OUTLET_HIGHLIGHTS = [
  { title: "Panggang Pagi", subtitle: "Keluar oven tiap hari" },
  { title: "Ambil Tanpa Antre", subtitle: "Slot 15.00–18.00 WIB" },
  { title: "Bahan Pilihan", subtitle: "Mentega & tepung premium" },
  { title: "Antar Kurir Lokal", subtitle: "Konfirmasi via WhatsApp" },
];

export function HomeView() {
  const router = useRouter();
  const { products, productsLoading, addOnlineStarterItem } = useBakery();

  const publishedProducts = products.filter((product) => product.is_published);
  const favoriteProducts = publishedProducts.slice(0, 6);
  const counterProducts = publishedProducts.slice(0, 4);

  const handleOrderProduct = (productId: string) => {
    addOnlineStarterItem(productId);
    router.push("/pesan");
  };

  return (
    <div className="w-full">
      {/* 1. HERO FULL-BLEED KREM HANGAT (SEAMLESS DENGAN NAVBAR, GAYA LOAF & PURR) */}
      <section className="w-full bg-[var(--bakery-cream)] border-b-2 border-[var(--bakery-ink)] relative overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Kolom Kiri: Teks Editorial Serif + 2 Tombol Sticker */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bakery-pastel)] text-[var(--bakery-ink)] border-2 border-[var(--bakery-ink)] shadow-[2px_2px_0px_var(--bakery-ink)]">
                <SparkleDoodle className="w-3.5 h-3.5 text-[var(--bakery-caramel)]" />
                <span className="bakery-kicker">
                  Dipanggang segar setiap hari
                </span>
              </div>

              <h1 className="font-display text-[46px] sm:text-[58px] lg:text-[68px] font-bold leading-[0.98] tracking-tight text-[var(--bakery-ink)]">
                Roti{" "}
                <span className="italic text-[var(--bakery-caramel)]">hangat</span>{" "}
                dari oven, siap di{" "}
                <span className="italic text-[var(--bakery-primary)]">rumah.</span>
              </h1>

              <p className="text-base sm:text-[17px] text-[var(--bakery-muted)] max-w-[500px] m-0 leading-relaxed">
                Pilih roti dan pastry favoritmu dari rumah, bayar praktis lewat
                QRIS atau di toko, lalu ambil sore tanpa antre atau minta
                diantar kurir.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button href="/pesan" variant="primary" size="lg">
                  Pesan sekarang
                </Button>
                <Button href="/menu" variant="outline" size="lg">
                  Lihat daftar menu
                </Button>
              </div>
            </div>

            {/* Kolom Kanan: Foto Etalase Bertepi Tebal + Sticker Jam Ambil */}
            <div className="lg:col-span-6 relative pb-7 sm:pb-8">
              <div className="relative h-[300px] sm:h-[390px] lg:h-[440px] w-full rounded-[24px] overflow-hidden border-2 border-[var(--bakery-ink)] shadow-[var(--bakery-shadow-lg)] bg-[var(--bakery-cream-soft)]">
                <Image
                  src="/images/etalase-roti.jpg"
                  alt="Etalase roti hangat di Outlet Bakery"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-[50%_58%]"
                />
              </div>

              {/* Sticker Jam Ambil Sore */}
              <div className="absolute left-3 sm:left-6 bottom-0 bg-[var(--bakery-pastel)] text-[var(--bakery-ink)] rounded-[18px] px-5 py-3 border-2 border-[var(--bakery-ink)] shadow-[var(--bakery-shadow-md)] max-w-[280px]">
                <span className="block bakery-kicker text-[var(--bakery-caramel)]">
                  Jam ambil sore
                </span>
                <strong className="font-display text-[24px] font-bold leading-tight block mt-0.5 text-[var(--bakery-ink)]">
                  {OUTLET_CONFIG.pickupWindow}
                </strong>
              </div>

              {/* Doodle Gandum Kecil di Sudut Kanan Atas */}
              <div
                aria-hidden="true"
                className="hidden sm:grid place-items-center w-12 h-12 rounded-full bg-[var(--bakery-surface)] border-2 border-[var(--bakery-ink)] shadow-[var(--bakery-shadow-sm)] text-[var(--bakery-primary)] absolute -top-3 -right-2"
              >
                <WheatDoodle className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MARQUEE FULL-WIDTH */}
      <Marquee
        items={[
          "Dipanggang Segar Setiap Hari",
          `Jam Ambil Sore ${OUTLET_CONFIG.pickupWindow}`,
          "Roti & Pastry Artisan",
          "Pesan Online Tanpa Antre",
          "Pembayaran QRIS, E-Wallet & Tunai",
        ]}
      />

      {/* 3. CARA PESAN — 3 KARTU BERNOMOR */}
      <RevealSection>
        <section
          aria-labelledby="cara-pesan-heading"
          className="w-full bg-[var(--bakery-cream)] border-b-2 border-[var(--bakery-ink)] py-12 sm:py-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <span className="bakery-kicker text-[var(--bakery-caramel)] block">
                  Langkah mudah
                </span>
                <h2
                  id="cara-pesan-heading"
                  className="font-display text-[38px] sm:text-[46px] font-bold leading-tight mt-1 text-[var(--bakery-ink)]"
                >
                  Cara <span className="italic text-[var(--bakery-caramel)]">pesan</span>
                </h2>
              </div>
              <Button href="/pesan" variant="outline" size="sm">
                Mulai pesan →
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <Card
                  key={step.num}
                  tone={step.tone}
                  interactive
                  padding="lg"
                  className="flex flex-col justify-between gap-3"
                >
                  <span
                    className={`font-display text-[34px] font-bold leading-none ${step.numClass}`}
                  >
                    {step.num}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-[26px] font-bold leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed m-0 opacity-95">
                      {step.desc}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* 4. MENU FAVORIT — LATAR POLA IKON ROTI FULL-WIDTH */}
      <RevealSection>
        <section
          aria-labelledby="menu-favorit-heading"
          className="w-full bakery-pattern-bg border-b-2 border-[var(--bakery-ink)] py-12 sm:py-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="flex items-end justify-between gap-4 flex-wrap mb-7">
              <div>
                <span className="bakery-kicker text-[var(--bakery-primary)] block">
                  Etalase pilihan
                </span>
                <h2
                  id="menu-favorit-heading"
                  className="font-display text-[38px] sm:text-[46px] font-bold leading-tight mt-1 text-[var(--bakery-ink)]"
                >
                  Menu{" "}
                  <span className="italic text-[var(--bakery-caramel)]">favorit</span>
                </h2>
              </div>
              <Button href="/menu" variant="outline" size="md">
                Lihat semua menu
              </Button>
            </div>

            {productsLoading && products.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((skeleton) => (
                  <Card key={skeleton} className="animate-pulse">
                    <div className="h-[200px] rounded-[16px] bg-[var(--bakery-cream-soft)]" />
                    <div className="h-5 w-2/3 rounded bg-[var(--bakery-cream-soft)] mt-4" />
                    <div className="h-4 w-1/3 rounded bg-[var(--bakery-cream-soft)] mt-2" />
                  </Card>
                ))}
              </div>
            ) : favoriteProducts.length === 0 ? (
              <Card>
                <p className="text-[var(--bakery-muted)] m-0">
                  Belum ada produk yang ditampilkan di katalog saat ini.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {favoriteProducts.map((product) => {
                  const stockInfo = getStockStatus(product.stock_left);

                  return (
                    <Card
                      key={product.id}
                      tone="surface"
                      interactive
                      padding="sm"
                      className="flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="relative">
                          <Link href={`/menu/${product.id}`} className="block">
                            <ProductThumbnail
                              product={product}
                              className="aspect-[4/3] w-full rounded-[16px] border-2 border-[var(--bakery-ink)]"
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 340px"
                            />
                          </Link>
                          <div className="absolute top-2.5 left-2.5">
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
                                ? "Habis"
                                : stockInfo.isOk
                                  ? `Tersedia (${product.stock_left})`
                                  : stockInfo.label}
                            </Badge>
                          </div>
                        </div>

                        <div className="mt-3 px-1">
                          <span className="bakery-kicker text-[var(--bakery-muted)] block">
                            {product.category}
                          </span>
                          <Link
                            href={`/menu/${product.id}`}
                            className="text-[var(--bakery-ink)] no-underline hover:underline"
                          >
                            <h3 className="font-display text-[26px] font-bold leading-snug mt-0.5">
                              {product.name}
                            </h3>
                          </Link>
                          {product.description && (
                            <p className="text-xs text-[var(--bakery-muted)] mt-1 mb-0 line-clamp-2">
                              {product.description}
                            </p>
                          )}
                          <p className="text-[var(--bakery-caramel)] font-bold text-base mt-2 mb-0 tabular-nums">
                            {formatRupiah(product.price)}
                          </p>
                        </div>
                      </div>

                      <div className="px-1 pb-1 flex gap-2">
                        <Button
                          href={`/menu/${product.id}`}
                          variant="outline"
                          size="sm"
                        >
                          Detail
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          fullWidth
                          disabled={stockInfo.isOutOfStock}
                          onClick={() => handleOrderProduct(product.id)}
                          className="flex-1"
                        >
                          {stockInfo.isOutOfStock ? "Stok habis" : "+ Pesan"}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </RevealSection>

      {/* 5. SUASANA OUTLET — EDITORIAL 2 KOLOM */}
      <RevealSection>
        <section
          aria-labelledby="suasana-outlet-heading"
          className="w-full bg-[var(--bakery-cream)] border-b-2 border-[var(--bakery-ink)] py-12 sm:py-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="md:col-span-5">
              <div className="relative aspect-[3/4] max-h-[440px] md:max-h-none w-full rounded-[24px] overflow-hidden border-2 border-[var(--bakery-ink)] shadow-[var(--bakery-shadow-lg)] bg-[var(--bakery-surface)]">
                <Image
                  src="/images/interior-toko.jpg"
                  alt="Suasana di dalam Outlet Bakery"
                  fill
                  sizes="(max-width: 768px) 100vw, 440px"
                  className="object-cover object-center"
                />
              </div>
            </div>

            <div className="md:col-span-7 space-y-5">
              <div>
                <span className="bakery-kicker text-[var(--bakery-caramel)] block">
                  Dapur &amp; Etalase
                </span>
                <h2
                  id="suasana-outlet-heading"
                  className="font-display text-[38px] sm:text-[48px] font-bold leading-[1.04] mt-1 text-[var(--bakery-ink)]"
                >
                  Suasana{" "}
                  <span className="italic text-[var(--bakery-primary)]">
                    Outlet Bakery
                  </span>
                </h2>
              </div>

              <p className="text-[15px] leading-relaxed text-[var(--bakery-muted)] m-0 max-w-[580px]">
                {OUTLET_CONFIG.atmosphereStory}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {OUTLET_HIGHLIGHTS.map((item) => (
                  <Card key={item.title} tone="surface" padding="sm">
                    <strong className="block text-sm font-bold text-[var(--bakery-ink)]">
                      {item.title}
                    </strong>
                    <span className="text-xs text-[var(--bakery-muted)]">
                      {item.subtitle}
                    </span>
                  </Card>
                ))}
              </div>

              <div className="pt-1">
                <Button href="/menu" variant="caramel" size="lg">
                  Jelajahi menu roti hari ini
                </Button>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* 6. HARI INI DI ETALASE — BAND PASTEL LEMBUT DI ATAS FOOTER */}
      <RevealSection>
        <section
          aria-labelledby="etalase-hari-ini-heading"
          className="w-full bg-[var(--bakery-pastel)] py-10 sm:py-14"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-5">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <BreadLogoIcon className="w-8 h-8 text-[var(--bakery-ink)]" />
                <div>
                  <span className="bakery-kicker text-[var(--bakery-caramel)] block">
                    Siap di konter
                  </span>
                  <h2
                    id="etalase-hari-ini-heading"
                    className="font-display text-[32px] sm:text-[38px] font-bold leading-tight text-[var(--bakery-ink)]"
                  >
                    Hari ini di etalase
                  </h2>
                </div>
              </div>
              <Button href="/menu" variant="outline" size="sm">
                Buka menu lengkap →
              </Button>
            </div>

            {counterProducts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {counterProducts.map((product) => (
                  <Link
                    key={product.id}
                    href={`/menu/${product.id}`}
                    className="no-underline text-[var(--bakery-ink)]"
                  >
                    <Card
                      tone="surface"
                      interactive
                      padding="sm"
                      className="h-full flex flex-col justify-between gap-2"
                    >
                      <div>
                        <strong className="font-display text-[22px] font-bold block leading-tight">
                          {product.name}
                        </strong>
                        <p className="text-xs text-[var(--bakery-muted)] mt-1 mb-0 line-clamp-2">
                          {product.description || product.category}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[var(--bakery-ink)]/20">
                        <span className="font-bold text-sm text-[var(--bakery-caramel)] tabular-nums">
                          {formatRupiah(product.price)}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--bakery-primary)]">
                          Stok {product.stock_left}
                        </span>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </RevealSection>
    </div>
  );
}
