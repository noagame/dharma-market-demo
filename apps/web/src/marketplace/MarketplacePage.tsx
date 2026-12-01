import { filterCatalog } from "@dharma/core";
import type { CatalogFilters } from "@dharma/core";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Skeleton } from "../components/ui/Skeleton";
import { useDharmaStore } from "../tienda";
import { ActivityBar, CatalogSort, FilterPanel } from "./CatalogControls";
import { Dialog } from "./Dialog";
import { ProductCard, ProductShelf } from "./ProductPresentation";
import { catalogColors, clearFilterParams, filterChips, readFilters, recentProducts, updateFilterParams, useMarketplace } from "./catalog";

export default function MarketplacePage() {
  const { hydrated, recentIds } = useMarketplace();
  const products = useDharmaStore((state) => state.products);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const catalog = useRef<HTMLElement>(null);
  const colors = useMemo(() => catalogColors(filterCatalog(products)), [products]);
  const filters = readFilters(params);
  const filtered = filterCatalog(products, filters);
  const chips = filterChips(filters, colors);
  const hasFilters = chips.length > 0;
  const canClear = hasFilters || (filters.sort !== undefined && filters.sort !== "relevance");
  const recent = recentProducts(products, recentIds);

  useLayoutEffect(() => {
    if (hasFilters && catalog.current && catalog.current.getBoundingClientRect().top < 0) {
      catalog.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [hasFilters, params]);

  function updateParams(update: (current: URLSearchParams) => URLSearchParams) {
    // La URL puede haber cambiado mientras el router prepara el siguiente render.
    const { search, hash } = window.location;
    const current = new URLSearchParams(search);
    const next = update(current);
    if (next.toString() !== current.toString()) {
      void navigate({ search: next.toString(), hash }, { preventScrollReset: true });
    }
  }

  function changeFilters(changes: CatalogFilters) {
    updateParams((current) => updateFilterParams(current, changes));
  }

  function clearFilters() {
    updateParams(clearFilterParams);
  }

  return (
    <main id="contenido-marketplace" className="market-container" tabIndex={-1}>
      {!hasFilters && (
        <section className="market-hero" aria-labelledby="market-hero-title">
          <div className="market-hero__copy">
            <h1 id="market-hero-title">Haz espacio<br />al movimiento<span>.</span></h1>
            <p>Ropa y accesorios para entrenar, salir al aire libre y moverte por la ciudad.</p>
            <a href="#catalogo" className="market-button market-button--hero">Explorar catálogo <span aria-hidden="true">↓</span></a>
          </div>
          <div className="market-hero__photo" aria-hidden="true">
            <img src="https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1400&q=82" alt="" fetchPriority="high" />
          </div>
        </section>
      )}

      <section ref={catalog} id="catalogo" className="market-catalog" aria-labelledby="catalog-title">
        <div className="market-catalog__heading">
          {hasFilters
            ? <h1 id="catalog-title" className="market-heading">Catálogo</h1>
            : <h2 id="catalog-title" className="market-heading">Catálogo</h2>}
          <ActivityBar activity={filters.activity} onChange={changeFilters} />
        </div>

        <div className="market-catalog__layout">
          <aside className="market-catalog__sidebar" aria-labelledby="market-filter-title">
            <h3 id="market-filter-title">Filtros</h3>
            <FilterPanel filters={filters} colors={colors} onChange={changeFilters} />
          </aside>

          <div className="market-results">
            <div className="market-results__toolbar">
              <p role="status" aria-live="polite">
                {hydrated ? `${filtered.length} ${filtered.length === 1 ? "producto" : "productos"}` : "Cargando catálogo…"}
              </p>
              <div className="market-results__actions">
                <button className="market-button market-button--filters" type="button" aria-haspopup="dialog" onClick={() => setFiltersOpen(true)}>
                  <span className="market-filtermark" aria-hidden="true">☷</span> Filtros{chips.length > 0 && ` (${chips.length})`}
                </button>
                <CatalogSort sort={filters.sort} onChange={changeFilters} />
              </div>
            </div>

            {canClear && (
              <div className="market-chips" aria-label="Filtros activos">
                {chips.map(({ key, value }) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Quitar filtro: ${value}`}
                    onClick={() => changeFilters({ [key]: undefined })}
                  >{value} <span aria-hidden="true">×</span></button>
                ))}
                <button className="market-text-button" type="button" onClick={clearFilters}>Limpiar todo</button>
              </div>
            )}

            {!hydrated ? (
              <div className="market-product-grid" aria-busy="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <div key={index} className="market-card-placeholder">
                    <Skeleton className="aspect-[4/5]" />
                    <Skeleton className="mt-3 h-5 w-3/4" />
                    <Skeleton className="mt-2 h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : filtered.length > 0 ? (
              <div className="market-product-grid">
                {filtered.map((product, index) => <ProductCard key={product.id} product={product} eager={index < 3} />)}
              </div>
            ) : (
              <div className="market-empty">
                <h2>No encontramos prendas</h2>
                <p>{hasFilters ? "Prueba con otro término, cambia la actividad o quita algún filtro." : "Vuelve más tarde para ver las próximas prendas."}</p>
                {hasFilters && <button className="market-button market-button--primary" type="button" onClick={clearFilters}>Ver todo el catálogo</button>}
              </div>
            )}
          </div>
        </div>
      </section>

      {hydrated && <ProductShelf title="Vistos recientemente" products={recent} />}
      {filtersOpen && (
        <Dialog title="Filtros del catálogo" kind="drawer" onClose={() => setFiltersOpen(false)}>
          <FilterPanel filters={filters} colors={colors} onChange={changeFilters} includeActivity />
          <div className="market-filter-footer">
            {canClear && <button className="market-text-button" type="button" onClick={clearFilters}>Limpiar todo</button>}
            <button className="market-button market-button--primary" type="button" onClick={() => setFiltersOpen(false)}>
              {filtered.length === 1 ? "Ver 1 producto" : `Ver ${filtered.length} productos`}
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
