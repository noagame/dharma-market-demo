import type { Product } from "@dharma/core";
import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { Hanko } from "../components/ui/Hanko";
import { Skeleton } from "../components/ui/Skeleton";
import { useDharmaStore } from "../tienda";
import { ProductBadge, ProductGallery, ProductPrice, ProductShelf, VariantPicker } from "./ProductPresentation";
import { activities, garmentTypes, readFilters, recentProducts, relatedProducts, sizes, useMarketplace } from "./catalog";

const measurementColumns = [
  ["chest", "Pecho"],
  ["waist", "Cintura"],
  ["hip", "Cadera"],
  ["length", "Largo"]
] as const;

function SizeGuide({ product }: { product: Product }) {
  const measurements = product.measurements ?? [];
  const columns = measurementColumns.filter(([key]) => measurements.some((row) => row[key] !== undefined));
  return (
    <details className="market-product-disclosure">
      <summary>Guía de tallas</summary>
      {columns.length ? (
        <div className="market-measurements">
          <table>
            <caption>Medidas de la prenda en centímetros</caption>
            <thead><tr><th scope="col">Talla</th>{columns.map(([key, label]) => <th key={key} scope="col">{label}</th>)}</tr></thead>
            <tbody>
              {measurements.map((row) => (
                <tr key={row.size}>
                  <th scope="row">{sizes[row.size]}</th>
                  {columns.map(([key]) => <td key={key}>{row[key] ?? "—"}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>{product.sizes.length ? `Tallas de la prenda: ${product.sizes.map((size) => sizes[size]).join(", ")}.` : "Tallas por confirmar."} Aún no hay medidas publicadas.</p>
      )}
    </details>
  );
}

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const products = useDharmaStore((state) => state.products);
  const { hydrated, catalogSearch, recentIds, recordView, addProduct } = useMarketplace();
  const product = products.find((entry) => entry.slug === slug && entry.active);
  const viewed = useRef<string | undefined>(undefined);
  const productId = product?.id;
  const catalogLink = { pathname: "/", search: catalogSearch };
  const { colorId, size } = readFilters(new URLSearchParams(catalogSearch));

  useEffect(() => {
    if (hydrated && productId && viewed.current !== productId) recordView(productId);
    viewed.current = hydrated ? productId : undefined;
  }, [hydrated, productId, recordView]);

  if (!hydrated) {
    return (
      <main id="contenido-marketplace" className="market-container market-product-page" tabIndex={-1} aria-busy="true">
        <p role="status">Cargando producto…</p>
        <div className="market-product-layout">
          <Skeleton className="aspect-square" />
          <div><Skeleton className="mb-4 h-12 w-3/4" /><Skeleton className="h-24" /></div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main id="contenido-marketplace" className="market-container market-empty" tabIndex={-1}>
        <h1 className="market-heading">Producto no disponible</h1>
        <Link className="market-button market-button--primary" to={catalogLink}>Volver al catálogo</Link>
      </main>
    );
  }

  return (
    <main id="contenido-marketplace" className="market-container market-product-page" tabIndex={-1}>
      <nav className="market-breadcrumbs" aria-label="Migas de pan">
        <ol>
          <li><Link to={catalogLink}>Catálogo</Link></li>
          <li>
            <Link to={{ pathname: "/", search: `?tipo=${encodeURIComponent(product.type)}` }}>
              {garmentTypes[product.type]}
            </Link>
          </li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>
      <Link className="market-text-button market-back" to={catalogLink}><span aria-hidden="true">←</span> Volver al catálogo</Link>

      <article className="market-product-layout">
        <ProductGallery key={product.id} product={product} />
        <div className="market-product-info">
          <div className="market-product-meta">
            <span>{garmentTypes[product.type]}</span>
            <ProductBadge label={product.label} />
          </div>
          <h1 className="market-heading">{product.name}</h1>
          <ProductPrice product={product} />
          <p className="market-product-description">{product.description}</p>
          {product.activities.length > 0 && (
            <ul className="market-product-activities" aria-label="Actividades">
              {product.activities.map((activity) => (
                <li key={activity}><Link to={{ pathname: "/", search: `?actividad=${encodeURIComponent(activity)}` }}>{activities[activity]}</Link></li>
              ))}
            </ul>
          )}
          <VariantPicker key={product.id} product={product} preferredColor={colorId} preferredSize={size} addProduct={addProduct} />
          <SizeGuide product={product} />
          {(product.material || product.care.length > 0) && (
            <details className="market-product-disclosure">
              <summary>Material y cuidado</summary>
              {product.material && <p>{product.material}</p>}
              {product.care.length > 0 && <ul>{product.care.map((tip, index) => <li key={`${tip}-${index}`}>{tip}</li>)}</ul>}
            </details>
          )}
          {product.founderNote && (
            <aside className="market-founder">
              <Hanko label="Nota del fundador" />
              <blockquote>{product.founderNote}</blockquote>
            </aside>
          )}
        </div>
      </article>

      <ProductShelf title="También te puede gustar" products={relatedProducts(products, product)} />
      <ProductShelf title="Vistos recientemente" products={recentProducts(products, recentIds, product.id)} />
    </main>
  );
}
