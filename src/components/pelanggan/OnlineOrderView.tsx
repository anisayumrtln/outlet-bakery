"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { WhatsAppPreview } from "@/components/shared/WhatsAppPreview";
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
      title: "E-wallet",
      subtitle: "Halaman bayar GoPay / ShopeePay / QRIS (Midtrans Sandbox)",
    },
    {
      value: "Bayar di toko",
      title: "Bayar di toko",
      subtitle: "Bayar manual ke kasir saat pesanan diambil",
    },
  ];

function StepIndicator({ currentStep }: { currentStep: 1 | 2 | 3 }) {
  return (
    <div
      className="flex items-center mt-1 mb-3.5"
      aria-label={`Langkah ${currentStep} dari 3`}
    >
      <span className="w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold bg-[var(--acc)] text-white">
        1
      </span>
      <span className="flex-1 h-0.5 bg-[var(--line)]" aria-hidden="true" />
      <span
        className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold ${currentStep >= 2
          ? "bg-[var(--acc)] text-white"
          : "bg-[var(--bar)] text-[var(--ink)]"
          }`}
      >
        2
      </span>
      <span className="flex-1 h-0.5 bg-[var(--line)]" aria-hidden="true" />
      <span
        className={`w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold ${currentStep >= 3
          ? "bg-[var(--acc)] text-white"
          : "bg-[var(--bar)] text-[var(--ink)]"
          }`}
      >
        3
      </span>
    </div>
  );
}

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

  const liveOrder =
    myOrders.find((order) => order.id === lastCreatedOrder?.id) ?? lastCreatedOrder;
  const isPaid = liveOrder?.payment_status === "paid";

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

  const handleConfirmOrder = async () => {
    await submitOnlineOrder();
  };

  const handleViewMyOrders = () => {
    resetOnlineFlow();
    router.push("/pesanan-saya");
  };

  if (onlineDraft.step === 3) {
    const isDigitalMethod =
      onlineDraft.paymentMethod === "QRIS" || onlineDraft.paymentMethod === "E-wallet";

    return (
      <section className="ob-card max-w-[480px] mx-auto">
        <StepIndicator currentStep={3} />
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h1 className="text-[28px] font-bold">
            {isPaid ? "Pembayaran lunas" : "Pesanan terkirim"}
          </h1>
          <span className={`ob-tag ${isPaid ? "ok" : ""}`}>
            {isPaid
              ? "Lunas"
              : isDigitalMethod
                ? "Menunggu pembayaran"
                : "Bayar di toko"}
          </span>
        </div>

        <p className="mt-2 mb-0">
          Terima kasih, <strong>{onlineDraft.name}</strong>.{" "}
          {isPaid
            ? "Pembayaran Anda sudah diterima dan pesanan sedang kami siapkan."
            : isDigitalMethod
              ? "Silakan selesaikan pembayaran di bawah ini. Status akan berubah menjadi Lunas secara otomatis."
              : `Kami akan menghubungi ${onlineDraft.whatsapp} lewat WhatsApp untuk konfirmasi.`}
        </p>

        {isDigitalMethod && !isPaid && (
          <div className="ob-card mt-3 text-center">
            {lastMidtransError ? (
              <p className="text-[#8a3f23] text-sm m-0">{lastMidtransError}</p>
            ) : lastMidtransPayment?.mode === "qris" &&
              lastMidtransPayment.qrImageUrl ? (
              <div>
                <p className="font-medium mt-0 mb-2">
                  Pindai kode QRIS Midtrans Sandbox
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lastMidtransPayment.qrImageUrl}
                  alt="Kode QRIS pembayaran Outlet Bakery"
                  className="w-[210px] h-[210px] mx-auto my-2 bg-white p-2 rounded-xl border border-[var(--line)] object-contain"
                />
                <small className="text-[var(--mut)] block mb-2">
                  Order ID Midtrans: <code>{lastMidtransPayment.midtransOrderId}</code>
                </small>
                {lastMidtransPayment.qrString && (
                  <button
                    type="button"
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
                    className="ob-chip text-xs"
                  >
                    Salin QR String (Simulator)
                  </button>
                )}
              </div>
            ) : lastMidtransPayment?.redirectUrl ? (
              <div>
                <p className="mt-0 mb-2">
                  Selesaikan pembayaran lewat halaman Midtrans Sandbox.
                </p>
                <a
                  href={lastMidtransPayment.redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ob-btn inline-block no-underline !mt-1"
                >
                  Buka halaman bayar Midtrans
                </a>
                <small className="text-[var(--mut)] block mt-2">
                  Order ID Midtrans: <code>{lastMidtransPayment.midtransOrderId}</code>
                </small>
              </div>
            ) : (
              <p className="text-[var(--mut)] m-0">
                Menyiapkan kode pembayaran Midtrans...
              </p>
            )}

            {liveOrder?.order_code && (
              <small className="text-[var(--mut)] block mt-2">
                Kode pesanan: <strong className="font-mono">{liveOrder.order_code}</strong>
              </small>
            )}

            <button
              type="button"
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
              className="ob-chip mt-3 text-xs"
            >
              Verifikasi status pembayaran
            </button>
          </div>
        )}

        {liveOrder && liveOrder.receive_method === "delivery" && (
          <div className="mt-3">
            <p className="text-[var(--mut)] mb-1 text-[13px]">
              Pesan otomatis ke WhatsApp {onlineDraft.whatsapp}:
            </p>
            <WhatsAppPreview order={liveOrder} />
          </div>
        )}

        <button type="button" onClick={handleViewMyOrders} className="ob-btn mt-4">
          Lihat pesanan saya
        </button>
      </section>
    );
  }

  if (onlineDraft.step === 2) {
    return (
      <section className="ob-card max-w-[480px] mx-auto">
        <h1 className="text-[28px] font-bold">‹ Ringkasan pesanan</h1>
        <StepIndicator currentStep={2} />

        <div className="flex justify-between gap-2 py-1">
          <span className="text-[var(--mut)]">Nama</span>
          <strong>{onlineDraft.name}</strong>
        </div>
        <div className="flex justify-between gap-2 py-1">
          <span className="text-[var(--mut)]">WhatsApp</span>
          <strong>{onlineDraft.whatsapp}</strong>
        </div>

        <hr className="border-0 border-t border-[var(--line)] my-2.5" />

        {selectedItems.map((product) => {
          const qty = onlineDraft.quantities[product.id] ?? 0;
          return (
            <div key={product.id} className="flex justify-between gap-2 py-1">
              <span>
                {qty} x {product.name}
              </span>
              <span>{formatRupiah(product.price * qty)}</span>
            </div>
          );
        })}

        <hr className="border-0 border-t border-[var(--line)] my-2.5" />

        <div className="flex justify-between gap-2 py-1 items-center">
          <strong>Total</strong>
          <strong className="font-display text-[22px]">{formatRupiah(total)}</strong>
        </div>

        <div className="ob-stat my-3">
          <strong className="block font-display text-[18px]">
            {onlineDraft.receiveMethod === "pickup" ? "Ambil" : "Antar"} sore,{" "}
            {onlineDraft.timeSlot}
          </strong>
          <small>
            {onlineDraft.receiveMethod === "pickup"
              ? "Tanpa antre di kasir"
              : "Ongkos kirim dikonfirmasi lewat WhatsApp"}
          </small>
        </div>

        <p className="text-[var(--mut)] mb-2">Metode pembayaran</p>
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
                className={`text-left flex gap-3 items-center p-3 rounded-[16px] border-[1.5px] cursor-pointer transition-colors ${isSelected
                  ? "border-[var(--acc)] bg-[var(--soft)]"
                  : "border-[var(--line)] bg-[var(--card)]"
                  }`}
              >
                <div>
                  <strong className="block">{opt.title}</strong>
                  <small className="text-[var(--mut)]">{opt.subtitle}</small>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={submittingOrder}
          onClick={handleConfirmOrder}
          className="ob-btn mt-4"
        >
          {submittingOrder ? "Memproses pesanan..." : "Bayar dan kirim pesanan"}
        </button>
        <button
          type="button"
          disabled={submittingOrder}
          onClick={() => updateOnlineDraft({ step: 1 })}
          className="ob-btn alt"
        >
          Ubah pesanan
        </button>
      </section>
    );
  }

  return (
    <section className="ob-card max-w-[480px] mx-auto">
      <h1 className="text-[28px] font-bold">Isi pesanan</h1>
      <StepIndicator currentStep={1} />

      <div className="grid gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="on-nama" className="block mb-1 text-[13px] font-medium">
              Nama
            </label>
            <input
              id="on-nama"
              className="ob-input"
              value={onlineDraft.name}
              onChange={(e) => updateOnlineDraft({ name: e.target.value })}
              placeholder="Nama lengkap"
            />
          </div>
          <div>
            <label htmlFor="on-wa" className="block mb-1 text-[13px] font-medium">
              WhatsApp
            </label>
            <input
              id="on-wa"
              className="ob-input"
              inputMode="tel"
              value={onlineDraft.whatsapp}
              onChange={(e) => updateOnlineDraft({ whatsapp: e.target.value })}
              placeholder="08xxxxxxxxxx"
            />
          </div>
        </div>

        <div>
          <strong className="block mb-2">Pilihan roti</strong>
          {productsLoading ? (
            <p className="text-[var(--mut)] m-0">Memuat pilihan roti...</p>
          ) : bakeryItems.length === 0 ? (
            <p className="text-[var(--mut)] m-0">
              Belum ada produk yang tersedia untuk dipesan online.
            </p>
          ) : (
            <div className="grid gap-2">
              {bakeryItems.map((product) => {
                const qty = onlineDraft.quantities[product.id] ?? 0;
                const stock = product.stock_left;
                const isOut = stock <= 0;

                return (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-2.5 p-3 rounded-[16px] border-[1.5px] border-[var(--line)] bg-[var(--card)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductThumbnail
                        product={product}
                        className="w-12 h-12 rounded-xl shrink-0"
                        sizes="48px"
                      />
                      <div className="min-w-0">
                        <strong className="block truncate">{product.name}</strong>
                        <div className="text-xs text-[var(--mut)]">
                          {formatRupiah(product.price)}
                          {isOut
                            ? " · Habis"
                            : stock <= 3
                              ? ` · Tinggal sedikit (${stock})`
                              : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        aria-label={`Kurangi ${product.name}`}
                        disabled={qty === 0}
                        onClick={() => setOnlineQty(product.id, -1)}
                        className="w-[30px] h-[30px] rounded-full border border-[var(--acc)] bg-[var(--card)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="min-w-[16px] text-center font-medium">{qty}</span>
                      <button
                        type="button"
                        aria-label={`Tambah ${product.name}`}
                        disabled={isOut || qty >= stock}
                        onClick={() => setOnlineQty(product.id, 1)}
                        className="w-[30px] h-[30px] rounded-full border border-[var(--acc)] bg-[var(--acc)] text-white cursor-pointer disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <strong className="block mb-2">Cara terima</strong>
          <div className="grid grid-cols-2 gap-2.5">
            {DELIVERY_METHODS.map((method) => (
              <button
                key={method.value}
                type="button"
                onClick={() =>
                  updateOnlineDraft({
                    receiveMethod: method.value,
                    ...(method.value === "delivery" &&
                    onlineDraft.paymentMethod === "Bayar di toko"
                      ? { paymentMethod: "QRIS" }
                      : {}),
                  })
                }
                className={`ob-chip w-full py-2.5 ${onlineDraft.receiveMethod === method.value ? "on" : ""
                  }`}
              >
                {method.label}
              </button>
            ))}
          </div>
        </div>

        {onlineDraft.receiveMethod === "delivery" && (
          <div className="grid gap-2.5">
            <div>
              <label htmlFor="on-alamat" className="block mb-1 text-[13px] font-medium">
                Alamat lengkap
              </label>
              <textarea
                id="on-alamat"
                rows={3}
                className="ob-input"
                value={onlineDraft.address}
                onChange={(e) => updateOnlineDraft({ address: e.target.value })}
                placeholder="Tulis alamat lengkap"
              />
            </div>
            <div>
              <label htmlFor="on-patokan" className="block mb-1 text-[13px] font-medium">
                Patokan atau titik lokasi
              </label>
              <input
                id="on-patokan"
                className="ob-input"
                value={onlineDraft.landmark}
                onChange={(e) => updateOnlineDraft({ landmark: e.target.value })}
                placeholder="Contoh: depan minimarket, tautan Google Maps"
              />
            </div>
          </div>
        )}

        <div>
          <strong className="block mb-2">
            Jam {onlineDraft.receiveMethod === "pickup" ? "ambil" : "antar"}
          </strong>
          <div className="flex gap-2 flex-wrap">
            {TIME_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => updateOnlineDraft({ timeSlot: slot })}
                className={`ob-chip ${onlineDraft.timeSlot === slot ? "on" : ""}`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2.5 mt-4 pt-2 border-t border-[var(--line)]">
        <div>
          <small className="text-[var(--mut)] block">Total</small>
          <div className="font-display font-bold text-[28px] leading-tight">
            {formatRupiah(total)}
          </div>
        </div>
        <button
          type="button"
          onClick={handleGoStep2}
          className="ob-btn !w-auto !px-8 !mt-0"
        >
          Lanjut
        </button>
      </div>
    </section>
  );
}
