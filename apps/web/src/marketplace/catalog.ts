import { filterCatalog, formatCLP } from "@dharma/core";
import type { Activity, CatalogFilters, CatalogSort, Product, ProductLabel, ProductType, Size } from "@dharma/core";
import { useOutletContext } from "react-router-dom";

export const activities: Record<Activity, string> = {
  gym: "Gimnasio", outdoor: "Outdoor", running: "Running", urban: "Urbano"
};

export const garmentTypes: Record<ProductType, string> = {
  polera: "Polera",
  calza: "Calza",
  short: "Short",
  poleron: "Polerón",
  cortaviento: "Cortaviento",
  chaqueta: "Chaqueta",
  accesorio: "Accesorio"
};

export const sizes: Record<Size, string> = {
  XS: "XS", S: "S", M: "M", L: "L", XL: "XL", XXL: "XXL", UNICA: "Única"
};

export const productLabels: Record<Exclude<ProductLabel, "ninguno">, string> = {
  nuevo: "Nuevo",
  "edicion-limitada": "Edición limitada",
  fundador: "Elegido por el fundador"
};

export const sortOptions: Record<CatalogSort, string> = {
  relevance: "Relevancia",
  "price-asc": "Menor precio",
  "price-desc": "Mayor precio",
  popularity: "Popularidad",
  newest: "Novedad"
};

const filterParams = {
  query: "q", activity: "actividad", type: "tipo", size: "talla", colorId: "color",
  minPrice: "min", maxPrice: "max", inStockOnly: "stock", label: "etiqueta", sort: "orden"
} satisfies Record<keyof CatalogFilters, string>;

function lookup<Key extends string>(options: Record<Key, string>, value: string | null) {
  return value && Object.hasOwn(options, value) ? value as Key : undefined;
}

function parsePrice(value: string | null) {
  if (value === null || !/^\d+$/.test(value)) return;
  const price = Number(value);
  return Number.isSafeInteger(price) ? price : undefined;
}

export function readFilters(params: URLSearchParams): CatalogFilters {
  return {
    query: params.get(filterParams.query)?.trim() || undefined,
    activity: lookup(activities, params.get(filterParams.activity)),
    type: lookup(garmentTypes, params.get(filterParams.type)),
    size: lookup(sizes, params.get(filterParams.size)),
    colorId: params.get(filterParams.colorId) || undefined,
    minPrice: parsePrice(params.get(filterParams.minPrice)),
    maxPrice: parsePrice(params.get(filterParams.maxPrice)),
    inStockOnly: params.get(filterParams.inStockOnly) === "1" || undefined,
    label: lookup(productLabels, params.get(filterParams.label)),
    sort: lookup(sortOptions, params.get(filterParams.sort))
  };
}

export function updateFilterParams(params: URLSearchParams, changes: CatalogFilters) {
  const next = new URLSearchParams(params);
  for (const key of Object.keys(changes) as (keyof CatalogFilters)[]) {
    const value = changes[key];
    if (value === undefined || value === "" || value === false || (key === "sort" && value === "relevance")) {
      next.delete(filterParams[key]);
    } else {
      next.set(filterParams[key], value === true ? "1" : String(value));
    }
  }
  return next;
}

export function clearFilterParams(params: URLSearchParams) {
  const next = new URLSearchParams(params);
  for (const param of Object.values(filterParams)) next.delete(param);
  return next;
}

export function catalogColors(products: readonly Product[]) {
  const byId = new Map<string, Product["colors"][number]>();
  for (const product of products) {
    for (const color of product.colors) byId.set(color.id, color);
  }
  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "es-CL"));
}

export function filterChips(filters: CatalogFilters, colors: ReturnType<typeof catalogColors>) {
  const { query, activity, type, size, colorId, minPrice, maxPrice, inStockOnly, label } = filters;
  const entries: [keyof CatalogFilters, string | undefined][] = [
    ["query", query ? `«${query}»` : undefined],
    ["activity", activity && activities[activity]],
    ["type", type && garmentTypes[type]],
    ["size", size && `Talla ${sizes[size]}`],
    ["colorId", colorId && (colors.find((color) => color.id === colorId)?.name ?? colorId)],
    ["minPrice", minPrice !== undefined ? `Desde ${formatCLP(minPrice)}` : undefined],
    ["maxPrice", maxPrice !== undefined ? `Hasta ${formatCLP(maxPrice)}` : undefined],
    ["inStockOnly", inStockOnly ? "Con stock" : undefined],
    ["label", label && label !== "ninguno" ? productLabels[label] : undefined]
  ];
  return entries.flatMap(([key, value]) => value ? [{ key, value }] : []);
}

const recentKey = "dharma:marketplace:recent";
const recentLimit = 8;

export function readRecentProducts(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((id): id is string => typeof id === "string").slice(0, recentLimit)
      : [];
  } catch {
    return [];
  }
}

export function rememberProduct(ids: string[], id: string) {
  const next = [id, ...ids.filter((entry) => entry !== id)].slice(0, recentLimit);
  try {
    localStorage.setItem(recentKey, JSON.stringify(next));
  } catch {
    // El historial de esta visita sigue disponible si el navegador restringe el almacenamiento.
  }
  return next;
}

export function recentProducts(products: readonly Product[], ids: string[], except?: string) {
  const active = new Map(filterCatalog(products).map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = active.get(id);
    return product && id !== except ? [product] : [];
  }).slice(0, 4);
}

export function relatedProducts(products: readonly Product[], current: Product) {
  return filterCatalog(products).filter((product) => product.id !== current.id)
    .map((product) => ({
      product,
      score: Number(product.type === current.type) * 2 +
        product.activities.filter((activity) => current.activities.includes(activity)).length
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.product.popularBase - a.product.popularBase)
    .slice(0, 4)
    .map(({ product }) => product);
}

export function productPath(product: Product) {
  return `/producto/${encodeURIComponent(product.slug)}`;
}

export type MarketplaceContext = {
  hydrated: boolean;
  catalogSearch: string;
  showQuickView: (productId: string) => void;
  addProduct: (productId: string, variantId: string) => boolean;
  recordView: (productId: string) => void;
  recentIds: string[];
};

export function useMarketplace() {
  return useOutletContext<MarketplaceContext>();
}
