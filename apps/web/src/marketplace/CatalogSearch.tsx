import { filterCatalog } from "@dharma/core";
import type { CatalogFilters, Product } from "@dharma/core";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { garmentTypes } from "./catalog";

type Props = {
  products: readonly Product[];
  filters: CatalogFilters;
  isCatalog: boolean;
  onSearch: (query: string, submit?: boolean) => void;
};

export function CatalogSearch({ products, filters, isCatalog, onSearch }: Props) {
  const optionsId = useId();
  const input = useRef<HTMLInputElement>(null);
  const query = filters.query ?? "";
  const scope = `${isCatalog}:${query}`;
  const [draft, setDraft] = useState({ scope, value: query });
  const [suggestionQuery, setSuggestionQuery] = useState(query);
  const [focused, setFocused] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [composing, setComposing] = useState(false);

  const value = draft.scope === scope || draft.value.trim() === query ? draft.value : query;
  if (draft.scope !== scope) {
    setDraft({ scope, value });
    setHighlighted(-1);
  }
  const term = value.trim();

  useEffect(() => {
    if (composing) return;
    const timer = window.setTimeout(() => {
      setSuggestionQuery(term);
      if (isCatalog && term !== query) onSearch(term);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [composing, isCatalog, onSearch, query, term]);

  const suggestions = focused && term.length >= 2 && suggestionQuery === term
    ? filterCatalog(products, { ...filters, query: suggestionQuery, sort: "relevance" }).slice(0, 5)
    : [];
  const expanded = suggestions.length > 0;

  function submit(text: string) {
    setDraft({ scope, value: text });
    setFocused(false);
    setHighlighted(-1);
    onSearch(text.trim(), true);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (composing) return;
    submit(suggestions[highlighted]?.name ?? value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      setFocused(false);
      setHighlighted(-1);
      return;
    }
    if (!expanded || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    const last = suggestions.length - 1;
    const next = event.key === "ArrowDown"
      ? highlighted >= last ? 0 : highlighted + 1
      : highlighted <= 0 ? last : highlighted - 1;
    setHighlighted(next);
  }

  return (
    <form className="market-search" role="search" onSubmit={onSubmit}>
      <button type="submit" className="market-search__submit" aria-label="Buscar">
        <span className="market-searchmark" aria-hidden="true" />
      </button>
      <input
        ref={input}
        role="combobox"
        aria-label="Buscar en el catálogo"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? optionsId : undefined}
        aria-activedescendant={expanded && suggestions[highlighted] ? `${optionsId}-${highlighted}` : undefined}
        placeholder="Busca una prenda…"
        autoComplete="off"
        maxLength={120}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setHighlighted(-1);
        }}
        onChange={(event) => {
          setDraft({ scope, value: event.target.value });
          setFocused(true);
          setHighlighted(-1);
        }}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button
          type="button"
          className="market-search__clear"
          aria-label="Limpiar búsqueda"
          onClick={() => {
            submit("");
            input.current?.focus({ preventScroll: true });
          }}
        >×</button>
      )}
      {expanded && (
        <ul id={optionsId} className="market-search__options" role="listbox" aria-label="Sugerencias de búsqueda">
          {suggestions.map((product, index) => (
            <li
              id={`${optionsId}-${index}`}
              key={product.id}
              role="option"
              aria-selected={highlighted === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => submit(product.name)}
            >
              <strong>{product.name}</strong>
              <span>{garmentTypes[product.type]}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
