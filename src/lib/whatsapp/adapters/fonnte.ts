import type { WhatsAppAdapter, WhatsAppSendPayload, WhatsAppSendResult } from "@/lib/whatsapp/types";

export const fonnteWhatsAppAdapter: WhatsAppAdapter = {
  name: "fonnte",
  async send(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult> {
    const token = process.env.FONNTE_API_TOKEN?.trim() ?? "";

    if (!token) {
      return {
        provider: "fonnte",
        status: "failed",
        errorMessage: "FONNTE_API_TOKEN belum diisi di .env.local.",
      };
    }

    try {
      const formData = new URLSearchParams();
      formData.set("target", payload.to);
      formData.set("message", payload.message);
      formData.set("countryCode", "62");

      const response = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: token,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });

      const data = (await response.json()) as {
        status?: boolean;
        reason?: string;
        id?: string[];
      };

      if (!response.ok || data.status === false) {
        return {
          provider: "fonnte",
          status: "failed",
          errorMessage: data.reason ?? `HTTP ${response.status} dari Fonnte`,
        };
      }

      return {
        provider: "fonnte",
        status: "sent",
        externalId: data.id?.[0],
      };
    } catch (err) {
      return {
        provider: "fonnte",
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message : "Gagal menghubungi layanan Fonnte.",
      };
    }
  },
};
