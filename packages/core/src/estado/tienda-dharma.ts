import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { AdaptadorAlmacenamiento } from "../almacenamiento/AdaptadorAlmacenamiento";
import { coupons } from "../datos/cupones";
import { createDemoHistory } from "../datos/historial";
import { products as seedProducts } from "../datos/productos";
import type {
  AnalyticsEvent,
  CartItem,
  Coupon,
  Customer,
  Order,
  OrderStatus,
  Product,
  Purchase,
  RecommendationWeights,
  UserPreferences
} from "../tipos";
import {
  catalogState,
  isNonnegativeInteger,
  migrateLegacyCatalog,
  normalizeProduct,
  updateStocks
} from "./catalogo-tienda";
import type { ProductInput, ProductPatch } from "./catalogo-tienda";

export type { ProductInput, ProductPatch } from "./catalogo-tienda";

export type RestockDetails = {
  unitCost?: number;
  supplier?: string;
  note?: string;
};

export type CheckoutOptions = {
  customerId?: string;
  discount?: number;
  shipping?: number;
  paymentMethod?: string;
  courier?: string;
  shippingRegionId?: string;
  source?: AnalyticsEvent["source"];
};

type DharmaData = {
  products: Product[];
  cart: CartItem[];
  user: Customer | null;
  orders: Order[];
  purchases: Purchase[];
  preferences: UserPreferences;
  events: AnalyticsEvent[];
  inventory: Record<string, number>;
  customCoupons: Coupon[];
  recommendationWeights: RecommendationWeights;
  cookieConsent: "pending" | "accepted" | "rejected";
};

export type DharmaState = DharmaData & {
  createProduct: (input: ProductInput) => Product | null;
  updateProduct: (id: string, patch: ProductPatch) => boolean;
  deleteProduct: (id: string) => boolean;
  setProductActive: (id: string, active: boolean) => boolean;
  setVariantStock: (variantId: string, stock: number) => boolean;
  addStock: (variantId: string, quantity: number, details?: string | RestockDetails) => Purchase | null;
  updatePrice: (id: string, price: number, previousPrice?: number) => boolean;

  addToCart: (item: CartItem) => boolean;
  removeFromCart: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;

  setUser: (user: Customer | null) => void;
  checkout: (options?: CheckoutOptions) => Order | null;
  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: Order["status"]) => boolean;

  updatePreferences: (preferences: Partial<UserPreferences>) => void;
  addEvent: (event: AnalyticsEvent) => void;

  updateInventory: (variantId: string, stock: number) => void;
  saveCoupon: (coupon: Coupon) => void;
  setRecommendationWeights: (weights: RecommendationWeights) => void;
  setCookieConsent: (consent: "accepted" | "rejected") => void;

  resetDemo: () => void;
};

const storageVersion = 2;

const allowedOrderTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  pendiente: ["preparando", "despachado", "entregado", "cancelado"],
  preparando: ["despachado", "entregado", "cancelado"],
  despachado: ["entregado", "devuelto"],
  entregado: ["devuelto"],
  cancelado: [],
  devuelto: []
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return allowedOrderTransitions[from].includes(to);
}

function createInitialData(): DharmaData {
  return {
    ...catalogState(seedProducts, []),
    ...createDemoHistory(),
    user: null,
    preferences: {
      activities: [],
      favoriteTypes: [],
      minPrice: 0,
      maxPrice: 150000,
      onboardingCompleted: false
    },
    customCoupons: coupons,
    recommendationWeights: { content: 0.5, collaborative: 0.3, popularity: 0.2 },
    cookieConsent: "pending"
  };
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function migrate(persistedState: unknown, version: number): Partial<DharmaData> {
  if (version > storageVersion) throw new Error("Versión de almacenamiento de Dharma no compatible.");

  const previous = (persistedState ?? {}) as Partial<DharmaData>;
  const history = createDemoHistory();
  const catalog = migrateLegacyCatalog(previous.inventory ?? {}, previous.cart ?? [], previous.orders ?? []);
  return {
    ...previous,
    ...catalog,
    orders: [...catalog.orders, ...history.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    purchases: history.purchases,
    events: [...(previous.events ?? []), ...history.events]
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp)).slice(-5000)
  };
}

