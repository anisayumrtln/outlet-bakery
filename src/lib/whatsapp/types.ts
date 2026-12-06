export type WhatsAppProviderName = "simulation" | "whatsapp_cloud" | "fonnte";

export type NotificationDeliveryStatus = "simulated" | "sent" | "failed";

export interface WhatsAppSendPayload {
  orderId: string;
  to: string; // Format 628xxx
  message: string;
}

export interface WhatsAppSendResult {
  provider: WhatsAppProviderName;
  status: NotificationDeliveryStatus;
  externalId?: string;
  errorMessage?: string;
}

export interface WhatsAppAdapter {
  readonly name: WhatsAppProviderName;
  send(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult>;
}
