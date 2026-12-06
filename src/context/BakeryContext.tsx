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
import {
  FALLBACK_INGREDIENTS,
  FALLBACK_PRODUCTS,
  FALLBACK_STAFF_ORDERS,
} from "@/lib/fallbackData";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type {
  AuthSession,
  CartItem,
  Ingredient,
  MidtransPaymentInfo,
  NotificationLog,
  OnlineOrderDraft,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PosReceipt,
  Product,
  StaffRole,
} from "@/types/bakery";

const MY_ORDER_IDS_STORAGE_KEY = "outlet-bakery-my-order-ids";

const DEFAULT_ONLINE_DRAFT: OnlineOrderDraft = {
  step: 1,
  name: "",
  whatsapp: "",
  quantities: {},
  receiveMethod: "pickup",
  address: "",
  landmark: "",
  timeSlot: "16.00-17.00",
  paymentMethod: "QRIS",
};

function readMyOrderIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MY_ORDER_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function saveMyOrderId(orderId: string): string[] {
  const existing = readMyOrderIds();
  const next = [orderId, ...existing.filter((id) => id !== orderId)];
  try {
    window.localStorage.setItem(MY_ORDER_IDS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan error penyimpanan lokal
  }
  return next;
}

export interface PendingPosDigitalOrder {
  receipt: PosReceipt;
  midtrans: MidtransPaymentInfo;
}

interface BakeryContextValue {
  supabaseConfigured: boolean;
  auth: AuthSession | null;
  authReady: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; message?: string; role?: StaffRole }>;
  logout: () => Promise<void>;

  products: Product[];
  productsLoading: boolean;
  refreshProducts: () => Promise<void>;

  ingredients: Ingredient[];
  ingredientsLoading: boolean;
  refreshIngredients: () => Promise<void>;

  myOrders: OrderRecord[];
  myOrdersLoading: boolean;
  refreshMyOrders: () => Promise<void>;

  staffOrders: OrderRecord[];
  staffOrdersLoading: boolean;
  refreshStaffOrders: () => Promise<void>;

  notifications: NotificationLog[];
  refreshNotifications: () => Promise<void>;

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
  confirmLocalDigitalPayment: (orderId: string) => void;

  onlineDraft: OnlineOrderDraft;
  lastCreatedOrder: OrderRecord | null;
  lastMidtransPayment: MidtransPaymentInfo | null;
  lastMidtransError: string | null;
  submittingOrder: boolean;
  setOnlineQty: (productId: string, delta: number) => void;
  addOnlineStarterItem: (productId: string) => void;
  updateOnlineDraft: (patch: Partial<OnlineOrderDraft>) => void;
  submitOnlineOrder: () => Promise<OrderRecord | null>;
  resetOnlineFlow: () => void;

  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  toggleProductPublished: (
    productId: string,
    currentlyPublished: boolean
  ) => Promise<void>;

  toastMessage: string | null;
  showToast: (message: string) => void;
}

const BakeryContext = createContext<BakeryContextValue | null>(null);

async function requestMidtransTransaction(
  orderId: string,
  channel: "qris" | "ewallet"
): Promise<MidtransPaymentInfo> {
  const response = await fetch("/api/midtrans/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, channel }),
  });

  const data = (await response.json()) as Partial<MidtransPaymentInfo> & {
    ok?: boolean;
    error?: string;
  };

  if (!response.ok || !data.mode || !data.midtransOrderId) {
    throw new Error(data.error ?? "Gagal membuat pembayaran Midtrans Sandbox.");
  }

  return {
    mode: data.mode,
    midtransOrderId: data.midtransOrderId,
    qrImageUrl: data.qrImageUrl,
    qrString: data.qrString,
    redirectUrl: data.redirectUrl,
  };
}

