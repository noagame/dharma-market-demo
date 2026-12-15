import type { AnalyticsEvent, CartItem, Order, Purchase } from "../tipos";
import { products } from "./productos";
import { seedUsers } from "./usuarios";

export function createDemoHistory(referenceDate = new Date()) {
  const date = new Date(referenceDate);
  date.setUTCHours(16, 0, 0, 0);

  function daysAgo(days: number) {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() - days);
    return result.toISOString();
  }

  const orders: Order[] = [];
  const purchases: Purchase[] = [];
  const events: AnalyticsEvent[] = [];

  for (let index = 0; index < 30; index++) {
    const product = products[index % products.length]!;
    const variant = product.variants[index % product.variants.length]!;
    const items: CartItem[] = [{
      productId: product.id,
      variantId: variant.id,
      quantity: 1 + index % 3
    }];
    const subtotal = product.price * items[0]!.quantity;
    const discount = index % 6 === 0 ? Math.round(subtotal * 0.1) : 0;
    const shipping = subtotal >= 50000 ? 0 : 3990;
    const order: Order = {
      id: `seed-order-${index + 1}`,
      number: `DEMO-${String(index + 1).padStart(4, "0")}`,
      customerId: seedUsers[index]!.id,
      items,
      subtotal,
      discount,
      shipping,
      total: subtotal - discount + shipping,
      status: index < 3 ? "despachado" : "entregado",
      paymentMethod: "Simulado",
      courier: "Dharma",
      trackingCode: `DEMO-${index + 1}`,
      createdAt: daysAgo(index * 2 + 1)
    };

    orders.push(order);
    for (let view = 0; view < 2 + index % 4; view++) {
      events.push({
        id: `seed-view-${index}-${view}`,
        type: "view",
        productId: product.id,
        userId: view === 0 ? order.customerId : seedUsers[(index + view) % seedUsers.length]!.id,
        timestamp: daysAgo(index * 2 + 2),
        source: "organic"
      });
    }
    events.push({
      id: `seed-purchase-event-${index}`,
      type: "purchase",
      productId: product.id,
      userId: order.customerId,
      timestamp: order.createdAt,
      source: "organic",
      metadata: { orderId: order.id, total: order.total }
    });
  }

  for (let index = 0; index < 10; index++) {
    const product = products[index * 2]!;
    const variant = product.variants[index % product.variants.length]!;
    purchases.push({
      id: `seed-purchase-${index + 1}`,
      productId: product.id,
      variantId: variant.id,
      quantity: 8 + (index % 4) * 4,
      unitCost: Math.round(product.price * 0.45),
      supplier: ["Textiles Andinos", "Confecciones Sur", "Dharma Outdoor"][index % 3]!,
      createdAt: daysAgo(index * 6 + 3)
    });
  }

  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return { orders, purchases, events };
}
