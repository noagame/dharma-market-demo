import type { Activity, ProductLabel, ProductType, Size } from "@dharma/core";

export const activities: Record<Activity, string> = {
  gym: "Gimnasio",
  outdoor: "Aire libre",
  running: "Running",
  urban: "Urbano"
};

export const productTypes: Record<ProductType, string> = {
  polera: "Polera",
  calza: "Calza",
  short: "Short",
  poleron: "Polerón",
  cortaviento: "Cortaviento",
  chaqueta: "Chaqueta",
  accesorio: "Accesorio"
};

export const productLabels: Record<ProductLabel, string> = {
  ninguno: "Sin etiqueta",
  nuevo: "Nuevo",
  "edicion-limitada": "Edición limitada",
  fundador: "Elegido por el fundador"
};

export const sizes: Size[] = ["XS", "S", "M", "L", "XL", "XXL", "UNICA"];

export const formatSize = (size: Size) => size === "UNICA" ? "Única" : size;

export const formatNumber = new Intl.NumberFormat("es-CL").format;
export const formatDate = new Intl.DateTimeFormat("es-CL", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
}).format;

export function dateInUtc(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export function searchKey(value: string) {
  return value.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function parseCLP(value: string) {
  const amount = value.trim().replace(/^\$\s*/, "");
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(amount)) return NaN;
  return Number(amount.replaceAll(".", ""));
}

const thresholdKey = "dharma:admin:low-stock";

export function readThreshold() {
  const saved = localStorage.getItem(thresholdKey);
  const value = saved === null ? NaN : Number(saved);
  return Number.isSafeInteger(value) && value >= 0 ? value : 3;
}

export function saveThreshold(value: number) {
  localStorage.setItem(thresholdKey, String(value));
}
