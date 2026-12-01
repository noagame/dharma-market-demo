import { formatCLP } from "@dharma/core";
import { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useDharmaStore } from "../tienda";

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const product = useDharmaStore((s) => s.products.find((entry) => entry.slug === slug && entry.active));
  const addToCart = useDharmaStore((s) => s.addToCart);
  const addEvent = useDharmaStore((s) => s.addEvent);
  const viewedProduct = useRef<string>(undefined);
  const productId = product?.id;

  useEffect(() => {
    if (productId && viewedProduct.current !== productId) {
      const timestamp = new Date().toISOString();
      const userId = useDharmaStore.getState().user?.id;
      addEvent({
        id: `view-${productId}-${timestamp}`,
        type: "view",
        productId,
        timestamp,
        source: "organic",
        ...(userId ? { userId } : {})
      });
    }
    viewedProduct.current = productId;
  }, [addEvent, productId]);

  if (!product) {
    return (
      <main className="mx-auto max-w-6xl space-y-4 p-8">
        <h1 className="font-display text-2xl">Producto no disponible</h1>
        <Link className="underline" to="/">Volver al catálogo</Link>
      </main>
    );
  }

  const image = product.images[0];
  const variant = product.variants[0];

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-8">
      <Link className="underline" to="/">Volver al catálogo</Link>
      <article className="grid gap-8 md:grid-cols-2">
        {image && <img src={image} alt={product.name} className="aspect-square w-full object-cover" />}
        <div className="space-y-3">
          <h1 className="font-display text-3xl">{product.name}</h1>
          <p className="text-muted">{formatCLP(product.price)}</p>
          <p>{product.description}</p>
          <p>{product.material}</p>
          <button
            type="button"
            className="bg-sumi px-6 py-2 text-washi disabled:opacity-50"
            disabled={!variant || variant.stock === 0}
            onClick={() => variant && addToCart({ productId: product.id, variantId: variant.id, quantity: 1 })}
          >
            Agregar
          </button>
        </div>
      </article>
    </main>
  );
}
