import {
  formatCLP, getConversionRate, getInventoryValue, getLowStockProducts,
  getSalesByDay, getSalesKpis, getTopProducts
} from "@dharma/core";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui/Card";
import { useDharmaStore } from "../tienda";
import { EmptyState, Field, fieldClass, PageHeading } from "./AdminUi";
import { dateInUtc, formatNumber, readThreshold } from "./admin-utils";

const shortDate = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", timeZone: "UTC" }).format;
const percent = new Intl.NumberFormat("es-CL", { style: "percent", maximumFractionDigits: 1 }).format;

function periodDates(days: number) {
  const date = new Date();
  return Array.from({ length: days }, (_, index) => {
    const utcDate = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - days + index + 1);
    return new Date(utcDate).toISOString().slice(0, 10);
  });
}

function SalesChart({ sales }: { sales: { date: string; total: number }[] }) {
  const maximum = Math.max(...sales.map(({ total }) => total));
  if (!maximum) return <EmptyState>No hay ventas en este periodo.</EmptyState>;

  const width = 600;
  const height = 140;
  const barWidth = width / sales.length;
  const roundedMaximum = Math.ceil(maximum / 10000) * 10000;

  return (
    <figure>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <div aria-hidden="true" className="flex h-36 flex-col justify-between text-[11px] tabular-nums text-indigo sm:h-48">
          <span>{formatCLP(roundedMaximum)}</span>
          <span>{formatCLP(roundedMaximum / 2)}</span>
          <span>{formatCLP(0)}</span>
        </div>
        <div className="min-w-0">
          <svg
            aria-hidden="true"
            viewBox={"0 0 " + width + " " + height}
            preserveAspectRatio="none"
            className="mt-1.5 h-32 w-full overflow-visible sm:h-44"
          >
            {[0, height / 2, height].map((y) => (
              <line key={y} x1={0} x2={width} y1={y} y2={y} stroke="var(--color-border)" vectorEffect="non-scaling-stroke" />
            ))}
            {sales.map(({ date, total }, index) => {
              const barHeight = height * total / roundedMaximum;
              return (
                <rect
                  key={date}
                  x={(index + .14) * barWidth}
                  y={height - barHeight}
                  width={barWidth * .72}
                  height={barHeight}
                  fill="var(--color-indigo)"
                >
                  <title>{shortDate(new Date(date))} · {formatCLP(total)}</title>
                </rect>
              );
            })}
          </svg>
          <div className="mt-2 flex justify-between text-[11px] text-indigo" aria-hidden="true">
            {[0, Math.floor(sales.length / 2), sales.length - 1].map((index) => (
              <span key={index}>{shortDate(new Date(sales[index].date))}</span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-4 border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer text-indigo">Ver importes por día</summary>
        <dl className="mt-3 grid max-h-48 gap-1 overflow-y-auto pr-3">
          {sales.map(({ date, total }) => (
            <div key={date} className="flex justify-between gap-3">
              <dt>{shortDate(new Date(date))}</dt><dd>{formatCLP(total)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </figure>
  );
}

export default function DashboardPage() {
  const [period, setPeriod] = useState(30);
  const products = useDharmaStore((state) => state.products);
  const orders = useDharmaStore((state) => state.orders);
  const events = useDharmaStore((state) => state.events);
  const dates = periodDates(period);
  const dateSet = new Set(dates);
  const periodOrders = orders.filter((order) => dateSet.has(dateInUtc(order.createdAt)));
  const periodEvents = events.filter((event) => dateSet.has(dateInUtc(event.timestamp)));
  const { totalSales, orderCount, averageTicket, unitsSold } = getSalesKpis(periodOrders);
  const threshold = readThreshold();
  const lowStock = getLowStockProducts(products, threshold);
  const salesByDay = new Map(getSalesByDay(periodOrders).map(({ date, totalSales }) => [date, totalSales]));
  const sales = dates.map((date) => ({ date, total: salesByDay.get(date) ?? 0 }));
  const top = getTopProducts(periodOrders);
  const productNames = new Map(products.map(({ id, name }) => [id, name]));
  const metrics = [
    { label: "Ventas totales", value: formatCLP(totalSales), primary: true },
    { label: "Pedidos", value: formatNumber(orderCount) },
    { label: "Ticket promedio", value: formatCLP(averageTicket) },
    { label: "Unidades vendidas", value: formatNumber(unitsSold) },
    { label: "Conversión aproximada", value: percent(getConversionRate(periodEvents) / 100), detail: "Compras respecto de vistas" },
    { label: "Valor de inventario", value: formatCLP(getInventoryValue(products)), detail: "Stock actual a precio de venta" },
    { label: "Productos con stock bajo", value: formatNumber(lowStock.length), detail: "Variantes con " + threshold + " unidades o menos" }
  ];

  return (
    <div className="space-y-7">
      <PageHeading
        title="Resumen de la tienda"
        description="Ventas del periodo y estado actual del inventario."
        action={
          <Field label="Periodo">
            <select className={fieldClass + " min-w-35"} value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
              <option value={7}>Últimos 7 días</option>
              <option value={30}>Últimos 30 días</option>
              <option value={60}>Últimos 60 días</option>
            </select>
          </Field>
        }
      />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {metrics.map(({ label, value, primary, detail }) => (
          <div
            key={label}
            className={"min-w-0 rounded-brand border p-3.5 sm:p-5 " + (
              primary ? "border-indigo bg-indigo text-washi" : "border-border bg-white text-sumi"
            )}
          >
            <dt className="text-sm font-medium">{label}</dt>
            <dd className="mt-2 break-words font-display text-2xl tabular-nums sm:text-3xl">{value}</dd>
            {detail && <dd className="mt-2 text-xs text-indigo">{detail}</dd>}
            {label === "Productos con stock bajo" && (
              <dd><Link className="mt-2 inline-block text-xs text-shu underline underline-offset-4" to="/admin/inventario?stock=bajo">Ver alertas</Link></dd>
            )}
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="p-4 sm:p-6">
          <h2 className="mb-5 font-display text-2xl">Ventas por día</h2>
          <SalesChart sales={sales} />
        </Card>
        <Card className="p-4 sm:p-6">
          <h2 className="mb-4 font-display text-2xl">Productos más vendidos</h2>
          {top.length ? (
            <ol className="divide-y divide-border">
              {top.map(({ productId, unitsSold }) => (
                <li key={productId} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>{productNames.get(productId) ?? productId}</span>
                  <span className="shrink-0 tabular-nums text-indigo">{formatNumber(unitsSold)} {unitsSold === 1 ? "unidad" : "unidades"}</span>
                </li>
              ))}
            </ol>
          ) : <EmptyState>No hay productos vendidos en este periodo.</EmptyState>}
        </Card>
      </div>
    </div>
  );
}
