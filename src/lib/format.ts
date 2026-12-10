import type {
  DailySalePoint,
  HourlySalePoint,
  Ingredient,
  OrderRecord,
  Product,
  ProductionPlanRow,
} from "@/types/bakery";

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export interface StockStatusInfo {
  label: string;
  isOk: boolean;
  isOutOfStock: boolean;
}

export function getStockStatus(stockLeft: number): StockStatusInfo {
  if (stockLeft <= 0) {
    return { label: "Habis", isOk: false, isOutOfStock: true };
  }
  if (stockLeft <= 3) {
    return { label: `Tinggal sedikit (${stockLeft})`, isOk: false, isOutOfStock: false };
  }
  return { label: "Tersedia", isOk: true, isOutOfStock: false };
}

/**
 * Rumus produksi besok: buat besok = pre-order besok + cadangan 2 - sisa hari ini.
 */
export function calculateTomorrowProduction(
  preOrderTomorrow: number,
  remainingToday: number
): number {
  return Math.max(0, preOrderTomorrow + 2 - remainingToday);
}

export function getOrderItemsSummary(order: OrderRecord): string {
  if (order.items_summary && order.items_summary.trim() !== "") {
    return order.items_summary;
  }
  if (order.order_items && order.order_items.length > 0) {
    return order.order_items
      .map((item) => `${item.qty} x ${item.products?.name ?? "Produk"}`)
      .join(", ");
  }
  return "-";
}

export function getOrderItemsTotalQty(order: OrderRecord): number {
  if (order.order_items && order.order_items.length > 0) {
    return order.order_items.reduce((sum, item) => sum + item.qty, 0);
  }
  return 0;
}

export function getOrderScheduleLabel(order: OrderRecord): string {
  const prefix = order.receive_method === "delivery" ? "Antar" : "Ambil";
  return order.time_slot ? `${prefix} ${order.time_slot}` : prefix;
}

export function getOrderPaymentBadgeLabel(order: OrderRecord): string {
  if (order.payment_status === "paid") {
    return `Lunas (${order.payment_method})`;
  }
  if (order.payment_status === "failed" || order.payment_status === "expired") {
    return `Pembayaran ${order.payment_status} (${order.payment_method})`;
  }
  return order.payment_method === "Bayar di toko"
    ? "Bayar di toko · Menunggu pembayaran"
    : `Menunggu pembayaran (${order.payment_method})`;
}

export function getOrderStatusLabel(status: OrderRecord["status"]): string {
  if (status === "done") return "Selesai";
  if (status === "ready") return "Siap diambil / diantar";
  if (status === "preparing") return "Sedang disiapkan";
  if (status === "cancelled") return "Dibatalkan";
  return "Diterima";
}

export function buildWhatsAppMessage(order: OrderRecord): string {
  const summary = getOrderItemsSummary(order);
  const schedule = getOrderScheduleLabel(order);

  return [
    `Halo ${order.customer_name}! Pesanan kamu sudah kami terima dan sedang diproses.`,
    "",
    summary,
    `Total: ${formatRupiah(order.total)}`,
    schedule,
    "",
    "Ongkos kirim akan kami konfirmasi lewat chat ini. Terima kasih telah memesan di Outlet Bakery!",
  ].join("\n");
}

export function normalizeIndonesianWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(order: OrderRecord): string {
  const normalized = normalizeIndonesianWhatsApp(order.whatsapp ?? "");
  return `https://wa.me/${normalized}?text=${encodeURIComponent(buildWhatsAppMessage(order))}`;
}

export function isSameLocalDate(isoTimestamp: string, referenceDate: Date): boolean {
  const d = new Date(isoTimestamp);
  return (
    d.getFullYear() === referenceDate.getFullYear() &&
    d.getMonth() === referenceDate.getMonth() &&
    d.getDate() === referenceDate.getDate()
  );
}

