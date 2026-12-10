"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBakery } from "@/context/BakeryContext";

export function RegisterView() {
  const router = useRouter();
  const { register, showToast } = useBakery();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== passwordConfirmation) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });

      if (!result.ok) {
        setError(result.message ?? "Gagal mendaftar.");
        return;
      }

      showToast("Akun berhasil dibuat!");
      router.push("/");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <section
        className="ob-card w-full max-w-[460px]"
        aria-labelledby="register-heading"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="font-display text-[26px] font-bold text-[var(--ink)] no-underline"
          >
            Outlet Bakery
          </Link>
          <Link href="/" className="text-xs text-[var(--mut)] hover:text-[var(--ink)]">
            ← Beranda
          </Link>
        </div>

        <h1 id="register-heading" className="text-[30px] font-bold">
          Daftar Pelanggan
        </h1>
        <p className="text-[var(--mut)] mt-1 mb-4 text-sm">
          Buat akun untuk memesan lebih cepat dan memantau riwayat pesanan Anda.
        </p>

        <form onSubmit={handleSubmit} className="grid gap-3">
          <div>
            <label htmlFor="reg-name" className="block mb-1 text-[13px] font-medium">
              Nama lengkap
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              className="ob-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Siti Rahma"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block mb-1 text-[13px] font-medium">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              className="ob-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block mb-1 text-[13px] font-medium">
              Nomor WhatsApp
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              minLength={8}
              className="ob-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block mb-1 text-[13px] font-medium">
              Kata sandi (min. 6 karakter)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              className="ob-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Buat kata sandi"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password-confirm"
              className="block mb-1 text-[13px] font-medium"
            >
              Ulangi kata sandi
            </label>
            <input
              id="reg-password-confirm"
              type="password"
              required
              minLength={6}
              className="ob-input"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              placeholder="Ketik ulang kata sandi"
            />
          </div>

          {error && (
            <p role="alert" className="text-[#8a3f23] font-medium text-sm m-0">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="ob-btn">
            {submitting ? "Mendaftarkan..." : "Daftar akun"}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--mut)] mt-3 mb-0">
          Sudah punya akun?{" "}
          <Link href="/login?role=customer" className="text-[var(--acc)] font-semibold underline">
            Masuk di sini
          </Link>
        </p>
      </section>
    </div>
  );
}
