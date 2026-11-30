import { shippingRates } from "../datos/tarifas-despacho";
import { freeShippingThreshold } from "../datos/tarifas-despacho";

export type ShippingOption = {
  courier: string;
  price: number;
  estimatedDays: string;
  free: boolean;
};

export function calculateShipping(
  regionId: string,
  subtotal: number
): ShippingOption[] {
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new Error("Subtotal inválido");
  }

  if (subtotal >= freeShippingThreshold) {
    return [
      {
        courier: "Dharma — Despacho gratuito",
        price: 0,
        estimatedDays: "3 a 7 días hábiles",
        free: true
      }
    ];
  }

  const rates = shippingRates.filter(
    (rate) => rate.regionId === regionId
  );

  if (rates.length === 0) {
    return [
      {
        courier: "Courier simulado",
        price: 5990,
        estimatedDays: "5 a 10 días hábiles",
        free: false
      }
    ];
  }

  return rates.map((rate) => ({
    courier: rate.courier,
    price: rate.price,
    estimatedDays: rate.estimatedDays,
    free: false
  }));
}
