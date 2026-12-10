"use client";

import { useState } from "react";
import { useBakery } from "@/context/BakeryContext";
import {
  buildWhatsAppLink,
  formatRupiah,
  getOrderItemsSummary,
  getOrderScheduleLabel,
} from "@/lib/format";
import type { OrderRecord, OrderStatus } from "@/types/bakery";

const COLUMNS: Array<{ status: OrderStatus; title: string }> = [
  { status: "received", title: "Diterima" },
  { status: "preparing", title: "Disiapkan" },
  { status: "ready", title: "Siap" },
  { status: "done", title: "Selesai" },
];

function getTimeSlotRank(slot: string | null): number {
  if (!slot) return 9999;
  const match = slot.match(/^(\d{2})\.(\d{2})/);
  if (!match) return 9998;
  return Number(match[1]) * 60 + Number(match[2]);
}

function sortByNearestSlot(a: OrderRecord, b: OrderRecord): number {
  const rankDiff = getTimeSlotRank(a.time_slot) - getTimeSlotRank(b.time_slot);
  if (rankDiff !== 0) return rankDiff;
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

function getCompactPaymentLabel(order: OrderRecord): string {
  if (order.payment_status === "paid") {
    return `Lunas ${order.payment_method}`;
  }
  if (order.payment_method === "Bayar di toko") {
    return "Bayar di toko";
  }
  return `Menunggu ${order.payment_method}`;
}

export function TodayOrdersView() {
  const {
    staffOrders,
    staffOrdersLoading,
    refreshStaffOrders,
    updateOrderStatus,
    verifyMidtransPayment,
  } = useBakery();
  const [mobileTab, setMobileTab] = useState<OrderStatus>("received");
  const [sourceFilter, setSourceFilter] = useState<"all" | "online" | "store">("all");
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const filteredOrders = staffOrders
    .filter((o) => o.status !== "cancelled")
    .filter((o) => sourceFilter === "all" || o.source === sourceFilter)
    .sort(sortByNearestSlot);

  const grouped: Record<"received" | "preparing" | "ready" | "done", OrderRecord[]> = {
    received: filteredOrders.filter((o) => o.status === "received"),
    preparing: filteredOrders.filter((o) => o.status === "preparing"),
    ready: filteredOrders.filter((o) => o.status === "ready"),
    done: filteredOrders.filter((o) => o.status === "done"),
  };

  if (staffOrdersLoading && staffOrders.length === 0) {
    return (
      <div className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat daftar pesanan...</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[28px] font-bold">Pesanan Masuk &amp; Antrean</h1>
          <small className="text-[var(--mut)]">
            Kelola pesanan online pelanggan maupun transaksi outlet secara langsung.
          </small>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex gap-1 bg-[var(--line)] p-1 rounded-full">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "online", label: "Online" },
                { id: "store", label: "Kasir" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border-0 cursor-pointer ${
                  sourceFilter === opt.id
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
            onClick={() => void refreshStaffOrders()}
            className="ob-chip !py-2 !px-3.5 text-xs"
          >
            Muat ulang
          </button>
        </div>
      </div>

      {/* Tab kolom khusus HP */}
      <div
        className="grid grid-cols-4 gap-1.5 md:hidden"
        role="tablist"
        aria-label="Status pesanan"
      >
        {COLUMNS.map((col) => {
          const key = col.status as keyof typeof grouped;
          const isActive = mobileTab === col.status;
          return (
            <button
              key={col.status}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMobileTab(col.status)}
              className={`ob-chip !min-h-[44px] !px-2 text-xs tabular-nums ${
                isActive ? "on" : ""
              }`}
            >
              {col.title} ({grouped[key].length})
            </button>
          );
        })}
      </div>

      {/* Papan 4 kolom */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-start">
        {COLUMNS.map((col) => {
          const key = col.status as keyof typeof grouped;
          const list = grouped[key];
          const hiddenOnMobile = mobileTab !== col.status ? "hidden md:block" : "";

          return (
            <section
              key={col.status}
              aria-label={`Kolom ${col.title}`}
              className={`ob-card !p-3 !rounded-[20px] bg-[var(--card)]/80 ${hiddenOnMobile}`}
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--line)]">
                <h2 className="text-[20px] font-bold">{col.title}</h2>
                <span className="ob-tag tabular-nums">{list.length}</span>
              </div>

              {list.length === 0 ? (
                <p className="text-[var(--mut)] text-xs py-6 text-center m-0">
                  Tidak ada pesanan di tahap {col.title.toLowerCase()}.
                </p>
              ) : (
                <div className="grid gap-2.5">
                  {list.map((order) => {
                    const isDelivery = order.receive_method === "delivery";
                    const isDeliveryWithWa = Boolean(order.whatsapp) && isDelivery;
                    const canVerifyMidtrans =
                      order.payment_status !== "paid" &&
                      order.latest_payment?.gateway === "midtrans";

                    return (
                      <article
                        key={order.id}
                        className="p-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono text-[var(--mut)] block">
                              #{order.order_code} ·{" "}
                              {order.source === "online" ? "Online" : "Kasir"}
                            </span>
                            <strong className="text-[15px] block truncate">
                              {order.customer_name}
                            </strong>
                          </div>
                          <span
                            className={`ob-tag !text-[11px] !px-2.5 !py-0.5 shrink-0 ${
                              order.payment_status === "paid" ? "ok" : ""
                            }`}
                          >
                            {getCompactPaymentLabel(order)}
                          </span>
                        </div>

                        <p className="text-[13px] m-0 leading-snug">
                          {getOrderItemsSummary(order)}
                        </p>

                        <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                          <strong className="text-sm tabular-nums">
                            {formatRupiah(order.total)}
                          </strong>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="ob-tag !text-[11px] !px-2 !py-0.5">
                              {isDelivery ? "Antar kurir" : "Ambil"}
                            </span>
                            <span className="text-[var(--mut)] tabular-nums">
                              {getOrderScheduleLabel(order)}
                            </span>
                          </div>
                        </div>

                        {order.address && (
                          <p className="text-xs text-[var(--mut)] m-0">
                            {order.address}
                            {order.landmark ? ` (${order.landmark})` : ""}
                          </p>
                        )}

                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {isDeliveryWithWa && (
                            <a
                              href={buildWhatsAppLink(order)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ob-chip !min-h-[40px] !px-3 text-xs flex-1 no-underline"
                            >
                              Kirim WA
                            </a>
                          )}

                          {canVerifyMidtrans && (
                            <button
                              type="button"
                              disabled={verifyingId === order.id}
                              onClick={async () => {
                                setVerifyingId(order.id);
                                try {
                                  await verifyMidtransPayment(
                                    order.id,
                                    order.latest_payment?.midtrans_order_id ?? undefined
                                  );
                                } finally {
                                  setVerifyingId(null);
                                }
                              }}
                              className="ob-chip !min-h-[40px] !px-3 text-xs flex-1"
                            >
                              {verifyingId === order.id
                                ? "Cek..."
                                : "Verifikasi Bayar"}
                            </button>
                          )}

                          {order.status === "received" && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateOrderStatus(order.id, "preparing")
                              }
                              className="ob-chip on !min-h-[40px] !px-3 text-xs flex-1"
                            >
                              Siapkan
                            </button>
                          )}

                          {order.status === "preparing" && (
                            <button
                              type="button"
                              onClick={() => void updateOrderStatus(order.id, "ready")}
                              className="ob-chip on !min-h-[40px] !px-3 text-xs flex-1"
                            >
                              Siap Diambil
                            </button>
                          )}

                          {order.status === "ready" && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateOrderStatus(order.id, "done", {
                                  markPaid:
                                    order.payment_status !== "paid" &&
                                    order.payment_method === "Bayar di toko",
                                })
                              }
                              className="ob-chip on !min-h-[40px] !px-3 text-xs flex-1"
                            >
                              {order.payment_status !== "paid" &&
                              order.payment_method === "Bayar di toko"
                                ? "Bayar & Selesai"
                                : "Selesai"}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
