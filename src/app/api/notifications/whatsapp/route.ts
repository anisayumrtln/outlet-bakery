import { NextResponse } from "next/server";
import {
  buildWhatsAppMessage,
  normalizeIndonesianWhatsApp,
} from "@/lib/format";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchWhatsAppMessage } from "@/lib/whatsapp";
import type { OrderRecord } from "@/types/bakery";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { orderId?: string };
    const orderId = body.orderId?.trim() ?? "";

    if (!UUID_REGEX.test(orderId)) {
      return NextResponse.json(
        { ok: false, error: "ID pesanan tidak valid." },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();

    const { data: order, error: orderError } = await admin
      .from("orders")
      .select(
        "id, customer_name, whatsapp, receive_method, address, landmark, time_slot, payment_method, payment_status, status, total, source, created_at, order_items(id, order_id, product_id, qty, price, products(name))"
      )
      .eq("id", orderId)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json(
        { ok: false, error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const typedOrder = order as unknown as OrderRecord;

    if (typedOrder.receive_method !== "delivery") {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "Pesanan bukan antar lewat kurir.",
      });
    }

    const recipient = normalizeIndonesianWhatsApp(typedOrder.whatsapp ?? "");
    const message = buildWhatsAppMessage(typedOrder);

    if (!recipient) {
      await admin.from("notifications").insert({
        order_id: typedOrder.id,
        channel: "whatsapp",
        provider: "none",
        recipient: typedOrder.whatsapp ?? "-",
        message,
        status: "failed",
        error_message: "Nomor WhatsApp pelanggan kosong atau tidak valid.",
      });

      return NextResponse.json({
        ok: false,
        status: "failed",
        errorMessage: "Nomor WhatsApp pelanggan tidak valid.",
      });
    }

    // Hindari duplikasi jika notifikasi sukses/simulasi sudah pernah dicatat untuk order ini
    const { data: existingSuccess } = await admin
      .from("notifications")
      .select("id, status, provider")
      .eq("order_id", typedOrder.id)
      .in("status", ["simulated", "sent"])
      .limit(1)
      .maybeSingle();

    if (existingSuccess) {
      return NextResponse.json({
        ok: true,
        alreadySent: true,
        status: existingSuccess.status,
        provider: existingSuccess.provider,
      });
    }

    const result = await dispatchWhatsAppMessage({
      orderId: typedOrder.id,
      to: recipient,
      message,
    });

    if (result.status === "failed") {
      console.error("[WhatsApp Otomatis Gagal]", {
        orderId: typedOrder.id,
        provider: result.provider,
        recipient,
        error: result.errorMessage,
      });
    }

    const { error: insertError } = await admin.from("notifications").insert({
      order_id: typedOrder.id,
      channel: "whatsapp",
      provider: result.provider,
      recipient,
      message,
      status: result.status,
      error_message: result.errorMessage ?? null,
    });

    if (insertError) {
      console.error("[Notifications Insert Gagal]", insertError.message);
    }

    return NextResponse.json({
      ok: result.status !== "failed",
      status: result.status,
      provider: result.provider,
      recipient,
      errorMessage: result.errorMessage,
    });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Gagal memproses notifikasi WhatsApp.";
    console.error("[WhatsApp Route Error]", errorMessage);
    return NextResponse.json(
      { ok: false, status: "failed", errorMessage },
      { status: 500 }
    );
  }
}
