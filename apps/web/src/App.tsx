import { products } from "@dharma/core";
import { useDharmaStore } from "./tienda";

export default function App() {
  const carrito = useDharmaStore((s) => s.cart);
  const agregar = useDharmaStore((s) => s.addToCart);
  const reiniciar = useDharmaStore((s) => s.resetDemo);

  const totalItems = carrito.reduce((suma, item) => suma + item.quantity, 0);

  return (
    <div className="min-h-screen bg-washi text-sumi">
      <header className="flex items-center justify-between border-b border-border px-8 py-6">
        <h1 className="font-display text-3xl">
          Dharma <span className="text-shu">動</span>
        </h1>
        <div className="flex items-center gap-4">
          <span>Carrito: {totalItems}</span>
          <button className="border border-sumi px-4 py-2" onClick={reiniciar}>
            Reiniciar demo
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-2 gap-6 p-8 md:grid-cols-4">
        {products.map((producto) => {
          const variante = producto.variants[0];
          return (
            <article key={producto.id} className="border border-border p-4">
              <img
                src={producto.images[0]}
                alt={producto.name}
                className="aspect-square w-full object-cover"
              />
              <h2 className="mt-3 font-display text-lg">{producto.name}</h2>
              <p className="text-muted">${producto.price.toLocaleString("es-CL")}</p>
              <button
                disabled={!variante}
                className="mt-3 w-full bg-sumi py-2 text-washi"
                onClick={() =>
                  variante &&
                  agregar({ productId: producto.id, variantId: variante.id, quantity: 1 } as never)
                }
              >
                Agregar
              </button>
            </article>
          );
        })}
      </main>
    </div>
  );
}