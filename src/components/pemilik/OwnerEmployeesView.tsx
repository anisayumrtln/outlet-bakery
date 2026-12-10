"use client";

import React, { useState } from "react";
import { useBakery } from "@/context/BakeryContext";
import { apiFetch } from "@/lib/api/laravelClient";
import type { EmployeeAccount } from "@/types/bakery";

export function OwnerEmployeesView() {
  const { auth, employees, employeesLoading, refreshEmployees, showToast } =
    useBakery();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeAccount | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setModalOpen(true);
  };

  const openEdit = (emp: EmployeeAccount) => {
    setEditing(emp);
    setName(emp.name);
    setEmail(emp.email);
    setPhone(emp.phone ?? "");
    setPassword("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.token) return;
    setSubmitting(true);
    try {
      if (editing) {
        await apiFetch(`/api/v1/owner/employees/${editing.id}`, {
          method: "PATCH",
          token: auth.token,
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
            ...(password.trim() ? { password } : {}),
          }),
        });
        showToast("Data akun kasir diperbarui");
      } else {
        await apiFetch("/api/v1/owner/employees", {
          method: "POST",
          token: auth.token,
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
            password,
          }),
        });
        showToast("Akun kasir baru berhasil dibuat");
      }
      setModalOpen(false);
      await refreshEmployees();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menyimpan akun kasir.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (emp: EmployeeAccount) => {
    if (!auth?.token) return;
    try {
      await apiFetch(`/api/v1/owner/employees/${emp.id}`, {
        method: "PATCH",
        token: auth.token,
        body: JSON.stringify({ is_active: !emp.is_active }),
      });
      showToast(
        !emp.is_active ? `Akun ${emp.name} diaktifkan` : `Akun ${emp.name} dinonaktifkan`
      );
      await refreshEmployees();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengubah status akun.");
    }
  };

  const handleDelete = async (emp: EmployeeAccount) => {
    if (!auth?.token) return;
    try {
      await apiFetch(`/api/v1/owner/employees/${emp.id}`, {
        method: "DELETE",
        token: auth.token,
      });
      showToast(`Akun ${emp.name} dihapus`);
      await refreshEmployees();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menghapus akun kasir.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[36px] sm:text-[40px] font-bold leading-tight">
            Manajemen Karyawan Kasir
          </h1>
          <p className="text-[var(--mut)] text-sm mt-0.5 mb-0">
            Tambah, ubah, atau nonaktifkan akun login untuk kasir outlet.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="ob-chip on !min-h-[44px] !px-5 text-xs"
        >
          + Tambah akun kasir
        </button>
      </div>

      <div className="ob-card !p-4 overflow-x-auto">
        {employeesLoading && employees.length === 0 ? (
          <p className="text-[var(--mut)] m-0">Memuat daftar kasir...</p>
        ) : employees.length === 0 ? (
          <p className="text-[var(--mut)] m-0">Belum ada akun kasir terdaftar.</p>
        ) : (
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="text-[var(--mut)] border-b border-[var(--line)]">
                <th className="py-2.5 px-2">Nama</th>
                <th className="py-2.5 px-2">Email</th>
                <th className="py-2.5 px-2">No. HP</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr
                  key={emp.id}
                  className="border-b border-[var(--line)]/70 last:border-b-0"
                >
                  <td className="py-2.5 px-2 font-semibold">{emp.name}</td>
                  <td className="py-2.5 px-2">{emp.email}</td>
                  <td className="py-2.5 px-2 text-[var(--mut)]">{emp.phone || "-"}</td>
                  <td className="py-2.5 px-2">
                    <span className={`ob-tag ${emp.is_active ? "ok" : ""}`}>
                      {emp.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(emp)}
                        className="ob-chip !py-1.5 !px-3 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(emp)}
                        className="ob-chip !py-1.5 !px-3 text-xs"
                      >
                        {emp.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(emp)}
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
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setModalOpen(false);
          }}
        >
          <div className="ob-card w-full max-w-[440px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[22px] font-bold">
                {editing ? "Edit Akun Kasir" : "Tambah Akun Kasir"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="ob-chip !py-1 !px-3 text-xs"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Nama kasir</label>
                <input
                  required
                  minLength={2}
                  className="ob-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Kasir Shift Pagi"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Email login</label>
                <input
                  type="email"
                  required
                  className="ob-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kasir.pagi@outletbakery.id"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">No. WhatsApp / HP</label>
                <input
                  className="ob-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  {editing ? "Kata sandi baru (kosongkan jika tetap)" : "Kata sandi"}
                </label>
                <input
                  type="password"
                  required={!editing}
                  minLength={6}
                  className="ob-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                />
              </div>

              <button type="submit" disabled={submitting} className="ob-btn">
                {submitting ? "Menyimpan..." : "Simpan akun kasir"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
