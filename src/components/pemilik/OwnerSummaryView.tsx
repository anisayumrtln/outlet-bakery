"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CsvModal } from "@/components/pemilik/CsvModal";
import {
  computeOwnerHourlySales,
  computeOwnerProductionPlan,
  computeOwnerWeeklySales,
  computeSummaryMetrics,
  computeTopProducts,
  type KpiComparison,
  type ReportPeriod,
} from "@/components/pemilik/ownerAnalytics";
import { useBakery } from "@/context/BakeryContext";
import {
  formatCsvFromRows,
  formatRupiah,
  generateRecapCsvRows,
  getOrderItemsTotalQty,
  isSameLocalDate,
  triggerCsvDownload,
} from "@/lib/format";

function ComparisonBadge({ comparison }: { comparison: KpiComparison }) {
  const icon =
    comparison.direction === "up"
      ? "▲"
      : comparison.direction === "down"
        ? "▼"
        : "●";

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium mt-1.5 ${
        comparison.direction === "up"
          ? "text-[var(--ok)]"
          : comparison.direction === "down"
            ? "text-[#8a3f23]"
            : "text-[var(--mut)]"
      }`}
    >
      <span aria-hidden="true">{icon}</span>
      <span>{comparison.text}</span>
    </span>
  );
}

export function OwnerSummaryView() {
  const {
    products,
    ingredients,
    staffOrders,
    staffOrdersLoading,
  } = useBakery();

  const [period, setPeriod] = useState<ReportPeriod>("today");
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [csvText, setCsvText] = useState("");

  useEffect(() => {
    const id = requestAnimationFrame(() => setNowDate(new Date()));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!nowDate || (staffOrdersLoading && staffOrders.length === 0)) {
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

  const metrics = computeSummaryMetrics(staffOrders, period, nowDate);
  const hourlySales = computeOwnerHourlySales(staffOrders);
  const weeklySales = computeOwnerWeeklySales(staffOrders);
  const topProducts = computeTopProducts(staffOrders, products, period, nowDate);
  const productionPlan = computeOwnerProductionPlan(products, staffOrders);

  const maxHourly = Math.max(1, ...hourlySales.map((h) => h.items));
  const peakHourPoint = hourlySales.reduce(
    (best, cur) => (cur.items > best.items ? cur : best),
    hourlySales[0] ?? { hour: "10", items: 0 }
  );

  const maxWeekly = Math.max(1, ...weeklySales.map((d) => d.items));
  const peakWeekPoint = weeklySales.reduce(
    (best, cur) => (cur.items > best.items ? cur : best),
    weeklySales[0] ?? { dayLabel: "-", dateKey: "", items: 0 }
  );

  const lowIngredients = ingredients.filter(
    (item) => (Number(item.stock) / Number(item.capacity)) * 100 < 25
  );
  const unprocessedOnlineOrders = staffOrders.filter(
    (order) =>
      order.source === "online" &&
      order.status === "received" &&
      isSameLocalDate(order.created_at, nowDate)
  );

  const todayOrders = staffOrders.filter((o) =>
    isSameLocalDate(o.created_at, nowDate)
  );
  const soldToday = todayOrders.reduce(
    (s, o) => s + Math.max(1, getOrderItemsTotalQty(o)),
    0
  );
  const soldWeek = weeklySales.reduce((s, d) => s + d.items, 0);
  const notaToday = todayOrders.length;
  const revenueToday = todayOrders.reduce((s, o) => s + o.total, 0);

  const handleDownloadCsv = () => {
    const rows = generateRecapCsvRows({
      soldToday,
      soldWeek,
      notaToday,
      revenueToday,
      productionPlan,
      ingredients,
      hourlySales,
      weeklySales,
    });
    const text = formatCsvFromRows(rows);
    setCsvRows(rows);
    setCsvText(text);
    triggerCsvDownload(text, "rekap-outlet-bakery.csv");
    setCsvModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header + Pengalih Periode + Unduh CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Ringkasan bisnis
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Pantau kinerja penjualan dan hal yang perlu ditindaklanjuti.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div
            role="tablist"
            aria-label="Pilih periode laporan"
            className="flex gap-1 bg-[var(--line)] p-1 rounded-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={period === "today"}
              onClick={() => setPeriod("today")}
              className={`min-h-[44px] px-4 rounded-full text-[13px] font-medium cursor-pointer border-0 ${
                period === "today"
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "bg-transparent text-[var(--ink)]"
              }`}
            >
              Hari ini
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === "week"}
              onClick={() => setPeriod("week")}
              className={`min-h-[44px] px-4 rounded-full text-[13px] font-medium cursor-pointer border-0 ${
                period === "week"
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "bg-transparent text-[var(--ink)]"
              }`}
            >
              Minggu ini
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="ob-chip on !min-h-[44px] !px-5"
          >
            Unduh rekap (CSV)
          </button>
        </div>
      </div>

      {/* 1. Baris Kartu Ringkasan (4 KPI) */}
      <section aria-label="Ringkasan angka utama">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">Pendapatan</small>
            <strong className="font-display text-[32px] font-bold leading-tight block mt-1 tabular-nums">
              {formatRupiah(metrics.revenue)}
            </strong>
            <ComparisonBadge comparison={metrics.comparisons.revenue} />
          </article>

          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">
              Jumlah transaksi
            </small>
            <strong className="font-display text-[32px] font-bold leading-tight block mt-1 tabular-nums">
              {metrics.transactions}{" "}
              <span className="text-sm font-sans font-normal text-[var(--mut)]">
                nota
              </span>
            </strong>
            <ComparisonBadge comparison={metrics.comparisons.transactions} />
          </article>

          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">Item terjual</small>
            <strong className="font-display text-[32px] font-bold leading-tight block mt-1 tabular-nums">
              {metrics.itemsSold}{" "}
              <span className="text-sm font-sans font-normal text-[var(--mut)]">
                item
              </span>
            </strong>
            <ComparisonBadge comparison={metrics.comparisons.itemsSold} />
          </article>

          <article className="ob-card !p-5">
            <small className="text-[var(--mut)] block text-xs">
              Rata-rata nilai per nota
            </small>
            <strong className="font-display text-[32px] font-bold leading-tight block mt-1 tabular-nums">
              {formatRupiah(metrics.averagePerNote)}
            </strong>
            <ComparisonBadge comparison={metrics.comparisons.averagePerNote} />
          </article>
        </div>
      </section>

      {/* 2 & 3. Grafik Penjualan Per Jam & 7 Hari Terakhir */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="ob-card !p-5" aria-labelledby="grafik-jam-heading">
          <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
            <div>
              <h2 id="grafik-jam-heading" className="text-[24px] font-bold">
                Penjualan per jam
              </h2>
              <small className="text-[var(--mut)]">
                Jam tersibuk: {peakHourPoint.hour}.00 WIB ({peakHourPoint.items} item)
              </small>
            </div>
            <span className="ob-tag tabular-nums">
              Puncak: {peakHourPoint.hour}.00
            </span>
          </div>

          <p className="sr-only">
            Grafik batang penjualan per jam hari ini. Jam tersibuk pukul{" "}
            {peakHourPoint.hour}:00 dengan {peakHourPoint.items} item terjual.
          </p>

          <div className="flex gap-2 items-end mt-4">
            {/* Sumbu Y */}
            <div
              className="flex flex-col justify-between h-[150px] text-[11px] text-[var(--mut)] tabular-nums pr-1 pb-5"
              aria-hidden="true"
            >
              <span>{maxHourly}</span>
              <span>{Math.round(maxHourly / 2)}</span>
              <span>0</span>
            </div>

            {/* Batang */}
            <div
              className="flex-1 flex items-end gap-1.5 sm:gap-2 h-[150px] border-l border-b border-[var(--line)] pl-2 pb-1"
              role="img"
              aria-label={`Grafik penjualan per jam dengan puncak pada jam ${peakHourPoint.hour}:00 sebanyak ${peakHourPoint.items} item`}
            >
              {hourlySales.map((row) => {
                const isPeak = row.items > 0 && row.hour === peakHourPoint.hour;
                const heightPct =
                  row.items > 0
                    ? Math.max(10, Math.round((row.items / maxHourly) * 100))
                    : 4;
                return (
                  <div
                    key={row.hour}
                    className="flex-1 h-full flex flex-col justify-end items-center text-[11px]"
                  >
                    <span className="text-[10px] font-medium tabular-nums mb-1 text-[var(--ink)]">
                      {row.items}
                    </span>
                    <div
                      className={`w-full rounded-t-md ${
                        isPeak ? "border-2 border-[var(--ink)]" : ""
                      }`}
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: isPeak ? "var(--acc)" : "var(--bar)",
                      }}
                      title={`Jam ${row.hour}:00 — ${row.items} item${
                        isPeak ? " (Puncak)" : ""
                      }`}
                    />
                    <span
                      className={`mt-1 tabular-nums ${
                        isPeak ? "font-bold text-[var(--ink)]" : "text-[var(--mut)]"
                      }`}
                    >
                      {row.hour}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="ob-card !p-5" aria-labelledby="grafik-minggu-heading">
          <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
            <div>
              <h2 id="grafik-minggu-heading" className="text-[24px] font-bold">
                Roti terjual 7 hari terakhir
              </h2>
              <small className="text-[var(--mut)]">
                Hari tertinggi: {peakWeekPoint.dayLabel} ({peakWeekPoint.items} item)
              </small>
            </div>
            <span className="ob-tag tabular-nums">
              Tertinggi: {peakWeekPoint.dayLabel}
            </span>
          </div>

          <p className="sr-only">
            Grafik batang roti terjual 7 hari terakhir. Penjualan tertinggi pada hari{" "}
            {peakWeekPoint.dayLabel} sebanyak {peakWeekPoint.items} item.
          </p>

          <div className="flex gap-2 items-end mt-4">
            <div
              className="flex flex-col justify-between h-[150px] text-[11px] text-[var(--mut)] tabular-nums pr-1 pb-5"
              aria-hidden="true"
            >
              <span>{maxWeekly}</span>
              <span>{Math.round(maxWeekly / 2)}</span>
              <span>0</span>
            </div>

            <div
              className="flex-1 flex items-end gap-2 h-[150px] border-l border-b border-[var(--line)] pl-2 pb-1"
              role="img"
              aria-label={`Grafik penjualan 7 hari terakhir dengan puncak pada hari ${peakWeekPoint.dayLabel} sebanyak ${peakWeekPoint.items} item`}
            >
              {weeklySales.map((row) => {
                const isPeak =
                  row.items > 0 && row.dateKey === peakWeekPoint.dateKey;
                const heightPct =
                  row.items > 0
                    ? Math.max(10, Math.round((row.items / maxWeekly) * 100))
                    : 4;
                return (
                  <div
                    key={row.dateKey}
                    className="flex-1 h-full flex flex-col justify-end items-center text-[11px]"
                  >
                    <span className="text-[10px] font-medium tabular-nums mb-1 text-[var(--ink)]">
                      {row.items}
                    </span>
                    <div
                      className={`w-full rounded-t-md ${
                        isPeak ? "border-2 border-[var(--ink)]" : ""
                      }`}
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: isPeak ? "var(--acc)" : "var(--bar)",
                      }}
                      title={`${row.dayLabel}: ${row.items} item${
                        isPeak ? " (Tertinggi)" : ""
                      }`}
                    />
                    <span
                      className={`mt-1 ${
                        isPeak ? "font-bold text-[var(--ink)]" : "text-[var(--mut)]"
                      }`}
                    >
                      {row.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between gap-2 flex-wrap text-sm">
            <span className="text-[var(--mut)]">Roti sisa minggu ini</span>
            <strong className="text-[var(--ok)] flex items-center gap-1 tabular-nums">
              <span aria-hidden="true">▼</span>
              <span>Turun 40% dibanding minggu lalu</span>
            </strong>
          </div>
        </section>
      </div>

      {/* 4 & 5. Produk Terlaris (Top 5) & Kartu Perlu Perhatian */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section
          className="ob-card !p-5 lg:col-span-7"
          aria-labelledby="produk-terlaris-heading"
        >
          <h2 id="produk-terlaris-heading" className="text-[24px] font-bold mb-3">
            Produk terlaris (5 teratas)
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                  <th className="py-2 px-2 font-medium w-10">#</th>
                  <th className="py-2 px-2 font-medium">Produk</th>
                  <th className="py-2 px-2 font-medium">Kategori</th>
                  <th className="py-2 px-2 font-medium text-right">Terjual</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((row, idx) => (
                  <tr
                    key={row.productId}
                    className="border-b border-[var(--line)]/70 last:border-b-0"
                  >
                    <td className="py-2.5 px-2 tabular-nums font-semibold text-[var(--mut)]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-2 font-medium">{row.name}</td>
                    <td className="py-2.5 px-2 text-[var(--mut)]">
                      {row.category}
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold tabular-nums">
                      {row.soldQty} item
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          className="ob-card !p-5 lg:col-span-5 flex flex-col justify-between gap-4"
          aria-labelledby="perlu-perhatian-heading"
        >
          <div className="space-y-3">
            <h2 id="perlu-perhatian-heading" className="text-[24px] font-bold">
              Perlu perhatian
            </h2>

            <div className="p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--soft)]/60">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm">Bahan hampir habis</strong>
                <span className="ob-tag tabular-nums">
                  {lowIngredients.length} bahan
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mt-1 mb-2">
                {lowIngredients.length > 0
                  ? lowIngredients.map((i) => i.name).join(", ")
                  : "Semua stok bahan saat ini di atas 25%."}
              </p>
              <Link
                href="/pemilik/stok"
                className="text-xs font-semibold text-[var(--acc)] underline inline-block py-1"
              >
                Buka Stok &amp; Produksi →
              </Link>
            </div>

            <div className="p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--soft)]/60">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm">Pesanan online belum diproses</strong>
                <span className="ob-tag tabular-nums">
                  {unprocessedOnlineOrders.length} pesanan
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mt-1 mb-2">
                {unprocessedOnlineOrders.length > 0
                  ? `${unprocessedOnlineOrders.length} pesanan menunggu diproses oleh kasir.`
                  : "Tidak ada pesanan online baru yang tertunda."}
              </p>
              <Link
                href="/pemilik/kanal"
                className="text-xs font-semibold text-[var(--acc)] underline inline-block py-1"
              >
                Pantau di Kanal Online →
              </Link>
            </div>
          </div>
        </section>
      </div>

      <CsvModal
        open={csvModalOpen}
        rows={csvRows}
        csvText={csvText}
        onClose={() => setCsvModalOpen(false)}
      />
    </div>
  );
}
