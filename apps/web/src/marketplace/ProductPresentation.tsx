import { formatCLP } from "@dharma/core";
import type { Product, Size } from "@dharma/core";
import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../components/ui/Badge";
import { Skeleton } from "../components/ui/Skeleton";
import { useDharmaStore } from "../tienda";
import { ColorSwatch } from "./CatalogControls";
import { garmentTypes, productLabels, productPath, sizes, useMarketplace } from "./catalog";

type ImageProps = {
  src?: string;
  alt: string;
  eager?: boolean;
};

export function MarketImage({ src, alt, eager }: ImageProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  if (!src || status === "failed") {
    return <span className="market-image-fallback" aria-hidden={!alt || undefined} role={alt ? "img" : undefined} aria-label={alt ? `Sin imagen de ${alt}` : undefined}>動</span>;
  }
  return (
    <>
      {status === "loading" && <Skeleton className="market-image-skeleton" />}
      <img
        className="market-image"
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("failed")}
      />
    </>
  );
}

const badgeStyle = { nuevo: "new", "edicion-limitada": "limited", fundador: "founder" } as const;

export function ProductBadge({ label }: { label: Product["label"] }) {
  if (label === "ninguno") return null;
  return <Badge variant={badgeStyle[label]}>{productLabels[label]}</Badge>;
}

export function ProductPrice({ product }: { product: Product }) {
  const { price, previousPrice } = product;
  return (
    <div className="market-price">
      <strong>{formatCLP(price)}</strong>
      {previousPrice !== undefined && previousPrice > price && (
        <del><span className="sr-only">Antes </span>{formatCLP(previousPrice)}</del>
      )}
    </div>
  );
}

export function ProductCard({ product, eager }: { product: Product; eager?: boolean }) {
  const { catalogSearch, showQuickView } = useMarketplace();
  const [hoverImage, setHoverImage] = useState<string>();
  const secondary = product.images[1];
  const variantStock = product.variants.filter(({ stock }) => stock > 0);
  const lowStock = variantStock.some(({ stock }) => stock <= 3);
  const detail = { to: productPath(product), state: { catalogSearch } };

  return (
    <article className="market-card">
      <div className="market-card__visual">
        <Link {...detail} className="market-card__media" tabIndex={-1} aria-hidden="true">
          <MarketImage key={product.images[0]} src={product.images[0]} alt="" eager={eager} />
          {secondary && (
            <img
              className={hoverImage === secondary ? "market-card__alternate is-ready" : "market-card__alternate"}
              src={secondary}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={() => setHoverImage(secondary)}
            />
          )}
        </Link>
        <div className="market-card__tags">
          <ProductBadge label={product.label} />
          {variantStock.length === 0 && <span className="market-stock-tag">Agotado</span>}
          {lowStock && <span className="market-stock-tag">Stock bajo</span>}
        </div>
      </div>
      <div className="market-card__details">
        <p className="market-card__type">{garmentTypes[product.type]}</p>
        <h3><Link {...detail}>{product.name}</Link></h3>
        <ProductPrice product={product} />
        {product.colors.length > 0 && (
          <div className="market-card__colors" aria-label={`Colores: ${product.colors.map(({ name }) => name).join(", ")}`} role="img">
            {product.colors.map((color) => <ColorSwatch key={color.id} color={color} />)}
          </div>
        )}
        <button
          className="market-card__quick"
          type="button"
          aria-label={`Vista rápida de ${product.name}`}
          aria-haspopup="dialog"
          onClick={() => showQuickView(product.id)}
        >
          Vista rápida <span aria-hidden="true">↗</span>
        </button>
      </div>
    </article>
  );
}

