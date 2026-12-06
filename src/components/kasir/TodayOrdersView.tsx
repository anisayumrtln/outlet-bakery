"use client";

import { useState } from "react";
import { useBakery } from "@/context/BakeryContext";
import {
  buildWhatsAppLink,
  formatRupiah,
  getOrderItemsSummary,
  getOrderScheduleLabel,
  isSameLocalDate,
} from "@/lib/format";
import type { OrderRecord, OrderStatus } from "@/types/bakery";

const COLUMNS: Array<{ status: OrderStatus; title: string }> = [
  { status: "received", title: "Diterima" },
  { status: "preparing", title: "Disiapkan" },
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
  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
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
  const { staffOrders, staffOrdersLoading, notifications, updateOrderStatus } =
    useBakery();
  const [mobileTab, setMobileTab] = useState<OrderStatus>("received");

  const today = new Date();
  const todayOrders = staffOrders
    .filter((order) => isSameLocalDate(order.created_at, today))
    .sort(sortByNearestSlot);

  const grouped: Record<OrderStatus, OrderRecord[]> = {
    received: todayOrders.filter((o) => o.status === "received"),
    preparing: todayOrders.filter((o) => o.status === "preparing"),
    done: todayOrders.filter((o) => o.status === "done"),
  };

  if (staffOrdersLoading && staffOrders.length === 0) {
    return (
      <div className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat daftar pesanan hari ini...</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-[28px] font-bold">Pesanan hari ini</h1>
        <div className="flex items-center gap-2 text-xs text-[var(--mut)] tabular-nums">
          <span className="ob-tag">Diterima: {grouped.received.length}</span>
          <span className="ob-tag">Disiapkan: {grouped.preparing.length}</span>
          <span className="ob-tag ok">Selesai: {grouped.done.length}</span>
        </div>
      </div>

      {/* Tab kolom khusus HP */}
      <div
        className="grid grid-cols-3 gap-1.5 md:hidden"
        role="tablist"
        aria-label="Status pesanan"
      >
        {COLUMNS.map((col) => {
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
              {col.title} ({grouped[col.status].length})
            </button>
          );
        })}
      </div>

      {/* Papan 3 kolom (di HP hanya kolom tab aktif) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
        {COLUMNS.map((col) => {
          const list = grouped[col.status];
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
                    const isDeliveryWithWa =
                      Boolean(order.whatsapp) && isDelivery;
                    const waLog = isDeliveryWithWa
                      ? notifications.find(
                          (n) =>
                            n.order_id === order.id && n.channel === "whatsapp"
                        )
                      : undefined;

                    return (
                      <article
                        key={order.id}
                        className="p-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <strong className="text-[15px]">
                              {order.customer_name}
                            </strong>
                            {order.status === "received" && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--acc)] text-white">
                                Baru
                              </span>
                            )}
                          </div>
                          <span
                            className={`ob-tag !text-[11px] !px-2.5 !py-0.5 ${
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

                        {waLog?.status === "failed" && (
                          <p className="text-[11px] text-[#8a3f23] m-0">
                            WA otomatis gagal, gunakan tombol Kirim WA manual.
                          </p>
                        )}

                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {isDeliveryWithWa && (
                            <a
                              href={buildWhatsAppLink(order)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ob-chip !min-h-[44px] !px-3.5 text-xs flex-1"
                            >
                              Kirim WA
                            </a>
                          )}

                          {order.status === "received" && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateOrderStatus(order.id, "preparing")
                              }
                              className="ob-chip on !min-h-[44px] !px-3.5 text-xs flex-1"
                            >
                              Siapkan
                            </button>
                          )}

                          {order.status === "preparing" && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateOrderStatus(order.id, "done")
                              }
                              className="ob-chip on !min-h-[44px] !px-3.5 text-xs flex-1"
                            >
                              Tandai selesai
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
