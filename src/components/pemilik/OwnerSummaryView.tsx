"use client";

import { useState } from "react";
import Link from "next/link";
import { useBakery } from "@/context/BakeryContext";
import { apiDownloadFile } from "@/lib/api/laravelClient";
import { formatRupiah } from "@/lib/format";

type PeriodMode = "today" | "week" | "month" | "custom";

export function OwnerSummaryView() {
  const {
    auth,
    ownerSummary,
    ownerSummaryLoading,
    refreshOwnerSummary,
    ingredients,
    showToast,
  } = useBakery();

  const [period, setPeriod] = useState<PeriodMode>("today");
  const [startDate, setStartDate] = useState(() =>
    new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [exporting, setExporting] = useState<"csv" | "xlsx" | null>(null);

  const applyPeriod = (nextPeriod: PeriodMode) => {
    setPeriod(nextPeriod);
    if (nextPeriod === "custom") {
      void refreshOwnerSummary({
        period: "custom",
        start_date: startDate,
        end_date: endDate,
      });
    } else {
      void refreshOwnerSummary({ period: nextPeriod });
    }
  };

  const handleApplyCustom = () => {
    setPeriod("custom");
    void refreshOwnerSummary({
      period: "custom",
      start_date: startDate,
      end_date: endDate,
    });
  };

  const handleExport = async (format: "csv" | "xlsx") => {
    if (!auth?.token) return;
    setExporting(format);
    try {
      const qs = new URLSearchParams({ format, period });
      if (period === "custom") {
        qs.set("start_date", startDate);
        qs.set("end_date", endDate);
      }
      await apiDownloadFile(
        `/api/v1/owner/reports/export?${qs.toString()}`,
        auth.token,
        `laporan-outlet-bakery.${format}`
      );
      showToast(`Laporan ${format.toUpperCase()} berhasil diunduh`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : `Gagal mengunduh laporan ${format}.`;
      showToast(msg);
    } finally {
      setExporting(null);
    }
  };

  if (ownerSummaryLoading && !ownerSummary) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-56 rounded-xl bg-[var(--line)] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ob-card h-28 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const summary = ownerSummary?.summary ?? {
    daily_revenue: 0,
    weekly_revenue: 0,
    monthly_revenue: 0,
    period_revenue: 0,
    total_transactions: 0,
    items_sold: 0,
    average_per_transaction: 0,
  };

  const dailySeries = ownerSummary?.daily_series ?? [];
  const hourlySeries = ownerSummary?.hourly_series ?? [];
  const topProducts = ownerSummary?.top_products ?? [];
  const maxDailyRev = Math.max(1, ...dailySeries.map((d) => d.revenue));
  const maxHourlyItems = Math.max(1, ...hourlySeries.map((h) => h.items));

  const lowIngredients = ingredients.filter(
    (item) => item.stock <= item.min_stock || item.stock / Math.max(1, item.capacity) < 0.25
  );

  return (
    <div className="space-y-6">
      {/* Header + Filter Periode + Export CSV/Excel */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Dashboard Bisnis
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Periode aktif: <strong>{ownerSummary?.period_label ?? "Hari ini"}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="Filter periode laporan"
            className="flex gap-1 bg-[var(--line)] p-1 rounded-full flex-wrap"
          >
            {(
              [
                { id: "today", label: "Hari ini" },
                { id: "week", label: "Minggu ini" },
                { id: "month", label: "Bulan ini" },
                { id: "custom", label: "Tanggal" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={period === opt.id}
                onClick={() => applyPeriod(opt.id)}
                className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium cursor-pointer border-0 ${
                  period === opt.id
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "bg-transparent text-[var(--ink)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport("csv")}
            className="ob-chip !min-h-[42px] !px-4 text-xs"
          >
            {exporting === "csv" ? "Mengunduh..." : "Export CSV"}
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport("xlsx")}
            className="ob-chip on !min-h-[42px] !px-4 text-xs"
          >
            {exporting === "xlsx" ? "Mengunduh..." : "Export Excel"}
          </button>
        </div>
      </div>

      {/* Filter Tanggal Custom */}
      {period === "custom" && (
        <div className="ob-card !p-4 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="sum-start" className="block text-xs text-[var(--mut)] mb-1">
              Dari tanggal
            </label>
            <input
              id="sum-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="ob-input !min-h-[40px]"
            />
          </div>
          <div>
            <label htmlFor="sum-end" className="block text-xs text-[var(--mut)] mb-1">
              Sampai tanggal
            </label>
            <input
              id="sum-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="ob-input !min-h-[40px]"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyCustom}
            className="ob-chip on !min-h-[40px] !px-5 text-xs"
          >
            Terapkan filter
          </button>
        </div>
      )}

      {/* Ringkasan Penjualan Harian, Mingguan, Bulanan */}
      <section aria-label="Ringkasan penjualan harian mingguan bulanan">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <article className="ob-stat dk">
            <small className="block text-xs opacity-85">Penjualan hari ini</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {formatRupiah(summary.daily_revenue)}
            </strong>
          </article>
          <article className="ob-stat">
            <small className="block text-xs text-[var(--mut)]">Penjualan 7 hari</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {formatRupiah(summary.weekly_revenue)}
            </strong>
          </article>
          <article className="ob-card !p-4">
            <small className="block text-xs text-[var(--mut)]">Penjualan bulan ini</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {formatRupiah(summary.monthly_revenue)}
            </strong>
          </article>
        </div>
      </section>

      {/* KPI Periode Terpilih */}
      <section aria-label="KPI periode terpilih">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">Pendapatan periode</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {formatRupiah(summary.period_revenue)}
            </strong>
          </article>
          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">Jumlah transaksi</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {summary.total_transactions}{" "}
              <span className="text-sm font-sans font-normal text-[var(--mut)]">nota</span>
            </strong>
          </article>
          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">Item terjual</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {summary.items_sold}{" "}
              <span className="text-sm font-sans font-normal text-[var(--mut)]">pcs</span>
            </strong>
          </article>
          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">Rata-rata per transaksi</small>
            <strong className="font-display text-[30px] font-bold block mt-1 tabular-nums">
              {formatRupiah(summary.average_per_transaction)}
            </strong>
          </article>
        </div>
      </section>

      {/* Grafik Penjualan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="ob-card !p-5" aria-labelledby="grafik-harian-heading">
          <h2 id="grafik-harian-heading" className="text-[24px] font-bold mb-1">
            Grafik pendapatan harian
          </h2>
          <small className="text-[var(--mut)] block mb-3">
            Berdasarkan transaksi tercatat di MySQL
          </small>

          {dailySeries.length === 0 ? (
            <p className="text-[var(--mut)] text-sm m-0">Belum ada data pada rentang ini.</p>
          ) : (
            <div className="flex items-end gap-2 h-[170px] pt-4 overflow-x-auto">
              {dailySeries.map((point) => {
                const heightPx =
                  point.revenue > 0
                    ? Math.max(12, Math.round((point.revenue / maxDailyRev) * 125))
                    : 4;
                return (
                  <div
                    key={point.date_key}
                    className="flex-1 min-w-[34px] flex flex-col items-center gap-1"
                    title={`${point.label}: ${formatRupiah(point.revenue)} (${point.items} item)`}
                  >
                    <small className="text-[10px] text-[var(--mut)] tabular-nums">
                      {point.items > 0 ? `${point.items}` : "0"}
                    </small>
                    <div
                      className="w-full max-w-[36px] rounded-t-lg bg-[var(--acc)]"
                      style={{ height: `${heightPx}px` }}
                    />
                    <span className="text-[11px] text-[var(--mut)] tabular-nums">
                      {point.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="ob-card !p-5" aria-labelledby="grafik-jam-heading">
          <h2 id="grafik-jam-heading" className="text-[24px] font-bold mb-1">
            Distribusi penjualan per jam
          </h2>
          <small className="text-[var(--mut)] block mb-3">
            Item terjual per jam (07.00 – 20.00 WIB)
          </small>

          <div className="flex items-end gap-1.5 h-[170px] pt-4 overflow-x-auto">
            {hourlySeries.map((point) => {
              const heightPx =
                point.items > 0
                  ? Math.max(12, Math.round((point.items / maxHourlyItems) * 125))
                  : 4;
              return (
                <div
                  key={point.hour}
                  className="flex-1 min-w-[22px] flex flex-col items-center gap-1"
                  title={`Jam ${point.hour}:00 — ${point.items} item`}
                >
                  <small className="text-[10px] text-[var(--mut)] tabular-nums">
                    {point.items}
                  </small>
                  <div
                    className="w-full rounded-t-md bg-[var(--ink)]/80"
                    style={{ height: `${heightPx}px` }}
                  />
                  <span className="text-[10px] text-[var(--mut)] tabular-nums">
                    {point.hour}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Produk Terlaris & Peringatan Bahan Baku */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section
          className="ob-card !p-5 lg:col-span-7"
          aria-labelledby="produk-laris-heading"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 id="produk-laris-heading" className="text-[24px] font-bold">
              Produk paling laris
            </h2>
            <Link href="/pemilik/produk" className="ob-chip text-xs no-underline">
              Kelola produk
            </Link>
          </div>

          {topProducts.length === 0 ? (
            <p className="text-[var(--mut)] text-sm m-0">
              Belum ada produk terjual pada periode ini.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                    <th className="py-2 px-2">Produk</th>
                    <th className="py-2 px-2">Kategori</th>
                    <th className="py-2 px-2 text-right">Terjual</th>
                    <th className="py-2 px-2 text-right">Pendapatan</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((row) => (
                    <tr
                      key={row.product_id}
                      className="border-b border-[var(--line)]/70 last:border-b-0"
                    >
                      <td className="py-2.5 px-2 font-medium">{row.name}</td>
                      <td className="py-2.5 px-2 text-[var(--mut)]">{row.category}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                        {row.sold_qty} pcs
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatRupiah(row.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          className="ob-card !p-5 lg:col-span-5 space-y-3"
          aria-labelledby="peringatan-bahan-heading"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="peringatan-bahan-heading" className="text-[24px] font-bold">
              Bahan baku perlu perhatian
            </h2>
            <Link href="/pemilik/stok" className="ob-chip text-xs no-underline">
              Kelola stok
            </Link>
          </div>

          {lowIngredients.length === 0 ? (
            <p className="text-[var(--mut)] text-sm m-0">
              Semua stok bahan baku berada di atas batas minimum.
            </p>
          ) : (
            <div className="space-y-2">
              {lowIngredients.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-[var(--line)] flex items-center justify-between gap-2"
                >
                  <div>
                    <strong className="block text-sm">{item.name}</strong>
                    <small className="text-[var(--mut)]">
                      Batas minimum: {item.min_stock} {item.unit}
                    </small>
                  </div>
                  <span className="ob-tag tabular-nums">
                    {item.stock} / {item.capacity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
