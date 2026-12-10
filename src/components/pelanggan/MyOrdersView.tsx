"use client";

import { useEffect, useState } from "react";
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
  const {
    auth,
    myOrders,
    myOrdersLoading,
    refreshMyOrders,
    verifyMidtransPayment,
  } = useBakery();
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  useEffect(() => {
    void refreshMyOrders();

    const interval = setInterval(() => {
      void refreshMyOrders();
    }, 10000);

    const handleFocus = () => {
      void refreshMyOrders();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshMyOrders]);

  if (myOrdersLoading && myOrders.length === 0) {
    return (
      <section className="ob-card">
        <p className="text-[var(--mut)] m-0">Memuat daftar pesanan Anda...</p>
      </section>
    );
  }

  if (!myOrders.length) {
    return (
      <section className="ob-card space-y-3">
        <h1 className="text-[28px] font-bold">Belum ada pesanan</h1>
        <p className="text-[var(--mut)] m-0">
          {auth?.role === "customer"
            ? "Pesanan yang Anda buat akan tampil di sini lengkap dengan status pembuatannya."
            : "Pesanan dari perangkat ini atau akun pelanggan Anda akan muncul di sini."}
        </p>
        <div className="flex gap-2 flex-wrap">
          <Link href="/pesan" className="ob-btn inline-block !w-auto !px-7 no-underline !mt-0">
            Buat pesanan
          </Link>
          {!auth && (
            <Link href="/login?role=customer" className="ob-chip no-underline">
              Masuk akun pelanggan
            </Link>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-[28px] font-bold">Riwayat &amp; Status Pesanan</h1>
          {auth?.role === "customer" && (
            <small className="text-[var(--mut)]">
              Menampilkan riwayat pesanan akun {auth.name}
            </small>
          )}
        </div>
        <button
          type="button"
          onClick={() => void refreshMyOrders()}
          className="ob-chip"
        >
          Perbarui status
        </button>
      </div>

      {myOrders.map((order) => {
        const isCancelled = order.status === "cancelled";
        const stepRank =
          order.status === "done"
            ? 4
            : order.status === "ready"
              ? 3
              : order.status === "preparing"
                ? 2
                : 1;
        const canVerifyMidtrans =
          order.payment_status !== "paid" &&
          order.latest_payment?.gateway === "midtrans" &&
          !isCancelled;

        return (
          <article key={order.id} className="ob-card space-y-2.5">
            <div className="flex items-center justify-between gap-2.5 flex-wrap">
              <div>
                <span className="text-xs font-mono text-[var(--mut)] block">
                  #{order.order_code} ·{" "}
                  {new Date(order.created_at).toLocaleString("id-ID")}
                </span>
                <h2 className="text-[22px] font-bold">{order.customer_name}</h2>
              </div>
              <span className={`ob-tag ${order.status === "done" || order.status === "ready" ? "ok" : ""}`}>
                {getOrderStatusLabel(order.status)}
              </span>
            </div>

            {!isCancelled && (
              <>
                <div
                  className="flex items-center mt-2 mb-1"
                  aria-label={`Status: ${getOrderStatusLabel(order.status)}`}
                >
                  {[1, 2, 3, 4].map((step, idx) => (
                    <div key={step} className="contents">
                      {idx > 0 && (
                        <span className="flex-1 h-0.5 bg-[var(--line)]" aria-hidden="true" />
                      )}
                      <span
                        className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold ${
                          stepRank >= step
                            ? "bg-[var(--acc)] text-white"
                            : "bg-[var(--bar)] text-[var(--ink)]"
                        }`}
                      >
                        {stepRank >= step ? "✓" : "·"}
                      </span>
                    </div>
                  ))}
                </div>
                <small className="text-[var(--mut)] block">
                  Diterima · Disiapkan · Siap diambil/diantar · Selesai
                </small>
              </>
            )}

            <p className="mt-1 mb-0.5">{getOrderItemsSummary(order)}</p>
            <div>
              <strong>{formatRupiah(order.total)}</strong>{" "}
              <span className="text-[var(--mut)]">
                · {getOrderPaymentBadgeLabel(order)} · {getOrderScheduleLabel(order)}
              </span>
            </div>

            {canVerifyMidtrans && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {order.latest_payment?.redirect_url && (
                  <a
                    href={order.latest_payment.redirect_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ob-chip on text-xs no-underline"
                  >
                    Buka halaman bayar Midtrans
                  </a>
                )}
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
                  className="ob-chip text-xs"
                >
                  {verifyingId === order.id
                    ? "Memverifikasi..."
                    : "Verifikasi Pembayaran"}
                </button>
              </div>
            )}

            {order.receive_method === "delivery" && <WhatsAppPreview order={order} />}
          </article>
        );
      })}
    </div>
  );
}
