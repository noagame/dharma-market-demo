
export function formatCLP(amount: number): string {
  if (!Number.isFinite(amount)) {
    throw new Error("El monto debe ser un número válido");
  }

  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0
  }).format(amount);
}

export function calculateSubtotal(
  items: { price: number; quantity: number }[]
): number {
  return items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
}
