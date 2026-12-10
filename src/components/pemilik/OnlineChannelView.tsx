"use client";

import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah } from "@/lib/format";

export function OnlineChannelView() {
  const {
    products,
    productsLoading,
    ownerSummary,
    ownerSummaryLoading,
    toggleProductPublished,
  } = useBakery();

  const channels = ownerSummary?.channels ?? {
    store_count: 0,
    store_revenue: 0,
    online_count: 0,
    online_revenue: 0,
    pickup_count: 0,
    delivery_count: 0,
  };

  const totalOrders = Math.max(1, channels.store_count + channels.online_count);
  const channelRows = [
    {
      name: "POS Kasir Outlet",
      description: "Transaksi langsung di toko",
      count: channels.store_count,
      revenue: channels.store_revenue,
      pct: Math.round((channels.store_count / totalOrders) * 100),
    },
    {
      name: "Online — Ambil di Toko",
      description: "Pelanggan pilih jam ambil",
      count: channels.pickup_count,
      revenue: null as number | null,
      pct: Math.round((channels.pickup_count / totalOrders) * 100),
    },
    {
      name: "Online — Antar Kurir",
      description: "Pengantaran kurir sesuai alamat",
      count: channels.delivery_count,
      revenue: null as number | null,
      pct: Math.round((channels.delivery_count / totalOrders) * 100),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Kanal Online &amp; Katalog
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Pantau pesanan per kanal nyata dan atur produk yang tampil ke pelanggan.
          </p>
        </div>

        <div className="ob-stat dk !py-3 !px-5 flex items-center gap-3">
          <div>
            <small className="block text-xs opacity-80">Pesanan online periode aktif</small>
            <strong className="font-display text-[28px] font-bold tabular-nums leading-tight">
              {channels.online_count} pesanan
            </strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <section className="ob-card !p-5" aria-labelledby="penjualan-kanal-heading">
          <h2 id="penjualan-kanal-heading" className="text-[24px] font-bold">
            Distribusi transaksi per kanal
          </h2>
          <small className="text-[var(--mut)] block mb-4">
            Data agregasi langsung dari tabel order MySQL
          </small>

          {ownerSummaryLoading && !ownerSummary ? (
            <p className="text-[var(--mut)] m-0">Memuat data kanal...</p>
          ) : (
            <div className="space-y-4">
              {channelRows.map((ch) => (
                <div key={ch.name}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div>
                      <span className="font-semibold block">{ch.name}</span>
                      <small className="text-[var(--mut)] text-xs">
                        {ch.description}
                      </small>
                    </div>
                    <strong className="tabular-nums text-sm">
                      {ch.count} pesanan ({ch.pct}%)
                    </strong>
                  </div>
                  <div className="h-3 bg-[var(--line)] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--acc)]"
                      style={{ width: `${ch.count > 0 ? Math.max(4, ch.pct) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ob-card !p-5" aria-labelledby="katalog-online-heading">
          <h2 id="katalog-online-heading" className="text-[24px] font-bold">
            Visibilitas katalog online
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
