import type { WhatsAppAdapter, WhatsAppSendPayload, WhatsAppSendResult } from "@/lib/whatsapp/types";

export const whatsappCloudAdapter: WhatsAppAdapter = {
  name: "whatsapp_cloud",
  async send(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult> {
    const accessToken = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim() ?? "";
    const phoneNumberId = process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID?.trim() ?? "";

    if (!accessToken || !phoneNumberId) {
      return {
        provider: "whatsapp_cloud",
        status: "failed",
        errorMessage:
          "WHATSAPP_CLOUD_ACCESS_TOKEN atau WHATSAPP_CLOUD_PHONE_NUMBER_ID belum diisi di .env.local.",
      };
    }

    try {
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: payload.to,
            type: "text",
            text: {
              preview_url: false,
              body: payload.message,
            },
          }),
        }
      );

      const data = (await response.json()) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string };
      };

      if (!response.ok) {
        return {
          provider: "whatsapp_cloud",
          status: "failed",
          errorMessage:
            data.error?.message ?? `HTTP ${response.status} dari WhatsApp Cloud API`,
        };
      }

      return {
        provider: "whatsapp_cloud",
        status: "sent",
        externalId: data.messages?.[0]?.id,
      };
    } catch (err) {
      return {
        provider: "whatsapp_cloud",
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message : "Gagal menghubungi WhatsApp Cloud API.",
      };
    }
  },
};
