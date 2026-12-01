import type { Product, Variant } from "@dharma/core";
import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { useDharmaStore } from "../tienda";
import { formatNumber, formatSize, parseCLP, readThreshold, saveThreshold, searchKey } from "./admin-utils";
import { Cell, Dialog, EmptyState, Field, fieldClass, PageHeading, Table } from "./AdminUi";
import type { Notify } from "./AdminUi";

type InventoryRow = {
  product: Product;
  variant: Variant;
  colorName: string;
  colorHex?: string;
};

const pageSize = 12;

function RestockDialog({ row, onClose, notify }: { row: InventoryRow; onClose: () => void; notify: Notify }) {
  const addStock = useDharmaStore((state) => state.addStock);
  const [error, setError] = useState("");

  function restock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const quantity = Number(data.get("quantity"));
    const cost = String(data.get("unitCost") ?? "").trim();
    const unitCost = cost ? parseCLP(cost) : undefined;
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setError("Ingresa una cantidad entera mayor que cero.");
      return;
    }
    if (unitCost !== undefined && (!Number.isSafeInteger(unitCost) || unitCost < 0)) {
      setError("Ingresa un costo en pesos chilenos enteros, desde $0.");
      return;
    }

    const purchase = addStock(row.variant.id, quantity, {
      unitCost,
      supplier: String(data.get("supplier") ?? "").trim(),
      note: String(data.get("note") ?? "").trim()
    });
    if (!purchase) {
      setError("No se pudo registrar la reposición. Revisa la cantidad y la variante.");
      return;
    }
    onClose();
    notify("Reposición guardada en el historial de compras.");
  }

  return (
    <Dialog title="Reponer stock" onClose={onClose}>
      <p className="mb-4 text-sm text-indigo">{row.product.name} · {row.colorName} · Talla {formatSize(row.variant.size)}</p>
      <form className="grid gap-4" onSubmit={restock}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Cantidad a reponer">
            <input className={fieldClass} name="quantity" type="number" min="1" step="1" required />
          </Field>
          <Field label="Costo unitario (CLP)" hint="Opcional">
            <input className={fieldClass} name="unitCost" inputMode="numeric" placeholder="$8.990" />
          </Field>
        </div>
        <Field label="Proveedor" hint="Opcional">
          <input className={fieldClass} name="supplier" />
        </Field>
        <Field label="Nota" hint="Opcional">
          <textarea className={fieldClass} name="note" rows={2} />
        </Field>
        {error && <p role="alert" className="text-sm text-shu">{error}</p>}
        <Button type="submit" className="justify-self-end">Registrar reposición</Button>
      </form>
    </Dialog>
  );
}

function StockAdjustment({ row, onSave }: { row: InventoryRow; onSave: (quantity: number) => boolean }) {
  const { product, variant, colorName } = row;
  const [draft, setDraft] = useState<{ value: string; stock: number } | null>(null);
  const name = product.name + ", " + colorName + ", talla " + formatSize(variant.size);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const quantity = Number(new FormData(event.currentTarget).get("stock"));
        if (onSave(quantity)) setDraft(null);
      }}
      className="flex items-center gap-1"
    >
      <input
        aria-label={"Ajustar stock de " + name}
        className={fieldClass + " !w-19 !px-2 tabular-nums"}
        name="stock"
        type="number"
        min="0"
        step="1"
        value={draft?.stock === variant.stock ? draft.value : variant.stock}
        onChange={(event) => setDraft({ value: event.target.value, stock: variant.stock })}
        required
      />
      <Button type="submit" variant="outline" className="!px-3" aria-label={"Guardar stock de " + name}>Guardar</Button>
    </form>
  );
}

