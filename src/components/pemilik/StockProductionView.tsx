"use client";

import { useState } from "react";
import {
  computeOwnerProductionPlan,
  sortIngredientsLowFirst,
} from "@/components/pemilik/ownerAnalytics";
import { useBakery } from "@/context/BakeryContext";

export function StockProductionView() {
  const {
    products,
    ingredients,
    ingredientsLoading,
    staffOrders,
    showToast,
  } = useBakery();

  const [shoppingModalOpen, setShoppingModalOpen] = useState(false);

  const sortedIngredients = sortIngredientsLowFirst(ingredients);
  const itemsToBuy = sortedIngredients
    .map((item) => {
      const shortage = Math.max(0, Number(item.capacity) - Number(item.stock));
      const pct = Math.round((Number(item.stock) / Number(item.capacity)) * 100);
      return {
        ...item,
        shortage,
        pct,
        isLow: pct < 25,
      };
    })
    .filter((item) => item.shortage > 0);

  const shoppingListText = itemsToBuy
    .map(
      (item) =>
        `- ${item.name}: beli ${item.shortage} ${item.unit} (tersisa ${item.stock}/${item.capacity} ${item.unit}${item.isLow ? " - Hampir habis" : ""})`
    )
    .join("\n");

  const handleCopyShoppingList = async () => {
    try {
      await navigator.clipboard.writeText(
        `Daftar Belanja Bahan Outlet Bakery:\n${shoppingListText}`
      );
      showToast("Daftar belanja berhasil disalin");
    } catch {
      showToast("Gagal menyalin daftar belanja");
    }
  };

  const productionPlan = computeOwnerProductionPlan(products, staffOrders);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
          Stok &amp; Produksi
        </h1>
        <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
          Pantau ketersediaan bahan baku dan rencana produksi roti besok.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kiri: Daftar Stok Bahan */}
        <section
          className="ob-card !p-5 lg:col-span-6 space-y-4"
          aria-labelledby="stok-bahan-heading"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 id="stok-bahan-heading" className="text-[24px] font-bold">
              Stok bahan
            </h2>
            <span className="text-xs text-[var(--mut)]">
              Diurutkan dari stok terendah
            </span>
          </div>

          {ingredientsLoading && ingredients.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Memuat stok bahan...</p>
          ) : sortedIngredients.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Belum ada data bahan baku.</p>
          ) : (
            <div className="space-y-3.5">
              {sortedIngredients.map((item) => {
                const pct = Math.min(
                  100,
                  Math.round((Number(item.stock) / Number(item.capacity)) * 100)
                );
                const isLow = pct < 25;

                return (
                  <div key={item.id}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-medium flex items-center gap-2">
                        <span>{item.name}</span>
                        {isLow && <span className="ob-tag">Hampir habis</span>}
                      </span>
                      <span className="text-[var(--mut)] text-[13px] tabular-nums">
                        {item.stock} / {item.capacity} {item.unit} ({pct}%)
                      </span>
                    </div>
                    <div
                      className="h-2.5 bg-[var(--line)] rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Stok ${item.name} tersisa ${pct} persen`}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isLow ? "#8a3f23" : "#c07a3f",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShoppingModalOpen(true)}
            className="ob-btn !min-h-[48px]"
          >
            Buat daftar belanja bahan
          </button>
        </section>

        {/* Kanan: Tabel Rekap Produksi Besok */}
        <section
          className="ob-card !p-5 lg:col-span-6 space-y-4"
          aria-labelledby="produksi-besok-heading"
        >
          <h2 id="produksi-besok-heading" className="text-[24px] font-bold">
            Rekap produksi besok
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-[14px]">
              <thead>
                <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                  <th className="py-2.5 px-2 text-left font-medium">Roti</th>
                  <th className="py-2.5 px-2 font-medium">Pre-order besok</th>
                  <th className="py-2.5 px-2 font-medium">Sisa hari ini</th>
                  <th className="py-2.5 px-2 font-bold text-[var(--ink)] bg-[var(--soft)] rounded-t-xl">
                    Buat besok
                  </th>
                </tr>
              </thead>
              <tbody>
                {productionPlan.map((row) => (
                  <tr
                    key={row.productId}
                    className="border-b border-[var(--line)] last:border-b-0"
                  >
                    <td className="py-2.5 px-2 text-left font-medium">
                      {row.productName}
                    </td>
                    <td className="py-2.5 px-2 tabular-nums">
                      {row.preOrderTomorrow}
                    </td>
                    <td className="py-2.5 px-2 tabular-nums">
                      {row.remainingToday}
                    </td>
                    <td className="py-2.5 px-2 bg-[var(--soft)] font-bold tabular-nums text-[16px]">
                      {row.makeTomorrow}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-[var(--mut)] m-0 pt-1">
            Rumus: buat besok = pre-order besok + cadangan 2 − sisa hari ini,
            dengan nilai minimum 0.
          </p>
        </section>
      </div>

      {/* Modal Daftar Belanja Bahan */}
      {shoppingModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="daftar-belanja-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShoppingModalOpen(false);
          }}
        >
          <div className="ob-card w-full max-w-[480px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="daftar-belanja-title" className="text-[24px] font-bold">
                Daftar belanja bahan
              </h2>
              <button
                type="button"
                onClick={() => setShoppingModalOpen(false)}
                className="ob-chip !min-h-[44px]"
              >
                Tutup
              </button>
            </div>

            {itemsToBuy.length === 0 ? (
              <p className="text-[var(--mut)] m-0">
                Semua stok bahan saat ini sudah penuh sesuai kapasitas.
              </p>
            ) : (
              <div className="space-y-2 max-h-[48vh] overflow-y-auto">
                {itemsToBuy.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl border border-[var(--line)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <strong className="block">{item.name}</strong>
                      <small className="text-[var(--mut)] tabular-nums">
                        Tersisa {item.stock}/{item.capacity} {item.unit}
                      </small>
                    </div>
                    <div className="text-right">
                      <strong className="text-[var(--acc)] tabular-nums block">
                        Beli {item.shortage} {item.unit}
                      </strong>
                      {item.isLow && (
                        <span className="ob-tag !text-[11px] mt-0.5">
                          Prioritas
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={itemsToBuy.length === 0}
              onClick={handleCopyShoppingList}
              className="ob-btn !min-h-[48px]"
            >
              Salin daftar belanja
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
