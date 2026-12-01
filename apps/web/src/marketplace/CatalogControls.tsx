import type { CatalogFilters, ProductColor } from "@dharma/core";
import { useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { activities, garmentTypes, productLabels, sizes, sortOptions } from "./catalog";

type ChangeFilters = (changes: CatalogFilters) => void;

export function ActivityBar({ activity, onChange }: { activity: CatalogFilters["activity"]; onChange: ChangeFilters }) {
  return (
    <nav className="market-activities" aria-label="Explorar por actividad">
      <button type="button" aria-pressed={!activity} onClick={() => onChange({ activity: undefined })}>Todas</button>
      {Object.entries(activities).map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={activity === id}
          onClick={() => onChange({ activity: activity === id ? undefined : id as CatalogFilters["activity"] })}
        >{name}</button>
      ))}
    </nav>
  );
}

export function CatalogSort({ sort, onChange }: { sort: CatalogFilters["sort"]; onChange: ChangeFilters }) {
  return (
    <label className="market-sort">
      <span>Ordenar</span>
      <select aria-label="Ordenar por" value={sort ?? "relevance"} onChange={(event) => onChange({ sort: event.target.value as CatalogFilters["sort"] })}>
        {Object.entries(sortOptions).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

export function ColorSwatch({ color }: { color: ProductColor }) {
  const style = { "--swatch": color.hex } as CSSProperties;
  return <span className="market-swatch" aria-hidden="true" style={style} />;
}

function PriceFilter({ filters, onChange }: { filters: CatalogFilters; onChange: ChangeFilters }) {
  const applied = `${filters.minPrice}:${filters.maxPrice}`;
  const [draft, setDraft] = useState({
    applied, min: filters.minPrice?.toString() ?? "", max: filters.maxPrice?.toString() ?? ""
  });
  const [error, setError] = useState("");
  if (draft.applied !== applied) {
    setDraft({ applied, min: filters.minPrice?.toString() ?? "", max: filters.maxPrice?.toString() ?? "" });
    setError("");
  }

  function applyPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minPrice = draft.min === "" ? undefined : Number(draft.min);
    const maxPrice = draft.max === "" ? undefined : Number(draft.max);
    if ((minPrice !== undefined && !Number.isSafeInteger(minPrice)) ||
      (maxPrice !== undefined && !Number.isSafeInteger(maxPrice))) {
      setError("Ingresa montos válidos en pesos.");
      return;
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setError("El precio máximo debe ser mayor o igual al mínimo.");
      return;
    }
    setError("");
    onChange({ minPrice, maxPrice });
  }

  return (
    <form className="market-filter-section" onSubmit={applyPrice} aria-label="Rango de precio">
      <fieldset>
        <legend>Precio (CLP)</legend>
        <div className="market-price-range">
          <label>Mínimo<input name="min" type="number" min="0" inputMode="numeric" value={draft.min} onChange={(event) => setDraft({ ...draft, min: event.target.value })} placeholder="Desde" /></label>
          <label>Máximo<input name="max" type="number" min="0" inputMode="numeric" value={draft.max} onChange={(event) => setDraft({ ...draft, max: event.target.value })} placeholder="Hasta" /></label>
        </div>
        {error && <p className="market-error" role="alert">{error}</p>}
        <button className="market-text-button" type="submit">Aplicar precio</button>
      </fieldset>
    </form>
  );
}

type PanelProps = {
  filters: CatalogFilters;
  colors: ProductColor[];
  onChange: ChangeFilters;
  includeActivity?: boolean;
};

export function FilterPanel({ filters, colors, onChange, includeActivity }: PanelProps) {
  return (
    <div className="market-filter-panel">
      {includeActivity && (
        <label className="market-filter-section market-field">
          Actividad
          <select
            value={filters.activity ?? ""}
            onChange={(event) => onChange({ activity: (event.target.value || undefined) as CatalogFilters["activity"] })}
          >
            <option value="">Todas</option>
            {Object.entries(activities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      )}
      <label className="market-filter-section market-field">
        Tipo de prenda
        <select value={filters.type ?? ""} onChange={(event) => onChange({ type: (event.target.value || undefined) as CatalogFilters["type"] })}>
          <option value="">Todos los tipos</option>
          {Object.entries(garmentTypes).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <fieldset className="market-filter-section">
        <legend>Talla</legend>
        <div className="market-values">
          {Object.entries(sizes).map(([id, name]) => (
            <button
              type="button"
              key={id}
              aria-pressed={filters.size === id}
              aria-label={`Talla ${name}`}
              onClick={() => onChange({ size: filters.size === id ? undefined : id as CatalogFilters["size"] })}
            >{name}</button>
          ))}
        </div>
      </fieldset>
      {colors.length > 0 && (
        <fieldset className="market-filter-section">
          <legend>Color</legend>
          <div className="market-colors">
            {colors.map((color) => (
              <button
                type="button"
                key={color.id}
                className="market-swatch-button"
                aria-label={`Color ${color.name}`}
                title={color.name}
                aria-pressed={filters.colorId === color.id}
                onClick={() => onChange({ colorId: filters.colorId === color.id ? undefined : color.id })}
              ><ColorSwatch color={color} /></button>
            ))}
          </div>
          {filters.colorId && <p className="market-filter-color">{colors.find((color) => color.id === filters.colorId)?.name ?? filters.colorId}</p>}
        </fieldset>
      )}
      <PriceFilter filters={filters} onChange={onChange} />
      <label className="market-filter-section market-field">
        Etiqueta
        <select value={filters.label ?? ""} onChange={(event) => onChange({ label: (event.target.value || undefined) as CatalogFilters["label"] })}>
          <option value="">Todas las etiquetas</option>
          {Object.entries(productLabels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label className="market-filter-section market-check">
        <input type="checkbox" checked={!!filters.inStockOnly} onChange={(event) => onChange({ inStockOnly: event.target.checked })} />
        Solo con stock
      </label>
    </div>
  );
}
