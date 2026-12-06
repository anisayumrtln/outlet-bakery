import { NextResponse } from "next/server";
import {
  createMidtransSandboxTransaction,
  type MidtransChannel,
} from "@/lib/midtrans/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OrderRecord } from "@/types/bakery";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderId?: string;
      channel?: string;
    };

    const orderId = body.orderId?.trim() ?? "";
    const channel = body.channel as MidtransChannel | undefined;

    if (!UUID_REGEX.test(orderId)) {
      return NextResponse.json(
        { error: "ID pesanan tidak valid." },
        { status: 400 }
      );
    }

    if (channel !== "qris" && channel !== "ewallet") {
      return NextResponse.json(
        { error: "Kanal pembayaran harus qris atau ewallet." },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: order, error: orderError } = await admin
      .from("orders")
      .select("id, customer_name, whatsapp, total, payment_status, source")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const typedOrder = order as Pick<
      OrderRecord,
      "id" | "customer_name" | "whatsapp" | "total" | "payment_status" | "source"
    >;

    // Transaksi toko (POS) hanya boleh dipicu oleh akun kasir yang terautentikasi
    if (typedOrder.source === "store") {
      const serverSupabase = await createSupabaseServerClient();
      if (!serverSupabase) {
        return NextResponse.json(
          { error: "Konfigurasi Supabase belum lengkap." },
          { status: 500 }
        );
      }

      const {
        data: { user },
      } = await serverSupabase.auth.getUser();

      if (!user) {
        return NextResponse.json(
          { error: "Sesi kasir tidak valid." },
          { status: 401 }
        );
      }

      const { data: profile } = await serverSupabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile || profile.role !== "cashier") {
        return NextResponse.json(
          { error: "Hanya kasir yang boleh membuat pembayaran POS." },
          { status: 403 }
        );
      }
    }

    if (typedOrder.payment_status === "paid") {
      return NextResponse.json(
        { error: "Pesanan ini sudah lunas." },
        { status: 409 }
      );
    }

    if (typedOrder.total <= 0) {
      return NextResponse.json(
        { error: "Total pesanan tidak valid." },
        { status: 400 }
      );
    }

    const payment = await createMidtransSandboxTransaction(typedOrder, channel);
    return NextResponse.json({
      ok: true,
      ...payment,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Gagal membuat transaksi Midtrans Sandbox.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
