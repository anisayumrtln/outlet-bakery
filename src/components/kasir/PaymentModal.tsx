"use client";

import { useEffect, useState } from "react";
import {
  type PendingPosDigitalOrder,
  useBakery,
} from "@/context/BakeryContext";
import { formatRupiah } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { PaymentMethod, PosReceipt } from "@/types/bakery";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ["QRIS", "E-wallet", "Tunai"];
const QUICK_CASH_AMOUNTS = [20000, 50000, 100000];

export function PaymentModal({ open, onClose }: PaymentModalProps) {
  const {
    supabaseConfigured,
    posCartItems,
    posCartTotal,
    staffOrders,
    refreshStaffOrders,
    completeCashPosPayment,
    createDigitalPosPayment,
    confirmLocalDigitalPayment,
    showToast,
  } = useBakery();

  const [method, setMethod] = useState<PaymentMethod>("QRIS");
  const [cashInput, setCashInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [pendingDigital, setPendingDigital] =
    useState<PendingPosDigitalOrder | null>(null);
  const [paidReceipt, setPaidReceipt] = useState<PosReceipt | null>(null);

  const pendingOrderId = pendingDigital?.receipt.orderId ?? null;
  const matchedStaffOrder = pendingOrderId
    ? staffOrders.find((order) => order.id === pendingOrderId)
    : undefined;
  const isWebhookPaid = matchedStaffOrder?.payment_status === "paid";

  // Pantau status lunas otomatis via Supabase Realtime saat webhook masuk
  useEffect(() => {
    if (!open || !pendingOrderId || paidReceipt) return;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`pos-payment-${pendingOrderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${pendingOrderId}`,
        },
        (payload) => {
          const next = payload.new as { payment_status?: string };
          if (next.payment_status === "paid" && pendingDigital) {
            setPaidReceipt(pendingDigital.receipt);
            setPendingDigital(null);
            showToast("Pembayaran Lunas diterima!");
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [open, paidReceipt, pendingDigital, pendingOrderId, showToast]);

  const effectiveReceipt =
    paidReceipt ??
    (isWebhookPaid && pendingDigital ? pendingDigital.receipt : null);

  if (!open) return null;

  const numericCash = Number(cashInput.replace(/\D/g, "")) || 0;
  const activeTotal =
    effectiveReceipt?.total ?? pendingDigital?.receipt.total ?? posCartTotal;
  const activeItems =
    effectiveReceipt?.items ?? pendingDigital?.receipt.items ?? posCartItems;
  const change = numericCash - activeTotal;
  const isCashInsufficient = numericCash < posCartTotal;

  const handleConfirmCash = async () => {
    if (isCashInsufficient) return;

    setSubmitting(true);
    try {
      const createdReceipt = await completeCashPosPayment(numericCash);
      setPaidReceipt(createdReceipt);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal memproses pembayaran tunai.";
      showToast(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDigital = async () => {
    if (method !== "QRIS" && method !== "E-wallet") return;

    setSubmitting(true);
    try {
      const pending = await createDigitalPosPayment(method);
      setPendingDigital(pending);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal membuat pembayaran QRIS/E-wallet.";
      showToast(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckDigitalStatus = async () => {
    if (!pendingDigital) return;

    if (!supabaseConfigured) {
      confirmLocalDigitalPayment(pendingDigital.receipt.orderId);
      setPaidReceipt(pendingDigital.receipt);
      setPendingDigital(null);
      return;
    }

    await refreshStaffOrders();
    showToast("Status pembayaran diperiksa");
  };

  const handleClose = () => {
    setMethod("QRIS");
    setCashInput("");
    setPendingDigital(null);
    setPaidReceipt(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-pembayaran-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) handleClose();
      }}
    >
      <div className="ob-card w-full max-w-[440px] max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2.5">
          <h2 id="modal-pembayaran-title" className="text-[24px] font-bold">
            Pembayaran
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            className="ob-chip !min-h-[44px]"
          >
            Tutup
          </button>
        </div>

        <div className="bg-[var(--ink)] text-[var(--bg)] rounded-[18px] p-4 mt-3 mb-3">
          <span className="text-[#e8c9a0] text-[13px]">Total pembayaran</span>
          <div className="font-display font-bold text-[36px] leading-tight tabular-nums">
            {formatRupiah(activeTotal)}
          </div>
          <small className="opacity-90">
            {activeItems
              .map((item) => `${item.name} × ${item.quantity}`)
              .join(", ")}
          </small>
        </div>

        {!effectiveReceipt && !pendingDigital && (
          <div
            className="grid grid-cols-3 gap-2 my-3"
            role="tablist"
            aria-label="Metode pembayaran"
          >
            {PAYMENT_METHODS.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={method === item}
                onClick={() => setMethod(item)}
                className={`ob-chip !min-h-[44px] w-full ${method === item ? "on" : ""}`}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {effectiveReceipt ? (
          <div>
            <div className="ob-card font-mono text-xs text-left kasir-struk-printable">
              <h3 className="text-[22px] font-bold text-center font-display">
                Struk digital
              </h3>
              <p className="text-center text-[var(--mut)] m-0 tabular-nums">
                Outlet Bakery
                <br />
                Nota #{effectiveReceipt.receiptCode} · {effectiveReceipt.timestamp}
              </p>

              <hr className="border-0 border-t border-[var(--line)] my-2.5" />

              {effectiveReceipt.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-2 py-1 tabular-nums"
                >
                  <span>
                    {item.quantity} x {item.name}
                  </span>
                  <span>{formatRupiah(item.price * item.quantity)}</span>
                </div>
              ))}

              <hr className="border-0 border-t border-[var(--line)] my-2.5" />

              <div className="flex justify-between gap-2 py-1 font-bold tabular-nums">
                <span>Total</span>
                <span>{formatRupiah(effectiveReceipt.total)}</span>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <span>Metode</span>
                <span>{effectiveReceipt.method}</span>
              </div>
              {effectiveReceipt.method === "Tunai" &&
                typeof effectiveReceipt.cashReceived === "number" && (
                  <>
                    <div className="flex justify-between gap-2 py-1 tabular-nums">
                      <span>Uang diterima</span>
                      <span>{formatRupiah(effectiveReceipt.cashReceived)}</span>
                    </div>
                    <div className="flex justify-between gap-2 py-1 tabular-nums font-bold">
                      <span>Kembalian</span>
                      <span>{formatRupiah(effectiveReceipt.changeAmount ?? 0)}</span>
                    </div>
                  </>
                )}

              <p className="text-center mt-3 mb-0">
                <span className="ob-tag ok">Lunas</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="ob-btn alt !mt-0 !min-h-[48px]"
              >
                Cetak
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="ob-btn !mt-0 !min-h-[48px]"
              >
                Transaksi baru
              </button>
            </div>
          </div>
        ) : pendingDigital ? (
          <div>
            <div className="ob-card text-center">
              {pendingDigital.midtrans.qrImageUrl ? (
                <div>
                  <p className="font-medium mt-0 mb-2">
                    Pindai kode QRIS untuk membayar
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pendingDigital.midtrans.qrImageUrl}
                    alt="Kode QRIS pembayaran kasir"
                    className="w-[210px] h-[210px] mx-auto my-2 bg-white p-2 rounded-xl border border-[var(--line)] object-contain"
                  />
                </div>
              ) : pendingDigital.midtrans.redirectUrl ? (
                <div>
                  <p className="mt-0 mb-2">
                    Buka halaman bayar untuk metode{" "}
                    <strong>{pendingDigital.receipt.method}</strong>.
                  </p>
                  <a
                    href={pendingDigital.midtrans.redirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ob-btn inline-block no-underline !mt-1 !min-h-[44px] mb-2"
                  >
                    Buka halaman bayar
                  </a>
                </div>
              ) : (
                <div className="py-3">
                  <div className="w-[180px] h-[180px] mx-auto rounded-2xl border-2 border-dashed border-[var(--acc)] bg-[var(--soft)] grid place-items-center p-4">
                    <span className="font-display text-2xl font-bold text-[var(--ink)]">
                      {pendingDigital.receipt.method}
                      <small className="block text-xs font-sans font-normal mt-1 tabular-nums">
                        {formatRupiah(pendingDigital.receipt.total)}
                      </small>
                    </span>
                  </div>
                </div>
              )}

              <small className="text-[var(--mut)] block mb-2 tabular-nums">
                Nota #{pendingDigital.receipt.receiptCode}
              </small>

              <span className="ob-tag">● Menunggu pembayaran</span>
            </div>

            <button
              type="button"
              onClick={() => void handleCheckDigitalStatus()}
              className="ob-btn !min-h-[48px]"
            >
              Cek status pembayaran
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="ob-btn alt !min-h-[44px]"
            >
              Tutup
            </button>
          </div>
        ) : method === "Tunai" ? (
          <div>
            <div className="ob-card space-y-3">
              <div>
                <label
                  htmlFor="pos-cash-input"
                  className="block text-xs font-medium text-[var(--mut)] mb-1"
                >
                  Uang diterima (Rp)
                </label>
                <input
                  id="pos-cash-input"
                  className="ob-input !min-h-[48px] text-lg font-semibold tabular-nums"
                  inputMode="numeric"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setCashInput(String(posCartTotal))}
                  className="ob-chip !min-h-[44px] !px-2 text-xs"
                >
                  Uang pas
                </button>
                {QUICK_CASH_AMOUNTS.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setCashInput(String(amount))}
                    className="ob-chip !min-h-[44px] !px-2 text-xs tabular-nums"
                  >
                    {amount.toLocaleString("id-ID")}
                  </button>
                ))}
              </div>

              <div className="p-3 rounded-2xl bg-[var(--soft)] text-center">
                <small className="block text-xs text-[var(--mut)]">
                  {cashInput.trim() === ""
                    ? "Kembalian"
                    : change >= 0
                      ? "Kembalian"
                      : "Uang kurang"}
                </small>
                <strong
                  className={`font-display text-[30px] font-bold tabular-nums leading-tight ${
                    cashInput.trim() !== "" && change < 0 ? "text-[#8a3f23]" : ""
                  }`}
                >
                  {cashInput.trim() === ""
                    ? formatRupiah(0)
                    : formatRupiah(Math.abs(change))}
                </strong>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting || isCashInsufficient}
              onClick={handleConfirmCash}
              className="ob-btn !min-h-[48px]"
            >
              {submitting ? "Menyimpan..." : "Selesai & cetak struk"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleClose}
              className="ob-btn alt !min-h-[44px]"
            >
              Batalkan transaksi
            </button>
          </div>
        ) : (
          <div>
            <div className="ob-card text-center">
              <p className="mt-0 mb-2">
                Siapkan pembayaran <strong>{method}</strong> untuk pelanggan.
              </p>
              <span className="ob-tag">● Menunggu pembayaran dibuat</span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCreateDigital}
              className="ob-btn !min-h-[48px]"
            >
              {submitting ? "Menyiapkan..." : `Tampilkan kode ${method}`}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleClose}
              className="ob-btn alt !min-h-[44px]"
            >
              Batalkan transaksi
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
