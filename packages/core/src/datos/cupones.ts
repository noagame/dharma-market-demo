import type { Coupon } from "../tipos";

export const coupons: Coupon[] = [
  {
    code: "DHARMA10",
    type: "percentage",
    value: 10,
    minimumPurchase: 0,
    active: true,
    description: "10% de descuento en tu compra"
  },
  {
    code: "PRIMERA",
    type: "percentage",
    value: 15,
    minimumPurchase: 20000,
    active: true,
    description: "15% de descuento en tu primera compra"
  },
  {
    code: "ENVIOGRATIS",
    type: "free_shipping",
    value: 0,
    minimumPurchase: 30000,
    active: true,
    description: "Despacho gratis"
  }
];
