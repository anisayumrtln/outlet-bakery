"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useBakery } from "@/context/BakeryContext";
import { apiDownloadFile, apiFetch } from "@/lib/api/laravelClient";
import {
  formatRupiah,
  getOrderItemsSummary,
  getOrderPaymentBadgeLabel,
  getOrderScheduleLabel,
  getOrderStatusLabel,
} from "@/lib/format";
import type { OrderRecord } from "@/types/bakery";

export function OwnerTransactionsView() {
  const { auth, showToast } = useBakery();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState<"csv" | "xlsx" | null>(null);

  const loadTransactions = useCallback(async () => {
    if (!auth?.token) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set("start_date", startDate);
      if (endDate) qs.set("end_date", endDate);
      if (source) qs.set("source", source);
      if (status) qs.set("status", status);
      if (search.trim()) qs.set("q", search.trim());
      const suffix = qs.toString() ? `?${qs.toString()}` : "";

      const res = await apiFetch<{ orders: OrderRecord[] }>(
        `/api/v1/owner/transactions${suffix}`,
        { token: auth.token }
      );
      setOrders(res.orders);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memuat transaksi.");
    } finally {
      setLoading(false);
    }
  }, [auth?.token, endDate, search, showToast, source, startDate, status]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const handleExport = async (format: "csv" | "xlsx") => {
    if (!auth?.token) return;
    setExporting(format);
    try {
      const qs = new URLSearchParams({ format });
      if (startDate && endDate) {
        qs.set("period", "custom");
        qs.set("start_date", startDate);
        qs.set("end_date", endDate);
      } else {
        qs.set("period", "month");
      }

      await apiDownloadFile(
        `/api/v1/owner/reports/export?${qs.toString()}`,
        auth.token,
        `transaksi-outlet-bakery.${format}`
      );
      showToast(`Export ${format.toUpperCase()} selesai`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengunduh laporan.");
    } finally {
      setExporting(null);
    }
  };

  const totalAmount = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Transaksi &amp; Laporan Penjualan
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Filter transaksi berdasarkan tanggal, sumber, dan status, lalu export ke CSV atau Excel.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport("csv")}
            className="ob-chip !min-h-[42px] !px-4 text-xs"
          >
            {exporting === "csv" ? "..." : "Export CSV"}
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExport("xlsx")}
            className="ob-chip on !min-h-[42px] !px-4 text-xs"
          >
            {exporting === "xlsx" ? "..." : "Export Excel"}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="ob-card !p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs text-[var(--mut)] mb-1">Dari tanggal</label>
          <input
            type="date"
            className="ob-input !min-h-[40px]"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--mut)] mb-1">Sampai tanggal</label>
          <input
            type="date"
            className="ob-input !min-h-[40px]"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--mut)] mb-1">Sumber</label>
          <select
            className="ob-input !min-h-[40px]"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="">Semua</option>
            <option value="store">Kasir Outlet</option>
            <option value="online">Pesanan Online</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--mut)] mb-1">Status</label>
          <select
            className="ob-input !min-h-[40px]"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Semua</option>
            <option value="received">Diterima</option>
            <option value="preparing">Disiapkan</option>
            <option value="ready">Siap</option>
            <option value="done">Selesai</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--mut)] mb-1">Cari</label>
          <input
            className="ob-input !min-h-[40px]"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kode order / pelanggan..."
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-sm px-1">
        <span className="text-[var(--mut)]">
          Menampilkan <strong>{orders.length}</strong> transaksi
        </span>
        <strong>
          Total nilai: <span className="text-[var(--acc)]">{formatRupiah(totalAmount)}</span>
        </strong>
      </div>

      <div className="ob-card !p-4 overflow-x-auto">
        {loading ? (
          <p className="text-[var(--mut)] m-0">Memuat riwayat transaksi...</p>
        ) : orders.length === 0 ? (
          <p className="text-[var(--mut)] m-0">
            Tidak ada transaksi yang cocok dengan filter.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                <th className="py-2.5 px-2">Kode</th>
                <th className="py-2.5 px-2">Waktu</th>
                <th className="py-2.5 px-2">Pelanggan</th>
                <th className="py-2.5 px-2">Item</th>
                <th className="py-2.5 px-2">Jadwal</th>
                <th className="py-2.5 px-2">Pembayaran</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-[var(--line)]/70 last:border-b-0"
                >
                  <td className="py-2.5 px-2 font-mono font-semibold whitespace-nowrap">
                    #{order.order_code}
                  </td>
                  <td className="py-2.5 px-2 text-[var(--mut)] whitespace-nowrap">
                    {new Date(order.created_at).toLocaleString("id-ID")}
                  </td>
                  <td className="py-2.5 px-2">
                    <strong>{order.customer_name}</strong>
                    <small className="block text-[11px] text-[var(--mut)]">
                      {order.source === "store" ? "Kasir Toko" : "Online"}
                    </small>
                  </td>
                  <td className="py-2.5 px-2">{getOrderItemsSummary(order)}</td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    {getOrderScheduleLabel(order)}
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    <span
                      className={`ob-tag !text-[11px] ${
                        order.payment_status === "paid" ? "ok" : ""
                      }`}
                    >
                      {getOrderPaymentBadgeLabel(order)}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    <span className="ob-tag !text-[11px]">
                      {getOrderStatusLabel(order.status)}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-semibold tabular-nums whitespace-nowrap">
                    {formatRupiah(order.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
