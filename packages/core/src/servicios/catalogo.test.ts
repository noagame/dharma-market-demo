import { describe, expect, it } from "vitest";
import { products } from "../datos/productos";
import type { Product } from "../tipos";
import { filterCatalog } from "./catalogo";

const base = products[0]!;
const first: Product = {
  ...base,
  id: "a",
  name: "Polera técnica",
  label: "nuevo",
  price: 15000,
  popularBase: 40,
  description: "Entrenamiento de carrera",
  material: "Algodón orgánico",
  variants: [
    { id: "a-black-s", colorId: "black", size: "S", stock: 0 },
    { id: "a-bone-m", colorId: "bone", size: "M", stock: 3 }
  ]
};
const second: Product = {
  ...base,
  id: "b",
  name: "Runner",
  type: "cortaviento",
  description: "Prenda técnica",
  material: "Poliéster",
  label: "fundador",
  popularBase: 90,
  price: 30000,
  activities: ["running"],
  createdAt: "2026-11-25T00:00:00Z"
};
const inactive: Product = { ...first, id: "c", active: false };
const catalog = [second, first, inactive];

describe("filterCatalog", () => {
  it("busca en nombre, descripción y material sin tildes ni mayúsculas y excluye inactivos", () => {
    expect(filterCatalog(catalog, { query: "  TÉCNICA  " })).toEqual([first, second]);
    expect(filterCatalog(catalog, { query: "ALGODON carrera tecnica" })).toEqual([first]);
    expect(filterCatalog(catalog, { query: "poliester" })).toEqual([second]);
    expect(filterCatalog(catalog, { query: "inexistente" })).toEqual([]);
    expect(filterCatalog(catalog)).toEqual([second, first]);
  });

  it("combina actividad, tipo, precio inclusivo y etiqueta", () => {
    expect(filterCatalog(catalog, {
      activity: "gym", type: "polera", minPrice: 15000, maxPrice: 15000, label: "nuevo"
    })).toEqual([first]);
    expect(filterCatalog(catalog, { activity: "gym", label: "fundador" })).toEqual([]);
    expect(filterCatalog(catalog, { maxPrice: 14999 })).toEqual([]);
  });

  it("evalúa talla, color y disponibilidad en la misma variante", () => {
    expect(filterCatalog([first], { size: "S", colorId: "black" })).toEqual([first]);
    expect(filterCatalog([first], { size: "S", colorId: "black", inStockOnly: true })).toEqual([]);
    expect(filterCatalog([first], { size: "S", colorId: "bone" })).toEqual([]);
    expect(filterCatalog([first], { size: "M", colorId: "bone", inStockOnly: true })).toEqual([first]);
  });

  it("ordena por precio, popularidad o novedad sin mutar la entrada", () => {
    expect(filterCatalog(catalog, { sort: "price-asc" })).toEqual([first, second]);
    expect(filterCatalog(catalog, { sort: "price-desc" })).toEqual([second, first]);
    expect(filterCatalog(catalog, { sort: "popularity" })).toEqual([second, first]);
    expect(filterCatalog(catalog, { sort: "newest" })).toEqual([second, first]);
    const { createdAt: _createdAt, ...undated } = second;
    expect(filterCatalog([undated, first], { sort: "newest" })[0]).toBe(first);
    expect(catalog).toEqual([second, first, inactive]);
  });
});
