import crypto from "crypto";
import type { OrderRecord } from "@/types/bakery";

// Hanya gunakan endpoint Midtrans Sandbox (bukan produksi)
const MIDTRANS_SANDBOX_CORE_CHARGE_URL = "https://api.sandbox.midtrans.com/v2/charge";
const MIDTRANS_SANDBOX_SNAP_URL =
  "https://app.sandbox.midtrans.com/snap/v1/transactions";

export type MidtransChannel = "qris" | "ewallet";

export interface MidtransCreateResult {
  mode: "qris" | "snap";
  midtransOrderId: string;
  qrImageUrl?: string;
  qrString?: string;
  redirectUrl?: string;
  snapToken?: string;
}

export function getMidtransServerKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("Midtrans server key tidak boleh diakses di browser.");
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  if (!serverKey || serverKey.includes("kunci-sandbox-anda")) {
    throw new Error("MIDTRANS_SERVER_KEY belum diisi di .env.local.");
  }

  if (!serverKey.startsWith("SB-Mid-server-")) {
    throw new Error(
      "MIDTRANS_SERVER_KEY harus menggunakan kunci Sandbox (diawali SB-Mid-server-)."
    );
  }

  return serverKey;
}

function buildMidtransAuthHeader(serverKey: string): string {
  const encoded = Buffer.from(`${serverKey}:`).toString("base64");
  return `Basic ${encoded}`;
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = getMidtransServerKey();
  const payload = `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`;
  const expected = crypto.createHash("sha512").update(payload).digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(params.signatureKey, "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

async function createSnapSandboxTransaction(
  order: Pick<OrderRecord, "id" | "total" | "customer_name" | "whatsapp">,
  midtransOrderId: string,
  authHeader: string
): Promise<MidtransCreateResult> {
  const response = await fetch(MIDTRANS_SANDBOX_SNAP_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authHeader,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: order.total,
      },
      enabled_payments: ["gopay", "shopeepay", "other_qris"],
      customer_details: {
        first_name: order.customer_name || "Pelanggan Outlet Bakery",
        phone: order.whatsapp || undefined,
      },
    }),
  });

  const data = (await response.json()) as {
    token?: string;
    redirect_url?: string;
    error_messages?: string[];
  };

  if (!response.ok || !data.redirect_url) {
    const detail = data.error_messages?.join(", ") || "Gagal membuat transaksi Snap Sandbox.";
    throw new Error(detail);
  }

  return {
    mode: "snap",
    midtransOrderId,
    snapToken: data.token,
    redirectUrl: data.redirect_url,
  };
}

export async function createMidtransSandboxTransaction(
  order: Pick<OrderRecord, "id" | "total" | "customer_name" | "whatsapp">,
  channel: MidtransChannel
): Promise<MidtransCreateResult> {
  const serverKey = getMidtransServerKey();
  const authHeader = buildMidtransAuthHeader(serverKey);
  // Gabungkan UUID order + timestamp singkat agar bisa retry pembayaran tanpa bentrok order_id Midtrans (maks 50 karakter).
  const midtransOrderId = `${order.id}_${Math.floor(Date.now() / 1000)}`;

  if (channel === "qris") {
    const chargeResponse = await fetch(MIDTRANS_SANDBOX_CORE_CHARGE_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: {
          order_id: midtransOrderId,
          gross_amount: order.total,
        },
        qris: {
          acquirer: "gopay",
        },
      }),
    });

    const chargeData = (await chargeResponse.json()) as {
      status_code?: string;
      status_message?: string;
      qr_string?: string;
      actions?: Array<{ name: string; method: string; url: string }>;
    };

    const qrAction =
      chargeData.actions?.find((a) => a.name === "generate-qr-code-v2") ??
      chargeData.actions?.find((a) => a.name === "generate-qr-code");

    if (chargeResponse.ok && qrAction?.url) {
      return {
        mode: "qris",
        midtransOrderId,
        qrImageUrl: qrAction.url,
        qrString: chargeData.qr_string,
      };
    }

    // Fallback ke Snap Sandbox bila Core API QRIS belum aktif di pengaturan akun sandbox merchant
    const fallbackOrderId = `${order.id}_${Math.floor(Date.now() / 1000) + 1}`;
    return createSnapSandboxTransaction(order, fallbackOrderId, authHeader);
  }

  return createSnapSandboxTransaction(order, midtransOrderId, authHeader);
}
