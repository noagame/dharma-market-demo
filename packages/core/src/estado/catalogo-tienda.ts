import { products as seedProducts } from "../datos/productos";
import { getVariantId } from "../servicios/variantes";
import type { CartItem, Order, Product, Variant } from "../tipos";

type VariantInput = Omit<Variant, "id"> & { id?: string };

export type ProductInput = Omit<Product, "id" | "active" | "variants"> & {
  id?: string;
  active?: boolean;
  variants: VariantInput[];
};

export type ProductPatch = Partial<Omit<ProductInput, "id" | "previousPrice">> & {
  previousPrice?: number | undefined;
};

export function isNonnegativeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export function normalizeProduct(product: Omit<Product, "variants"> & { variants: VariantInput[] }): Product | null {
  if (!product.id.trim() || !product.slug.trim() || !product.name.trim() ||
      !isNonnegativeInteger(product.price) ||
      (product.previousPrice !== undefined && !isNonnegativeInteger(product.previousPrice))) {
    return null;
  }

  const ids = new Set<string>();
  const variants = [];
  for (const variant of product.variants) {
    const id = getVariantId(product.id, variant.colorId, variant.size);
    if (ids.has(id) || !isNonnegativeInteger(variant.stock) ||
        !product.colors.some((color) => color.id === variant.colorId) ||
        !product.sizes.includes(variant.size)) {
      return null;
    }
    ids.add(id);
    variants.push({ ...variant, id });
  }

  return { ...product, variants };
}

export function catalogState(products: Product[], cart: CartItem[]) {
  const inventory = Object.fromEntries(products.flatMap((product) =>
    product.variants.map((variant) => [variant.id, variant.stock])
  ));
  const available = new Map(products.filter((product) => product.active)
    .flatMap((product) => product.variants.map((variant) => [variant.id, product.id] as const)));

  // Ajusta la cantidad al stock vigente en vez de descartar el ítem si el stock bajó levemente.
  const normalizedCart: CartItem[] = [];
  for (const item of cart) {
    if (available.get(item.variantId) !== item.productId) continue;
    if (!isNonnegativeInteger(item.quantity) || item.quantity <= 0) continue;
    const stock = inventory[item.variantId] ?? 0;
    if (stock <= 0) continue;
    const quantity = Math.min(item.quantity, stock);
    normalizedCart.push(quantity === item.quantity ? item : { ...item, quantity });
  }

  return {
    products,
    inventory,
    cart: normalizedCart
  };
}

export function updateStocks(products: Product[], stocks: ReadonlyMap<string, number>): Product[] {
  return products.map((product) => {
    if (!product.variants.some((variant) => stocks.has(variant.id))) return product;
    return {
      ...product,
      variants: product.variants.map((variant) => {
        const stock = stocks.get(variant.id);
        return stock === undefined ? variant : { ...variant, stock };
      })
    };
  });
}

function legacyVariantId(variant: Variant) {
  return `${variant.colorId}-${variant.size.toLowerCase()}`;
}

export function migrateLegacyCatalog(inventory: Record<string, number>, cart: CartItem[], orders: Order[]) {
  const legacyIds = new Map<string, string[]>();
  const variantsByProduct = new Map<string, Map<string, string>>();
  for (const product of seedProducts) {
    const variants = new Map<string, string>();
    for (const variant of product.variants) {
      const legacyId = legacyVariantId(variant);
      const matches = legacyIds.get(legacyId) ?? [];
      matches.push(variant.id);
      legacyIds.set(legacyId, matches);
      variants.set(legacyId, variant.id);
    }
    variantsByProduct.set(product.id, variants);
  }

  // Una clave compartida no indica qué producto recibió el ajuste.
  const stocks = new Map<string, number>();
  for (const [legacyId, candidates] of legacyIds) {
    const stock = inventory[legacyId];
    const id = candidates[0];
    if (candidates.length === 1 && id && stock !== undefined && isNonnegativeInteger(stock)) {
      stocks.set(id, stock);
    }
  }
  const products = updateStocks(seedProducts, stocks);

  function migrateItem(item: CartItem): CartItem {
    const id = variantsByProduct.get(item.productId)?.get(item.variantId);
    return id ? { ...item, variantId: id } : item;
  }

  const catalog = catalogState(products, []);
  const cartByVariant = new Map<string, CartItem>();
  for (const item of cart) {
    const variantId = variantsByProduct.get(item.productId)?.get(item.variantId);
    if (!variantId || !isNonnegativeInteger(item.quantity) || item.quantity === 0) continue;
    const stock = catalog.inventory[variantId] ?? 0;
    const quantity = Math.min(stock, (cartByVariant.get(variantId)?.quantity ?? 0) + item.quantity);
    if (quantity > 0) cartByVariant.set(variantId, { ...item, variantId, quantity });
  }

  return {
    ...catalog,
    cart: [...cartByVariant.values()],
    orders: orders.map((order) => ({ ...order, items: order.items.map(migrateItem) }))
  };
}
