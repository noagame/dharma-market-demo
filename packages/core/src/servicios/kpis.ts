import type { AnalyticsEvent, Order, Product } from "../tipos";

function isSale(order: Order): boolean {
  return order.status !== "cancelado" && order.status !== "devuelto";
}

export function getSalesKpis(orders: readonly Order[]) {
  let totalSales = 0;
  let orderCount = 0;
  let unitsSold = 0;
  for (const order of orders) {
    if (!isSale(order)) continue;
    totalSales += order.total;
    orderCount++;
    unitsSold += order.items.reduce((sum, item) => sum + item.quantity, 0);
  }
  return {
    totalSales,
    orderCount,
    averageTicket: orderCount ? totalSales / orderCount : 0,
    unitsSold
  };
}

export function getTopProducts(orders: readonly Order[], limit = 5) {
  const unitsByProduct = new Map<string, number>();
  for (const order of orders) {
    if (!isSale(order)) continue;
    for (const { productId, quantity } of order.items) {
      unitsByProduct.set(productId, (unitsByProduct.get(productId) ?? 0) + quantity);
    }
  }
  return Array.from(unitsByProduct, ([productId, unitsSold]) => ({ productId, unitsSold }))
    .sort((a, b) => b.unitsSold - a.unitsSold || a.productId.localeCompare(b.productId))
    .slice(0, Math.max(0, limit));
}

export function getSalesByDay(orders: readonly Order[]) {
  const sales = new Map<string, { date: string; totalSales: number; orderCount: number }>();
  for (const order of orders) {
    if (!isSale(order)) continue;
    const timestamp = Date.parse(order.createdAt);
    if (Number.isNaN(timestamp)) continue;
    const date = new Date(timestamp).toISOString().slice(0, 10);
    const day = sales.get(date) ?? { date, totalSales: 0, orderCount: 0 };
    day.totalSales += order.total;
    day.orderCount++;
    sales.set(date, day);
  }
  return [...sales.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function getLowStockProducts(products: readonly Product[], threshold = 3) {
  return products.filter((product) => product.active)
    .map((product) => ({
      product,
      variants: product.variants.filter((variant) => variant.stock <= threshold)
    }))
    .filter(({ variants }) => variants.length > 0);
}

export function getInventoryValue(products: readonly Product[]): number {
  // Incluye productos archivados porque el stock físico sigue inmovilizado hasta liquidarse o darse de baja.
  return products.reduce((value, product) =>
    value + product.price * product.variants.reduce((units, variant) => units + variant.stock, 0),
  0);
}

export function getConversionRate(events: readonly AnalyticsEvent[]): number {
  let views = 0;
  let purchases = 0;
  for (const event of events) {
    if (event.type === "view") views++;
    if (event.type === "purchase") purchases++;
  }
  return views ? Math.min(100, 100 * purchases / views) : 0;
}
