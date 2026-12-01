import { formatCLP } from "@dharma/core";
import type { OrderStatus, Product } from "@dharma/core";
import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Button } from "../components/ui/Button";
import { useDharmaStore } from "../tienda";
import { dateInUtc, formatDate, formatNumber, formatSize } from "./admin-utils";
import { Cell, EmptyState, Field, fieldClass, PageHeading, Table } from "./AdminUi";
import type { Notify } from "./AdminUi";
import { downloadHistoryCsv } from "./history-csv";

const statusLabels: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  preparando: "Preparando",
  despachado: "Despachado",
  entregado: "Entregado",
  cancelado: "Cancelado",
  devuelto: "Devuelto"
};

const tabs = [
  { id: "ventas", label: "Ventas" },
  { id: "compras", label: "Compras" }
] as const;
type HistoryTab = typeof tabs[number]["id"];

function variantDescription(product: Product | undefined, variantId: string) {
  const variant = product?.variants.find(({ id }) => id === variantId);
  if (!variant) return "Variante anterior";
  const color = product?.colors.find(({ id }) => id === variant.colorId)?.name;
  return [color, "Talla " + formatSize(variant.size)].filter(Boolean).join(" · ");
}

export default function HistoryPage({ notify }: { notify: Notify }) {
  const orders = useDharmaStore((state) => state.orders);
  const purchases = useDharmaStore((state) => state.purchases);
  const products = useDharmaStore((state) => state.products);
  const user = useDharmaStore((state) => state.user);
  const updateOrderStatus = useDharmaStore((state) => state.updateOrderStatus);
  const [tab, setTab] = useState<HistoryTab>("ventas");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const tabButtons = useRef<Partial<Record<HistoryTab, HTMLButtonElement>>>({});
  const productMap = new Map(products.map((product) => [product.id, product]));
  const invalidRange = Boolean(from && to && from > to);
  const salesTab = tab === "ventas";

  function filterByDate<T extends { createdAt: string }>(entries: readonly T[]): T[] {
    if (invalidRange) return [];
    return entries.filter(({ createdAt }) => {
      const date = dateInUtc(createdAt);
      return date && (!from || date >= from) && (!to || date <= to);
    }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  const sales = filterByDate(orders);
  const restocks = filterByDate(purchases);
  const noResults = salesTab ? !sales.length : !restocks.length;

  function customerName(customerId: string) {
    if (user?.id === customerId) return user.name || customerId;
    if (customerId === "guest") return "Invitado";
    const seed = /^seed-user-(\d+)$/.exec(customerId);
    return seed ? "Cliente demo " + seed[1] : customerId;
  }

  function productName(productId: string) {
    return productMap.get(productId)?.name ?? productId;
  }

  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let next: HistoryTab;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        next = salesTab ? "compras" : "ventas";
        break;
      case "Home":
        next = "ventas";
        break;
      case "End":
        next = "compras";
        break;
      default:
        return;
    }
    event.preventDefault();
    setTab(next);
    tabButtons.current[next]?.focus();
  }

  function exportCsv() {
    const filename = "dharma-" + tab + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    if (salesTab) {
      downloadHistoryCsv(filename, ["Pedido", "Fecha (UTC)", "Cliente", "Productos", "Total (CLP)", "Estado"], sales.map((order) => [
        order.number,
        order.createdAt,
        customerName(order.customerId),
        order.items.map((item) => item.quantity + " × " + productName(item.productId) + " (" + variantDescription(productMap.get(item.productId), item.variantId) + ")").join(" | "),
        order.total,
        statusLabels[order.status]
      ]));
    } else {
      downloadHistoryCsv(filename, [
        "Compra", "Fecha (UTC)", "Producto", "Variante", "Proveedor", "Cantidad", "Costo unitario (CLP)", "Total (CLP)", "Nota"
      ], restocks.map((purchase) => [
        purchase.id,
        purchase.createdAt,
        productName(purchase.productId),
        variantDescription(productMap.get(purchase.productId), purchase.variantId),
        purchase.supplier,
        purchase.quantity,
        purchase.unitCost,
        purchase.unitCost === null ? null : purchase.quantity * purchase.unitCost,
        purchase.note ?? null
      ]));
    }
    notify("CSV descargado.");
  }

  return (
    <div className="space-y-5">
      <PageHeading title="Historial" description="Consulta pedidos y reposiciones, y exporta los movimientos filtrados." />
      <div role="tablist" aria-label="Tipo de movimiento" className="flex gap-4 border-b border-border">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={"tab-historial-" + id}
            aria-selected={tab === id}
            aria-controls={"panel-historial-" + id}
            tabIndex={tab === id ? 0 : -1}
            ref={(element) => { if (element) tabButtons.current[id] = element; }}
            onClick={() => setTab(id)}
            onKeyDown={keyDown}
            className={"min-h-11 border-b-2 px-4 text-sm font-medium " + (tab === id ? "border-shu text-sumi" : "border-transparent text-indigo hover:border-stone")}
          >{label}</button>
        ))}
      </div>
      {tabs.filter(({ id }) => id !== tab).map(({ id }) => (
        <div key={id} id={"panel-historial-" + id} role="tabpanel" aria-labelledby={"tab-historial-" + id} hidden />
      ))}
      <div role="tabpanel" id={"panel-historial-" + tab} aria-labelledby={"tab-historial-" + tab} className="space-y-5">
        <div className="flex flex-wrap items-end gap-4 rounded-brand border border-border bg-white p-4">
          <Field label="Desde (UTC)">
            <input className={fieldClass + " min-w-36"} type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field label="Hasta (UTC)">
            <input className={fieldClass + " min-w-36"} type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </Field>
          {(from || to) && <Button type="button" variant="ghost" className="!px-3" onClick={() => { setFrom(""); setTo(""); }}>Limpiar fechas</Button>}
          <Button type="button" variant="outline" className="sm:ml-auto" disabled={noResults} onClick={exportCsv}>Exportar CSV</Button>
          {invalidRange && <p role="alert" className="w-full text-sm text-shu">La fecha inicial debe ser anterior o igual a la fecha final.</p>}
        </div>
        {invalidRange ? null : noResults ? (
          <EmptyState>{salesTab ? "No hay ventas en el rango seleccionado." : "No hay compras en el rango seleccionado."}</EmptyState>
        ) : salesTab ? (
          <Table columns={["Pedido", "Fecha", "Cliente", "Artículos", "Total", "Estado"]} label="Historial de ventas">
            {sales.map((order) => (
              <tr role="row" key={order.id}>
                <Cell><span className="break-all font-semibold">{order.number}</span></Cell>
                <Cell label="Fecha" className="whitespace-nowrap">{formatDate(new Date(order.createdAt))}</Cell>
                <Cell label="Cliente" className="break-all">{customerName(order.customerId)}</Cell>
                <Cell label="Artículos">
                  <ul className="space-y-1">
                    {order.items.map((item, index) => (
                      <li key={item.variantId + "-" + index} className="break-words">{formatNumber(item.quantity)} × {productName(item.productId)}
                        <span className="block text-xs text-indigo">{variantDescription(productMap.get(item.productId), item.variantId)}</span>
                      </li>
                    ))}
                  </ul>
                </Cell>
                <Cell label="Total" className="tabular-nums">{formatCLP(order.total)}</Cell>
                <Cell label="Estado">
                  <select
                    className={fieldClass}
                    aria-label={"Estado del pedido " + order.number}
                    value={order.status}
                    onChange={(event) => {
                      updateOrderStatus(order.id, event.target.value as OrderStatus);
                      notify("Estado del pedido actualizado.");
                    }}
                  >
                    {Object.entries(statusLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </Cell>
              </tr>
            ))}
          </Table>
        ) : (
          <Table columns={["Producto", "Fecha", "Proveedor", "Cantidad", "Costo unitario", "Total", "Nota"]} label="Historial de compras">
            {restocks.map((purchase) => (
              <tr role="row" key={purchase.id}>
                <Cell>
                  <span className="break-words font-semibold">{productName(purchase.productId)}</span>
                  <span className="block text-xs text-indigo">{variantDescription(productMap.get(purchase.productId), purchase.variantId)}</span>
                </Cell>
                <Cell label="Fecha" className="whitespace-nowrap">{formatDate(new Date(purchase.createdAt))}</Cell>
                <Cell label="Proveedor" className="break-words">{purchase.supplier ?? "Sin proveedor"}</Cell>
                <Cell label="Cantidad" className="tabular-nums">{formatNumber(purchase.quantity)}</Cell>
                <Cell label="Costo unitario" className="tabular-nums">{purchase.unitCost === null ? "—" : formatCLP(purchase.unitCost)}</Cell>
                <Cell label="Total" className="tabular-nums">{purchase.unitCost === null ? "—" : formatCLP(purchase.quantity * purchase.unitCost)}</Cell>
                <Cell label="Nota" className="break-all">{purchase.note ?? "—"}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </div>
  );
}
