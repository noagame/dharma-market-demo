import type { Coupon } from "../tipos";
import { coupons } from "../datos/cupones";

export type CouponResult = {
  valid: boolean;
  code: string;
  discount: number;
  freeShipping: boolean;
  message: string;
};

export function validateCoupon(
  code: string,
  subtotal: number,
  customCoupons: Coupon[] = coupons
): CouponResult {
  const normalized = code.trim().toUpperCase();

  const coupon = customCoupons.find(
    (entry) => entry.code.toUpperCase() === normalized
  );

  if (!coupon) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      freeShipping: false,
      message: "El cupón ingresado no existe."
    };
  }

  if (!coupon.active) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      freeShipping: false,
      message: "Este cupón ya no está disponible."
    };
  }

  if (subtotal < coupon.minimumPurchase) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      freeShipping: false,
      message: `Tu compra debe ser de al menos $${coupon.minimumPurchase.toLocaleString("es-CL")}.`
    };
  }

  let discount = 0;
  let freeShipping = false;

  switch (coupon.type) {
    case "percentage":
      discount = Math.round(
        subtotal * (coupon.value / 100)
      );
      break;

    case "fixed":
      discount = Math.min(coupon.value, subtotal);
      break;

    case "free_shipping":
      freeShipping = true;
      break;
  }

  return {
    valid: true,
    code: normalized,
    discount,
    freeShipping,
    message: coupon.description
  };
}
