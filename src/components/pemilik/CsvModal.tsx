"use client";

import { useBakery } from "@/context/BakeryContext";

interface CsvModalProps {
  open: boolean;
  rows: string[][];
  csvText: string;
  onClose: () => void;
}

export function CsvModal({ open, rows, csvText, onClose }: CsvModalProps) {
  const { showToast } = useBakery();

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(csvText);
      showToast("CSV disalin");
    } catch {
      showToast("Gagal menyalin, blok teks lalu salin manual");
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 grid place-items-center p-4 z-40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ob-card w-full max-w-[460px] max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2.5">
          <h2 id="csv-modal-title" className="text-[24px] font-bold">
            Hasil rekap (CSV)
          </h2>
          <button type="button" onClick={onClose} className="ob-chip">
            Tutup
          </button>
        </div>

        <p className="text-[var(--mut)] mt-2 mb-2 text-[13px]">
          File <code>rekap-outlet-bakery.csv</code> diunduh otomatis. Jika tidak muncul di
          folder Downloads, pakai tombol Salin CSV lalu tempel ke Excel atau Google
          Sheets.
        </p>

        <div className="max-h-[42vh] overflow-auto my-2 border border-[var(--line)] rounded-xl p-2">
          <table className="w-full border-collapse text-xs">
            <tbody>
              {rows.map((row, rowIndex) => {
                if (row.length === 0) {
                  return (
                    <tr key={`empty-${rowIndex}`}>
                      <td colSpan={4} className="py-1" />
                    </tr>
                  );
                }
                if (row.length === 1) {
                  return (
                    <tr key={`title-${rowIndex}`}>
                      <td
                        colSpan={4}
                        className="font-bold pt-3 pb-1 text-left"
                      >
                        {row[0]}
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={`row-${rowIndex}`} className="border-b border-[var(--line)]/50">
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`cell-${rowIndex}-${cellIndex}`}
                        className={`py-1.5 px-1 ${
                          cellIndex === 0 ? "text-left" : "text-center"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button type="button" onClick={handleCopy} className="ob-btn">
          Salin CSV
        </button>
      </div>
    </div>
  );
}
