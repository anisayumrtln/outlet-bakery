"use client";

import { useState } from "react";
import { useBakery } from "@/context/BakeryContext";
import {
  formatRupiah,
  getOrderItemsSummary,
  getOrderItemsTotalQty,
  isSameLocalDate,
} from "@/lib/format";

const PAYMENT_BAR_METHODS = ["QRIS", "E-wallet", "Tunai"] as const;

export function DailyRecapView() {
  const {
    staffOrders,
    staffOrdersLoading,
    cashierTransactions,
    refreshCashierTransactions,
    showToast,
  } = useBakery();
  const [searchQuery, setSearchQuery] = useState("");
  const [closeModalOpen, setCloseModalOpen] = useState(false);

  const today = new Date();
  const todayCompletedOrders = staffOrders.filter(
    (order) =>
      isSameLocalDate(order.created_at, today) &&
      (order.payment_status === "paid" || order.status === "done")
  );

  const todayRevenue = todayCompletedOrders.reduce(
    (sum, order) => sum + order.total,
    0
  );
  const totalNotes = todayCompletedOrders.length;
  const totalItems = todayCompletedOrders.reduce(
    (sum, order) => sum + getOrderItemsTotalQty(order),
    0
  );

  const methodTotals = PAYMENT_BAR_METHODS.map((method) => {
    const amount = todayCompletedOrders
      .filter((order) => order.payment_method === method)
      .reduce((sum, order) => sum + order.total, 0);
    return { method, amount };
  });

  const maxMethodAmount = Math.max(1, ...methodTotals.map((m) => m.amount));

  const filteredHistory = todayCompletedOrders.filter((order) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const code = (order.transaksi?.transaction_code ?? order.order_code).toLowerCase();
    const summary = getOrderItemsSummary(order).toLowerCase();
    const method = order.payment_method.toLowerCase();
    const customer = order.customer_name.toLowerCase();
    return (
      code.includes(q) ||
      summary.includes(q) ||
      method.includes(q) ||
      customer.includes(q)
    );
  });

  if (staffOrdersLoading && staffOrders.length === 0) {
    return (
      <div className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat rekap harian...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[28px] font-bold">Rekap harian &amp; Riwayat Transaksi</h1>
          <small className="text-[var(--mut)]">
            {cashierTransactions.length} transaksi tercatat di database
          </small>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshCashierTransactions()}
            className="ob-chip !min-h-[44px] !px-4"
          >
            Muat ulang
          </button>
          <button
            type="button"
            onClick={() => setCloseModalOpen(true)}
            className="ob-chip on !min-h-[44px] !px-5"
          >
            Tutup kasir
          </button>
        </div>
      </div>

      {/* Baris Kartu Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="ob-stat dk">
          <small>Pendapatan</small>
          <strong className="block font-display font-bold text-[32px] tabular-nums">
            {formatRupiah(todayRevenue)}
          </strong>
        </div>
        <div className="ob-stat">
          <small>Jumlah nota</small>
          <strong className="block font-display font-bold text-[32px] tabular-nums">
            {totalNotes}
          </strong>
        </div>
        <div className="ob-stat !bg-[var(--card)] border border-[var(--line)]">
          <small>Item terjual</small>
          <strong className="block font-display font-bold text-[32px] tabular-nums">
            {totalItems}
          </strong>
        </div>
      </div>

      {/* Rincian Per Metode Bayar (Batang Horizontal) */}
      <section className="ob-card" aria-labelledby="metode-bayar-heading">
        <h2 id="metode-bayar-heading" className="text-[22px] font-bold mb-3">
          Rincian per metode bayar
        </h2>
        <div className="grid gap-3">
          {methodTotals.map(({ method, amount }) => {
            const pct =
              amount > 0
                ? Math.max(4, Math.round((amount / maxMethodAmount) * 100))
                : 0;
            return (
              <div key={method}>
                <div className="flex items-center justify-between gap-2 text-sm mb-1">
                  <span className="font-medium">{method}</span>
                  <strong className="tabular-nums">{formatRupiah(amount)}</strong>
                </div>
                <div className="h-3 bg-[var(--line)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--acc)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabel Riwayat Transaksi */}
      <section className="ob-card space-y-3" aria-labelledby="riwayat-transaksi-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 id="riwayat-transaksi-heading" className="text-[22px] font-bold">
            Riwayat transaksi
          </h2>
          <div className="sm:w-[280px]">
            <label htmlFor="recap-search" className="sr-only">
              Cari transaksi
            </label>
            <input
              id="recap-search"
              className="ob-input !min-h-[44px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nota, item, atau metode..."
            />
          </div>
        </div>

        {filteredHistory.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                  <th className="py-2.5 px-2 font-medium">No. Nota</th>
                  <th className="py-2.5 px-2 font-medium">Jam</th>
                  <th className="py-2.5 px-2 font-medium">Item</th>
                  <th className="py-2.5 px-2 font-medium">Metode</th>
                  <th className="py-2.5 px-2 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((order) => {
                  const timeText = new Date(order.created_at)
                    .toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                    .replace(".", ":");

                  return (
                    <tr
                      key={order.id}
                      className="border-b border-[var(--line)]/70 last:border-b-0"
                    >
                      <td className="py-2.5 px-2 font-mono font-semibold whitespace-nowrap">
                        #{order.transaksi?.transaction_code ?? order.order_code}
                      </td>
                      <td className="py-2.5 px-2 tabular-nums whitespace-nowrap text-[var(--mut)]">
                        {timeText}
                      </td>
                      <td className="py-2.5 px-2">{getOrderItemsSummary(order)}</td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className="ob-tag ok !text-[11px]">
                          {order.payment_method}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatRupiah(order.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[var(--mut)] m-0">
            {todayCompletedOrders.length === 0
              ? "Belum ada transaksi selesai hari ini."
              : "Tidak ada transaksi yang cocok dengan pencarian."}
          </p>
        )}
      </section>

      {/* Modal Tutup Kasir */}
      {closeModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutup-kasir-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCloseModalOpen(false);
          }}
        >
          <div className="ob-card w-full max-w-[440px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="tutup-kasir-title" className="text-[24px] font-bold">
                Ringkasan tutup kasir
              </h2>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="ob-chip !min-h-[44px]"
              >
                Tutup
              </button>
            </div>

            <p className="text-[var(--mut)] text-[13px] m-0">
              Periksa kembali jumlah transaksi dan uang masuk hari ini sebelum
              menutup shift kasir.
            </p>

            <div className="ob-stat dk">
              <small>Total pendapatan hari ini</small>
              <strong className="block font-display text-[32px] font-bold tabular-nums">
                {formatRupiah(todayRevenue)}
              </strong>
              <small className="opacity-85 tabular-nums">
                {totalNotes} nota · {totalItems} item terjual
              </small>
            </div>

            <div className="ob-card space-y-1.5">
              {methodTotals.map(({ method, amount }) => (
                <div
                  key={method}
                  className="flex justify-between gap-2 text-sm tabular-nums"
                >
                  <span>{method}</span>
                  <strong>{formatRupiah(amount)}</strong>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="ob-btn alt !mt-0 !min-h-[48px]"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => {
                  setCloseModalOpen(false);
                  showToast("Rekap tutup kasir sudah dicek");
                }}
                className="ob-btn !mt-0 !min-h-[48px]"
              >
                Konfirmasi selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
