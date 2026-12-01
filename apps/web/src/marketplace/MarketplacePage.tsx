import { filterCatalog, formatCLP } from "@dharma/core";
import { Link } from "react-router-dom";
import { useDharmaStore } from "../tienda";

export default function MarketplacePage() {
  const products = useDharmaStore((s) => s.products);
  const addToCart = useDharmaStore((s) => s.addToCart);

  return (
    <main className="mx-auto grid max-w-6xl grid-cols-2 gap-6 p-8 md:grid-cols-4" aria-label="Catálogo">
      {filterCatalog(products).map((product) => {
        const variant = product.variants[0];
        const image = product.images[0];

        return (
          <article key={product.id} className="border border-border p-4">
            <Link className="block" to={`/producto/${encodeURIComponent(product.slug)}`}>
              {image && (
                <img src={image} alt={product.name} className="aspect-square w-full object-cover" />
              )}
              <h2 className="mt-3 font-display text-lg">{product.name}</h2>
            </Link>
            <p className="text-muted">{formatCLP(product.price)}</p>
            <button
              type="button"
              disabled={!variant || variant.stock === 0}
              className="mt-3 w-full bg-sumi py-2 text-washi disabled:opacity-50"
              onClick={() => variant && addToCart({ productId: product.id, variantId: variant.id, quantity: 1 })}
            >
              Agregar
            </button>
          </article>
        );
      })}
    </main>
  );
}
