"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { WhatsAppPreview } from "@/components/shared/WhatsAppPreview";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { CheckoutStepper, QuantityStepper } from "@/components/ui/Stepper";
import { useBakery } from "@/context/BakeryContext";
import { formatRupiah } from "@/lib/format";
import type {
  OnlinePaymentMethod,
  OrderReceiveMethod,
  PickupTimeSlot,
} from "@/types/bakery";

const DELIVERY_METHODS: Array<{ value: OrderReceiveMethod; label: string }> = [
  { value: "pickup", label: "Ambil di toko" },
  { value: "delivery", label: "Antar lewat kurir" },
];

const TIME_SLOTS: PickupTimeSlot[] = [
  "09.00-11.00",
  "11.00-13.00",
  "13.00-15.00",
  "15.00-16.00",
  "16.00-17.00",
  "17.00-18.00",
];

const PAYMENT_OPTIONS: Array<{
  value: OnlinePaymentMethod;
  title: string;
  subtitle: string;
}> = [
  {
    value: "QRIS",
    title: "QRIS",
    subtitle: "Scan kode QRIS (Midtrans Sandbox)",
  },
  {
    value: "E-wallet",
    title: "Transfer Bank & E-wallet (Midtrans)",
    subtitle: "BCA, BNI, BRI, Mandiri, GoPay, ShopeePay",
  },
  {
    value: "Bayar di toko",
    title: "Bayar di toko",
    subtitle: "Bayar manual ke kasir saat pesanan diambil",
  },
];

const CHECKOUT_STEPS = ["Isi pesanan", "Tinjau", "Bayar"];

const DeliveryMapPicker = dynamic(
  () => import("@/components/pelanggan/DeliveryMapPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[280px] rounded-xl border-2 border-[var(--bakery-ink)]/20 bg-[var(--bakery-surface)] grid place-items-center text-sm text-[var(--bakery-muted)]">
        Memuat peta...
      </div>
    ),
  }
);

