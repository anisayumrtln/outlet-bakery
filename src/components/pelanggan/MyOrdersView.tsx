"use client";

import { useEffect } from "react";
import Link from "next/link";
import { WhatsAppPreview } from "@/components/shared/WhatsAppPreview";
import { useBakery } from "@/context/BakeryContext";
import {
  formatRupiah,
  getOrderItemsSummary,
  getOrderPaymentBadgeLabel,
  getOrderScheduleLabel,
  getOrderStatusLabel,
} from "@/lib/format";

export function MyOrdersView() {
  const { myOrders, myOrdersLoading, refreshMyOrders, supabaseConfigured } = useBakery();

  useEffect(() => {
    if (!supabaseConfigured) return;
    void refreshMyOrders();

    // Periksa pembaruan status pesanan secara berkala tanpa membaca pesanan orang lain
    const interval = setInterval(() => {
      void refreshMyOrders();
    }, 8000);

    const handleFocus = () => {
      void refreshMyOrders();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshMyOrders, supabaseConfigured]);

  if (myOrdersLoading && myOrders.length === 0) {
    return (
      <section className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat daftar pesanan Anda...</p>
      </section>
    );
  }

  if (!myOrders.length) {
    return (
      <section className="ob-card">
        <h1 className="text-[28px] font-bold">Belum ada pesanan</h1>
        <p className="text-[var(--mut)] mt-1.5 mb-3">
          Pesanan yang kamu buat dari perangkat ini akan muncul di sini beserta
          statusnya.
        </p>
        <Link href="/pesan" className="ob-btn inline-block !w-auto !px-7 no-underline">
          Buat pesanan
        </Link>
      </section>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[28px] font-bold">Pesanan saya</h1>
        <button
          type="button"
          onClick={() => void refreshMyOrders()}
          className="ob-chip"
        >
          Perbarui status
        </button>
      </div>

      {myOrders.map((order) => {
        const isPreparingOrDone =
          order.status === "preparing" || order.status === "done";
        const isDone = order.status === "done";

        return (
          <article key={order.id} className="ob-card">
            <div className="flex items-center justify-between gap-2.5 flex-wrap">
              <h2 className="text-[22px] font-bold">{order.customer_name}</h2>
              <span className={`ob-tag ${isDone ? "ok" : ""}`}>
                {getOrderStatusLabel(order.status)}
              </span>
            </div>

            <div
              className="flex items-center mt-3 mb-1"
              aria-label={`Status: ${getOrderStatusLabel(order.status)}`}
            >
              <span className="w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold bg-[var(--acc)] text-white">
                ✓
              </span>
              <span className="flex-1 h-0.5 bg-[var(--line)]" aria-hidden="true" />
              <span
                className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold ${isPreparingOrDone
                    ? "bg-[var(--acc)] text-white"
                    : "bg-[var(--bar)] text-[var(--ink)]"
                  }`}
              >
                {isPreparingOrDone ? "✓" : "·"}
              </span>
              <span className="flex-1 h-0.5 bg-[var(--line)]" aria-hidden="true" />
              <span
                className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold ${isDone
                    ? "bg-[var(--acc)] text-white"
                    : "bg-[var(--bar)] text-[var(--ink)]"
                  }`}
              >
                {isDone ? "✓" : "·"}
              </span>
            </div>

            <small className="text-[var(--mut)] block">
              Diterima · Disiapkan · Selesai
            </small>

            <p className="mt-2 mb-0.5">{getOrderItemsSummary(order)}</p>
            <strong>{formatRupiah(order.total)}</strong>{" "}
            <span className="text-[var(--mut)]">
              · {getOrderPaymentBadgeLabel(order)} · {getOrderScheduleLabel(order)}
            </span>

            {order.receive_method === "delivery" && <WhatsAppPreview order={order} />}
          </article>
        );
      })}
    </div>
  );
}
