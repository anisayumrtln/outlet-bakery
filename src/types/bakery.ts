export type UserRole = "customer" | "cashier" | "owner";
export type StaffRole = "cashier" | "owner";

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  roleLabel: string;
  displayName: string;
  token: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
}

export interface Product {
  id: string;
  kategori_id: string;
  category: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_published: boolean;
  stock_left: number;
  updated_at?: string;
}

export interface Ingredient {
  id: string;
  name: string;
  category: "bahan_baku" | "kemasan" | "lainnya";
  stock: number;
  capacity: number;
  min_stock: number;
  unit: string;
  cost_per_unit: number;
}

export interface InventoryMovement {
  id: string;
  inventori_id: string;
  inventori_name: string | null;
  unit: string | null;
  user_name: string;
  type: "in" | "out" | "adjustment";
  qty: number;
  stock_before: number;
  stock_after: number;
  notes: string | null;
  created_at: string;
}

export type OrderReceiveMethod = "pickup" | "delivery";
export type OrderStatus = "received" | "preparing" | "ready" | "done" | "cancelled";
export type OrderPaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "expired";
export type OrderSource = "store" | "online";

export type PaymentMethod = "QRIS" | "E-wallet" | "Tunai";
export type PickupTimeSlot =
  | "09.00-11.00"
  | "11.00-13.00"
  | "13.00-15.00"
  | "15.00-16.00"
  | "16.00-17.00"
  | "17.00-18.00";
export type OnlinePaymentMethod = "QRIS" | "E-wallet" | "Bayar di toko";

export interface MidtransPaymentInfo {
  id?: string;
  mode: "qris" | "snap";
  midtransOrderId: string;
  transactionStatus?: string;
  qrImageUrl?: string;
  qrString?: string;
  redirectUrl?: string;
  snapToken?: string;
}

export interface MidtransSnapResult {
  status_code?: string;
  status_message?: string;
  transaction_id?: string;
  order_id?: string;
  gross_amount?: string;
  payment_type?: string;
  transaction_time?: string;
  transaction_status?: string;
  fraud_status?: string;
  finish_redirect_url?: string;
}

declare global {
  interface Window {
    snap?: {
      pay: (
        snapToken: string,
        callbacks?: {
          onSuccess?: (result: MidtransSnapResult) => void;
          onPending?: (result: MidtransSnapResult) => void;
          onError?: (result: MidtransSnapResult) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export interface OrderItemWithProduct {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  price: number;
  subtotal?: number;
  products?: {
    name: string;
  } | null;
}

export interface OrderTransaksiInfo {
  id: string;
  transaction_code: string;
  type: "pos" | "online";
  payment_method: string;
  amount_due: number;
  amount_paid: number;
  change_amount: number;
  status: "pending" | "completed" | "cancelled";
  paid_at: string | null;
}

export interface OrderLatestPaymentInfo {
  id: string;
  gateway: "cash" | "midtrans";
  channel: string;
  midtrans_order_id: string | null;
  transaction_status: string;
  gross_amount: number;
  qr_url: string | null;
  qr_string: string | null;
  snap_token: string | null;
  redirect_url: string | null;
  paid_at: string | null;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  user_id?: string | null;
  cashier_id?: string | null;
  cashier_name?: string | null;
  customer_name: string;
  whatsapp: string | null;
  receive_method: OrderReceiveMethod;
  address: string | null;
  landmark: string | null;
  time_slot: string | null;
  payment_method: string;
  payment_status: OrderPaymentStatus;
  status: OrderStatus;
  subtotal?: number;
  total: number;
  notes?: string | null;
  source: OrderSource;
  created_at: string;
  items_summary?: string;
  order_items?: OrderItemWithProduct[];
  transaksi?: OrderTransaksiInfo | null;
  latest_payment?: OrderLatestPaymentInfo | null;
}

export interface CashierTransactionRecord {
  id: string;
  transaction_code: string;
  type: "pos" | "online";
  payment_method: string;
  amount_due: number;
  amount_paid: number;
  change_amount: number;
  status: "pending" | "completed" | "cancelled";
  paid_at: string | null;
  created_at: string;
  cashier_name: string | null;
  order: OrderRecord | null;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface PosReceipt {
  orderId: string;
  orderCode: string;
  receiptCode: string;
  timestamp: string;
  items: CartItem[];
  total: number;
  method: PaymentMethod;
  cashReceived?: number;
  changeAmount?: number;
}

export interface OnlineOrderDraft {
  step: 1 | 2 | 3;
  name: string;
  whatsapp: string;
  quantities: Record<string, number>;
  receiveMethod: OrderReceiveMethod;
  address: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  timeSlot: PickupTimeSlot;
  paymentMethod: OnlinePaymentMethod;
  notes: string;
}

export interface EmployeeAccount {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  role_label: string;
  is_active: boolean;
  created_at: string;
}

export interface OwnerSummaryResponse {
  period: "today" | "week" | "month" | "custom";
  period_label: string;
  start_date: string;
  end_date: string;
  summary: {
    daily_revenue: number;
    weekly_revenue: number;
    monthly_revenue: number;
    period_revenue: number;
    total_transactions: number;
    items_sold: number;
    average_per_transaction: number;
  };
  channels: {
    store_count: number;
    store_revenue: number;
    online_count: number;
    online_revenue: number;
    pickup_count: number;
    delivery_count: number;
  };
  payment_breakdown: Array<{
    method: string;
    count: number;
    total: number;
  }>;
  top_products: Array<{
    product_id: string;
    name: string;
    category: string;
    sold_qty: number;
    revenue: number;
  }>;
  daily_series: Array<{
    date_key: string;
    label: string;
    revenue: number;
    transactions: number;
    items: number;
  }>;
  hourly_series: Array<{
    hour: string;
    items: number;
    revenue: number;
  }>;
  inventori: Ingredient[];
  orders: OrderRecord[];
}

export interface HourlySalePoint {
  hour: string;
  items: number;
}

export interface DailySalePoint {
  dayLabel: string;
  dateKey: string;
  items: number;
}

export interface ProductionPlanRow {
  productId: string;
  productName: string;
  preOrderTomorrow: number;
  remainingToday: number;
  makeTomorrow: number;
}
