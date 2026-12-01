import { formatCLP } from "@dharma/core";
import type { Product } from "@dharma/core";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { useDharmaStore } from "../tienda";
import {
  Cell, Dialog, EmptyState, Field, fieldClass, outlineLinkClass, PageHeading, primaryLinkClass, Table
} from "./AdminUi";
import type { Notify } from "./AdminUi";
import { formatNumber, productTypes, searchKey } from "./admin-utils";

export default function ProductsPage({ notify }: { notify: Notify }) {
  const products = useDharmaStore((state) => state.products);
  const setProductActive = useDharmaStore((state) => state.setProductActive);
  const deleteProduct = useDharmaStore((state) => state.deleteProduct);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [archive, setArchive] = useState<Product | null>(null);
  const needle = searchKey(query);
  const visible = [...products].reverse().filter((product) =>
    (status === "all" || product.active === (status === "active")) &&
    searchKey([product.name, product.id, productTypes[product.type], product.material].join(" ")).includes(needle)
  );

  function archiveProduct(product: Product) {
    if (deleteProduct(product.id)) notify("Producto archivado.");
    else notify("No se pudo archivar el producto.", "error");
    setArchive(null);
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Productos"
        description="Edita el catálogo y controla qué productos aparecen en la tienda."
        action={<Link className={primaryLinkClass} to="/admin/productos/nuevo">Crear producto</Link>}
      />
      <div className="grid items-end gap-4 rounded-brand border border-border bg-white p-4 sm:grid-cols-[minmax(0,24rem)_minmax(10rem,13rem)]">
        <Field label="Buscar productos">
          <input type="search" className={fieldClass} placeholder="Nombre, tipo o código" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Field label="Estado de venta">
          <select className={fieldClass} value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Todos</option>
            <option value="active">En venta</option>
            <option value="archived">Archivados</option>
          </select>
        </Field>
      </div>
      <p className="text-sm text-indigo" aria-live="polite">{visible.length} {visible.length === 1 ? "producto" : "productos"}</p>
      {visible.length ? (
        <Table label="Catálogo de productos" columns={["Producto", "Precio", "Stock", "Estado", "Acciones"]}>
          {visible.map((product) => {
            const image = product.images[0];
            const stock = product.variants.reduce((units, variant) => units + variant.stock, 0);
            return (
              <tr role="row" key={product.id}>
                <Cell>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-brand bg-washi">
                      {image && <img alt="" src={image} loading="lazy" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 break-words">
                      <p className="font-semibold">{product.name}</p>
                      <p className="mt-0.5 text-xs text-indigo">{productTypes[product.type]}</p>
                    </div>
                  </div>
                </Cell>
                <Cell label="Precio" className="tabular-nums">
                  <div>
                    <span>{formatCLP(product.price)}</span>
                    {product.previousPrice !== undefined && (
                      <del className="block text-xs text-indigo">
                        <span className="sr-only">Precio anterior </span>
                        {formatCLP(product.previousPrice)}
                      </del>
                    )}
                  </div>
                </Cell>
                <Cell label="Stock" className="tabular-nums">{formatNumber(stock)}</Cell>
                <Cell label="Estado">
                  <span className={"w-fit rounded-brand px-2 py-1 text-xs font-medium " + (
                    product.active ? "bg-indigo/10 text-indigo" : "bg-washi text-sumi"
                  )}>{product.active ? "En venta" : "Archivado"}</span>
                </Cell>
                <Cell>
                  <div className="flex flex-wrap gap-2">
                    <Link className={outlineLinkClass} to={"/admin/productos/" + encodeURIComponent(product.id) + "/editar"} aria-label={"Editar " + product.name}>Editar</Link>
                    {product.active ? (
                      <Button type="button" variant="ghost" className="!px-3 text-shu" aria-label={"Archivar " + product.name} onClick={() => setArchive(product)}>Archivar</Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        className="!px-3"
                        aria-label={"Activar " + product.name + " para la venta"}
                        onClick={() => {
                          if (setProductActive(product.id, true)) notify("Producto en venta.");
                          else notify("No se pudo activar el producto.", "error");
                        }}
                      >Activar venta</Button>
                    )}
                  </div>
                </Cell>
              </tr>
            );
          })}
        </Table>
      ) : <EmptyState>No se encontraron productos. Cambia la búsqueda o el filtro de estado.</EmptyState>}
      {archive && (
        <Dialog title="Archivar producto" onClose={() => setArchive(null)}>
          <p className="text-sm leading-relaxed"><strong>{archive.name}</strong> dejará de aparecer en la tienda. Podrás volver a ponerlo en venta desde esta pantalla.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setArchive(null)}>Cancelar</Button>
            <Button type="button" onClick={() => archiveProduct(archive)}>Confirmar archivo</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
