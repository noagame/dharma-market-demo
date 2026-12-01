import type { Size } from "../tipos";

export function getVariantId(productId: string, colorId: string, size: Size): string {
  const encode = (value: string) => encodeURIComponent(value).replaceAll("-", "%2D");
  return `${encode(productId)}-${encode(colorId)}-${size.toLowerCase()}`;
}
