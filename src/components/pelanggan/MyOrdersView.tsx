"use client";

import { useEffect, useState } from "react";
import { WhatsAppPreview } from "@/components/shared/WhatsAppPreview";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckoutStepper } from "@/components/ui/Stepper";
import { useBakery } from "@/context/BakeryContext";
import {
  formatRupiah,
  getOrderItemsSummary,
  getOrderPaymentBadgeLabel,
  getOrderScheduleLabel,
  getOrderStatusLabel,
} from "@/lib/format";
import type { OrderStatus } from "@/types/bakery";

const ORDER_STEPS = ["Diterima", "Disiapkan", "Siap", "Selesai"];

function getStatusBadgeTone(status: OrderStatus): BadgeTone {
  if (status === "done" || status === "ready") return "primary";
  if (status === "preparing") return "caramel";
  if (status === "cancelled") return "danger";
  return "pastel";
}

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
      <div className="w-full bakery-pattern-bg min-h-[70vh] py-10 px-4">
        <div className="max-w-[820px] mx-auto">
          <Card>
            <p className="text-[var(--bakery-muted)] m-0">
              Memuat daftar pesanan Anda...
            </p>
          </Card>
        </div>
      </div>
    );
  }

  if (!myOrders.length) {
    return (
      <div className="w-full bakery-pattern-bg min-h-[70vh] py-10 px-4">
        <div className="max-w-[680px] mx-auto">
          <Card padding="lg" className="space-y-4">
            <h1 className="font-display text-[34px] font-bold">
              Belum ada pesanan
            </h1>
            <p className="text-[var(--bakery-muted)] m-0 text-sm">
              {auth?.role === "customer"
                ? "Pesanan yang Anda buat akan tampil di sini lengkap dengan status pembuatannya."
                : "Pesanan dari perangkat ini atau akun pelanggan Anda akan muncul di sini."}
            </p>
            <div className="flex gap-2.5 flex-wrap">
              <Button href="/pesan" variant="primary" size="md">
                Buat pesanan
              </Button>
              {!auth && (
                <Button href="/login?role=customer" variant="outline" size="md">
                  Masuk akun pelanggan
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bakery-pattern-bg min-h-[calc(100vh-76px)] py-8 sm:py-12">
      <div className="max-w-[860px] mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <span className="bakery-kicker text-[var(--bakery-caramel)] block">
              Pelacakan pesanan
            </span>
            <h1 className="font-display text-[36px] font-bold mt-0.5">
              Pesanan <span className="italic text-[var(--bakery-primary)]">saya</span>
            </h1>
            {auth?.role === "customer" && (
              <small className="text-[var(--bakery-muted)]">
                Menampilkan riwayat pesanan akun {auth.name}
              </small>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshMyOrders()}
          >
            Perbarui status
          </Button>
        </div>

        <div className="grid gap-4">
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
              <Card key={order.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2.5 flex-wrap">
                  <div>
                    <span className="text-xs font-mono text-[var(--bakery-muted)] block">
                      #{order.order_code} ·{" "}
                      {new Date(order.created_at).toLocaleString("id-ID")}
                    </span>
                    <h2 className="font-display text-[26px] font-bold leading-tight mt-0.5">
                      {order.customer_name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge tone={getStatusBadgeTone(order.status)}>
                      {getOrderStatusLabel(order.status)}
                    </Badge>
                    <Badge
                      tone={order.payment_status === "paid" ? "primary" : "neutral"}
                    >
                      {getOrderPaymentBadgeLabel(order)}
                    </Badge>
                  </div>
                </div>

                {!isCancelled && (
                  <CheckoutStepper steps={ORDER_STEPS} currentStep={stepRank} />
                )}

                <div className="pt-2 border-t border-dashed border-[var(--bakery-ink)]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="m-0 text-sm font-medium">
                    {getOrderItemsSummary(order)}
                  </p>
                  <div className="text-sm shrink-0">
                    <strong className="font-display text-[22px] text-[var(--bakery-caramel)] tabular-nums">
                      {formatRupiah(order.total)}
                    </strong>{" "}
                    <span className="text-xs text-[var(--bakery-muted)]">
                      · {getOrderScheduleLabel(order)}
                    </span>
                  </div>
                </div>

                {canVerifyMidtrans && (
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {order.latest_payment?.redirect_url && (
                      <Button
                        href={order.latest_payment.redirect_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="caramel"
                        size="sm"
                      >
                        Buka halaman bayar Midtrans
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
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
                    >
                      {verifyingId === order.id
                        ? "Memverifikasi..."
                        : "Verifikasi Pembayaran"}
                    </Button>
                  </div>
                )}

                {order.receive_method === "delivery" && (
                  <WhatsAppPreview order={order} />
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
