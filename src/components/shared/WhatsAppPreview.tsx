import React from "react";
import { buildWhatsAppMessage } from "@/lib/format";
import type { OrderRecord } from "@/types/bakery";

interface WhatsAppPreviewProps {
  order: OrderRecord;
}

export function WhatsAppPreview({ order }: WhatsAppPreviewProps) {
  const timeText = new Date(order.created_at)
    .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    .replace(".", ":");
  const message = buildWhatsAppMessage(order);

  return (
    <div
      className="max-w-[340px] mx-auto mt-3 rounded-[22px] overflow-hidden border-[6px] border-[#111] bg-[#0b141a] shadow-[0_6px_24px_rgba(0,0,0,0.25)] text-left font-sans"
      aria-label="Pratinjau pesan WhatsApp otomatis"
    >
      <div className="bg-[#075e54] text-white px-3 py-2.5 flex items-center gap-2.5">
        <div
          className="w-9 h-9 rounded-full bg-[#fbe6d0] grid place-items-center text-lg shrink-0"
          aria-hidden="true"
        >
          🥐
        </div>
        <div>
          <strong className="block text-[15px] leading-tight">Outlet Bakery</strong>
          <small className="text-[11px] opacity-85">akun bisnis · online</small>
        </div>
      </div>

      <div
        className="px-2.5 py-3 min-h-[190px] flex flex-col gap-1.5"
        style={{
          backgroundColor: "#efeae2",
          backgroundImage: "radial-gradient(#d9d2c5 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      >
        <span className="self-center bg-[#e1f2fb] text-[#54656f] text-[11px] px-2.5 py-0.5 rounded-lg">
          Hari ini
        </span>
        <div className="bg-white text-[#111b21] rounded-tr-lg rounded-br-lg rounded-bl-lg px-2.5 pt-2 pb-1 max-w-[92%] text-[13.5px] leading-[1.35] whitespace-pre-line shadow-xs">
          {message}
          <span className="block text-right text-[10.5px] text-[#667781] mt-0.5">
            {timeText}
          </span>
        </div>
      </div>

      <div className="bg-[#f0f2f5] px-2.5 py-2 flex gap-2 items-center">
        <span className="flex-1 bg-white text-[#667781] rounded-full px-3.5 py-2 text-[13px]">
          Ketik pesan
        </span>
        <span
          className="w-[34px] h-[34px] rounded-full bg-[#00a884] grid place-items-center text-white text-sm"
          aria-hidden="true"
        >
          ➤
        </span>
      </div>
    </div>
  );
}
