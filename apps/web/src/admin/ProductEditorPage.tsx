import { formatCLP, getVariantId } from "@dharma/core";
import type { Activity, Product, ProductInput, ProductLabel, ProductMeasurement, ProductType } from "@dharma/core";
import { useRef, useState } from "react";
import type { FormEvent, FocusEvent, KeyboardEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useDharmaStore } from "../tienda";
import { activities, formatSize, parseCLP, productLabels, productTypes, searchKey, sizes } from "./admin-utils";
import { Field, fieldClass, outlineLinkClass, PageHeading } from "./AdminUi";
import type { Notify } from "./AdminUi";
import { hasImageStorageSpace } from "./product-photos";
import ProductPhotos from "./ProductPhotos";

const measurements = [
  ["chest", "Pecho"],
  ["waist", "Cintura"],
  ["hip", "Cadera"],
  ["length", "Largo"]
] as const;

function slugFrom(value: string) {
  return searchKey(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function unusedSlug(base: string, products: readonly Product[]) {
  const used = new Set(products.map(({ slug }) => slug));
  let candidate = base;
  for (let suffix = 2; used.has(candidate); suffix++) candidate = base + "-" + suffix;
  return candidate;
}

function formatPriceField(event: FocusEvent<HTMLInputElement>) {
  const amount = parseCLP(event.currentTarget.value);
  if (Number.isSafeInteger(amount) && amount > 0) event.currentTarget.value = formatCLP(amount);
}

function ProductForm({ product, notify }: { product?: Product; notify: Notify }) {
  const [selectedSizes, setSelectedSizes] = useState(product?.sizes ?? []);
  const [colors, setColors] = useState(product?.colors ?? []);
  const [colorName, setColorName] = useState("");
  const [colorHex, setColorHex] = useState("#242424");
  const [images, setImages] = useState(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [colorError, setColorError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const navigate = useNavigate();

  function addColor() {
    const name = colorName.trim();
    if (!name) {
      setColorError("Ingresa el nombre del color.");
      return;
    }
    if (colors.some((color) => searchKey(color.name) === searchKey(name))) {
      setColorError("Ya agregaste un color con ese nombre.");
      return;
    }
    // Recupera el ID de un color que se quitó y se volvió a agregar en esta edición.
    const original = product?.colors.find((color) => searchKey(color.name) === searchKey(name));
    const catalogColor = useDharmaStore.getState().products
      .flatMap((entry) => entry.colors)
      .find((color) => searchKey(color.name) === searchKey(name) && color.hex.toLowerCase() === colorHex.toLowerCase());
    const id = original?.id ?? catalogColor?.id ?? crypto.randomUUID();
    setColors([...colors, { id, name, hex: colorHex }]);
    setColorName("");
    setColorError("");
  }

  function colorKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      addColor();
    }
  }

  function showError(message: string) {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const name = value("name");
    const price = parseCLP(value("price"));
    const previousPrice = value("previousPrice") ? parseCLP(value("previousPrice")) : undefined;
    if (!name) return showError("Ingresa el nombre del producto.");
    if (!Number.isSafeInteger(price) || price <= 0 ||
        (previousPrice !== undefined && (!Number.isSafeInteger(previousPrice) || previousPrice <= 0))) {
      return showError("Ingresa precios en pesos chilenos enteros mayores que cero.");
    }
    if (!selectedSizes.length || !colors.length) return showError("Agrega al menos una talla y un color.");

    const catalog = useDharmaStore.getState();
    const current = catalog.products.find(({ id }) => id === product?.id);
    if (product && !current) return showError("El producto ya no está disponible para editar.");
    if (!hasImageStorageSpace([
      ...catalog.products.filter(({ id }) => id !== current?.id).flatMap((entry) => entry.images),
      ...images
    ])) {
      return showError("El catálogo alcanzó el límite local de fotos. Usa una URL o libera espacio al quitar fotos subidas.");
    }

    const variants = colors.flatMap(({ id: colorId }) => selectedSizes.flatMap((size) => {
      if (!current) return [{ colorId, size, stock: 0 }];
      const variant = current.variants.find(({ id }) => id === getVariantId(current.id, colorId, size));
      if (variant) return [variant];
      if (current.sizes.includes(size) && current.colors.some(({ id }) => id === colorId)) return [];
      return [{ colorId, size, stock: 0 }];
    }));

    const sizeMeasurements = selectedSizes.flatMap((size) => {
      const entry: ProductMeasurement = { size };
      for (const [key] of measurements) {
        const measurement = value(size + "-" + key);
        if (measurement) entry[key] = Number(measurement);
      }
      return Object.keys(entry).length > 1 ? [entry] : [];
    });

    const fields = {
      name,
      active: data.has("active"),
      description: value("description"),
      type: value("type") as ProductType,
      activities: data.getAll("activities") as Activity[],
      material: value("material"),
      label: value("label") as ProductLabel,
      price,
      previousPrice,
      colors,
      sizes: selectedSizes,
      variants,
      measurements: sizeMeasurements,
      images
    };

    let saved;
    if (current) {
      saved = catalog.updateProduct(current.id, fields);
    } else {
      const input: ProductInput = {
        ...fields,
        slug: unusedSlug(slugFrom(name) || "producto", catalog.products),
        care: [],
        founderNote: "",
        featured: false,
        popularBase: 0,
        rating: 0,
        reviewCount: 0
      };
      saved = catalog.createProduct(input);
    }

    if (!saved) return showError("No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.");
    notify(current ? "Cambios del producto guardados." : "Producto creado.");
    void navigate("/admin/productos");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link className="inline-flex min-h-11 items-center text-sm text-indigo underline underline-offset-4" to="/admin/productos">← Volver a productos</Link>
      <PageHeading
        title={product ? "Editar producto" : "Crear producto"}
        description={product ? product.name : "Completa la ficha y repón las unidades desde Inventario."}
      />
      <form onSubmit={save} className="space-y-4">
        <Card className="grid gap-x-5 gap-y-4 p-4 sm:grid-cols-2 sm:p-6">
          <h2 className="font-display text-2xl sm:col-span-2">Ficha del producto</h2>
          <Field label="Nombre">
            <input name="name" className={fieldClass} defaultValue={product?.name} required />
          </Field>
          <Field label="Tipo">
            <select name="type" className={fieldClass} defaultValue={product?.type ?? "polera"}>
              {Object.entries(productTypes).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descripción">
              <textarea name="description" className={fieldClass} rows={3} defaultValue={product?.description} />
            </Field>
          </div>
          <Field label="Material">
            <input name="material" className={fieldClass} defaultValue={product?.material} />
          </Field>
          <Field label="Etiqueta">
            <select name="label" className={fieldClass} defaultValue={product?.label ?? "ninguno"}>
              {Object.entries(productLabels).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
          </Field>
          <Field label="Precio (CLP)">
            <input name="price" inputMode="numeric" className={fieldClass} placeholder="$24.990" onBlur={formatPriceField} defaultValue={product ? formatCLP(product.price) : ""} required />
          </Field>
          <Field label="Precio anterior (CLP)" hint="Opcional">
            <input name="previousPrice" inputMode="numeric" className={fieldClass} placeholder="$29.990" onBlur={formatPriceField} defaultValue={product?.previousPrice === undefined ? "" : formatCLP(product.previousPrice)} />
          </Field>
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium sm:col-span-2">
            <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="accent-indigo" />
            Publicar en la tienda
          </label>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-medium">Actividades</legend>
            <div className="flex flex-wrap gap-2">
              {Object.entries(activities).map(([id, label]) => (
                <label key={id} className="flex min-h-11 items-center gap-2 rounded-brand border border-border px-3 text-sm">
                  <input type="checkbox" name="activities" value={id} defaultChecked={product?.activities.includes(id as Activity)} className="accent-indigo" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </Card>
        <Card className="space-y-5 p-4 sm:p-6">
          <h2 className="font-display text-2xl">Tallas, colores y medidas</h2>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Tallas disponibles</legend>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => (
                <label key={size} className="flex min-h-11 items-center gap-2 rounded-brand border border-border px-3 text-sm">
                  <input
                    type="checkbox"
                    className="accent-indigo"
                    checked={selectedSizes.includes(size)}
                    onChange={(event) => {
                      setSelectedSizes(event.target.checked ? sizes.filter((entry) => entry === size || selectedSizes.includes(entry)) : selectedSizes.filter((entry) => entry !== size));
                    }}
                  />
                  {formatSize(size)}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Colores disponibles</legend>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Nombre del color">
                <input className={fieldClass} value={colorName} placeholder="Índigo" onChange={(event) => { setColorName(event.target.value); setColorError(""); }} onKeyDown={colorKey} />
              </Field>
              <Field label="Tono">
                <input type="color" className="h-11 w-14 rounded-brand border border-border p-1" value={colorHex} onChange={(event) => setColorHex(event.target.value)} />
              </Field>
              <Button variant="outline" type="button" onClick={addColor}>Agregar color</Button>
            </div>
            {colorError && <p role="alert" className="text-sm text-shu">{colorError}</p>}
            <ul className="flex flex-wrap gap-2">
              {colors.map(({ id, name, hex }, index) => (
                <li key={id} className="flex min-w-0 flex-wrap items-center gap-2 rounded-brand border border-border px-2 text-sm">
                  <input
                    type="color"
                    aria-label={"Tono de " + name}
                    value={hex}
                    className="h-8 w-8 rounded-brand border border-border p-0.5"
                    onChange={(event) => setColors(colors.map((color, position) => position === index ? { ...color, hex: event.target.value } : color))}
                  />
                  <span className="break-all">{name}</span>
                  <Button type="button" variant="ghost" className="!px-2" onClick={() => setColors(colors.filter((color) => color.id !== id))} aria-label={"Quitar color " + name}>Quitar</Button>
                </li>
              ))}
            </ul>
          </fieldset>
          {selectedSizes.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Medidas por talla (cm, opcionales)</legend>
              <div className="grid gap-3">
                {selectedSizes.map((size) => {
                  const existing = product?.measurements?.find((measurement) => measurement.size === size);
                  return (
                    <fieldset key={size} className="grid grid-cols-2 gap-3 rounded-brand border border-border p-3 sm:grid-cols-4">
                      <legend className="px-1 text-sm font-semibold">Talla {formatSize(size)}</legend>
                      {measurements.map(([key, label]) => (
                        <Field key={key} label={label}>
                          <input name={size + "-" + key} className={fieldClass} type="number" min="0.1" step="any" defaultValue={existing?.[key]} />
                        </Field>
                      ))}
                    </fieldset>
                  );
                })}
              </div>
            </fieldset>
          )}
        </Card>
        <Card className="p-4 sm:p-6">
          <ProductPhotos images={images} onChange={setImages} uploading={uploading} setUploading={setUploading} />
        </Card>
        {error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-brand border border-shu bg-white p-4 text-sm text-shu">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Link className={outlineLinkClass} to="/admin/productos">Cancelar</Link>
          <Button type="submit" disabled={uploading}>{product ? "Guardar cambios" : "Guardar producto"}</Button>
        </div>
      </form>
    </div>
  );
}

export default function ProductEditorPage({ notify }: { notify: Notify }) {
  const { id } = useParams();
  const product = useDharmaStore((state) => id ? state.products.find((entry) => entry.id === id) : undefined);
  if (id && !product) {
    return (
      <div className="space-y-4">
        <PageHeading title="Producto no encontrado" description="Vuelve al catálogo para elegir otro producto." />
        <Link className={outlineLinkClass} to="/admin/productos">Volver a productos</Link>
      </div>
    );
  }
  return <ProductForm key={id ?? "new"} product={product} notify={notify} />;
}
