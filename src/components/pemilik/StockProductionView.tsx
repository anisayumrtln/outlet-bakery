"use client";

import React, { useState } from "react";
import { useBakery } from "@/context/BakeryContext";
import { apiFetch } from "@/lib/api/laravelClient";
import type { Ingredient } from "@/types/bakery";

export function StockProductionView() {
  const {
    auth,
    ingredients,
    inventoryMovements,
    ingredientsLoading,
    refreshIngredients,
    showToast,
  } = useBakery();

  const [newMatOpen, setNewMatOpen] = useState(false);
  const [matForm, setMatForm] = useState({
    name: "",
    category: "bahan_baku" as "bahan_baku" | "kemasan" | "lainnya",
    stock: "10",
    capacity: "30",
    min_stock: "5",
    unit: "kg",
  });

  const [moveTarget, setMoveTarget] = useState<Ingredient | null>(null);
  const [moveType, setMoveType] = useState<"in" | "out" | "adjustment">("in");
  const [moveQty, setMoveQty] = useState("5");
  const [moveNotes, setMoveNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.token) return;
    setSubmitting(true);
    try {
      await apiFetch("/api/v1/owner/inventory", {
        method: "POST",
        token: auth.token,
        body: JSON.stringify({
          name: matForm.name.trim(),
          category: matForm.category,
          stock: Number(matForm.stock),
          capacity: Number(matForm.capacity),
          min_stock: Number(matForm.min_stock),
          unit: matForm.unit.trim(),
        }),
      });
      showToast("Bahan baku berhasil ditambahkan");
      setNewMatOpen(false);
      setMatForm({
        name: "",
        category: "bahan_baku",
        stock: "10",
        capacity: "30",
        min_stock: "5",
        unit: "kg",
      });
      await refreshIngredients();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menambah bahan baku.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.token || !moveTarget) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/v1/owner/inventory/${moveTarget.id}/movement`, {
        method: "POST",
        token: auth.token,
        body: JSON.stringify({
          type: moveType,
          qty: Number(moveQty),
          notes: moveNotes.trim() || null,
        }),
      });
      showToast(`Pergerakan stok ${moveTarget.name} tercatat`);
      setMoveTarget(null);
      setMoveNotes("");
      await refreshIngredients();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mencatat pergerakan stok.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Bahan Baku &amp; Inventori
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Kelola stok bahan baku dan catat pergerakan keluar-masuk inventori secara real-time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNewMatOpen(true)}
          className="ob-chip on !min-h-[44px] !px-5 text-xs"
        >
          + Tambah bahan baku
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          className="ob-card !p-5 lg:col-span-6 space-y-4"
          aria-labelledby="stok-bahan-heading"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="stok-bahan-heading" className="text-[24px] font-bold">
              Daftar bahan baku
            </h2>
            <span className="text-xs text-[var(--mut)]">
              {ingredients.length} item tercatat
            </span>
          </div>

          {ingredientsLoading && ingredients.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Memuat stok bahan...</p>
          ) : ingredients.length === 0 ? (
            <p className="text-[var(--mut)] m-0">Belum ada data bahan baku.</p>
          ) : (
            <div className="space-y-4">
              {ingredients.map((item) => {
                const pct = Math.min(
                  100,
                  Math.round((Number(item.stock) / Math.max(1, Number(item.capacity))) * 100)
                );
                const isLow = item.stock <= item.min_stock || pct < 25;

                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl border border-[var(--line)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold flex items-center gap-2">
                        <span>{item.name}</span>
                        {isLow && <span className="ob-tag">Hampir habis</span>}
                      </span>
                      <span className="text-[var(--mut)] text-[13px] tabular-nums">
                        {item.stock} / {item.capacity} {item.unit} ({pct}%)
                      </span>
                    </div>

                    <div className="h-2.5 bg-[var(--line)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isLow ? "#8a3f23" : "#c07a3f",
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <small className="text-[var(--mut)] text-xs">
                        Min. stok: {item.min_stock} {item.unit}
                      </small>
                      <button
                        type="button"
                        onClick={() => {
                          setMoveTarget(item);
                          setMoveType("in");
                          setMoveQty("5");
                          setMoveNotes("");
                        }}
                        className="ob-chip !py-1.5 !px-3 text-xs"
                      >
                        Catat masuk/keluar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Kanan: Riwayat Pergerakan Inventori (inventori_movement) */}
        <section
          className="ob-card !p-5 lg:col-span-6 space-y-4"
          aria-labelledby="riwayat-movement-heading"
        >
          <h2 id="riwayat-movement-heading" className="text-[24px] font-bold">
            Riwayat pergerakan stok
          </h2>

          {inventoryMovements.length === 0 ? (
            <p className="text-[var(--mut)] text-sm m-0">
              Belum ada catatan pergerakan stok.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {inventoryMovements.map((mov) => (
                <div
                  key={mov.id}
                  className="p-3 rounded-xl border border-[var(--line)] flex items-start justify-between gap-2"
                >
                  <div>
                    <strong className="block text-sm">
                      {mov.inventori_name ?? "Bahan"}
                    </strong>
                    <small className="text-[var(--mut)] block text-xs">
                      {mov.notes || "Tanpa catatan"} · oleh {mov.user_name}
                    </small>
                    <small className="text-[var(--mut)] text-[11px]">
                      {new Date(mov.created_at).toLocaleString("id-ID")}
                    </small>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`ob-tag !text-[11px] ${
                        mov.type === "in" ? "ok" : ""
                      }`}
                    >
                      {mov.type === "in"
                        ? `+${mov.qty}`
                        : mov.type === "out"
                          ? `-${mov.qty}`
                          : `=${mov.qty}`}{" "}
                      {mov.unit ?? ""}
                    </span>
                    <small className="block text-[11px] text-[var(--mut)] tabular-nums mt-1">
                      {mov.stock_before} → {mov.stock_after}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modal Tambah Bahan Baku */}
      {newMatOpen && (
        <div
          className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setNewMatOpen(false);
          }}
        >
          <div className="ob-card w-full max-w-[440px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[22px] font-bold">Tambah Bahan Baku</h2>
              <button
                type="button"
                onClick={() => setNewMatOpen(false)}
                className="ob-chip !py-1 !px-3 text-xs"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleAddMaterial} className="grid gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Nama bahan</label>
                <input
                  required
                  className="ob-input"
                  value={matForm.name}
                  onChange={(e) => setMatForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Ragi instan"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Kategori</label>
                  <select
                    className="ob-input"
                    value={matForm.category}
                    onChange={(e) =>
                      setMatForm((f) => ({
                        ...f,
                        category: e.target.value as "bahan_baku" | "kemasan" | "lainnya",
                      }))
                    }
                  >
                    <option value="bahan_baku">Bahan Baku</option>
                    <option value="kemasan">Kemasan</option>
                    <option value="lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Satuan</label>
                  <input
                    required
                    className="ob-input"
                    value={matForm.unit}
                    onChange={(e) => setMatForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="kg / liter / pcs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Stok awal</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    className="ob-input"
                    value={matForm.stock}
                    onChange={(e) =>
                      setMatForm((f) => ({ ...f, stock: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Kapasitas</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    required
                    className="ob-input"
                    value={matForm.capacity}
                    onChange={(e) =>
                      setMatForm((f) => ({ ...f, capacity: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Min. stok</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    className="ob-input"
                    value={matForm.min_stock}
                    onChange={(e) =>
                      setMatForm((f) => ({ ...f, min_stock: e.target.value }))
                    }
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="ob-btn">
                {submitting ? "Menyimpan..." : "Simpan bahan baku"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pergerakan Stok */}
      {moveTarget && (
        <div
          className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setMoveTarget(null);
          }}
        >
          <div className="ob-card w-full max-w-[420px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[22px] font-bold">{moveTarget.name}</h2>
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="ob-chip !py-1 !px-3 text-xs"
              >
                Tutup
              </button>
            </div>

            <p className="text-xs text-[var(--mut)] m-0">
              Stok saat ini: <strong>{moveTarget.stock} {moveTarget.unit}</strong>
            </p>

            <form onSubmit={handleRecordMovement} className="grid gap-3">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "in", label: "Stok Masuk" },
                    { id: "out", label: "Pakai/Keluar" },
                    { id: "adjustment", label: "Set Stok" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMoveType(opt.id)}
                    className={`ob-chip !py-2 text-xs ${moveType === opt.id ? "on" : ""}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Jumlah ({moveTarget.unit})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  className="ob-input"
                  value={moveQty}
                  onChange={(e) => setMoveQty(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Catatan</label>
                <input
                  className="ob-input"
                  value={moveNotes}
                  onChange={(e) => setMoveNotes(e.target.value)}
                  placeholder="Contoh: Pembelian supplier / produksi pagi"
                />
              </div>

              <button type="submit" disabled={submitting} className="ob-btn">
                {submitting ? "Menyimpan..." : "Simpan pergerakan"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