export function ProductShelf({ title, products }: { title: string; products: Product[] }) {
  const heading = useId();
  if (products.length === 0) return null;
  return (
    <section className="market-shelf" aria-labelledby={heading}>
      <h2 id={heading} className="market-heading">{title}</h2>
      <div className="market-product-grid market-product-grid--shelf">
        {products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}

export function ProductGallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0);
  const image = product.images[selected] ?? product.images[0];
  return (
    <div className="market-gallery" aria-label={`Galería de ${product.name}`}>
      <div className="market-gallery__main">
        <MarketImage key={image} src={image} alt={product.name} eager />
      </div>
      {product.images.length > 1 && (
        <div className="market-gallery__thumbs">
          {product.images.map((src, index) => (
            <button
              type="button"
              key={`${src}-${index}`}
              aria-pressed={index === selected || (selected >= product.images.length && index === 0)}
              aria-label={`Ver foto ${index + 1}`}
              onClick={() => setSelected(index)}
            >
              <MarketImage key={src} src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function VariantPicker({ product, preferredColor, preferredSize, onAdded, addProduct }: {
  product: Product;
  preferredColor?: string;
  preferredSize?: Size;
  onAdded?: () => void;
  addProduct: (productId: string, variantId: string) => boolean;
}) {
  const cart = useDharmaStore((state) => state.cart);
  const defaultColor = product.colors.find((color) => color.id === preferredColor) ??
    (product.colors.length === 1 ? product.colors[0] : undefined);
  const defaultSize = product.sizes.find((size) => size === preferredSize) ??
    (product.sizes.length === 1 ? product.sizes[0] : undefined);
  const [chosenColor, setColor] = useState(defaultColor?.id);
  const [chosenSize, setSize] = useState(defaultSize);
  const [addFailed, setAddFailed] = useState(false);
  const color = product.colors.find(({ id }) => id === chosenColor);
  const size = product.sizes.find((entry) => entry === chosenSize);
  const variant = product.variants.find((entry) => entry.colorId === color?.id && entry.size === size);
  const cartQuantity = cart.find((item) => item.variantId === variant?.id)?.quantity ?? 0;
  const totalStock = product.variants.some((entry) => entry.stock > 0);
  const available = variant ? variant.stock - cartQuantity : 0;
  const stockText = !totalStock ? "Producto agotado"
    : !color || !size ? "Selecciona color y talla para ver la disponibilidad."
    : !variant || variant.stock === 0 ? "Variante agotada."
    : available <= 0 ? "Ya tienes todas las unidades disponibles en el carrito."
    : available <= 3 ? `Quedan ${available} ${available === 1 ? "unidad" : "unidades"} disponibles.` : "En stock";

  return (
    <div className="market-variant">
      {product.colors.length > 0 && (
        <fieldset>
          <legend>Color{color && <span> · {color.name}</span>}</legend>
          <div className="market-colors">
            {product.colors.map((entry) => (
              <button
                className="market-swatch-button"
                type="button"
                key={entry.id}
                aria-label={`Color ${entry.name}`}
                title={entry.name}
                aria-pressed={color?.id === entry.id}
                onClick={() => {
                  setAddFailed(false);
                  if (size && !product.variants.some((item) => item.colorId === entry.id && item.size === size)) {
                    setSize(undefined);
                  }
                  setColor(entry.id);
                }}
              ><ColorSwatch color={entry} /></button>
            ))}
          </div>
        </fieldset>
      )}
      {product.sizes.length > 0 && (
        <fieldset>
          <legend>Talla</legend>
          <div className="market-values">
            {product.sizes.map((entry) => {
              const matching = product.variants.filter((item) => item.size === entry && (!color || item.colorId === color.id));
              const soldOut = matching.length > 0 && matching.every((item) => item.stock === 0);
              return (
                <button
                  type="button"
                  key={entry}
                  aria-label={`Talla ${sizes[entry]}${soldOut ? ", agotada" : ""}`}
                  aria-pressed={size === entry}
                  disabled={matching.length === 0}
                  className={soldOut ? "market-size--sold-out" : undefined}
                  onClick={() => {
                    setAddFailed(false);
                    setSize(entry);
                  }}
                >{sizes[entry]}</button>
              );
            })}
          </div>
        </fieldset>
      )}
      <p className={available > 0 ? "market-available" : "market-note"} aria-live="polite">{stockText}</p>
      {addFailed && onAdded && <p className="market-error" role="alert">Cambió la disponibilidad. Revisa la variante elegida.</p>}
      <button
        className="market-button market-button--primary"
        type="button"
        disabled={available <= 0}
        onClick={() => {
          if (!variant) return;
          if (addProduct(product.id, variant.id)) {
            setAddFailed(false);
            onAdded?.();
          } else {
            setAddFailed(true);
          }
        }}
      >Agregar al carrito <span aria-hidden="true">＋</span></button>
    </div>
  );
}
