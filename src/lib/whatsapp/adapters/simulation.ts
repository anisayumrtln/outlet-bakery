import type { WhatsAppAdapter, WhatsAppSendPayload, WhatsAppSendResult } from "@/lib/whatsapp/types";

export const simulationWhatsAppAdapter: WhatsAppAdapter = {
  name: "simulation",
  async send(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult> {
    console.info("[WhatsApp Simulasi]", {
      orderId: payload.orderId,
      to: payload.to,
      message: payload.message,
    });

    return {
      provider: "simulation",
      status: "simulated",
      externalId: `sim-${Date.now()}`,
    };
  },
};