export function BakeryProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = getSupabaseConfig().configured;

  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [products, setProducts] = useState<Product[]>(
    supabaseConfigured ? [] : FALLBACK_PRODUCTS
  );
  const [productsLoading, setProductsLoading] = useState(supabaseConfigured);

  const [ingredients, setIngredients] = useState<Ingredient[]>(
    supabaseConfigured ? [] : FALLBACK_INGREDIENTS
  );
  const [ingredientsLoading, setIngredientsLoading] = useState(false);

  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [myOrdersLoading, setMyOrdersLoading] = useState(false);

  const [staffOrders, setStaffOrders] = useState<OrderRecord[]>(
    supabaseConfigured ? [] : FALLBACK_STAFF_ORDERS
  );
  const [staffOrdersLoading, setStaffOrdersLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);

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
    }, 2600);
  }, []);

  const fetchUserProfile = useCallback(
    async (userId: string, email: string): Promise<AuthSession | null> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return null;

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (error || !profile) return null;
      const role = profile.role as StaffRole;
      if (role !== "cashier" && role !== "owner") return null;

      return {
        userId,
        email,
        role,
        displayName: role === "cashier" ? "Kasir Outlet" : "Pemilik Outlet",
      };
    },
    []
  );

  const refreshProducts = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, price, image_url, is_published, stock_left")
      .order("name", { ascending: true });

    if (error) {
      showToast(`Gagal memuat produk: ${error.message}`);
    } else if (data) {
      setProducts(data as Product[]);
    }
    setProductsLoading(false);
  }, [showToast]);

  const refreshMyOrders = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const ids = readMyOrderIds();
    if (ids.length === 0) {
      setMyOrders([]);
      setMyOrdersLoading(false);
      return;
    }

    const { data, error } = await supabase.rpc("get_my_orders", {
      p_order_ids: ids,
    });

    if (error) {
      showToast(`Gagal memuat pesanan: ${error.message}`);
    } else if (Array.isArray(data)) {
      setMyOrders(data as OrderRecord[]);
    }
    setMyOrdersLoading(false);
  }, [showToast]);

  const refreshStaffOrders = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, customer_name, whatsapp, receive_method, address, landmark, time_slot, payment_method, payment_status, status, total, source, created_at, order_items(id, order_id, product_id, qty, price, products(name))"
      )
      .order("created_at", { ascending: false });

    if (error) {
      showToast(`Gagal memuat data pesanan: ${error.message}`);
    } else if (data) {
      setStaffOrders(data as unknown as OrderRecord[]);
    }
    setStaffOrdersLoading(false);
  }, [showToast]);

  const refreshIngredients = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("ingredients")
      .select("id, name, stock, capacity, unit")
      .order("name", { ascending: true });

    if (error) {
      showToast(`Gagal memuat stok bahan: ${error.message}`);
    } else if (data) {
      setIngredients(data as Ingredient[]);
    }
    setIngredientsLoading(false);
  }, [showToast]);

  const refreshNotifications = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from("notifications")
      .select("id, order_id, channel, provider, recipient, message, status, error_message, created_at")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setNotifications(data as NotificationLog[]);
    }
  }, []);

  // Inisialisasi sesi autentikasi (cookie demo sementara + Supabase Auth)
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let isMounted = true;

    const initAuth = async () => {
      // 1. Cek sesi cookie akun demo sementara
      // TODO: Hapus pengecekan cookie demo saat beralih penuh ke Supabase Auth.
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { session?: AuthSession | null };
          if (data.session) {
            if (isMounted) {
              setAuth(data.session);
              setAuthReady(true);
            }
            return;
          }
        }
      } catch {
        // Abaikan error fetch sesi lokal
      }

      // 2. Jika tidak ada cookie demo dan Supabase terkonfigurasi, cek Supabase Auth
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!isMounted) return;

        if (user) {
          const session = await fetchUserProfile(user.id, user.email ?? "");
          if (isMounted) setAuth(session);
        } else if (isMounted) {
          setAuth(null);
        }
      }

      if (isMounted) setAuthReady(true);
    };

    void initAuth();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        const profileSession = await fetchUserProfile(
          session.user.id,
          session.user.email ?? ""
        );
        if (isMounted) setAuth(profileSession);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserProfile]);

  // Muat produk & pesanan milik pelanggan, serta berlangganan Realtime produk
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    void Promise.resolve().then(() => {
      void refreshProducts();
      void refreshMyOrders();
    });

    const productChannel = supabase
      .channel("products-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => {
          void refreshProducts();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(productChannel);
    };
  }, [refreshMyOrders, refreshProducts]);

  // Muat data staf & berlangganan Realtime pesanan saat Kasir/Pemilik login
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !auth) return;

    void Promise.resolve().then(() => {
      void refreshProducts();
      void refreshStaffOrders();
      void refreshNotifications();
      if (auth.role === "owner") {
        void refreshIngredients();
      }
    });

    const orderChannel = supabase
      .channel(`orders-realtime-${auth.role}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          if (
            payload.eventType === "INSERT" &&
            auth.role === "cashier" &&
            (payload.new as { source?: string })?.source === "online"
          ) {
            const customer =
              (payload.new as { customer_name?: string })?.customer_name ??
              "Pelanggan";
            showToast(`Pesanan online baru masuk dari ${customer}`);
          } else if (
            payload.eventType === "UPDATE" &&
            auth.role === "cashier" &&
            (payload.new as { payment_status?: string })?.payment_status === "paid" &&
            (payload.old as { payment_status?: string })?.payment_status !== "paid"
          ) {
            showToast("Pembayaran diterima otomatis (Lunas)");
          }
          void refreshStaffOrders();
        }
      )
      .subscribe();

    const notificationChannel = supabase
      .channel(`notifications-realtime-${auth.role}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => {
          void refreshNotifications();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(orderChannel);
      void supabase.removeChannel(notificationChannel);
    };
  }, [
    auth,
    refreshIngredients,
    refreshNotifications,
    refreshProducts,
    refreshStaffOrders,
    showToast,
  ]);

  const login = useCallback(
    async (email: string, password: string) => {
      // 1. Coba login akun demo sementara (cookie)
      // TODO: Ganti sepenuhnya dengan Supabase Auth saat tahap produksi.
      try {
        const demoRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (demoRes.ok) {
          const demoData = (await demoRes.json()) as {
            ok: boolean;
            session: AuthSession;
          };
          if (demoData.ok && demoData.session) {
            setAuth(demoData.session);
            return { ok: true, role: demoData.session.role };
          }
        }
      } catch {
        // Lanjut cek Supabase Auth bila ada
      }

      // 2. Fallback ke Supabase Auth jika terkonfigurasi
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          message: "Email atau kata sandi salah.",
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        return {
          ok: false,
          message: "Email atau kata sandi salah.",
        };
      }

      const session = await fetchUserProfile(data.user.id, data.user.email ?? "");
      if (!session) {
        await supabase.auth.signOut();
        return {
          ok: false,
          message:
            "Akun belum memiliki peran (cashier/owner) di tabel profiles Supabase.",
        };
      }

      setAuth(session);
      return { ok: true, role: session.role };
    },
    [fetchUserProfile]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Abaikan error jaringan
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuth(null);
    setStaffOrders(supabaseConfigured ? [] : FALLBACK_STAFF_ORDERS);
    setIngredients(supabaseConfigured ? [] : FALLBACK_INGREDIENTS);
    setNotifications([]);
    showToast("Berhasil keluar dari akun");
  }, [showToast, supabaseConfigured]);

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
        return {
          ...prev,
          [productId]: currentQty + 1,
        };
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

  const createPosOrderInDb = useCallback(
    async (method: PaymentMethod) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        throw new Error("Supabase belum dikonfigurasi.");
      }

      const itemsSnapshot = posCartItems;
      const rpcItems = itemsSnapshot.map((item) => ({
        product_id: item.id,
        qty: item.quantity,
      }));

      const { data, error } = await supabase.rpc("create_pos_order", {
        p_payment_method: method,
        p_items: rpcItems,
      });

      if (error || !data || !Array.isArray(data) || data.length === 0) {
        throw new Error(error?.message ?? "Gagal mencatat transaksi kasir.");
      }

      const created = data[0] as {
        order_id: string;
        total: number;
        created_at: string;
      };

      return { created, itemsSnapshot };
    },
    [posCartItems]
  );

  const completeCashPosPayment = useCallback(
    async (cashReceived: number): Promise<PosReceipt> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        const itemsSnapshot = posCartItems;
        const total = posCartTotal;
        const orderId = `local-${Date.now()}`;
        const createdAt = new Date().toISOString();
        const newOrder: OrderRecord = {
          id: orderId,
          customer_name: "Pelanggan Toko",
          whatsapp: null,
          receive_method: "pickup",
          address: null,
          landmark: null,
          time_slot: null,
          payment_method: "Tunai",
          payment_status: "paid",
          status: "done",
          total,
          source: "store",
          created_at: createdAt,
          order_items: itemsSnapshot.map((item, idx) => ({
            id: `local-oi-${Date.now()}-${idx}`,
            order_id: orderId,
            product_id: item.id,
            qty: item.quantity,
            price: item.price,
            products: { name: item.name },
          })),
        };
        setStaffOrders((prev) => [newOrder, ...prev]);
        setProducts((prev) =>
          prev.map((p) => {
            const ordered = itemsSnapshot.find((it) => it.id === p.id);
            return ordered
              ? { ...p, stock_left: Math.max(0, p.stock_left - ordered.quantity) }
              : p;
          })
        );
        setPosCart({});
        return {
          orderId,
          receiptCode: orderId.slice(-6).toUpperCase(),
          timestamp: new Date(createdAt).toLocaleString("id-ID"),
          items: itemsSnapshot,
          total,
          method: "Tunai",
          cashReceived,
          changeAmount: Math.max(0, cashReceived - total),
        };
      }

      const { created, itemsSnapshot } = await createPosOrderInDb("Tunai");

      setPosCart({});
      void refreshProducts();
      void refreshStaffOrders();

      return {
        orderId: created.order_id,
        receiptCode: created.order_id.slice(0, 8).toUpperCase(),
        timestamp: new Date(created.created_at).toLocaleString("id-ID"),
        items: itemsSnapshot,
        total: created.total,
        method: "Tunai",
        cashReceived,
        changeAmount: Math.max(0, cashReceived - created.total),
      };
    },
    [createPosOrderInDb, posCartItems, posCartTotal, refreshProducts, refreshStaffOrders]
  );

  const createDigitalPosPayment = useCallback(
    async (method: "QRIS" | "E-wallet"): Promise<PendingPosDigitalOrder> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        const itemsSnapshot = posCartItems;
        const total = posCartTotal;
        const orderId = `local-${Date.now()}`;
        const createdAt = new Date().toISOString();
        const newOrder: OrderRecord = {
          id: orderId,
          customer_name: "Pelanggan Toko",
          whatsapp: null,
          receive_method: "pickup",
          address: null,
          landmark: null,
          time_slot: null,
          payment_method: method,
          payment_status: "unpaid",
          status: "preparing",
          total,
          source: "store",
          created_at: createdAt,
          order_items: itemsSnapshot.map((item, idx) => ({
            id: `local-oi-${Date.now()}-${idx}`,
            order_id: orderId,
            product_id: item.id,
            qty: item.quantity,
            price: item.price,
            products: { name: item.name },
          })),
        };
        setStaffOrders((prev) => [newOrder, ...prev]);
        setProducts((prev) =>
          prev.map((p) => {
            const ordered = itemsSnapshot.find((it) => it.id === p.id);
            return ordered
              ? { ...p, stock_left: Math.max(0, p.stock_left - ordered.quantity) }
              : p;
          })
        );
        setPosCart({});
        return {
          receipt: {
            orderId,
            receiptCode: orderId.slice(-6).toUpperCase(),
            timestamp: new Date(createdAt).toLocaleString("id-ID"),
            items: itemsSnapshot,
            total,
            method,
          },
          midtrans: {
            mode: "qris",
            midtransOrderId: orderId,
          },
        };
      }

      const { created, itemsSnapshot } = await createPosOrderInDb(method);

      const channel = method === "QRIS" ? "qris" : "ewallet";
      const midtrans = await requestMidtransTransaction(created.order_id, channel);

      setPosCart({});
      void refreshProducts();
      void refreshStaffOrders();

      return {
        receipt: {
          orderId: created.order_id,
          receiptCode: created.order_id.slice(0, 8).toUpperCase(),
          timestamp: new Date(created.created_at).toLocaleString("id-ID"),
          items: itemsSnapshot,
          total: created.total,
          method,
        },
        midtrans,
      };
    },
    [createPosOrderInDb, posCartItems, posCartTotal, refreshProducts, refreshStaffOrders]
  );

  const confirmLocalDigitalPayment = useCallback(
    (orderId: string) => {
      setStaffOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, payment_status: "paid", status: "done" } : o
        )
      );
      showToast("Pembayaran diterima (Lunas)");
    },
    [showToast]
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

  const addOnlineStarterItem = useCallback((productId: string) => {
    setOnlineDraft((prev) => ({
      ...prev,
      step: 1,
      quantities: {
        ...prev.quantities,
        [productId]: (prev.quantities[productId] ?? 0) + 1,
      },
    }));
  }, []);

  const updateOnlineDraft = useCallback((patch: Partial<OnlineOrderDraft>) => {
    setOnlineDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const submitOnlineOrder = useCallback(async (): Promise<OrderRecord | null> => {
    const selectedProducts = products.filter(
      (p) => (onlineDraft.quantities[p.id] ?? 0) > 0
    );
    const selectedItems = selectedProducts.map((p) => ({
      product_id: p.id,
      qty: onlineDraft.quantities[p.id],
    }));

    if (selectedItems.length === 0) {
      showToast("Pilih minimal satu produk");
      return null;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const orderId = `local-${Date.now()}`;
      const total = selectedProducts.reduce(
        (sum, p) => sum + p.price * (onlineDraft.quantities[p.id] ?? 0),
        0
      );
      const summary = selectedProducts
        .map((p) => `${onlineDraft.quantities[p.id]} x ${p.name}`)
        .join(", ");
      const localOrder: OrderRecord = {
        id: orderId,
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
        payment_status: "unpaid",
        status: "received",
        total,
        source: "online",
        created_at: new Date().toISOString(),
        items_summary: summary,
        order_items: selectedProducts.map((p, idx) => ({
          id: `local-oi-${Date.now()}-${idx}`,
          order_id: orderId,
          product_id: p.id,
          qty: onlineDraft.quantities[p.id],
          price: p.price,
          products: { name: p.name },
        })),
      };
      setMyOrders((prev) => [localOrder, ...prev]);
      setStaffOrders((prev) => [localOrder, ...prev]);
      setLastCreatedOrder(localOrder);
      setOnlineDraft((prev) => ({ ...prev, step: 3 }));
      return localOrder;
    }

    setSubmittingOrder(true);
    setLastMidtransPayment(null);
    setLastMidtransError(null);

    try {
      const { data: orderId, error } = await supabase.rpc("create_online_order", {
        p_customer_name: onlineDraft.name.trim(),
        p_whatsapp: onlineDraft.whatsapp.trim(),
        p_receive_method: onlineDraft.receiveMethod,
        p_address:
          onlineDraft.receiveMethod === "delivery"
            ? onlineDraft.address.trim()
            : null,
        p_landmark:
          onlineDraft.receiveMethod === "delivery"
            ? onlineDraft.landmark.trim()
            : null,
        p_time_slot: onlineDraft.timeSlot,
        p_payment_method: onlineDraft.paymentMethod,
        p_items: selectedItems,
      });

      if (error || !orderId) {
        showToast(error?.message ?? "Gagal mengirim pesanan.");
        return null;
      }

      const orderIdStr = String(orderId);
      const ids = saveMyOrderId(orderIdStr);

      if (onlineDraft.receiveMethod === "delivery") {
        try {
          await fetch("/api/notifications/whatsapp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: orderIdStr }),
          });
        } catch {
          // Kegagalan pengiriman WhatsApp tidak membatalkan pesanan yang sudah tersimpan
        }
      }

      if (
        onlineDraft.paymentMethod === "QRIS" ||
        onlineDraft.paymentMethod === "E-wallet"
      ) {
        try {
          const midtrans = await requestMidtransTransaction(
            orderIdStr,
            onlineDraft.paymentMethod === "QRIS" ? "qris" : "ewallet"
          );
          setLastMidtransPayment(midtrans);
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : "Gagal membuat kode pembayaran Midtrans.";
          setLastMidtransError(msg);
          showToast(msg);
        }
      }

      const { data: fetchedOrders } = await supabase.rpc("get_my_orders", {
        p_order_ids: ids,
      });

      let createdRecord: OrderRecord | null = null;
      if (Array.isArray(fetchedOrders)) {
        const list = fetchedOrders as OrderRecord[];
        setMyOrders(list);
        createdRecord = list.find((o) => o.id === orderIdStr) ?? null;
      }

      setLastCreatedOrder(createdRecord);
      setOnlineDraft((prev) => ({ ...prev, step: 3 }));
      void refreshProducts();
      return createdRecord;
    } finally {
      setSubmittingOrder(false);
    }
  }, [onlineDraft, products, refreshProducts, showToast]);

  const resetOnlineFlow = useCallback(() => {
    setOnlineDraft((prev) => ({
      ...prev,
      step: 1,
      quantities: {},
    }));
    setLastMidtransPayment(null);
    setLastMidtransError(null);
  }, []);

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setStaffOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                ...o,
                status,
                ...(status === "done" ? { payment_status: "paid" as const } : {}),
              }
              : o
          )
        );
        setMyOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                ...o,
                status,
                ...(status === "done" ? { payment_status: "paid" as const } : {}),
              }
              : o
          )
        );
        showToast(
          status === "done"
            ? "Pesanan ditandai selesai"
            : "Status pesanan diperbarui ke Disiapkan"
        );
        return;
      }

      const patch: { status: OrderStatus; payment_status?: "paid" } = { status };
      if (status === "done") {
        patch.payment_status = "paid";
      }

      const { error } = await supabase
        .from("orders")
        .update(patch)
        .eq("id", orderId);

      if (error) {
        showToast(`Gagal mengubah status: ${error.message}`);
        return;
      }

      showToast(
        status === "done"
          ? "Pesanan ditandai selesai"
          : "Status pesanan diperbarui ke Disiapkan"
      );
      void refreshStaffOrders();
    },
    [refreshStaffOrders, showToast]
  );

  const toggleProductPublished = useCallback(
    async (productId: string, currentlyPublished: boolean) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === productId ? { ...p, is_published: !currentlyPublished } : p
          )
        );
        showToast(
          !currentlyPublished
            ? "Produk ditampilkan di katalog online"
            : "Produk disembunyikan dari katalog online"
        );
        return;
      }

      const { error } = await supabase
        .from("products")
        .update({ is_published: !currentlyPublished })
        .eq("id", productId);

      if (error) {
        showToast(`Gagal memperbarui katalog: ${error.message}`);
        return;
      }

      showToast(
        !currentlyPublished
          ? "Produk ditampilkan di katalog online"
          : "Produk disembunyikan dari katalog online"
      );
      void refreshProducts();
    },
    [refreshProducts, showToast]
  );

  const value: BakeryContextValue = {
    supabaseConfigured,
    auth,
    authReady,
    login,
    logout,
    products,
    productsLoading,
    refreshProducts,
    ingredients,
    ingredientsLoading,
    refreshIngredients,
    myOrders,
    myOrdersLoading,
    refreshMyOrders,
    staffOrders,
    staffOrdersLoading,
    refreshStaffOrders,
    notifications,
    refreshNotifications,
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
    confirmLocalDigitalPayment,
    onlineDraft,
    lastCreatedOrder,
    lastMidtransPayment,
    lastMidtransError,
    submittingOrder,
    setOnlineQty,
    addOnlineStarterItem,
    updateOnlineDraft,
    submitOnlineOrder,
    resetOnlineFlow,
    updateOrderStatus,
    toggleProductPublished,
    toastMessage,
    showToast,
  };

  return <BakeryContext.Provider value={value}>{children}</BakeryContext.Provider>;
}

export function useBakery() {
  const ctx = useContext(BakeryContext);
  if (!ctx) {
    throw new Error("useBakery harus dipakai di dalam BakeryProvider");
  }
  return ctx;
}