export function createDharmaStore(storage: AdaptadorAlmacenamiento) {
  return create<DharmaState>()(
    persist<DharmaState, [], [], Partial<DharmaData>>(
      (set, get) => ({
        ...createInitialData(),

        createProduct: (input) => {
          const state = get();
          const product = normalizeProduct({
            ...input,
            id: input.id ?? newId(),
            active: input.active ?? true,
            createdAt: input.createdAt ?? new Date().toISOString()
          });
          if (!product || state.products.some((entry) => entry.id === product.id || entry.slug === product.slug)) {
            return null;
          }
          set(catalogState([...state.products, product], state.cart));
          return product;
        },

        updateProduct: (id, patch) => {
          const state = get();
          const current = state.products.find((product) => product.id === id);
          if (!current) return false;
          const product = normalizeProduct({ ...current, ...patch, id });
          if (!product || state.products.some((entry) => entry.id !== id && entry.slug === product.slug)) {
            return false;
          }
          set(catalogState(state.products.map((entry) => entry.id === id ? product : entry), state.cart));
          return true;
        },

        deleteProduct: (id) => get().setProductActive(id, false),
        setProductActive: (id, active) => get().updateProduct(id, { active }),
        updatePrice: (id, price, previousPrice) => get().updateProduct(id, { price, previousPrice }),

        setVariantStock: (variantId, stock) => {
          const state = get();
          if (!isNonnegativeInteger(stock) || !Object.hasOwn(state.inventory, variantId)) return false;
          const products = updateStocks(state.products, new Map([[variantId, stock]]));
          set(catalogState(products, state.cart));
          return true;
        },

        addStock: (variantId, quantity, details) => {
          const state = get();
          const product = state.products.find((entry) => entry.variants.some((variant) => variant.id === variantId));
          if (!product || !isNonnegativeInteger(quantity) || quantity === 0) return null;

          const { note, unitCost, supplier } = typeof details === "string" ? { note: details } : details ?? {};
          const stock = (state.inventory[variantId] ?? 0) + quantity;
          if (!isNonnegativeInteger(stock) || (unitCost !== undefined && !isNonnegativeInteger(unitCost))) {
            return null;
          }

          const purchase: Purchase = {
            id: newId(),
            productId: product.id,
            variantId,
            quantity,
            unitCost: unitCost ?? null,
            supplier: supplier?.trim() || null,
            createdAt: new Date().toISOString(),
            ...(note ? { note } : {})
          };
          const products = updateStocks(state.products, new Map([[variantId, stock]]));
          set({ ...catalogState(products, state.cart), purchases: [purchase, ...state.purchases] });
          return purchase;
        },

        addToCart: (item) => {
          const { products, cart } = get();
          const product = products.find((entry) => entry.id === item.productId);
          const variant = product?.variants.find((entry) => entry.id === item.variantId);
          if (!product?.active || !variant || !isNonnegativeInteger(item.quantity) || item.quantity === 0) {
            return false;
          }

          const existing = cart.find((entry) => entry.variantId === item.variantId);
          const quantity = (existing?.quantity ?? 0) + item.quantity;
          if (quantity > variant.stock) return false;

          set({
            cart: existing
              ? cart.map((entry) => entry.variantId === item.variantId ? { ...entry, quantity } : entry)
              : [...cart, { ...item }]
          });
          return true;
        },

        removeFromCart: (variantId) => {
          set((state) => ({ cart: state.cart.filter((item) => item.variantId !== variantId) }));
        },

        updateQuantity: (variantId, quantity) => {
          if (!Number.isSafeInteger(quantity)) return;
          if (quantity <= 0) {
            get().removeFromCart(variantId);
            return;
          }

          const { cart, inventory } = get();
          if (quantity > (inventory[variantId] ?? 0)) return;
          set({ cart: cart.map((item) => item.variantId === variantId ? { ...item, quantity } : item) });
        },

        clearCart: () => set({ cart: [] }),
        setUser: (user) => set({ user }),

        checkout: (options = {}) => {
          const state = get();
          const { discount = 0, shipping = 0 } = options;
          if (!state.cart.length || !isNonnegativeInteger(discount) || !isNonnegativeInteger(shipping)) {
            return null;
          }

          const stocks = new Map<string, number>();
          let subtotal = 0;
          for (const { productId, variantId, quantity } of state.cart) {
            const product = state.products.find((entry) => entry.id === productId);
            const variant = product?.variants.find((entry) => entry.id === variantId);
            if (!product?.active || !variant || !isNonnegativeInteger(quantity) || quantity === 0) return null;
            const stock = stocks.get(variantId) ?? variant.stock;
            if (quantity > stock) return null;
            stocks.set(variantId, stock - quantity);
            subtotal += product.price * quantity;
          }
          const total = subtotal - discount + shipping;
          if (!isNonnegativeInteger(subtotal) || !isNonnegativeInteger(total) || discount > subtotal) return null;

          const customerId = options.customerId ?? state.user?.id;
          const order: Order = {
            id: newId(),
            number: `DH-${String(state.orders.length + 1).padStart(4, "0")}`,
            customerId: customerId ?? "guest",
            items: state.cart.map((item) => ({ ...item })),
            subtotal,
            discount,
            shipping,
            total,
            status: "pendiente",
            paymentMethod: options.paymentMethod ?? "Simulado",
            courier: options.courier ?? "",
            ...(options.shippingRegionId ? { shippingRegionId: options.shippingRegionId } : {}),
            trackingCode: "",
            createdAt: new Date().toISOString()
          };
          const productId = order.items[0]?.productId;
          const event: AnalyticsEvent = {
            id: newId(),
            type: "purchase",
            timestamp: order.createdAt,
            source: options.source ?? "organic",
            metadata: { orderId: order.id, total },
            ...(customerId ? { userId: customerId } : {}),
            ...(productId && order.items.every((item) => item.productId === productId) ? { productId } : {})
          };
          set({
            ...catalogState(updateStocks(state.products, stocks), []),
            orders: [order, ...state.orders],
            events: [...state.events, event].slice(-5000)
          });
          return order;
        },

        addOrder: (order) => {
          set((state) => ({ orders: [order, ...state.orders] }));
        },

        updateOrderStatus: (orderId, status) => {
          const state = get();
          const current = state.orders.find((order) => order.id === orderId);
          if (!current || !canTransitionOrderStatus(current.status, status)) return false;

          const orders = state.orders.map((order) =>
            order.id === orderId ? { ...order, status } : order
          );

          // Solo cancelado y devuelto reponen stock; los estados terminales impiden doble reposición.
          if (status === "cancelado" || status === "devuelto") {
            const stocks = new Map<string, number>();
            for (const item of current.items) {
              if (!Object.hasOwn(state.inventory, item.variantId)) continue;
              if (!isNonnegativeInteger(item.quantity) || item.quantity === 0) continue;
              const baseStock = stocks.get(item.variantId) ?? (state.inventory[item.variantId] ?? 0);
              const restored = baseStock + item.quantity;
              if (isNonnegativeInteger(restored)) stocks.set(item.variantId, restored);
            }
            const products = updateStocks(state.products, stocks);
            set({ ...catalogState(products, state.cart), orders });
            return true;
          }

          set({ orders });
          return true;
        },

        updatePreferences: (preferences) => {
          set((state) => ({ preferences: { ...state.preferences, ...preferences } }));
        },

        addEvent: (event) => {
          set((state) => ({ events: [...state.events, event].slice(-5000) }));
        },

        updateInventory: (variantId, stock) => {
          get().setVariantStock(variantId, stock);
        },

        saveCoupon: (coupon) => {
          set((state) => ({
            customCoupons: [...state.customCoupons.filter((entry) => entry.code !== coupon.code), coupon]
          }));
        },

        setRecommendationWeights: (weights) => {
          const valid = [weights.content, weights.collaborative, weights.popularity]
            .every((weight) => Number.isFinite(weight) && weight >= 0);
          if (!valid) return;

          const total = weights.content + weights.collaborative + weights.popularity;
          if (total === 0) return;

          set({
            recommendationWeights: {
              content: weights.content / total,
              collaborative: weights.collaborative / total,
              popularity: weights.popularity / total
            }
          });
        },

        setCookieConsent: (cookieConsent) => set({ cookieConsent }),
        resetDemo: () => set(createInitialData())
      }),
      {
        name: "dharma:v1:store",
        version: storageVersion,
        migrate,
        storage: createJSONStorage(() => storage)
      }
    )
  );
}
