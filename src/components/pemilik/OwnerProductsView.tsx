"use client";

import React, { useState } from "react";
import { ProductThumbnail } from "@/components/shared/ProductThumbnail";
import { useBakery } from "@/context/BakeryContext";
import { apiFetch } from "@/lib/api/laravelClient";
import { formatRupiah } from "@/lib/format";
import type { Product } from "@/types/bakery";

interface ProductFormState {
  id?: string;
  kategori_id: string;
  name: string;
  price: string;
  stock_left: string;
  description: string;
  image_url: string;
  is_published: boolean;
}

const IMAGE_PRESETS = [
  { label: "Cheesecake Cloud Nine", value: "/images/Cheesecakecloudnine.jpeg" },
  { label: "Fudgy Brownie", value: "/images/fudgybrownie.jpeg" },
  { label: "Smoked Beef", value: "/images/smoked-beef.jpg" },
  { label: "Croissant", value: "/images/croissant.jpg" },
  { label: "Donut Chocoberry", value: "/images/donut-chocoberry.jpg" },
  { label: "Baguette", value: "/images/baguette.jpg" },
  { label: "Roti Cokelat", value: "/images/roti-cokelat.jpg" },
  { label: "Roti Keju", value: "/images/roti-keju.jpg" },
  { label: "Minuman / Hero", value: "/images/hero.jpg" },
  { label: "Minuman", value: "/images/aren-awakening.jpeg" },
];

export function OwnerProductsView() {
  const {
    auth,
    categories,
    products,
    productsLoading,
    refreshProducts,
    showToast,
  } = useBakery();

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ProductFormState>({
    kategori_id: categories[0]?.id ?? "1",
    name: "",
    price: "12000",
    stock_left: "10",
    description: "",
    image_url: "/images/smoked-beef.jpg",
    is_published: true,
  });

  const openCreateModal = () => {
    setForm({
      kategori_id: categories[0]?.id ?? "1",
      name: "",
      price: "12000",
      stock_left: "10",
      description: "",
      image_url: "/images/smoked-beef.jpg",
      is_published: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setForm({
      id: product.id,
      kategori_id: product.kategori_id,
      name: product.name,
      price: String(product.price),
      stock_left: String(product.stock_left),
      description: product.description ?? "",
      image_url: product.image_url ?? "/images/roti-cokelat.jpg",
      is_published: product.is_published,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.token) return;
    setSubmitting(true);
    try {
      const payload = {
        kategori_id: Number(form.kategori_id),
        name: form.name.trim(),
        price: Number(form.price),
        stock_left: Number(form.stock_left),
        description: form.description.trim() || null,
        image_url: form.image_url.trim() || null,
        is_published: form.is_published,
      };

      if (form.id) {
        await apiFetch(`/api/v1/owner/products/${form.id}`, {
          method: "PATCH",
          token: auth.token,
          body: JSON.stringify(payload),
        });
        showToast("Produk berhasil diperbarui");
      } else {
        await apiFetch("/api/v1/owner/products", {
          method: "POST",
          token: auth.token,
          body: JSON.stringify(payload),
        });
        showToast("Produk baru berhasil ditambahkan");
      }
      setModalOpen(false);
      await refreshProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan produk.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!auth?.token) return;
    try {
      await apiFetch(`/api/v1/owner/products/${product.id}`, {
        method: "DELETE",
        token: auth.token,
      });
      showToast(`${product.name} dihapus`);
      await refreshProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menghapus produk.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Manajemen Produk
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Kelola daftar roti, pastry, minuman, harga, stok harian, dan katalog online.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="ob-chip on !min-h-[44px] !px-5 text-xs"
        >
          + Tambah produk
        </button>
      </div>

      {productsLoading && products.length === 0 ? (
        <div className="ob-card">
          <p className="text-[var(--mut)] m-0">Memuat data produk...</p>
        </div>
      ) : (
        <div className="ob-card !p-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                <th className="py-2.5 px-2">Produk</th>
                <th className="py-2.5 px-2">Kategori</th>
                <th className="py-2.5 px-2 text-right">Harga</th>
                <th className="py-2.5 px-2 text-right">Stok</th>
                <th className="py-2.5 px-2">Status Online</th>
                <th className="py-2.5 px-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-[var(--line)]/70 last:border-b-0"
                >
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-3">
                      <ProductThumbnail
                        product={product}
                        className="w-11 h-11 rounded-xl shrink-0"
                        sizes="44px"
                      />
                      <div>
                        <strong className="block">{product.name}</strong>
                        <small className="text-[var(--mut)] line-clamp-1 max-w-[260px]">
                          {product.description || "-"}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-2">{product.category}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-semibold">
                    {formatRupiah(product.price)}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums">
                    <span className={`ob-tag ${product.stock_left > 3 ? "ok" : ""}`}>
                      {product.stock_left} pcs
                    </span>
                  </td>
                  <td className="py-2.5 px-2">
                    <span className={`ob-tag ${product.is_published ? "ok" : ""}`}>
                      {product.is_published ? "Tampil" : "Disembunyikan"}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        className="ob-chip !py-1.5 !px-3 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(product)}
                        className="ob-chip !py-1.5 !px-3 text-xs text-[#8a3f23]"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setModalOpen(false);
          }}
        >
          <div className="ob-card w-full max-w-[480px] max-h-[92vh] overflow-y-auto space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[24px] font-bold">
                {form.id ? "Edit Produk" : "Tambah Produk Baru"}
              </h2>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                className="ob-chip !py-1.5 !px-3 text-xs"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSave} className="grid gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Nama produk</label>
                <input
                  required
                  minLength={2}
                  className="ob-input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Contoh: Brioche Butter"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Kategori</label>
                  <select
                    className="ob-input"
                    value={form.kategori_id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, kategori_id: e.target.value }))
                    }
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Harga (Rp)</label>
                  <input
                    type="number"
                    required
                    min={500}
                    className="ob-input"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Stok tersedia</label>
                  <input
                    type="number"
                    required
                    min={0}
                    className="ob-input"
                    value={form.stock_left}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stock_left: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Foto produk</label>
                  <select
                    className="ob-input"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, image_url: e.target.value }))
                    }
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  className="ob-input"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Deskripsi singkat rasa dan bahan..."
                />
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, is_published: e.target.checked }))
                  }
                />
                <span>Tampilkan produk di katalog online pelanggan</span>
              </label>

              <button type="submit" disabled={submitting} className="ob-btn">
                {submitting ? "Menyimpan..." : "Simpan produk"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
