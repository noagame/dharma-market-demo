import type { Activity, Product, ProductLabel, ProductType, Size } from "../tipos";

export type CatalogSort = "relevance" | "price-asc" | "price-desc" | "popularity" | "newest";

export type CatalogFilters = {
  query?: string;
  activity?: Activity;
  type?: ProductType;
  size?: Size;
  colorId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  label?: ProductLabel;
  sort?: CatalogSort;
};

function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function relevance(product: Product, terms: string[]): number {
  if (terms.length === 0) return 0;
  const name = normalizeSearch(product.name);
  const description = normalizeSearch(product.description);
  const material = normalizeSearch(product.material);
  let score = 0;
  for (const term of terms) {
    if (name.includes(term)) score += 3;
    else if (description.includes(term)) score += 2;
    else if (material.includes(term)) score += 1;
    else return -1;
  }
  return score;
}

function releaseTime(product: Product): number {
  const timestamp = Date.parse(product.createdAt ?? "");
  return Number.isNaN(timestamp) ? Number.MIN_SAFE_INTEGER : timestamp;
}

export function filterCatalog(products: readonly Product[], filters: CatalogFilters = {}): Product[] {
  const terms = normalizeSearch(filters.query ?? "").trim().split(/\s+/).filter(Boolean);
  const matches = products
    .filter((product) => {
      if (!product.active) return false;
      if (filters.activity && !product.activities.includes(filters.activity)) return false;
      if (filters.type && filters.type !== product.type) return false;
      if (filters.label && filters.label !== product.label) return false;
      if (product.price < (filters.minPrice ?? 0) || product.price > (filters.maxPrice ?? Infinity)) return false;
      if (filters.size || filters.colorId || filters.inStockOnly) {
        return product.variants.some((variant) =>
          (!filters.size || variant.size === filters.size) &&
          (!filters.colorId || variant.colorId === filters.colorId) &&
          (!filters.inStockOnly || variant.stock > 0)
        );
      }
      return true;
    })
    .map((product) => ({ product, score: relevance(product, terms) }))
    .filter(({ score }) => score >= 0);

  return matches.sort((a, b) => {
    switch (filters.sort) {
      case "price-asc": return a.product.price - b.product.price;
      case "price-desc": return b.product.price - a.product.price;
      case "popularity": return b.product.popularBase - a.product.popularBase;
      case "newest":
        return releaseTime(b.product) - releaseTime(a.product) ||
          Number(b.product.label === "nuevo") - Number(a.product.label === "nuevo");
      default: return b.score - a.score;
    }
  }).map(({ product }) => product);
}
