"use client";

import { useEffect, useState } from "react";
import { computeChannelBreakdown } from "@/components/pemilik/ownerAnalytics";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah } from "@/lib/format";

export function OnlineChannelView() {
  const {
    products,
    productsLoading,
    staffOrders,
    staffOrdersLoading,
    toggleProductPublished,
  } = useBakery();

  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setNowDate(new Date()));
    return () => cancelAnimationFrame(id);
  }, []);

  const referenceDate = nowDate ?? new Date(0);
  const { rows: channels, onlineOrdersTodayCount } = computeChannelBreakdown(
    staffOrders,
    referenceDate
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Kanal Online
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Pantau sebaran penjualan per kanal dan atur produk di katalog online.
          </p>
        </div>

        <div className="ob-stat dk !py-3 !px-5 flex items-center gap-3">
          <div>
            <small className="block text-xs opacity-80">
              Pesanan online hari ini
            </small>
            <strong className="font-display text-[28px] font-bold tabular-nums leading-tight">
              {onlineOrdersTodayCount} pesanan
            </strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Penjualan per Kanal */}
        <section className="ob-card !p-5" aria-labelledby="penjualan-kanal-heading">
          <h2 id="penjualan-kanal-heading" className="text-[24px] font-bold">
            Penjualan per kanal
          </h2>
          <small className="text-[var(--mut)] block mb-4">
            Persentase dari total item terjual
          </small>

          {staffOrdersLoading && staffOrders.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Memuat data kanal...</p>
          ) : (
            <div className="space-y-4">
              {channels.map((channel) => (
                <div key={channel.name}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div>
                      <span className="font-semibold block">{channel.name}</span>
                      <small className="text-[var(--mut)] text-xs">
                        {channel.patternLabel}
                      </small>
                    </div>
                    <strong className="tabular-nums text-sm">
                      {channel.items} item ({channel.percentage}%)
                    </strong>
                  </div>
                  <div
                    className="h-3 bg-[var(--line)] rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuenow={channel.percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${channel.name}: ${channel.percentage} persen`}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--acc)]"
                      style={{ width: `${Math.max(3, channel.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Katalog Online */}
        <section className="ob-card !p-5" aria-labelledby="katalog-online-heading">
          <h2 id="katalog-online-heading" className="text-[24px] font-bold">
            Katalog online
          </h2>
          <small className="text-[var(--mut)] block mb-3">
            Atur produk yang tampil untuk pelanggan online
          </small>

          {productsLoading && products.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Memuat produk...</p>
          ) : products.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Belum ada produk tersedia.</p>
          ) : (
            <div>
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 py-3 border-b border-[var(--line)] last:border-b-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumbnail
                      product={product}
                      className="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-semibold block truncate">
                        {product.name}
                      </span>
                      <small className="text-[var(--acc)] font-semibold tabular-nums">
                        {formatRupiah(product.price)} · Sisa {product.stock_left}
                      </small>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={product.is_published}
                    onClick={() =>
                      void toggleProductPublished(product.id, product.is_published)
                    }
                    className={`ob-chip !min-h-[44px] !px-4 shrink-0 ${
                      product.is_published ? "on" : ""
                    }`}
                  >
                    {product.is_published ? "Tampil" : "Disembunyikan"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
