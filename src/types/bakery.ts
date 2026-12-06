export type ProductCategory = "Roti" | "Pastry" | "Minuman";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  image_url: string | null;
  is_published: boolean;
  stock_left: number;
}

export interface Ingredient {
  id: string;
  name: string;
  stock: number;
  capacity: number;
  unit: string;
}

export type OrderReceiveMethod = "pickup" | "delivery";
export type OrderStatus = "received" | "preparing" | "done";
export type OrderPaymentStatus = "paid" | "unpaid";
export type OrderSource = "store" | "online";

export type PaymentMethod = "QRIS" | "E-wallet" | "Tunai";
export type PickupTimeSlot = "15.00-16.00" | "16.00-17.00" | "17.00-18.00";
export type OnlinePaymentMethod = "QRIS" | "E-wallet" | "Bayar di toko";

export interface MidtransPaymentInfo {
  mode: "qris" | "snap";
  midtransOrderId: string;
  qrImageUrl?: string;
  qrString?: string;
  redirectUrl?: string;
}

export interface OrderItemWithProduct {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  price: number;
  products?: {
    name: string;
  } | null;
}

export interface OrderRecord {
  id: string;
  customer_name: string;
  whatsapp: string | null;
  receive_method: OrderReceiveMethod;
  address: string | null;
  landmark: string | null;
  time_slot: string | null;
  payment_method: string;
  payment_status: OrderPaymentStatus;
  status: OrderStatus;
  total: number;
  source: OrderSource;
  created_at: string;
  items_summary?: string;
  order_items?: OrderItemWithProduct[];
}

export interface CartItem extends Product {
  quantity: number;
}

export interface PosReceipt {
  orderId: string;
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
  timeSlot: PickupTimeSlot;
  paymentMethod: OnlinePaymentMethod;
}

export type StaffRole = "cashier" | "owner";

export interface AuthSession {
  userId: string;
  email: string;
  role: StaffRole;
  displayName: string;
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

export interface NotificationLog {
  id: string;
  order_id: string;
  channel: string;
  provider: string;
  recipient: string;
  message: string;
  status: "simulated" | "sent" | "failed";
  error_message: string | null;
  created_at: string;
}
