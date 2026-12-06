import { fonnteWhatsAppAdapter } from "@/lib/whatsapp/adapters/fonnte";
import { simulationWhatsAppAdapter } from "@/lib/whatsapp/adapters/simulation";
import { whatsappCloudAdapter } from "@/lib/whatsapp/adapters/whatsappCloud";
import type {
  WhatsAppAdapter,
  WhatsAppProviderName,
  WhatsAppSendPayload,
  WhatsAppSendResult,
} from "@/lib/whatsapp/types";

export function getWhatsAppAdapter(): WhatsAppAdapter {
  if (typeof window !== "undefined") {
    throw new Error("Modul WhatsApp hanya boleh dijalankan di server.");
  }

  const configured = (process.env.WHATSAPP_PROVIDER?.trim().toLowerCase() ||
    "simulation") as WhatsAppProviderName;

  switch (configured) {
    case "whatsapp_cloud":
      return whatsappCloudAdapter;
    case "fonnte":
      return fonnteWhatsAppAdapter;
    case "simulation":
    default:
      return simulationWhatsAppAdapter;
  }
}

export async function dispatchWhatsAppMessage(
  payload: WhatsAppSendPayload
): Promise<WhatsAppSendResult> {
  const adapter = getWhatsAppAdapter();
  try {
    return await adapter.send(payload);
  } catch (err) {
    return {
      provider: adapter.name,
      status: "failed",
      errorMessage:
        err instanceof Error ? err.message : "Terjadi kesalahan saat mengirim WhatsApp.",
    };
  }
}
