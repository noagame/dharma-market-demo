import { describe, expect, it } from "vitest";
import type { AdaptadorAlmacenamiento } from "../almacenamiento/AdaptadorAlmacenamiento";
import { createDemoHistory } from "../datos/historial";
import { products } from "../datos/productos";
import { getVariantId } from "../servicios/variantes";
import { createDharmaStore } from "./tienda-dharma";

const storageKey = "dharma:v1:store";

function memoryStorage(initial?: unknown): AdaptadorAlmacenamiento {
  let value = initial ? JSON.stringify(initial) : null;
  return {
    async getItem() { return value; },
    async setItem(_key, next) { value = next; },
    async removeItem() { value = null; }
  };
}

async function readyStore(storage = memoryStorage()) {
  const store = createDharmaStore(storage);
  await store.persist.rehydrate();
  return store;
}

const first = products[0]!;
const second = products[1]!;
const firstVariant = first.variants[0]!;
const secondVariant = second.variants[0]!;
const firstItem = { productId: first.id, variantId: firstVariant.id, quantity: 1 };
const secondItem = { productId: second.id, variantId: secondVariant.id, quantity: 1 };

describe("catálogo e inventario persistidos", () => {
  it("identifica por separado variantes de dos productos con el mismo color y talla", async () => {
    const allIds = products.flatMap((product) => product.variants.map((variant) => variant.id));
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(firstVariant).toMatchObject({ colorId: secondVariant.colorId, size: secondVariant.size });
    expect(getVariantId("sku-x", "red", "S")).not.toBe(getVariantId("sku", "x-red", "S"));

    const store = await readyStore();
    expect(store.getState().setVariantStock(firstVariant.id, 1)).toBe(true);
    expect(store.getState().addToCart(firstItem)).toBe(true);
    expect(store.getState().addToCart(firstItem)).toBe(false);
    expect(store.getState().addToCart(secondItem)).toBe(true);
    expect(store.getState().cart).toEqual([firstItem, secondItem]);
    expect(store.getState().inventory[secondVariant.id]).toBe(secondVariant.stock);
  });

  it("migra las referencias del carrito y los pedidos y conserva el stock inequívoco de v1", async () => {
    const legacyFirst = { ...firstItem, variantId: "black-s" };
    const legacySecond = { ...secondItem, variantId: "black-s", quantity: 99 };
    const customOrder = {
      ...createDemoHistory().orders[0]!,
      id: "legacy-order",
      items: [legacyFirst, legacySecond]
    };
    const storage = memoryStorage({
      version: 1,
      state: {
        cart: [legacyFirst, legacySecond],
        inventory: { "black-s": 1, "grey-unica": 4 },
        orders: [customOrder],
        cookieConsent: "accepted"
      }
    });
    const store = await readyStore(storage);
    const state = store.getState();
    expect(state.cart).toEqual([firstItem, { ...secondItem, quantity: secondVariant.stock }]);
    expect(state.inventory[firstVariant.id]).toBe(firstVariant.stock);
    expect(state.inventory[getVariantId("DH021", "grey", "UNICA")]).toBe(4);
    expect(state.orders.find((order) => order.id === customOrder.id)?.items)
      .toEqual([firstItem, { ...secondItem, quantity: 99 }]);
    expect(state.orders).toHaveLength(31);
    expect(state.purchases).toHaveLength(10);
    expect(state.cookieConsent).toBe("accepted");
    expect(JSON.parse((await storage.getItem(storageKey))!).version).toBe(2);
  });

  it("persiste un producto nuevo, sus cambios y su archivo", async () => {
    const storage = memoryStorage();
    const store = await readyStore(storage);
    const product = store.getState().createProduct({
      ...first,
      id: "DH-nuevo",
      slug: "producto-nuevo",
      images: ["data:image/png;base64,AAAA"],
      measurements: [{ size: "S", chest: 90 }]
    })!;
    const variant = product.variants[0]!;
    expect(variant.id).toBe(getVariantId(product.id, variant.colorId, variant.size));
    expect(store.getState().createProduct({ ...product, id: "otro-id" })).toBeNull();
    expect(store.getState().updateProduct(product.id, { name: "Otro nombre" })).toBe(true);
    expect(store.getState().updatePrice(product.id, 19990)).toBe(true);
    expect(store.getState().addToCart({ productId: product.id, variantId: variant.id, quantity: 1 })).toBe(true);
    expect(store.getState().deleteProduct(product.id)).toBe(true);

    const rehydrated = (await readyStore(storage)).getState();
    expect(rehydrated.products.find(({ id }) => id === product.id)).toMatchObject({
      name: "Otro nombre",
      price: 19990,
      images: product.images,
      measurements: product.measurements,
      active: false
    });
    expect(rehydrated.products.find(({ id }) => id === product.id)?.previousPrice).toBeUndefined();
    expect(rehydrated.cart).toEqual([]);
    expect(rehydrated.inventory[variant.id]).toBe(variant.stock);
  });

  it("registra la reposición y completa el checkout solo cuando todos los datos son válidos", async () => {
    const store = await readyStore();
    const purchase = store.getState().addStock(firstVariant.id, 3, {
      supplier: "Textiles",
      unitCost: 1000,
      note: "Reposición"
    });
    expect(purchase).toMatchObject({
      productId: first.id, variantId: firstVariant.id, supplier: "Textiles", unitCost: 1000, quantity: 3
    });
    expect(store.getState().purchases[0]).toEqual(purchase);
    expect(store.getState().products[0]?.variants[0]?.stock).toBe(firstVariant.stock + 3);
    expect(store.getState().addToCart(firstItem)).toBe(true);
    expect(store.getState().addToCart(secondItem)).toBe(true);

    const before = store.getState();
    expect(before.checkout({ discount: Number.MAX_SAFE_INTEGER })).toBeNull();
    expect(store.getState()).toBe(before);

    const subtotal = first.price + second.price;
    const order = before.checkout({ customerId: "customer", discount: 1000, shipping: 2000 });
    const after = store.getState();
    expect(order).toMatchObject({ customerId: "customer", items: [firstItem, secondItem], subtotal, total: subtotal + 1000 });
    expect(after.orders).toHaveLength(before.orders.length + 1);
    expect(after.orders[0]).toEqual(order);
    expect(after.events.at(-1)).toMatchObject({ type: "purchase", metadata: { orderId: order?.id } });
    expect(after.inventory[firstVariant.id]).toBe(firstVariant.stock + 2);
    expect(after.inventory[secondVariant.id]).toBe(secondVariant.stock - 1);
    expect(after.cart).toEqual([]);
    expect(after.checkout()).toBeNull();
  });

  it("conserva la región de despacho del pedido al rehidratar el store", async () => {
    const storage = memoryStorage();
    const store = await readyStore(storage);
    expect(store.getState().addToCart(firstItem)).toBe(true);
    const order = store.getState().checkout({ shippingRegionId: "metropolitana" });
    expect(order?.shippingRegionId).toBe("metropolitana");

    const rehydrated = (await readyStore(storage)).getState();
    expect(rehydrated.orders[0]).toEqual(order);
    expect(rehydrated.orders[1]?.shippingRegionId).toBeUndefined();
  });

  it("genera un historial determinístico dentro de los últimos 60 días", () => {
    const today = new Date("2026-12-01T19:30:00Z");
    const history = createDemoHistory(today);
    expect(history).toEqual(createDemoHistory(today));
    expect(history.orders).toHaveLength(30);
    expect(history.purchases).toHaveLength(10);
    for (const entry of [...history.orders, ...history.purchases]) {
      const age = today.getTime() - Date.parse(entry.createdAt);
      expect(age).toBeGreaterThan(0);
      expect(age).toBeLessThan(60 * 24 * 60 * 60 * 1000);
    }
  });

  it("ajusta las cantidades del carrito cuando baja el stock y elimina si llega a cero", async () => {
    const store = await readyStore();
    expect(store.getState().addToCart({ ...firstItem, quantity: 5 })).toBe(true);
    expect(store.getState().setVariantStock(firstVariant.id, 3)).toBe(true);
    expect(store.getState().cart).toEqual([{ ...firstItem, quantity: 3 }]);

    expect(store.getState().setVariantStock(firstVariant.id, 0)).toBe(true);
    expect(store.getState().cart).toEqual([]);
  });

  it("actualiza cantidades, elimina ítems y guarda cupones personalizados", async () => {
    const store = await readyStore();
    expect(store.getState().addToCart(firstItem)).toBe(true);
    store.getState().updateQuantity(firstVariant.id, 4);
    expect(store.getState().cart).toEqual([{ ...firstItem, quantity: 4 }]);

    store.getState().updateQuantity(firstVariant.id, firstVariant.stock + 5);
    expect(store.getState().cart).toEqual([{ ...firstItem, quantity: 4 }]);

    store.getState().updateQuantity(firstVariant.id, 0);
    expect(store.getState().cart).toEqual([]);

    expect(store.getState().addToCart(secondItem)).toBe(true);
    store.getState().removeFromCart(secondVariant.id);
    expect(store.getState().cart).toEqual([]);

    store.getState().saveCoupon({
      code: "TEST15",
      description: "15% demo",
      type: "percentage",
      value: 15,
      minimumPurchase: 0,
      active: true
    });
    store.getState().saveCoupon({
      code: "TEST15",
      description: "20% actualizado",
      type: "percentage",
      value: 20,
      minimumPurchase: 0,
      active: true
    });
    const matches = store.getState().customCoupons.filter((c) => c.code === "TEST15");
    expect(matches).toHaveLength(1);
    expect(matches[0]?.value).toBe(20);
  });

  it("valida transiciones de estado y restaura stock una sola vez al cancelar o devolver", async () => {
    const store = await readyStore();
    expect(store.getState().addToCart({ ...firstItem, quantity: 2 })).toBe(true);
    expect(store.getState().addToCart({ ...secondItem, quantity: 1 })).toBe(true);
    const order = store.getState().checkout()!;
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock - 2);
    expect(store.getState().inventory[secondVariant.id]).toBe(secondVariant.stock - 1);

    // No se puede devolver un pedido que no ha sido despachado.
    store.getState().updateOrderStatus(order.id, "devuelto");
    expect(store.getState().orders.find((o) => o.id === order.id)?.status).toBe("pendiente");
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock - 2);

    // Transición válida a cancelado restaura el stock atómicamente.
    store.getState().updateOrderStatus(order.id, "preparando");
    expect(store.getState().orders.find((o) => o.id === order.id)?.status).toBe("preparando");
    store.getState().updateOrderStatus(order.id, "cancelado");
    expect(store.getState().orders.find((o) => o.id === order.id)?.status).toBe("cancelado");
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock);
    expect(store.getState().inventory[secondVariant.id]).toBe(secondVariant.stock);

    // Desde cancelado no se vuelve a abrir ni se duplica la restauración al intentar devolver.
    store.getState().updateOrderStatus(order.id, "devuelto");
    store.getState().updateOrderStatus(order.id, "pendiente");
    expect(store.getState().orders.find((o) => o.id === order.id)?.status).toBe("cancelado");
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock);

    // Flujo de entrega y devolución también restaura stock sin permitir retrocesos ni doble devolución.
    expect(store.getState().addToCart({ ...firstItem, quantity: 3 })).toBe(true);
    const delivered = store.getState().checkout()!;
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock - 3);
    store.getState().updateOrderStatus(delivered.id, "despachado");
    store.getState().updateOrderStatus(delivered.id, "entregado");
    store.getState().updateOrderStatus(delivered.id, "pendiente");
    expect(store.getState().orders.find((o) => o.id === delivered.id)?.status).toBe("entregado");
    store.getState().updateOrderStatus(delivered.id, "devuelto");
    expect(store.getState().orders.find((o) => o.id === delivered.id)?.status).toBe("devuelto");
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock);

    store.getState().updateOrderStatus(delivered.id, "cancelado");
    expect(store.getState().orders.find((o) => o.id === delivered.id)?.status).toBe("devuelto");
    expect(store.getState().inventory[firstVariant.id]).toBe(firstVariant.stock);
  });
});
