import { describe, expect, it } from "vitest";
import { createDemoHistory } from "../datos/historial";
import { products } from "../datos/productos";
import type { AnalyticsEvent, Order } from "../tipos";
import {
  getConversionRate,
  getInventoryValue,
  getLowStockProducts,
  getSalesByDay,
  getSalesKpis,
  getTopProducts
} from "./kpis";

const first = products[0]!;
const variant = first.variants[0]!;
const base = createDemoHistory().orders[0]!;

function order(id: string, total: number, status: Order["status"], date: string, productId = first.id): Order {
  return {
    ...base,
    id,
    items: [{ productId, variantId: variant.id, quantity: 2 }],
    total,
    status,
    createdAt: date
  };
}

const orders = [
  order("a", 1000, "entregado", "2026-11-24T03:30:00Z"),
  order("b", 2000, "pendiente", "2026-11-23T21:00:00-03:00"),
  order("c", 6000, "despachado", "2026-11-25T18:30:00Z", "DH002"),
  order("d", 7000, "cancelado", "2026-11-25T09:30:00Z", "DH002"),
  order("e", 8000, "devuelto", "2026-11-25T08:30:00Z")
];

describe("KPIs", () => {
  it("calcula ventas, pedidos, unidades y ticket promedio", () => {
    expect(getSalesKpis(orders)).toEqual({ totalSales: 9000, orderCount: 3, averageTicket: 3000, unitsSold: 6 });
    expect(getSalesKpis([])).toEqual({ totalSales: 0, orderCount: 0, averageTicket: 0, unitsSold: 0 });
  });

  it("ordena los más vendidos y agrupa ventas por día UTC", () => {
    expect(getTopProducts(orders, 2)).toEqual([
      { productId: "DH001", unitsSold: 4 }, { productId: "DH002", unitsSold: 2 }
    ]);
    expect(getTopProducts(orders, 1)).toHaveLength(1);
    expect(getSalesByDay([...orders].reverse())).toEqual([
      { date: "2026-11-24", totalSales: 3000, orderCount: 2 },
      { date: "2026-11-25", totalSales: 6000, orderCount: 1 }
    ]);
  });

  it("detecta las variantes con stock bajo y valora las existencias", () => {
    const lowVariant = { ...variant, stock: 2 };
    const active = { ...first, price: 1000, variants: [lowVariant] };
    const archived = { ...active, id: "otro", active: false };
    expect(getLowStockProducts([active, archived])).toEqual([{ product: active, variants: [lowVariant] }]);
    expect(getLowStockProducts([active], 1)).toEqual([]);
    expect(getInventoryValue([active, archived])).toBe(4000);
  });

  it("estima la conversión y mantiene el porcentaje entre 0 y 100", () => {
    function event(type: AnalyticsEvent["type"]): AnalyticsEvent {
      return { id: type, type, timestamp: base.createdAt, source: "organic" };
    }
    expect(getConversionRate([event("view"), event("view"), event("cart"), event("purchase")])).toBe(50);
    expect(getConversionRate([event("purchase")])).toBe(0);
    expect(getConversionRate([event("view"), event("purchase"), event("purchase")])).toBe(100);
  });
});
