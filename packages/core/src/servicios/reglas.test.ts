import { describe, expect, it } from "vitest";
import { validateCoupon } from "./cupones";
import { calculateShipping } from "./envio";
import { formatRut, validateRut } from "../utilidades/rut";

describe("reglas de compra", () => {
  it("aplica un cupón normalizado y respeta el mínimo", () => {
    expect(validateCoupon(" dharma10 ", 10000)).toMatchObject({ valid: true, discount: 1000 });
    expect(validateCoupon("PRIMERA", 19999).valid).toBe(false);
    expect(validateCoupon("inexistente", 10000).valid).toBe(false);
  });
  it("calcula despacho regional y gratuito", () => {
    expect(calculateShipping("metropolitana", 10000)).toHaveLength(3);
    expect(calculateShipping("metropolitana", 50000)[0]).toMatchObject({ price: 0, free: true });
    expect(() => calculateShipping("metropolitana", -1)).toThrow();
  });
  it("valida el dígito verificador del RUT", () => {
    expect(validateRut("12.345.678-5")).toBe(true);
    expect(validateRut("12.345.678-9")).toBe(false);
  });
  it("formatea RUT válidos y maneja entradas malformadas sin NaN", () => {
    expect(formatRut("12345678-5")).toBe("12.345.678-5");
    expect(formatRut("12345678k")).toBe("12.345.678-K");
    expect(formatRut("1")).toBe("1");
    expect(formatRut("---")).toBe("");
    expect(formatRut("abc-k")).not.toContain("NaN");
    expect(formatRut("12.34a.678-5")).not.toContain("NaN");
    expect(formatRut("12345678-x")).toBe("12345678X");
  });
});