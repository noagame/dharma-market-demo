import { create } from "zustand";
import {
  persist,
  createJSONStorage
} from "zustand/middleware";

import type {
  CartItem,
  Customer,
  Order,
  AnalyticsEvent,
  UserPreferences,
  Coupon,
  RecommendationWeights
} from "../tipos";

import type { AdaptadorAlmacenamiento } from "../almacenamiento/AdaptadorAlmacenamiento";

import { products } from "../datos/productos";
import { coupons } from "../datos/cupones";

export type DharmaState = {
  cart: CartItem[];
  user: Customer | null;
  orders: Order[];
  preferences: UserPreferences;

  events: AnalyticsEvent[];

  inventory: Record<string, number>;
  customCoupons: Coupon[];

  recommendationWeights: RecommendationWeights;

  cookieConsent: "pending" | "accepted" | "rejected";

  addToCart: (item: CartItem) => boolean;
  removeFromCart: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;

  setUser: (user: Customer | null) => void;
  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: Order["status"]) => void;

  updatePreferences: (preferences: Partial<UserPreferences>) => void;

  addEvent: (event: AnalyticsEvent) => void;

  updateInventory: (variantId: string, stock: number) => void;

  saveCoupon: (coupon: Coupon) => void;

  setRecommendationWeights: (weights: RecommendationWeights) => void;

  setCookieConsent: (
    consent: "accepted" | "rejected"
  ) => void;

  resetDemo: () => void;
};

const initialInventory = Object.fromEntries(
  products.flatMap((product) =>
    product.variants.map((variant) => [
      variant.id,
      variant.stock
    ])
  )
);

const initialPreferences: UserPreferences = {
  activities: [],
  favoriteTypes: [],
  minPrice: 0,
  maxPrice: 150000,
  onboardingCompleted: false
};

const initialWeights: RecommendationWeights = {
  content: 0.5,
  collaborative: 0.3,
  popularity: 0.2
};

export function createDharmaStore(storage: AdaptadorAlmacenamiento) {
  return create<DharmaState>()(
    persist(
      (set, get) => ({
        cart: [],
        user: null,
        orders: [],
        preferences: initialPreferences,

        events: [],

        inventory: initialInventory,
        customCoupons: coupons,

        recommendationWeights: initialWeights,

        cookieConsent: "pending",

        addToCart: (item) => {
          const product = products.find(
            (entry) => entry.id === item.productId
          );

          const variant = product?.variants.find(
            (entry) => entry.id === item.variantId
          );

          if (!product || !variant || item.quantity < 1) {
            return false;
          }

          const currentStock =
            get().inventory[item.variantId] ?? variant.stock;

          const existing = get().cart.find(
            (entry) => entry.variantId === item.variantId
          );

          const currentQuantity = existing?.quantity ?? 0;

          if (currentQuantity + item.quantity > currentStock) {
            return false;
          }

          set((state) => ({
            cart: existing
              ? state.cart.map((entry) =>
                  entry.variantId === item.variantId
                    ? {
                        ...entry,
                        quantity: entry.quantity + item.quantity
                      }
                    : entry
                )
              : [...state.cart, item]
          }));

          return true;
        },

        removeFromCart: (variantId) => {
          set((state) => ({
            cart: state.cart.filter(
              (item) => item.variantId !== variantId
            )
          }));
        },

        updateQuantity: (variantId, quantity) => {
          if (quantity <= 0) {
            get().removeFromCart(variantId);
            return;
          }

          const item = get().cart.find(
            (entry) => entry.variantId === variantId
          );

          if (!item) return;

          const stock = get().inventory[variantId] ?? 0;

          if (quantity > stock) return;

          set((state) => ({
            cart: state.cart.map((entry) =>
              entry.variantId === variantId
                ? { ...entry, quantity }
                : entry
            )
          }));
        },

        clearCart: () => set({ cart: [] }),

        setUser: (user) => set({ user }),

        addOrder: (order) => {
          set((state) => ({
            orders: [order, ...state.orders]
          }));
        },

        updateOrderStatus: (orderId, status) => {
          set((state) => ({
            orders: state.orders.map((order) =>
              order.id === orderId
                ? { ...order, status }
                : order
            )
          }));
        },

        updatePreferences: (preferences) => {
          set((state) => ({
            preferences: {
              ...state.preferences,
              ...preferences
            }
          }));
        },

        addEvent: (event) => {
          set((state) => ({
            events: [...state.events, event].slice(-5000)
          }));
        },

        updateInventory: (variantId, stock) => {
          if (!Number.isInteger(stock) || stock < 0) return;

          set((state) => ({
            inventory: {
              ...state.inventory,
              [variantId]: stock
            },

            cart: state.cart.filter((item) =>
              item.variantId === variantId
                ? item.quantity <= stock
                : true
            )
          }));
        },

        saveCoupon: (coupon) => {
          set((state) => ({
            customCoupons: [
              ...state.customCoupons.filter(
                (entry) => entry.code !== coupon.code
              ),
              coupon
            ]
          }));
        },

        setRecommendationWeights: (weights) => {
          const valid =
            [weights.content, weights.collaborative, weights.popularity]
              .every((weight) => Number.isFinite(weight) && weight >= 0);

          if (!valid) return;

          const total =
            weights.content +
            weights.collaborative +
            weights.popularity;

          if (total === 0) return;

          set({
            recommendationWeights: {
              content: weights.content / total,
              collaborative: weights.collaborative / total,
              popularity: weights.popularity / total
            }
          });
        },

        setCookieConsent: (cookieConsent) => {
          set({ cookieConsent });
        },

        resetDemo: () => {
          set({
            cart: [],
            user: null,
            orders: [],
            preferences: initialPreferences,
            events: [],
            inventory: initialInventory,
            customCoupons: coupons,
            recommendationWeights: initialWeights,
            cookieConsent: "pending"
          });
        }
      }),
      {
        name: "dharma:v1:store",
        version: 1,
        storage: createJSONStorage(() => storage)
      }
    )
  );
}
