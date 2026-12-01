import { formatCLP, freeShippingThreshold } from "@dharma/core";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Toast } from "../components/ui/Toast";
import { useDharmaStore } from "../tienda";
import { CartDrawer } from "./CartDrawer";
import { CatalogSearch } from "./CatalogSearch";
import { Dialog } from "./Dialog";
import { ProductBadge, ProductGallery, ProductPrice, VariantPicker } from "./ProductPresentation";
import { productPath, readFilters, readRecentProducts, rememberProduct, updateFilterParams } from "./catalog";
import type { MarketplaceContext } from "./catalog";
import "./marketplace.css";

type Overlay = { kind: "cart" } | { kind: "quick"; productId: string };

const subscribeHydration = (listener: () => void) => useDharmaStore.persist.onFinishHydration(listener);
const hasHydrated = () => useDharmaStore.persist.hasHydrated();

export default function MarketplaceLayout() {
  const products = useDharmaStore((state) => state.products);
  const totalItems = useDharmaStore((state) => state.cart.reduce((sum, item) => sum + item.quantity, 0));
  const hydrated = useSyncExternalStore(subscribeHydration, hasHydrated);
  const [recentIds, setRecentIds] = useState(readRecentProducts);
  const recentRef = useRef(recentIds);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "info" | "error" } | null>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const brand = useRef<HTMLAnchorElement>(null);
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(pathname);
  const scrollToCatalog = useRef(false);
  const isCatalog = pathname === "/";
  const previousSearch = (state as { catalogSearch?: unknown } | null)?.catalogSearch;
  const catalogSearch = isCatalog ? search : typeof previousSearch === "string" ? previousSearch : "";
  const filters = readFilters(new URLSearchParams(catalogSearch));
  const quickProduct = overlay?.kind === "quick" && products.find((entry) => entry.id === overlay.productId && entry.active);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === useDharmaStore.persist.getOptions().name && event.storageArea === window.localStorage) {
        void useDharmaStore.persist.rehydrate();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    function onScroll() {
      setCanScrollUp(window.scrollY > 500);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("contenido-marketplace")?.focus({ preventScroll: true });
    }
    if (isCatalog && scrollToCatalog.current) {
      scrollToCatalog.current = false;
      document.getElementById("catalogo")?.scrollIntoView({ block: "start" });
    }
  }, [isCatalog, pathname, search]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const searchCatalog = useCallback((query: string, submit = false) => {
    const current = new URLSearchParams(isCatalog ? window.location.search : catalogSearch);
    const next = updateFilterParams(current, { query });
    if (!isCatalog || next.toString() !== current.toString()) {
      scrollToCatalog.current = submit;
      void navigate({ pathname: "/", search: next.toString(), hash: isCatalog ? window.location.hash : "" }, { preventScrollReset: true });
    } else if (submit) {
      document.getElementById("catalogo")?.scrollIntoView({ block: "start" });
    }
  }, [catalogSearch, isCatalog, navigate]);

  const recordView = useCallback((productId: string) => {
    recentRef.current = rememberProduct(recentRef.current, productId);
    setRecentIds(recentRef.current);
    const { addEvent, user } = useDharmaStore.getState();
    const timestamp = new Date().toISOString();
    addEvent({
      id: `view-${productId}-${timestamp}`,
      type: "view",
      productId,
      timestamp,
      source: "organic",
      ...(user ? { userId: user.id } : {})
    });
  }, []);

  function showQuickView(productId: string) {
    recordView(productId);
    setOverlay({ kind: "quick", productId });
  }

  function addProduct(productId: string, variantId: string) {
    const { products, addToCart } = useDharmaStore.getState();
    if (!addToCart({ productId, variantId, quantity: 1 })) {
      setToast({ message: "No pudimos agregar esta variante. Revisa su disponibilidad.", type: "error" });
      return false;
    }
    const product = products.find((entry) => entry.id === productId);
    setToast({ message: product ? `${product.name} se agregó al carrito.` : "Producto agregado al carrito.", type: "info" });
    return true;
  }

  const context: MarketplaceContext = { hydrated, catalogSearch, showQuickView, addProduct, recentIds, recordView };

  return (
    <div className="market-shell">
      <a className="market-skip" href="#contenido-marketplace">Saltar al contenido</a>
      <div className="market-announcement">Despacho gratis desde {formatCLP(freeShippingThreshold)}</div>
      <header className="market-header">
        <div className="market-container market-header__inner">
          <Link ref={brand} className="market-brand" to="/" aria-label="Dharma Market, inicio">
            <span className="market-brand__seal" aria-hidden="true">動</span>
            <span>Dharma <small>Market</small></span>
          </Link>
          <CatalogSearch products={products} filters={filters} isCatalog={isCatalog} onSearch={searchCatalog} />
          <div className="market-header__actions">
            <Link className="market-admin" to="/admin">Admin</Link>
            <button
              className="market-cart-trigger"
              type="button"
              aria-label={`Abrir carrito, ${totalItems} ${totalItems === 1 ? "artículo" : "artículos"}`}
              aria-haspopup="dialog"
              onClick={() => setOverlay({ kind: "cart" })}
            >
              <span className="market-bagmark" aria-hidden="true" />
              <span className="market-cart-trigger__label">Carrito</span>
              <span className="market-cart-count" key={totalItems} aria-hidden="true">{totalItems}</span>
            </button>
          </div>
        </div>
      </header>

      <Outlet context={context} />

      <footer className="market-footer">
        <div className="market-container">
          <Link to="/" className="market-brand"><span className="market-brand__seal" aria-hidden="true">動</span><span>Dharma <small>Market</small></span></Link>
          <Link className="market-text-button" to="/">Catálogo</Link>
        </div>
      </footer>

      {canScrollUp && (
        <button className="market-top" type="button" aria-label="Volver arriba" onClick={() => {
          brand.current?.focus({ preventScroll: true });
          window.scrollTo({ top: 0 });
        }}>
          <span aria-hidden="true">↑</span>
        </button>
      )}

      <CartDrawer open={overlay?.kind === "cart"} onClose={() => setOverlay(null)} />
      {overlay?.kind === "quick" && (
        <Dialog title={quickProduct ? `Vista rápida · ${quickProduct.name}` : "Vista rápida"} onClose={() => setOverlay(null)}>
          {quickProduct ? (
            <div className="market-quick">
              <ProductGallery key={quickProduct.id} product={quickProduct} />
              <div className="market-quick__info">
                <ProductBadge label={quickProduct.label} />
                <ProductPrice product={quickProduct} />
                <p>{quickProduct.description}</p>
                <VariantPicker
                  key={quickProduct.id}
                  product={quickProduct}
                  preferredColor={filters.colorId}
                  preferredSize={filters.size}
                  onAdded={() => setOverlay(null)}
                  addProduct={addProduct}
                />
                <Link
                  to={productPath(quickProduct)}
                  state={{ catalogSearch }}
                  className="market-text-button"
                  onClick={() => setOverlay(null)}
                >Ver ficha del producto <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          ) : <p>Este producto ya no está disponible.</p>}
        </Dialog>
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