export default function InventoryPage({ notify }: { notify: Notify }) {
  const products = useDharmaStore((state) => state.products);
  const setVariantStock = useDharmaStore((state) => state.setVariantStock);
  const [threshold, setThreshold] = useState(readThreshold);
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const [currentPage, setCurrentPage] = useState(0);
  const [restock, setRestock] = useState<InventoryRow | null>(null);
  const lowOnly = params.get("stock") === "bajo";
  const needle = searchKey(search);
  const rows = [...products].reverse().flatMap((product) =>
    product.variants.map((variant): InventoryRow => {
      const color = product.colors.find(({ id }) => id === variant.colorId);
      return { product, variant, colorName: color?.name ?? variant.colorId, colorHex: color?.hex };
    })
  );
  const lowCount = rows.filter(({ product, variant }) => product.active && variant.stock <= threshold).length;
  const filtered = rows.filter(({ product, variant, colorName }) =>
    (!lowOnly || (product.active && variant.stock <= threshold)) &&
    searchKey([product.name, product.id, colorName, formatSize(variant.size)].join(" ")).includes(needle)
  );
  const page = Math.min(currentPage, Math.max(0, Math.ceil(filtered.length / pageSize) - 1));
  const pageRows = filtered.slice(page * pageSize, (page + 1) * pageSize);

  function updateThreshold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(new FormData(event.currentTarget).get("threshold"));
    if (!Number.isSafeInteger(amount) || amount < 0) {
      notify("El umbral debe ser un número entero desde cero.", "error");
      return;
    }
    saveThreshold(amount);
    setThreshold(amount);
    setCurrentPage(0);
    notify("Umbral de stock bajo actualizado.");
  }

  function updateStock(quantity: number, row: InventoryRow) {
    if (quantity === row.variant.stock) return true;
    if (setVariantStock(row.variant.id, quantity)) {
      notify("Stock actualizado.");
      return true;
    }
    notify("No se pudo actualizar el stock. Ingresa una cantidad entera desde cero.", "error");
    return false;
  }

  return (
    <div className="space-y-5">
      <PageHeading title="Inventario" description="Corrige existencias por variante o registra una compra a proveedor." />
      <div className="grid items-end gap-4 rounded-brand border border-border bg-white p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]">
        <Field label="Buscar variantes">
          <input
            className={fieldClass}
            type="search"
            placeholder="Producto, color o talla"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setCurrentPage(0); }}
          />
        </Field>
        <Field label="Existencias">
          <select
            className={fieldClass}
            value={lowOnly ? "bajo" : "todas"}
            onChange={(event) => {
              setParams(event.target.value === "bajo" ? { stock: "bajo" } : {}, { replace: true });
              setCurrentPage(0);
            }}
          >
            <option value="todas">Todas las variantes</option>
            <option value="bajo">Solo alertas de stock bajo</option>
          </select>
        </Field>
        <form onSubmit={updateThreshold} className="flex flex-wrap items-end gap-2">
          <div className="min-w-36 flex-1">
            <Field label="Umbral de stock bajo">
              <input className={fieldClass + " max-w-44"} type="number" name="threshold" min="0" step="1" defaultValue={threshold} required />
            </Field>
          </div>
          <Button variant="outline" type="submit">Guardar umbral</Button>
        </form>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm" aria-live="polite">
        <p className="text-indigo">{formatNumber(filtered.length)} {filtered.length === 1 ? "variante" : "variantes"}</p>
        <p className={lowCount ? "text-shu" : "text-indigo"}>
          {lowCount ? formatNumber(lowCount) + (lowCount === 1 ? " variante en alerta" : " variantes en alerta") : "Sin alertas de stock bajo"}
        </p>
      </div>
      {pageRows.length ? (
        <Table label="Inventario por variante" columns={["Producto", "Color", "Talla", "Stock actual", "Acciones"]}>
          {pageRows.map((row) => {
            const { product, variant, colorName, colorHex } = row;
            const low = product.active && variant.stock <= threshold;
            return (
              <tr role="row" key={variant.id}>
                <Cell>
                  <p className="break-words font-semibold">{product.name}</p>
                  {!product.active && <span className="text-xs text-indigo">Archivado</span>}
                </Cell>
                <Cell label="Color">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    {colorHex && <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 rounded-full border border-border" style={{ backgroundColor: colorHex }} />}
                    <span className="break-words">{colorName}</span>
                  </span>
                </Cell>
                <Cell label="Talla">{formatSize(variant.size)}</Cell>
                <Cell label="Stock actual">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums">{formatNumber(variant.stock)}</span>
                    {low && <span className="rounded-brand bg-shu/10 px-2 py-1 text-xs font-medium text-shu">Stock bajo</span>}
                  </div>
                </Cell>
                <Cell>
                  <div className="flex flex-wrap items-center gap-2">
                    <StockAdjustment row={row} onSave={(quantity) => updateStock(quantity, row)} />
                    <Button type="button" variant="ghost" className="!px-3" aria-label={"Reponer " + product.name + ", " + colorName + ", talla " + formatSize(variant.size)} onClick={() => setRestock(row)}>Reponer</Button>
                  </div>
                </Cell>
              </tr>
            );
          })}
        </Table>
      ) : <EmptyState>{lowOnly ? "No hay alertas para las variantes que coinciden con la búsqueda." : "No se encontraron variantes. Prueba con otra búsqueda."}</EmptyState>}
      {filtered.length > pageSize && (
        <nav aria-label="Páginas de inventario" className="flex flex-wrap items-center justify-end gap-3">
          <p className="text-sm text-indigo" aria-live="polite">{page * pageSize + 1}–{Math.min((page + 1) * pageSize, filtered.length)} de {formatNumber(filtered.length)}</p>
          <Button type="button" variant="outline" className="!px-3" disabled={page === 0} onClick={() => setCurrentPage(page - 1)}>Anterior</Button>
          <Button type="button" variant="outline" className="!px-3" disabled={(page + 1) * pageSize >= filtered.length} onClick={() => setCurrentPage(page + 1)}>Siguiente</Button>
        </nav>
      )}
      {restock && <RestockDialog row={restock} onClose={() => setRestock(null)} notify={notify} />}
    </div>
  );
}
