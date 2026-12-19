"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ApiError, apiFetch } from "@/lib/api/laravelClient";
import type {
  AuthSession,
  CartItem,
  CashierTransactionRecord,
  Category,
  EmployeeAccount,
  Ingredient,
  InventoryMovement,
  MidtransPaymentInfo,
  OnlineOrderDraft,
  OrderLatestPaymentInfo,
  OrderRecord,
  OrderStatus,
  OwnerSummaryResponse,
  PaymentMethod,
  PosReceipt,
  Product,
  UserRole,
} from "@/types/bakery";

const MY_ORDER_CODES_STORAGE_KEY = "outlet-bakery-my-order-codes";

const DEFAULT_ONLINE_DRAFT: OnlineOrderDraft = {
  step: 1,
  name: "",
  whatsapp: "",
  quantities: {},
  receiveMethod: "pickup",
  address: "",
  landmark: "",
  latitude: null,
  longitude: null,
  distanceKm: null,
  timeSlot: "16.00-17.00",
  paymentMethod: "QRIS",
  notes: "",
};

function readMyOrderCodes(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MY_ORDER_CODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((code): code is string => typeof code === "string")
      : [];
  } catch {
    return [];
  }
}

function saveMyOrderCode(orderCode: string): string[] {
  const existing = readMyOrderCodes();
  const next = [orderCode, ...existing.filter((c) => c !== orderCode)].slice(0, 20);
  try {
    window.localStorage.setItem(MY_ORDER_CODES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan error penyimpanan lokal
  }
  return next;
}

function mapLatestPaymentToMidtransInfo(
  payment: OrderLatestPaymentInfo | null | undefined,
  fallbackMethod?: string
): MidtransPaymentInfo | null {
  if (!payment || payment.gateway !== "midtrans" || !payment.midtrans_order_id) {
    return null;
  }
  return {
    id: payment.id,
    mode: payment.qr_url || fallbackMethod === "QRIS" ? "qris" : "snap",
    midtransOrderId: payment.midtrans_order_id,
    transactionStatus: payment.transaction_status,
    qrImageUrl: payment.qr_url ?? undefined,
    qrString: payment.qr_string ?? undefined,
    redirectUrl: payment.redirect_url ?? undefined,
    snapToken: payment.snap_token ?? undefined,
  };
}

export interface PendingPosDigitalOrder {
  receipt: PosReceipt;
  midtrans: MidtransPaymentInfo;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation: string;
}

interface BakeryContextValue {
  auth: AuthSession | null;
  authReady: boolean;
  login: (
    email: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<{ ok: boolean; message?: string; role?: UserRole }>;
  register: (
    payload: RegisterPayload
  ) => Promise<{ ok: boolean; message?: string; role?: UserRole }>;
  logout: () => Promise<void>;

  categories: Category[];
  products: Product[];
  productsLoading: boolean;
  productsError: string | null;
  refreshProducts: () => Promise<void>;

  ingredients: Ingredient[];
  inventoryMovements: InventoryMovement[];
  ingredientsLoading: boolean;
  refreshIngredients: () => Promise<void>;

  myOrders: OrderRecord[];
  myOrdersLoading: boolean;
  refreshMyOrders: () => Promise<void>;

  staffOrders: OrderRecord[];
  staffOrdersLoading: boolean;
  refreshStaffOrders: (filters?: {
    date?: string;
    status?: string;
    source?: string;
    q?: string;
  }) => Promise<void>;

  cashierTransactions: CashierTransactionRecord[];
  cashierTransactionsLoading: boolean;
  refreshCashierTransactions: (filters?: { date?: string; q?: string }) => Promise<void>;

  ownerSummary: OwnerSummaryResponse | null;
  ownerSummaryLoading: boolean;
  refreshOwnerSummary: (params?: {
    period?: "today" | "week" | "month" | "custom";
    start_date?: string;
    end_date?: string;
  }) => Promise<void>;

  employees: EmployeeAccount[];
  employeesLoading: boolean;
  refreshEmployees: () => Promise<void>;

  posCart: Record<string, number>;
  posCartItems: CartItem[];
  posCartTotal: number;
  posCartItemCount: number;
  addPosItem: (productId: string) => void;
  decPosItem: (productId: string) => void;
  removePosItem: (productId: string) => void;
  clearPosCart: () => void;
  completeCashPosPayment: (cashReceived: number) => Promise<PosReceipt>;
  createDigitalPosPayment: (
    method: "QRIS" | "E-wallet"
  ) => Promise<PendingPosDigitalOrder>;

  onlineDraft: OnlineOrderDraft;
  lastCreatedOrder: OrderRecord | null;
  lastMidtransPayment: MidtransPaymentInfo | null;
  lastMidtransError: string | null;
  submittingOrder: boolean;
  setOnlineQty: (productId: string, delta: number) => void;
  addOnlineStarterItem: (productId: string, qty?: number) => void;
  updateOnlineDraft: (patch: Partial<OnlineOrderDraft>) => void;
  submitOnlineOrder: () => Promise<OrderRecord | null>;
  verifyMidtransPayment: (
    orderId: string,
    midtransOrderId?: string
  ) => Promise<OrderRecord | null>;
  resetOnlineFlow: () => void;

  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    options?: { markPaid?: boolean; cashReceived?: number }
  ) => Promise<boolean>;
  toggleProductPublished: (
    productId: string,
    currentlyPublished: boolean
  ) => Promise<void>;

  toastMessage: string | null;
  showToast: (message: string) => void;
}

const BakeryContext = createContext<BakeryContextValue | null>(null);

export function BakeryProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>([]);
  const [ingredientsLoading, setIngredientsLoading] = useState(false);

  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [myOrdersLoading, setMyOrdersLoading] = useState(false);

  const [staffOrders, setStaffOrders] = useState<OrderRecord[]>([]);
  const [staffOrdersLoading, setStaffOrdersLoading] = useState(false);

  const [cashierTransactions, setCashierTransactions] = useState<
    CashierTransactionRecord[]
  >([]);
  const [cashierTransactionsLoading, setCashierTransactionsLoading] = useState(false);

  const [ownerSummary, setOwnerSummary] = useState<OwnerSummaryResponse | null>(null);
  const [ownerSummaryLoading, setOwnerSummaryLoading] = useState(false);

  const [employees, setEmployees] = useState<EmployeeAccount[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  const [posCart, setPosCart] = useState<Record<string, number>>({});
  const [onlineDraft, setOnlineDraft] =
    useState<OnlineOrderDraft>(DEFAULT_ONLINE_DRAFT);
  const [lastCreatedOrder, setLastCreatedOrder] = useState<OrderRecord | null>(null);
  const [lastMidtransPayment, setLastMidtransPayment] =
    useState<MidtransPaymentInfo | null>(null);
  const [lastMidtransError, setLastMidtransError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Inisialisasi sesi autentikasi dari cookie/Laravel
  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok && isMounted) {
          const data = (await res.json()) as { session?: AuthSession | null };
          setAuth(data.session ?? null);
        }
      } catch {
        if (isMounted) setAuth(null);
      } finally {
        if (isMounted) setAuthReady(true);
      }
    };
    void initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  // Isi otomatis nama & WhatsApp pelanggan jika sudah login sebagai customer
  useEffect(() => {
    if (auth?.role === "customer") {
      setOnlineDraft((prev) => ({
        ...prev,
        name: prev.name || auth.name,
        whatsapp: prev.whatsapp || auth.phone || "",
      }));
    }
  }, [auth]);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    const isStaff = auth?.role === "cashier" || auth?.role === "owner";
    const [catResult, productResult] = await Promise.allSettled([
      apiFetch<{ categories: Category[] }>("/api/v1/categories"),
      apiFetch<{ products: Product[] }>(
        `/api/v1/products${isStaff ? "?include_unpublished=1" : ""}`,
        { token: isStaff ? auth?.token : null }
      ),
    ]);

    const errors: string[] = [];
    if (catResult.status === "fulfilled") {
      setCategories(catResult.value.categories);
    } else {
      setCategories([]);
      errors.push(
        catResult.reason instanceof Error
          ? catResult.reason.message
          : "Gagal memuat kategori."
      );
    }

    if (productResult.status === "fulfilled") {
      setProducts(productResult.value.products);
    } else {
      const message =
        productResult.reason instanceof Error
          ? productResult.reason.message
          : "Gagal memuat katalog produk dari server.";
      setProductsError(message);
      errors.push(message);
    }

    if (errors.length > 0) showToast(errors.join(" "));
    setProductsLoading(false);
  }, [auth?.role, auth?.token, showToast]);

  const refreshMyOrders = useCallback(async () => {
    setMyOrdersLoading(true);
    try {
      if (auth?.token && auth.role === "customer") {
        const data = await apiFetch<{ orders: OrderRecord[] }>("/api/v1/customer/orders", {
          token: auth.token,
        });
        setMyOrders(data.orders);
      } else {
        const codes = readMyOrderCodes();
        if (codes.length === 0) {
          setMyOrders([]);
          return;
        }
        const data = await apiFetch<{ orders: OrderRecord[] }>("/api/v1/orders/track", {
          method: "POST",
          body: JSON.stringify({ order_codes: codes }),
        });
        setMyOrders(data.orders);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat pesanan Anda.";
      showToast(msg);
    } finally {
      setMyOrdersLoading(false);
    }
  }, [auth?.role, auth?.token, showToast]);

  const refreshStaffOrders = useCallback(
    async (filters?: {
      date?: string;
      status?: string;
      source?: string;
      q?: string;
    }) => {
      if (!auth?.token || (auth.role !== "cashier" && auth.role !== "owner")) return;
      setStaffOrdersLoading(true);
      try {
        const qs = new URLSearchParams();
        if (filters?.date) qs.set("date", filters.date);
        if (filters?.status) qs.set("status", filters.status);
        if (filters?.source) qs.set("source", filters.source);
        if (filters?.q) qs.set("q", filters.q);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";

        const data = await apiFetch<{ orders: OrderRecord[] }>(
          `/api/v1/cashier/orders${suffix}`,
          { token: auth.token }
        );
        setStaffOrders(data.orders);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Gagal memuat data pesanan.";
        showToast(msg);
      } finally {
        setStaffOrdersLoading(false);
      }
    },
    [auth?.role, auth?.token, showToast]
  );

  const refreshCashierTransactions = useCallback(
    async (filters?: { date?: string; q?: string }) => {
      if (!auth?.token || (auth.role !== "cashier" && auth.role !== "owner")) return;
      setCashierTransactionsLoading(true);
      try {
        const qs = new URLSearchParams();
        if (filters?.date) qs.set("date", filters.date);
        if (filters?.q) qs.set("q", filters.q);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";

        const data = await apiFetch<{ transactions: CashierTransactionRecord[] }>(
          `/api/v1/cashier/transactions${suffix}`,
          { token: auth.token }
        );
        setCashierTransactions(data.transactions);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memuat riwayat transaksi.";
        showToast(msg);
      } finally {
        setCashierTransactionsLoading(false);
      }
    },
    [auth?.role, auth?.token, showToast]
  );

  const refreshIngredients = useCallback(async () => {
    if (!auth?.token || auth.role !== "owner") return;
    setIngredientsLoading(true);
    try {
      const data = await apiFetch<{
        ingredients: Ingredient[];
        movements: InventoryMovement[];
      }>("/api/v1/owner/inventory", { token: auth.token });
      setIngredients(data.ingredients);
      setInventoryMovements(data.movements);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat data inventori.";
      showToast(msg);
    } finally {
      setIngredientsLoading(false);
    }
  }, [auth?.role, auth?.token, showToast]);

  const refreshOwnerSummary = useCallback(
    async (params?: {
      period?: "today" | "week" | "month" | "custom";
      start_date?: string;
      end_date?: string;
    }) => {
      if (!auth?.token || auth.role !== "owner") return;
      setOwnerSummaryLoading(true);
      try {
        const qs = new URLSearchParams();
        if (params?.period) qs.set("period", params.period);
        if (params?.start_date) qs.set("start_date", params.start_date);
        if (params?.end_date) qs.set("end_date", params.end_date);
        const suffix = qs.toString() ? `?${qs.toString()}` : "";

        const data = await apiFetch<OwnerSummaryResponse>(
          `/api/v1/owner/summary${suffix}`,
          { token: auth.token }
        );
        setOwnerSummary(data);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memuat ringkasan bisnis.";
        showToast(msg);
      } finally {
        setOwnerSummaryLoading(false);
      }
    },
    [auth?.role, auth?.token, showToast]
  );

  const refreshEmployees = useCallback(async () => {
    if (!auth?.token || auth.role !== "owner") return;
    setEmployeesLoading(true);
    try {
      const data = await apiFetch<{ employees: EmployeeAccount[] }>(
        "/api/v1/owner/employees",
        { token: auth.token }
      );
      setEmployees(data.employees);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat data karyawan.";
      showToast(msg);
    } finally {
      setEmployeesLoading(false);
    }
  }, [auth?.role, auth?.token, showToast]);

  // Muat produk setelah authReady
  useEffect(() => {
    if (!authReady) return;
    void refreshProducts();
  }, [authReady, refreshProducts]);

  // Muat data khusus role setelah login
  useEffect(() => {
    if (!authReady || !auth) return;
    if (auth.role === "customer") {
      void refreshMyOrders();
    } else if (auth.role === "cashier") {
      void refreshStaffOrders();
      void refreshCashierTransactions();
    } else if (auth.role === "owner") {
      void refreshStaffOrders();
      void refreshIngredients();
      void refreshOwnerSummary({ period: "today" });
      void refreshEmployees();
    }
  }, [
    auth,
    authReady,
    refreshCashierTransactions,
    refreshEmployees,
    refreshIngredients,
    refreshMyOrders,
    refreshOwnerSummary,
    refreshStaffOrders,
  ]);

  const login = useCallback(
    async (email: string, password: string, expectedRole?: UserRole) => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            password,
            ...(expectedRole ? { expected_role: expectedRole } : {}),
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          session?: AuthSession;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.session) {
          return {
            ok: false,
            message: data.error ?? "Email atau kata sandi salah.",
          };
        }
        setAuth(data.session);
        return { ok: true, role: data.session.role };
      } catch {
        return {
          ok: false,
          message: "Tidak dapat terhubung ke server autentikasi.",
        };
      }
    },
    []
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        session?: AuthSession;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.session) {
        return {
          ok: false,
          message: data.error ?? "Pendaftaran gagal. Periksa data Anda.",
        };
      }
      setAuth(data.session);
      return { ok: true, role: data.session.role };
    } catch {
      return {
        ok: false,
        message: "Tidak dapat terhubung ke server pendaftaran.",
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Abaikan error jaringan
    }
    setAuth(null);
    setStaffOrders([]);
    setCashierTransactions([]);
    setIngredients([]);
    setInventoryMovements([]);
    setOwnerSummary(null);
    setEmployees([]);
    setMyOrders([]);
    showToast("Berhasil keluar dari akun");
  }, [showToast]);

  const posCartItems = useMemo<CartItem[]>(() => {
    return Object.entries(posCart)
      .map(([id, quantity]) => {
        const product = products.find((p) => p.id === id);
        if (!product || quantity <= 0) return null;
        return { ...product, quantity };
      })
      .filter((item): item is CartItem => item !== null);
  }, [posCart, products]);

  const posCartTotal = useMemo(
    () => posCartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [posCartItems]
  );

  const posCartItemCount = useMemo(
    () => posCartItems.reduce((sum, item) => sum + item.quantity, 0),
    [posCartItems]
  );

  const addPosItem = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      setPosCart((prev) => {
        const currentQty = prev[productId] ?? 0;
        if (currentQty >= product.stock_left) {
          showToast(`Stok ${product.name} hanya tersisa ${product.stock_left}`);
          return prev;
        }
        return { ...prev, [productId]: currentQty + 1 };
      });
    },
    [products, showToast]
  );

  const decPosItem = useCallback((productId: string) => {
    setPosCart((prev) => {
      const nextQty = (prev[productId] ?? 0) - 1;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: nextQty };
    });
  }, []);

  const removePosItem = useCallback((productId: string) => {
    setPosCart((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  }, []);

  const clearPosCart = useCallback(() => {
    setPosCart({});
  }, []);

  const completeCashPosPayment = useCallback(
    async (cashReceived: number): Promise<PosReceipt> => {
      if (!auth?.token) {
        throw new Error("Sesi kasir tidak valid.");
      }

      const itemsSnapshot = posCartItems;
      const data = await apiFetch<{ order: OrderRecord }>("/api/v1/cashier/pos-orders", {
        method: "POST",
        token: auth.token,
        body: JSON.stringify({
          payment_method: "Tunai",
          cash_received: cashReceived,
          items: itemsSnapshot.map((item) => ({
            produk_id: Number(item.id),
            qty: item.quantity,
          })),
        }),
      });

      setPosCart({});
      void refreshProducts();
      void refreshStaffOrders();
      void refreshCashierTransactions();

      const created = data.order;
      return {
        orderId: created.id,
        orderCode: created.order_code,
        receiptCode: created.transaksi?.transaction_code ?? created.order_code,
        timestamp: new Date(created.created_at).toLocaleString("id-ID"),
        items: itemsSnapshot,
        total: created.total,
        method: "Tunai",
        cashReceived,
        changeAmount:
          created.transaksi?.change_amount ?? Math.max(0, cashReceived - created.total),
      };
    },
    [
      auth?.token,
      posCartItems,
      refreshCashierTransactions,
      refreshProducts,
      refreshStaffOrders,
    ]
  );

  const createDigitalPosPayment = useCallback(
    async (method: "QRIS" | "E-wallet"): Promise<PendingPosDigitalOrder> => {
      if (!auth?.token) {
        throw new Error("Sesi kasir tidak valid.");
      }

      const itemsSnapshot = posCartItems;
      const data = await apiFetch<{ order: OrderRecord }>("/api/v1/cashier/pos-orders", {
        method: "POST",
        token: auth.token,
        body: JSON.stringify({
          payment_method: method,
          items: itemsSnapshot.map((item) => ({
            produk_id: Number(item.id),
            qty: item.quantity,
          })),
        }),
      });

      setPosCart({});
      void refreshProducts();
      void refreshStaffOrders();
      void refreshCashierTransactions();

      const created = data.order;
      const midtrans = mapLatestPaymentToMidtransInfo(created.latest_payment, method);
      if (!midtrans) {
        throw new Error("Respons pembayaran Midtrans tidak lengkap dari server.");
      }

      return {
        receipt: {
          orderId: created.id,
          orderCode: created.order_code,
          receiptCode: created.transaksi?.transaction_code ?? created.order_code,
          timestamp: new Date(created.created_at).toLocaleString("id-ID"),
          items: itemsSnapshot,
          total: created.total,
          method,
        },
        midtrans,
      };
    },
    [
      auth?.token,
      posCartItems,
      refreshCashierTransactions,
      refreshProducts,
      refreshStaffOrders,
    ]
  );

  const setOnlineQty = useCallback(
    (productId: string, delta: number) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product?.stock_left ?? 0;

      setOnlineDraft((prev) => {
        const current = prev.quantities[productId] ?? 0;
        const proposed = Math.max(0, current + delta);
        if (delta > 0 && proposed > maxStock) {
          showToast(
            maxStock === 0
              ? `${product?.name ?? "Produk"} sedang habis`
              : `Maksimal ${maxStock} untuk ${product?.name ?? "produk ini"}`
          );
          return prev;
        }
        return {
          ...prev,
          quantities: {
            ...prev.quantities,
            [productId]: proposed,
          },
        };
      });
    },
    [products, showToast]
  );

  const addOnlineStarterItem = useCallback(
    (productId: string, qty = 1) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product?.stock_left ?? 99;
      setOnlineDraft((prev) => {
        const nextQty = Math.min(maxStock, (prev.quantities[productId] ?? 0) + qty);
        return {
          ...prev,
          step: 1,
          quantities: {
            ...prev.quantities,
            [productId]: nextQty,
          },
        };
      });
    },
    [products]
  );

  const updateOnlineDraft = useCallback((patch: Partial<OnlineOrderDraft>) => {
    setOnlineDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const submitOnlineOrder = useCallback(async (): Promise<OrderRecord | null> => {
    const selectedProducts = products.filter(
      (p) => (onlineDraft.quantities[p.id] ?? 0) > 0
    );
    const selectedItems = selectedProducts.map((p) => ({
      produk_id: Number(p.id),
      qty: onlineDraft.quantities[p.id],
    }));

    if (selectedItems.length === 0) {
      showToast("Pilih minimal satu produk");
      return null;
    }

    setSubmittingOrder(true);
    setLastMidtransPayment(null);
    setLastMidtransError(null);

    try {
      const res = await apiFetch<{
        order: OrderRecord;
        snap_token?: string | null;
        redirect_url?: string | null;
        midtrans_error?: string;
      }>("/api/v1/orders", {
        method: "POST",
        token: auth?.token ?? null,
        body: JSON.stringify({
          customer_name: onlineDraft.name.trim(),
          whatsapp: onlineDraft.whatsapp.trim(),
          receive_method: onlineDraft.receiveMethod,
          address:
            onlineDraft.receiveMethod === "delivery"
              ? onlineDraft.address.trim()
              : null,
          landmark:
            onlineDraft.receiveMethod === "delivery"
              ? onlineDraft.landmark.trim()
              : null,
          time_slot: onlineDraft.timeSlot,
          payment_method: onlineDraft.paymentMethod,
          notes: onlineDraft.notes.trim() || null,
          items: selectedItems,
        }),
      });

      const created = res.order;
      saveMyOrderCode(created.order_code);
      setLastCreatedOrder(created);
      const mappedMidtrans = mapLatestPaymentToMidtransInfo(
        created.latest_payment,
        created.payment_method
      );
      if (mappedMidtrans) {
        if (!mappedMidtrans.snapToken && res.snap_token) {
          mappedMidtrans.snapToken = res.snap_token;
        }
        if (!mappedMidtrans.redirectUrl && res.redirect_url) {
          mappedMidtrans.redirectUrl = res.redirect_url;
        }
      }
      setLastMidtransPayment(mappedMidtrans);
      if (res.midtrans_error) {
        setLastMidtransError(res.midtrans_error);
        showToast(res.midtrans_error);
      }

      setOnlineDraft((prev) => ({ ...prev, step: 3 }));
      void refreshProducts();
      void refreshMyOrders();
      return created;
    } catch (err) {
      const msg =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Gagal mengirim pesanan.";
      showToast(msg);
      return null;
    } finally {
      setSubmittingOrder(false);
    }
  }, [auth?.token, onlineDraft, products, refreshMyOrders, refreshProducts, showToast]);

  const verifyMidtransPayment = useCallback(
    async (orderId: string, midtransOrderId?: string): Promise<OrderRecord | null> => {
      try {
        const res = await apiFetch<{ order: OrderRecord; transaction_status: string }>(
          "/api/v1/payments/midtrans/verify",
          {
            method: "POST",
            token: auth?.token ?? null,
            body: JSON.stringify({
              order_id: Number(orderId),
              ...(midtransOrderId ? { midtrans_order_id: midtransOrderId } : {}),
            }),
          }
        );

        const updated = res.order;
        setMyOrders((prev) =>
          prev.some((o) => o.id === updated.id)
            ? prev.map((o) => (o.id === updated.id ? updated : o))
            : [updated, ...prev]
        );
        setStaffOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        setLastCreatedOrder((prev) => (prev?.id === updated.id ? updated : prev));

        if (updated.payment_status === "paid") {
          showToast("Pembayaran Midtrans terverifikasi LUNAS!");
        } else {
          showToast(`Status pembayaran Midtrans: ${res.transaction_status}`);
        }
        return updated;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memverifikasi status pembayaran Midtrans.";
        showToast(msg);
        return null;
      }
    },
    [auth?.token, showToast]
  );

  const resetOnlineFlow = useCallback(() => {
    setOnlineDraft((prev) => ({
      ...prev,
      step: 1,
      quantities: {},
      notes: "",
    }));
    setLastMidtransPayment(null);
    setLastMidtransError(null);
  }, []);

  const updateOrderStatus = useCallback(
    async (
      orderId: string,
      status: OrderStatus,
      options?: { markPaid?: boolean; cashReceived?: number }
    ): Promise<boolean> => {
      if (!auth?.token) return false;
      try {
        const res = await apiFetch<{ order: OrderRecord }>(
          `/api/v1/cashier/orders/${orderId}/status`,
          {
            method: "PATCH",
            token: auth.token,
            body: JSON.stringify({
              status,
              ...(options?.markPaid ? { mark_paid: true } : {}),
              ...(options?.cashReceived !== undefined
                ? { cash_received: options.cashReceived }
                : {}),
            }),
          }
        );
        const updated = res.order;
        setStaffOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        void refreshProducts();
        void refreshCashierTransactions();

        const labels: Record<OrderStatus, string> = {
          received: "Diterima",
          preparing: "Disiapkan",
          ready: "Siap diambil / diantar",
          done: "Selesai",
          cancelled: "Dibatalkan",
        };
        showToast(`Status pesanan diperbarui ke ${labels[status]}`);
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memperbarui status pesanan.";
        showToast(msg);
        return false;
      }
    },
    [auth?.token, refreshCashierTransactions, refreshProducts, showToast]
  );

  const toggleProductPublished = useCallback(
    async (productId: string, currentlyPublished: boolean) => {
      if (!auth?.token) return;
      try {
        await apiFetch(`/api/v1/owner/products/${productId}`, {
          method: "PATCH",
          token: auth.token,
          body: JSON.stringify({ is_published: !currentlyPublished }),
        });
        showToast(
          !currentlyPublished
            ? "Produk ditampilkan di katalog online"
            : "Produk disembunyikan dari katalog online"
        );
        void refreshProducts();
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memperbarui status produk.";
        showToast(msg);
      }
    },
    [auth?.token, refreshProducts, showToast]
  );

  const value: BakeryContextValue = {
    auth,
    authReady,
    login,
    register,
    logout,
    categories,
    products,
    productsLoading,
    productsError,
    refreshProducts,
    ingredients,
    inventoryMovements,
    ingredientsLoading,
    refreshIngredients,
    myOrders,
    myOrdersLoading,
    refreshMyOrders,
    staffOrders,
    staffOrdersLoading,
    refreshStaffOrders,
    cashierTransactions,
    cashierTransactionsLoading,
    refreshCashierTransactions,
    ownerSummary,
    ownerSummaryLoading,
    refreshOwnerSummary,
    employees,
    employeesLoading,
    refreshEmployees,
    posCart,
    posCartItems,
    posCartTotal,
    posCartItemCount,
    addPosItem,
    decPosItem,
    removePosItem,
    clearPosCart,
    completeCashPosPayment,
    createDigitalPosPayment,
    onlineDraft,
    lastCreatedOrder,
    lastMidtransPayment,
    lastMidtransError,
    submittingOrder,
    setOnlineQty,
    addOnlineStarterItem,
    updateOnlineDraft,
    submitOnlineOrder,
    verifyMidtransPayment,
    resetOnlineFlow,
    updateOrderStatus,
    toggleProductPublished,
    toastMessage,
    showToast,
  };

  return <BakeryContext.Provider value={value}>{children}</BakeryContext.Provider>;
}

export function useBakery(): BakeryContextValue {
  const ctx = useContext(BakeryContext);
  if (!ctx) {
    throw new Error("useBakery harus digunakan di dalam BakeryProvider.");
  }
  return ctx;
}
