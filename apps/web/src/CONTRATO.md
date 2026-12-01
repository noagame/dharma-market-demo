# Contrato de integración

## Archivos

- Administración trabaja en `src/admin/**`. `AdminLayout.tsx` es la entrada diferida de `/admin/*`. Sus rutas son `dashboard`, `productos`, `inventario` e `historial`.
- Marketplace trabaja en `src/marketplace/**`. Las entradas son `MarketplacePage.tsx` en `/` y `ProductPage.tsx` en `/producto/:slug`.
- `src/components/ui/**`, `src/App.tsx`, `src/main.tsx`, `src/tienda.ts` y `packages/core/**` son compartidos y de solo lectura para ambos equipos. Todo cambio requiere una necesidad justificada y coordinación.

## Estado compartido

Importa `useDharmaStore` desde `../tienda` y selecciona los campos o acciones que usa cada componente. Importa tipos y servicios desde `@dharma/core`.

- Lee `s.products` para el catálogo editable. `variant.stock` e `inventory[variant.id]` se actualizan juntos. Las variantes se identifican por producto, color y talla con `getVariantId`.
- `createProduct(input)` devuelve el producto creado o `null`. El ID de producto es opcional al crear. El store asigna los IDs de variante. Cada variante requiere `colorId`, `size` y `stock`, y el color y la talla deben existir en el producto.
- `updateProduct(id, patch)`, `setProductActive(id, active)`, `deleteProduct(id)` y `updatePrice(id, price, previousPrice?)` devuelven un booleano. `deleteProduct` archiva con `active: false`. Omitir `previousPrice` en `updatePrice` limpia el precio anterior. Las medidas opcionales se expresan en cm y `images` acepta URLs y data URLs.
- `setVariantStock(variantId, stock)` corrige la cantidad absoluta y devuelve un booleano. `addStock(variantId, quantity, { supplier, unitCost, note })` aumenta la cantidad y guarda un `Purchase` en `s.purchases`, o devuelve `null` si la reposición es inválida. El tercer argumento también acepta una nota. El costo y el proveedor se guardan como `null` si se omiten. Los montos se expresan en CLP.
- `addToCart({ productId, variantId, quantity })` devuelve un booleano. `checkout({ customerId?, discount?, shipping?, paymentMethod?, courier?, source? })` devuelve un `Order` o `null`. Al concretar una compra actualiza el stock, vacía el carrito, agrega el pedido a `s.orders` y registra un evento `purchase` en `s.events`.
- `resetDemo()` restaura el catálogo y genera de nuevo el historial de demostración. Los datos se guardan localmente en cada navegador.

## Servicios

- `filterCatalog(products, filters)` devuelve productos activos. `CatalogFilters` acepta `query`, `activity`, `type`, `size`, `colorId`, `minPrice`, `maxPrice`, `inStockOnly`, `label` y `sort`. Talla, color y stock se comprueban en la misma variante. Las opciones de orden son `relevance`, `price-asc`, `price-desc`, `popularity` y `newest`.
- `getSalesKpis(orders)` devuelve `totalSales`, `orderCount`, `averageTicket` y `unitsSold`. La suma usa el total de cada pedido y excluye pedidos cancelados y devueltos. `getTopProducts(orders, limit?)` ordena por unidades y `getSalesByDay(orders)` agrupa por día UTC.
- `getLowStockProducts(products, threshold?)` lista productos activos con variantes en o bajo el umbral. `getInventoryValue(products)` calcula el valor a precio de venta. `getConversionRate(events)` estima el porcentaje mediante el cociente entre eventos de compra y de vista.