export function OnlineOrderView() {
  const router = useRouter();
  const {
    products,
    productsLoading,
    onlineDraft,
    lastCreatedOrder,
    lastMidtransPayment,
    lastMidtransError,
    myOrders,
    refreshMyOrders,
    submittingOrder,
    setOnlineQty,
    updateOnlineDraft,
    submitOnlineOrder,
    verifyMidtransPayment,
    resetOnlineFlow,
    showToast,
  } = useBakery();

  const [verifyingSnap, setVerifyingSnap] = useState(false);

  const liveOrder =
    myOrders.find((order) => order.id === lastCreatedOrder?.id) ?? lastCreatedOrder;
  const isPaid = liveOrder?.payment_status === "paid";
  const isFailedOrExpired =
    liveOrder?.payment_status === "failed" ||
    liveOrder?.payment_status === "expired";

  // Pantau status pembayaran otomatis pada langkah konfirmasi bila menunggu pembayaran Midtrans
  useEffect(() => {
    if (
      onlineDraft.step !== 3 ||
      !lastCreatedOrder ||
      isPaid ||
      onlineDraft.paymentMethod === "Bayar di toko"
    ) {
      return;
    }

    const interval = setInterval(() => {
      void refreshMyOrders();
    }, 4000);

    return () => clearInterval(interval);
  }, [
    isPaid,
    lastCreatedOrder,
    onlineDraft.paymentMethod,
    onlineDraft.step,
    refreshMyOrders,
  ]);

  const bakeryItems = products.filter((product) => product.is_published);

  const total = bakeryItems.reduce(
    (sum, product) => sum + product.price * (onlineDraft.quantities[product.id] ?? 0),
    0
  );

  const selectedItems = bakeryItems.filter(
    (product) => (onlineDraft.quantities[product.id] ?? 0) > 0
  );

  const handleGoStep2 = () => {
    if (!onlineDraft.name.trim() || !onlineDraft.whatsapp.trim()) {
      showToast("Isi nama dan nomor WhatsApp dulu");
      return;
    }
    if (!selectedItems.length) {
      showToast("Pilih minimal satu roti");
      return;
    }
    if (onlineDraft.receiveMethod === "delivery" && !onlineDraft.address.trim()) {
      showToast("Isi alamat lengkap untuk pengantaran");
      return;
    }
    updateOnlineDraft({ step: 2 });
  };

  const waitForSnap = useCallback(async (): Promise<typeof window.snap | null> => {
    if (typeof window === "undefined") return null;
    if (window.snap?.pay) return window.snap;

    for (let attempt = 0; attempt < 30; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      if (window.snap?.pay) return window.snap;
    }
    return null;
  }, []);

  const openSnapPopup = useCallback(
    async (snapToken: string, orderId: string, midtransOrderId?: string) => {
      const snap = await waitForSnap();
      if (!snap?.pay) {
        showToast("Popup Midtrans belum siap. Pastikan client key valid lalu coba lagi.");
        return;
      }

      snap.pay(snapToken, {
        onSuccess: () => {
          setVerifyingSnap(true);
          void (async () => {
            try {
              const verified = await verifyMidtransPayment(orderId, midtransOrderId);
              if (!verified || verified.payment_status !== "paid") {
                await refreshMyOrders();
              }
            } finally {
              setVerifyingSnap(false);
            }
          })();
        },
        onPending: () => {
          showToast("Menunggu penyelesaian pembayaran di Midtrans.");
          if (orderId) {
            void verifyMidtransPayment(orderId, midtransOrderId);
          }
        },
        onError: () => {
          showToast("Pembayaran Midtrans gagal atau dibatalkan.");
        },
        onClose: () => {
          showToast("Jendela pembayaran ditutup. Klik tombol bayar untuk melanjutkan.");
        },
      });
    },
    [refreshMyOrders, showToast, verifyMidtransPayment, waitForSnap]
  );

  const handleConfirmOrder = async () => {
    const created = await submitOnlineOrder();
    if (!created || onlineDraft.paymentMethod !== "E-wallet") {
      return;
    }

    const snapToken = created.latest_payment?.snap_token;
    const midtransOrderId = created.latest_payment?.midtrans_order_id ?? undefined;
    if (snapToken) {
      await openSnapPopup(snapToken, created.id, midtransOrderId);
    }
  };

  const handleViewMyOrders = () => {
    resetOnlineFlow();
    router.push("/pesanan-saya");
  };

  if (onlineDraft.step === 3) {
    const isDigitalMethod =
      onlineDraft.paymentMethod === "QRIS" || onlineDraft.paymentMethod === "E-wallet";

    return (
      <div className="w-full bakery-pattern-bg min-h-[calc(100vh-76px)] py-8 sm:py-12">
        <div className="max-w-[540px] mx-auto px-4">
          <Card padding="lg" className="space-y-4">
            <CheckoutStepper steps={CHECKOUT_STEPS} currentStep={3} />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h1 className="font-display text-[32px] font-bold">
                {isPaid
                  ? "Pembayaran lunas"
                  : isFailedOrExpired
                    ? "Pembayaran gagal / kedaluwarsa"
                    : "Pesanan terkirim"}
              </h1>
              <Badge
                tone={
                  isPaid
                    ? "primary"
                    : isFailedOrExpired
                      ? "danger"
                      : "pastel"
                }
              >
                {isPaid
                  ? "Berhasil · Lunas"
                  : isFailedOrExpired
                    ? "Gagal / Kedaluwarsa"
                    : isDigitalMethod
                      ? "Menunggu pembayaran"
                      : "Bayar di toko"}
              </Badge>
            </div>

            <p className="m-0 text-sm text-[var(--bakery-muted)] leading-relaxed">
              Terima kasih,{" "}
              <strong className="text-[var(--bakery-ink)]">{onlineDraft.name}</strong>.{" "}
              {isPaid
                ? "Pembayaran Anda sudah diterima dan pesanan sedang kami siapkan."
                : isFailedOrExpired
                  ? "Pembayaran belum berhasil. Silakan coba ulangi atau buat pesanan baru."
                  : isDigitalMethod
                    ? "Silakan selesaikan pembayaran di bawah ini. Status akan diperbarui setelah pembayaran diverifikasi."
                    : `Kami akan menghubungi ${onlineDraft.whatsapp} lewat WhatsApp untuk konfirmasi.`}
            </p>

            {isPaid && liveOrder && (
              <Card tone="cream" padding="md" className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--bakery-muted)]">Kode pesanan</span>
                  <strong className="font-mono">{liveOrder.order_code}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--bakery-muted)]">Metode pembayaran</span>
                  <strong>
                    {liveOrder.payment_method === "E-wallet"
                      ? "Transfer Bank & E-wallet (Midtrans)"
                      : liveOrder.payment_method}
                  </strong>
                </div>
              </Card>
            )}

            {isDigitalMethod && !isPaid && (
              <Card tone="cream" padding="md" className="text-center space-y-3">
                {lastMidtransError ? (
                  <p className="text-[var(--bakery-danger-ink)] text-sm font-medium m-0">
                    {lastMidtransError}
                  </p>
                ) : lastMidtransPayment?.mode === "qris" &&
                  lastMidtransPayment.qrImageUrl ? (
                  <div className="space-y-2">
                    <p className="font-semibold text-sm m-0">
                      Pindai kode QRIS Midtrans Sandbox
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={lastMidtransPayment.qrImageUrl}
                      alt="Kode QRIS pembayaran Outlet Bakery"
                      className="w-[210px] h-[210px] mx-auto bg-white p-2 rounded-2xl border-2 border-[var(--bakery-ink)] object-contain"
                    />
                    <small className="text-[var(--bakery-muted)] block">
                      Order ID Midtrans:{" "}
                      <code>{lastMidtransPayment.midtransOrderId}</code>
                    </small>
                    {lastMidtransPayment.qrString && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              lastMidtransPayment.qrString ?? ""
                            );
                            showToast("String QRIS disalin untuk Simulator Midtrans");
                          } catch {
                            showToast("Gagal menyalin QR string");
                          }
                        }}
                      >
                        Salin QR String (Simulator)
                      </Button>
                    )}
                  </div>
                ) : lastMidtransPayment?.snapToken ? (
                  <div className="space-y-2.5">
                    <p className="m-0 text-sm">
                      {verifyingSnap
                        ? "Memverifikasi status pembayaran Midtrans..."
                        : "Selesaikan pembayaran lewat popup Midtrans Sandbox (Transfer Bank / Virtual Account atau E-wallet)."}
                    </p>
                    <Button
                      type="button"
                      variant="caramel"
                      fullWidth
                      disabled={verifyingSnap}
                      onClick={() => {
                        const targetOrderId =
                          liveOrder?.id ?? lastCreatedOrder?.id ?? "";
                        if (!targetOrderId || !lastMidtransPayment.snapToken) {
                          return;
                        }
                        void openSnapPopup(
                          lastMidtransPayment.snapToken,
                          targetOrderId,
                          lastMidtransPayment.midtransOrderId
                        );
                      }}
                    >
                      {verifyingSnap
                        ? "Memverifikasi pembayaran..."
                        : "Bayar sekarang (Midtrans)"}
                    </Button>
                    <small className="text-[var(--bakery-muted)] block">
                      Order ID Midtrans:{" "}
                      <code>{lastMidtransPayment.midtransOrderId}</code>
                    </small>
                  </div>
                ) : lastMidtransPayment?.redirectUrl ? (
                  <div className="space-y-2.5">
                    <p className="m-0 text-sm">
                      Selesaikan pembayaran lewat halaman Midtrans Sandbox.
                    </p>
                    <Button
                      href={lastMidtransPayment.redirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="caramel"
                      fullWidth
                    >
                      Buka halaman bayar Midtrans
                    </Button>
                    <small className="text-[var(--bakery-muted)] block">
                      Order ID Midtrans:{" "}
                      <code>{lastMidtransPayment.midtransOrderId}</code>
                    </small>
                  </div>
                ) : (
                  <p className="text-[var(--bakery-muted)] m-0 text-sm">
                    Menyiapkan kode pembayaran Midtrans...
                  </p>
                )}

                {liveOrder?.order_code && (
                  <small className="text-[var(--bakery-muted)] block">
                    Kode pesanan:{" "}
                    <strong className="font-mono text-[var(--bakery-ink)]">
                      {liveOrder.order_code}
                    </strong>
                  </small>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (liveOrder) {
                      void verifyMidtransPayment(
                        liveOrder.id,
                        lastMidtransPayment?.midtransOrderId
                      );
                    } else {
                      void refreshMyOrders();
                    }
                  }}
                >
                  Verifikasi status pembayaran
                </Button>
              </Card>
            )}

            {liveOrder && liveOrder.receive_method === "delivery" && (
              <div className="space-y-1.5">
                <p className="text-[var(--bakery-muted)] m-0 text-xs font-semibold">
                  Pesan otomatis ke WhatsApp {onlineDraft.whatsapp}:
                </p>
                <WhatsAppPreview order={liveOrder} />
              </div>
            )}

            <Button type="button" variant="primary" fullWidth onClick={handleViewMyOrders}>
              Lihat pesanan saya
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  if (onlineDraft.step === 2) {
    return (
      <div className="w-full bakery-pattern-bg min-h-[calc(100vh-76px)] py-8 sm:py-12">
        <div className="max-w-[540px] mx-auto px-4">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-display text-[32px] font-bold">
                Tinjau <span className="italic text-[var(--bakery-caramel)]">pesanan</span>
              </h1>
              <Badge tone="pastel">Langkah 2/3</Badge>
            </div>

            <CheckoutStepper steps={CHECKOUT_STEPS} currentStep={2} />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-2 py-1">
                <span className="text-[var(--bakery-muted)]">Nama</span>
                <strong>{onlineDraft.name}</strong>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <span className="text-[var(--bakery-muted)]">WhatsApp</span>
                <strong>{onlineDraft.whatsapp}</strong>
              </div>
            </div>

            <div className="border-t-2 border-dashed border-[var(--bakery-ink)]/20 pt-3 space-y-1.5 text-sm">
              {selectedItems.map((product) => {
                const qty = onlineDraft.quantities[product.id] ?? 0;
                return (
                  <div key={product.id} className="flex justify-between gap-2 py-0.5">
                    <span>
                      {qty} × {product.name}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatRupiah(product.price * qty)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="border-t-2 border-[var(--bakery-ink)]/20 pt-3 flex justify-between gap-2 items-center">
              <strong className="text-base">Total</strong>
              <strong className="font-display text-[28px] text-[var(--bakery-caramel)] tabular-nums">
                {formatRupiah(total)}
              </strong>
            </div>

            <Card tone="pastel" padding="sm" className="space-y-1">
              <strong className="block font-display text-[20px]">
                {onlineDraft.receiveMethod === "pickup"
                  ? "Ambil di toko"
                  : "Antar lewat kurir"}{" "}
                · {onlineDraft.timeSlot}
              </strong>
              <small className="text-[var(--bakery-muted)] block text-xs">
                {onlineDraft.receiveMethod === "pickup"
                  ? "Tanpa antre di kasir sesuai jam ambil pilihan Anda."
                  : `Alamat: ${onlineDraft.address}${onlineDraft.landmark ? ` (${onlineDraft.landmark})` : ""}.${onlineDraft.distanceKm !== null ? ` Perkiraan jarak garis lurus ${onlineDraft.distanceKm.toFixed(1)} km.` : ""} Ongkos kirim dikonfirmasi lewat WhatsApp.`}
              </small>
            </Card>

            <div className="space-y-2.5">
              <p className="bakery-kicker text-[var(--bakery-muted)] m-0">
                Pilih metode pembayaran
              </p>
              <div className="grid gap-2.5" role="radiogroup" aria-label="Metode pembayaran">
                {PAYMENT_OPTIONS.filter(
                  (opt) =>
                    !(
                      onlineDraft.receiveMethod === "delivery" &&
                      opt.value === "Bayar di toko"
                    )
                ).map((opt) => {
                  const isSelected = onlineDraft.paymentMethod === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => updateOnlineDraft({ paymentMethod: opt.value })}
                      className={`text-left flex gap-3 items-center p-3.5 rounded-[18px] border-2 border-[var(--bakery-ink)] cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[var(--bakery-pastel)] shadow-[var(--bakery-shadow-sm)]"
                          : "bg-[var(--bakery-surface)] hover:bg-[var(--bakery-cream)]"
                      }`}
                    >
                      <div>
                        <strong className="block text-sm">{opt.title}</strong>
                        <small className="text-[var(--bakery-muted)] text-xs">
                          {opt.subtitle}
                        </small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2.5 pt-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                disabled={submittingOrder}
                onClick={handleConfirmOrder}
              >
                {submittingOrder ? "Memproses pesanan..." : "Bayar dan kirim pesanan"}
              </Button>
              <Button
                type="button"
                variant="outline"
                fullWidth
                disabled={submittingOrder}
                onClick={() => updateOnlineDraft({ step: 1 })}
              >
                ← Ubah pesanan
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bakery-pattern-bg min-h-[calc(100vh-76px)] py-8 sm:py-12">
      <div className="max-w-[580px] mx-auto px-4">
        <Card padding="lg" className="space-y-5">
          <div>
            <span className="bakery-kicker text-[var(--bakery-caramel)] block">
              Keranjang &amp; Checkout
            </span>
            <h1 className="font-display text-[34px] font-bold mt-0.5">
              Isi <span className="italic text-[var(--bakery-caramel)]">pesanan</span>
            </h1>
          </div>

          <CheckoutStepper steps={CHECKOUT_STEPS} currentStep={1} />

          <div className="grid gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="on-nama" className="block mb-1.5 text-xs font-semibold">
                  Nama lengkap
                </label>
                <input
                  id="on-nama"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                  value={onlineDraft.name}
                  onChange={(e) => updateOnlineDraft({ name: e.target.value })}
                  placeholder="Nama lengkap"
                />
              </div>
              <div>
                <label htmlFor="on-wa" className="block mb-1.5 text-xs font-semibold">
                  Nomor WhatsApp
                </label>
                <input
                  id="on-wa"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                  inputMode="tel"
                  value={onlineDraft.whatsapp}
                  onChange={(e) => updateOnlineDraft({ whatsapp: e.target.value })}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <strong className="text-sm">
                  Menu di keranjang ({selectedItems.length} jenis)
                </strong>
                <Button href="/menu" variant="outline" size="sm">
                  + Pilih menu lain
                </Button>
              </div>
              {productsLoading ? (
                <p className="text-[var(--bakery-muted)] m-0 text-sm">
                  Memuat isi keranjang...
                </p>
              ) : selectedItems.length === 0 ? (
                <Card tone="cream" padding="md" className="text-center space-y-3">
                  <p className="text-[var(--bakery-muted)] m-0 text-sm">
                    Keranjang Anda masih kosong. Silakan pilih roti, pastry, atau
                    minuman terlebih dahulu dari halaman Menu.
                  </p>
                  <Button href="/menu" variant="caramel" size="sm">
                    Lihat &amp; pilih menu
                  </Button>
                </Card>
              ) : (
                <div className="grid gap-2.5">
                  {selectedItems.map((product) => {
                    const qty = onlineDraft.quantities[product.id] ?? 0;
                    const stock = product.stock_left;
                    const isOut = stock <= 0;

                    return (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-2.5 p-3 rounded-[18px] border-2 border-[var(--bakery-ink)] bg-[var(--bakery-pastel)]/55 shadow-[2px_2px_0px_var(--bakery-ink)]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ProductThumbnail
                            product={product}
                            className="w-12 h-12 rounded-xl border border-[var(--bakery-ink)] shrink-0"
                            sizes="48px"
                          />
                          <div className="min-w-0">
                            <strong className="block truncate text-sm">
                              {product.name}
                            </strong>
                            <div className="text-xs text-[var(--bakery-muted)] tabular-nums">
                              {formatRupiah(product.price)} × {qty} ={" "}
                              <strong className="text-[var(--bakery-caramel)]">
                                {formatRupiah(product.price * qty)}
                              </strong>
                              {isOut
                                ? " · Habis"
                                : stock <= 3
                                  ? ` · Sisa ${stock}`
                                  : ""}
                            </div>
                          </div>
                        </div>

                        <QuantityStepper
                          value={qty}
                          min={0}
                          max={stock}
                          itemName={product.name}
                          onDecrement={() => setOnlineQty(product.id, -1)}
                          onIncrement={() => setOnlineQty(product.id, 1)}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <strong className="block mb-2 text-sm">Cara terima pesanan</strong>
              <div className="grid grid-cols-2 gap-2.5">
                {DELIVERY_METHODS.map((method) => (
                  <Pill
                    key={method.value}
                    active={onlineDraft.receiveMethod === method.value}
                    onClick={() =>
                      updateOnlineDraft({
                        receiveMethod: method.value,
                        ...(method.value === "delivery" &&
                        onlineDraft.paymentMethod === "Bayar di toko"
                          ? { paymentMethod: "QRIS" }
                          : {}),
                      })
                    }
                    className="w-full"
                  >
                    {method.label}
                  </Pill>
                ))}
              </div>
            </div>

            {onlineDraft.receiveMethod === "delivery" && (
              <Card tone="cream" padding="sm" className="grid gap-3">
                <DeliveryMapPicker
                  address={onlineDraft.address}
                  latitude={onlineDraft.latitude}
                  longitude={onlineDraft.longitude}
                  distanceKm={onlineDraft.distanceKm}
                  onAddressChange={(address) =>
                    updateOnlineDraft({ address })
                  }
                  onLocationChange={(location) =>
                    updateOnlineDraft(location)
                  }
                />
                <div>
                  <label
                    htmlFor="on-patokan"
                    className="block mb-1 text-xs font-semibold"
                  >
                    Patokan atau titik lokasi
                  </label>
                  <input
                    id="on-patokan"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                    value={onlineDraft.landmark}
                    onChange={(e) => updateOnlineDraft({ landmark: e.target.value })}
                    placeholder="Contoh: depan minimarket, pagar cokelat"
                  />
                </div>
                <p className="text-xs text-[var(--bakery-caramel)] font-medium m-0">
                  Catatan: Ongkos kirim kurir akan dikonfirmasi admin melalui WhatsApp sebelum pengiriman.
                </p>
              </Card>
            )}

            <div>
              <strong className="block mb-2 text-sm">
                Jam {onlineDraft.receiveMethod === "pickup" ? "ambil di toko" : "antar kurir"}
              </strong>
              <div className="flex gap-2 flex-wrap">
                {TIME_SLOTS.map((slot) => (
                  <Pill
                    key={slot}
                    active={onlineDraft.timeSlot === slot}
                    onClick={() => updateOnlineDraft({ timeSlot: slot })}
                  >
                    {slot}
                  </Pill>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 border-t-2 border-[var(--bakery-ink)]/15">
            <div>
              <small className="text-[var(--bakery-muted)] block text-xs">
                Total pesanan
              </small>
              <div className="font-display font-bold text-[30px] leading-tight text-[var(--bakery-caramel)] tabular-nums">
                {formatRupiah(total)}
              </div>
            </div>
            <Button type="button" variant="primary" size="lg" onClick={handleGoStep2}>
              Lanjut tinjau →
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
