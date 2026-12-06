import { NextResponse } from "next/server";
import { verifyMidtransSignature } from "@/lib/midtrans/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface MidtransNotificationBody {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MidtransNotificationBody;

    const orderId = String(body.order_id ?? "");
    const statusCode = String(body.status_code ?? "");
    const grossAmount = String(body.gross_amount ?? "");
    const signatureKey = String(body.signature_key ?? "");
    const transactionStatus = String(body.transaction_status ?? "");
    const fraudStatus = body.fraud_status ? String(body.fraud_status) : undefined;

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json(
        { error: "Payload notifikasi Midtrans tidak lengkap." },
        { status: 400 }
      );
    }

    const isSignatureValid = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!isSignatureValid) {
      return NextResponse.json(
        { error: "Signature webhook Midtrans tidak valid." },
        { status: 401 }
      );
    }

    // Tangani tombol "Test Notification" bawaan Dashboard Midtrans Sandbox
    if (orderId.startsWith("payment_notif_test_")) {
      return NextResponse.json({
        ok: true,
        message: "Notifikasi uji coba Midtrans terverifikasi.",
      });
    }

    const [supabaseOrderId] = orderId.split("_");
    if (!UUID_REGEX.test(supabaseOrderId)) {
      return NextResponse.json(
        { error: "Format order_id tidak dikenali." },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: order, error: fetchError } = await admin
      .from("orders")
      .select("id, total, payment_status, source")
      .eq("id", supabaseOrderId)
      .maybeSingle();

    if (fetchError || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const expectedTotal = Math.round(Number(order.total));
    const notifiedTotal = Math.round(Number(grossAmount));
    if (!Number.isFinite(notifiedTotal) || notifiedTotal !== expectedTotal) {
      return NextResponse.json(
        { error: "Nominal pembayaran tidak sesuai total pesanan." },
        { status: 400 }
      );
    }

    const isPaid =
      transactionStatus === "settlement" ||
      (transactionStatus === "capture" &&
        (!fraudStatus || fraudStatus === "accept"));

    if (isPaid && order.payment_status !== "paid") {
      const updatePatch: { payment_status: "paid"; status?: "done" } = {
        payment_status: "paid",
      };

      // Untuk transaksi langsung di kasir (source = store), otomatis tandai done agar struk langsung tampil.
      if (order.source === "store") {
        updatePatch.status = "done";
      }

      const { error: updateError } = await admin
        .from("orders")
        .update(updatePatch)
        .eq("id", supabaseOrderId);

      if (updateError) {
        return NextResponse.json(
          { error: `Gagal memperbarui status pembayaran: ${updateError.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      orderId: supabaseOrderId,
      transactionStatus,
      paymentStatus: isPaid ? "paid" : order.payment_status,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses webhook Midtrans.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
