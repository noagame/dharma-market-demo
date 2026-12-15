
export function cleanRut(rut: string): string {
  return rut
    .replace(/\./g, "")
    .replace(/-/g, "")
    .replace(/\s/g, "")
    .toUpperCase();
}

export function formatRut(rut: string): string {
  const clean = cleanRut(rut);

  if (clean.length < 2) return clean;

  const body = clean.slice(0, -1);
  const verifier = clean.slice(-1);

  // Evita convertir entradas malformadas con Number() para no devolver "NaN-K".
  if (!/^\d+$/.test(body) || !/^[0-9K]$/.test(verifier) || !Number.isSafeInteger(Number(body))) {
    return clean;
  }

  return `${Number(body).toLocaleString("es-CL")}-${verifier}`;
}

export function validateRut(rut: string): boolean {
  const clean = cleanRut(rut);

  if (!/^\d{7,8}[0-9K]$/.test(clean)) {
    return false;
  }

  const body = clean.slice(0, -1);
  const verifier = clean.slice(-1);

  let sum = 0;
  let multiplier = 2;

  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * multiplier;

    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);

  const expected =
    remainder === 11
      ? "0"
      : remainder === 10
        ? "K"
        : String(remainder);

  return verifier === expected;
}