export function computeHourlySalesToday(orders: OrderRecord[]): HourlySalePoint[] {
  const now = new Date();
  const buckets = new Map<number, number>();
  for (let h = 7; h <= 19; h++) {
    buckets.set(h, 0);
  }

  for (const order of orders) {
    if (!isSameLocalDate(order.created_at, now)) continue;
    const hour = new Date(order.created_at).getHours();
    const qty = getOrderItemsTotalQty(order);
    if (qty <= 0) continue;
    buckets.set(hour, (buckets.get(hour) ?? 0) + qty);
  }

  // Tampilkan rentang jam operasional 07..17 (atau jam yang memiliki transaksi)
  const hours = Array.from(buckets.keys()).filter((h) => h >= 7 && (h <= 17 || (buckets.get(h) ?? 0) > 0));
  return hours.map((h) => ({
    hour: String(h).padStart(2, "0"),
    items: buckets.get(h) ?? 0,
  }));
}

const SHORT_DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function computeWeeklySales(orders: OrderRecord[]): DailySalePoint[] {
  const today = new Date();
  const points: DailySalePoint[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const dayDate = new Date(today);
    dayDate.setDate(today.getDate() - offset);
    const key = `${dayDate.getFullYear()}-${String(dayDate.getMonth() + 1).padStart(2, "0")}-${String(dayDate.getDate()).padStart(2, "0")}`;

    let items = 0;
    for (const order of orders) {
      if (isSameLocalDate(order.created_at, dayDate)) {
        items += getOrderItemsTotalQty(order);
      }
    }

    points.push({
      dayLabel: SHORT_DAY_NAMES[dayDate.getDay()],
      dateKey: key,
      items,
    });
  }

  return points;
}

export function computeProductionPlan(
  products: Product[],
  orders: OrderRecord[]
): ProductionPlanRow[] {
  const preOrderByProduct = new Map<string, number>();

  // Hitung pre-order aktif dari pesanan online yang belum selesai
  for (const order of orders) {
    if (order.source !== "online" || order.status === "done") continue;
    for (const item of order.order_items ?? []) {
      preOrderByProduct.set(
        item.product_id,
        (preOrderByProduct.get(item.product_id) ?? 0) + item.qty
      );
    }
  }

  return products.map((product) => {
    const preOrderTomorrow = preOrderByProduct.get(product.id) ?? 0;
    const remainingToday = product.stock_left;
    return {
      productId: product.id,
      productName: product.name,
      preOrderTomorrow,
      remainingToday,
      makeTomorrow: calculateTomorrowProduction(preOrderTomorrow, remainingToday),
    };
  });
}

export interface RecapCsvData {
  soldToday: number;
  soldWeek: number;
  notaToday: number;
  revenueToday: number;
  productionPlan: ProductionPlanRow[];
  ingredients: Ingredient[];
  hourlySales: HourlySalePoint[];
  weeklySales: DailySalePoint[];
}

export function generateRecapCsvRows(data: RecapCsvData): string[][] {
  return [
    ["LAPORAN OUTLET BAKERY"],
    ["Item terjual hari ini", String(data.soldToday)],
    ["Item terjual 7 hari", String(data.soldWeek)],
    ["Jumlah nota hari ini", String(data.notaToday)],
    ["Pendapatan hari ini", formatRupiah(data.revenueToday)],
    [],
    ["Rekap produksi besok"],
    ["Roti", "Pre-order", "Sisa hari ini", "Buat besok"],
    ...data.productionPlan.map((row) => [
      row.productName,
      String(row.preOrderTomorrow),
      String(row.remainingToday),
      String(row.makeTomorrow),
    ]),
    [],
    ["Stok bahan"],
    ["Bahan", "Tersisa", "Kapasitas", "Satuan"],
    ...data.ingredients.map((item) => [
      item.name,
      String(item.stock),
      String(item.capacity),
      item.unit,
    ]),
    [],
    ["Penjualan per jam (hari ini)"],
    ["Jam", "Item"],
    ...data.hourlySales.map((row) => [`${row.hour}:00`, String(row.items)]),
    [],
    ["Penjualan 7 hari terakhir"],
    ["Hari", "Roti terjual"],
    ...data.weeklySales.map((row) => [row.dayLabel, String(row.items)]),
  ];
}

export function formatCsvFromRows(rows: string[][]): string {
  return rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}

export function triggerCsvDownload(
  csvContent: string,
  filename = "rekap-outlet-bakery.csv"
): void {
  const blob = new Blob([`\ufeff${csvContent}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
