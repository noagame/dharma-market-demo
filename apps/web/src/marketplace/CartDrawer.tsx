import { calculateShipping, cleanRut, formatCLP, formatRut, freeShippingThreshold, regions, validateCoupon, validateRut } from "@dharma/core";
import type { Customer, Order } from "@dharma/core";
import { useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useDharmaStore } from "../tienda";
import { sizes } from "./catalog";
import { Dialog } from "./Dialog";
import { MarketImage } from "./ProductPresentation";

type Step = "cart" | "checkout" | "done";
type Confirmation = { order: Order; name: string; region: string };

function createCustomerId() {
  return globalThis.crypto?.randomUUID?.() ??
    `cliente-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const cart = useDharmaStore((state) => state.cart);
  const products = useDharmaStore((state) => state.products);
  const coupons = useDharmaStore((state) => state.customCoupons);
  const updateQuantity = useDharmaStore((state) => state.updateQuantity);
  const removeFromCart = useDharmaStore((state) => state.removeFromCart);
  const [step, setStep] = useState<Step>("cart");
  const [regionId, setRegionId] = useState("");
  const [couponDraft, setCouponDraft] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [rutError, setRutError] = useState("");
  const [contact, setContact] = useState({ name: "", email: "", rut: "" });
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const returningToCart = useRef(false);
  const rutField = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    if (step !== "cart") {
      stepHeading.current?.focus();
    } else if (returningToCart.current) {
      continueButton.current?.focus();
      returningToCart.current = false;
    }
  }, [open, step]);

  if (!open) return null;

  const lines = cart.flatMap((item) => {
    const product = products.find((entry) => entry.id === item.productId && entry.active);
    const variant = product?.variants.find((entry) => entry.id === item.variantId);
    return product && variant ? [{ item, product, variant }] : [];
  });
  const subtotal = lines.reduce((sum, { item, product }) => sum + item.quantity * product.price, 0);
  const missing = Math.max(0, freeShippingThreshold - subtotal);
  const coupon = couponCode ? validateCoupon(couponCode, subtotal, coupons) : null;
  const discount = coupon?.valid ? coupon.discount : 0;
  const region = regions.find((entry) => entry.id === regionId);
  const shippingOption = region
    ? calculateShipping(region.id, subtotal).reduce((best, option) => option.price < best.price ? option : best)
    : undefined;
  const freeShipping = coupon?.freeShipping || missing === 0;
  const shipping = freeShipping ? 0 : shippingOption?.price;
  const total = subtotal - discount + (shipping ?? 0);
  const available = lines.length > 0 && lines.length === cart.length &&
    lines.every(({ item, variant }) => item.quantity <= variant.stock);

  function close() {
    setStep("cart");
    setCheckoutError("");
    setRutError("");
    setContact({ name: "", email: "", rut: "" });
    setConfirmation(undefined);
    onClose();
  }

  function applyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!couponDraft.trim()) {
      setCouponError("Ingresa un código de cupón.");
      return;
    }
    const result = validateCoupon(couponDraft, subtotal, coupons);
    if (result.valid) {
      setCouponCode(result.code);
      setCouponDraft("");
      setCouponError("");
    } else {
      setCouponError(result.message);
    }
  }

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const rut = String(fields.get("rut") ?? "").trim();
    if (!validateRut(rut)) {
      setRutError("Ingresa un RUT chileno válido, por ejemplo 12.345.678-5.");
      rutField.current?.focus();
      return;
    }
    if (!name || !email || !region || !shippingOption || shipping === undefined || !available) {
      setCheckoutError("Revisa tus datos y la disponibilidad de los productos.");
      return;
    }

    const { checkout, setUser, user } = useDharmaStore.getState();
    const currentCustomer = user && cleanRut(user.rut) === cleanRut(rut) ? user : undefined;
    const customer: Customer = {
      id: currentCustomer?.id ?? createCustomerId(),
      name,
      email,
      rut: formatRut(rut),
      phone: currentCustomer?.phone ?? "",
      addresses: currentCustomer?.addresses ?? []
    };
    const order = checkout({
      customerId: customer.id, discount, shipping,
      courier: shippingOption.courier, shippingRegionId: region.id
    });
    if (!order) {
      setCheckoutError("No pudimos confirmar el pedido. Revisa la disponibilidad y vuelve a intentar.");
      return;
    }

    setUser(customer);
    setConfirmation({ order, name, region: region.name });
    setCouponCode("");
    setCouponDraft("");
    setCouponError("");
    setCheckoutError("");
    setStep("done");
  }

  return (
    <Dialog title="Carrito de compras" kind="drawer" onClose={close}>
      {step === "done" && confirmation ? (
        <section className="market-confirmation">
          <span className="market-confirmation__mark" aria-hidden="true">✓</span>
          <h3 ref={stepHeading} tabIndex={-1}>Pedido confirmado</h3>
          <p>Gracias, {confirmation.name}. Registramos tu pedido <strong>{confirmation.order.number}</strong>.</p>
          <dl className="market-cart-totals">
            <div><dt>Región</dt><dd>{confirmation.region}</dd></div>
            <div><dt>Total</dt><dd>{formatCLP(confirmation.order.total)}</dd></div>
          </dl>
          <p className="market-note">Compra de demostración, sin cobro.</p>
          <button className="market-button market-button--primary" type="button" onClick={close}>Seguir explorando</button>
        </section>
      ) : step === "checkout" ? (
        <section className="market-checkout">
          <button type="button" className="market-text-button" onClick={() => {
            returningToCart.current = true;
            setStep("cart");
          }}><span aria-hidden="true">←</span> Volver al carrito</button>
          <h3 ref={stepHeading} tabIndex={-1}>Datos del pedido</h3>
          <form className="market-checkout__form" onSubmit={placeOrder}>
            <label className="market-field">
              Nombre completo
              <input name="name" autoComplete="name" required maxLength={100} value={contact.name}
                onChange={(event) => setContact({ ...contact, name: event.target.value })} />
            </label>
            <label className="market-field">
              Correo electrónico
              <input name="email" type="email" autoComplete="email" required maxLength={150} value={contact.email}
                onChange={(event) => setContact({ ...contact, email: event.target.value })} />
            </label>
            <div className="market-field">
              <label htmlFor="market-checkout-rut">RUT</label>
              <input
                id="market-checkout-rut"
                name="rut"
                ref={rutField}
                required
                maxLength={16}
                placeholder="12.345.678-5"
                value={contact.rut}
                aria-invalid={!!rutError}
                aria-describedby={rutError ? "market-rut-error" : undefined}
                onChange={(event) => {
                  setContact({ ...contact, rut: event.target.value });
                  setRutError("");
                }}
                onBlur={(event) => {
                  if (validateRut(event.target.value)) setContact({ ...contact, rut: formatRut(event.target.value) });
                }}
              />
              {rutError && <span id="market-rut-error" className="market-error" role="alert">{rutError}</span>}
            </div>
            <label className="market-field">
              Región de despacho
              <select name="region" value={regionId} required onChange={(event) => setRegionId(event.target.value)}>
                <option value="">Selecciona una región</option>
                {regions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
            {shippingOption && <p className="market-note">{shippingOption.courier} · {shippingOption.estimatedDays}</p>}
            <CartSummary subtotal={subtotal} discount={discount} shipping={shipping} total={total} />
            {coupon && !coupon.valid && <p className="market-error" role="alert">{coupon.message}</p>}
            {checkoutError && <p className="market-error" role="alert">{checkoutError}</p>}
            {!available && <p className="market-error" role="alert">Cambió la disponibilidad. Vuelve al carrito para revisar tus prendas.</p>}
            <p className="market-note">Compra de demostración, sin cobro.</p>
            <button className="market-button market-button--primary" type="submit" disabled={!available}>Confirmar pedido <span aria-hidden="true">→</span></button>
          </form>
        </section>
      ) : lines.length === 0 ? (
        <div className="market-cart-empty">
          <h3>Tu carrito está vacío</h3>
          <p>Explora el catálogo para encontrar tus prendas.</p>
          <button className="market-button market-button--primary" type="button" onClick={close}>Seguir explorando</button>
        </div>
      ) : (
        <div className="market-cart">
          <section className="market-shipping" aria-label="Despacho gratis">
            <p>{coupon?.freeShipping ? "Tu cupón incluye despacho gratis." : missing > 0 ? <>Te faltan <strong>{formatCLP(missing)}</strong> para el despacho gratis.</> : "¡Tu compra tiene despacho gratis!"}</p>
            <progress aria-label="Progreso hacia despacho gratis" max={freeShippingThreshold} value={freeShipping ? freeShippingThreshold : subtotal} />
          </section>
          <ul className="market-cart-lines">
            {lines.map(({ item, product, variant }) => {
              const color = product.colors.find(({ id }) => id === variant.colorId)?.name;
              return (
                <li key={variant.id} className="market-cart-line">
                  <div className="market-cart-line__image"><MarketImage key={product.images[0]} src={product.images[0]} alt="" /></div>
                  <div className="market-cart-line__details">
                    <strong>{product.name}</strong>
                    <p>{color} · Talla {sizes[variant.size]}</p>
                    <div className="market-cart-line__actions">
                      <div className="market-quantity" role="group" aria-label={`Cantidad de ${product.name}, ${color}, talla ${sizes[variant.size]}`}>
                        <button type="button" disabled={item.quantity <= 1} aria-label="Reducir cantidad" onClick={() => updateQuantity(variant.id, item.quantity - 1)}>−</button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button type="button" disabled={item.quantity >= variant.stock} aria-label="Aumentar cantidad" onClick={() => updateQuantity(variant.id, item.quantity + 1)}>+</button>
                      </div>
                      <button type="button" className="market-text-button" onClick={() => removeFromCart(variant.id)} aria-label={`Quitar ${product.name} del carrito`}>Quitar</button>
                    </div>
                  </div>
                  <strong className="market-cart-line__price">{formatCLP(product.price * item.quantity)}</strong>
                </li>
              );
            })}
          </ul>
          <form className="market-coupon" onSubmit={applyCoupon}>
            <label htmlFor="market-coupon-code">Cupón de descuento</label>
            <div className="market-coupon__entry">
              <input id="market-coupon-code" type="text" value={couponDraft} placeholder="Código del cupón" maxLength={40} onChange={(event) => { setCouponDraft(event.target.value); setCouponError(""); }} />
              <button className="market-button market-button--outline" type="submit">Aplicar</button>
            </div>
            {couponError && <p className="market-error" role="alert">{couponError}</p>}
            {coupon && (
              <div className="market-coupon__applied">
                <p className={coupon.valid ? "market-available" : "market-error"} role="status"><strong>{coupon.code}</strong> · {coupon.message}</p>
                <button type="button" className="market-text-button" onClick={() => setCouponCode("")}>Quitar cupón</button>
              </div>
            )}
          </form>
          <CartSummary subtotal={subtotal} discount={discount} shipping={shipping} total={total} />
          {!available && <p className="market-error" role="alert">Revisa las cantidades del carrito. Cambió la disponibilidad.</p>}
          <button
            ref={continueButton}
            className="market-button market-button--primary"
            type="button"
            disabled={!available}
            onClick={() => { setStep("checkout"); setCheckoutError(""); }}
          >Continuar al checkout <span aria-hidden="true">→</span></button>
        </div>
      )}
    </Dialog>
  );
}

function CartSummary({ subtotal, discount, shipping, total }: { subtotal: number; discount: number; shipping?: number; total: number }) {
  return (
    <dl className="market-cart-totals" aria-label="Resumen de compra">
      <div><dt>Subtotal</dt><dd>{formatCLP(subtotal)}</dd></div>
      {discount > 0 && <div><dt>Descuento</dt><dd>−{formatCLP(discount)}</dd></div>}
      <div><dt>Despacho</dt><dd>{shipping === undefined ? "Por calcular" : shipping === 0 ? "Gratis" : formatCLP(shipping)}</dd></div>
      {shipping !== undefined && <div className="market-cart-totals__final"><dt>Total</dt><dd>{formatCLP(total)}</dd></div>}
    </dl>
  );
}
