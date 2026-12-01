# Estado del proyecto Dharma Market — 1 de diciembre de 2026

Producción: https://dharma-market-demo.vercel.app. El despliegue está listo en Vercel; la página y el archivo JavaScript respondieron HTTP 200. Edge en modo headless renderizó el catálogo de 24 productos. Captura: `capturas_deploy/produccion.png`.

## Funcionalidad

- **Catálogo:** 24 productos de ejemplo con imágenes externas, precios y botón Agregar. No hay filtros ni ficha de producto en la vista actual.
- **Carrito:** el contador, agregar la primera variante y reiniciar demo están conectados a Zustand y almacenamiento local. No hay vista para revisar, editar o eliminar artículos. Los IDs de variantes se repiten entre productos y el estado los identifica solo por variante: pueden mezclarse cantidades e inventario; corregir antes de confiar en el carrito.
- **Cupones:** hay datos y validación en core (porcentaje, monto fijo y envío gratis), sin interfaz de aplicación en la web.
- **Despacho:** cálculo simulado en core, con tarifas específicas para Metropolitana, Araucanía, Los Lagos y Magallanes; otras regiones usan tarifa genérica. No hay selector en la web.
- **Checkout:** hay tipos y estado para clientes y pedidos, pero no existe flujo de compra ni pago en la vista.
- **Recomendador:** existen preferencias y pesos configurables 50/30/20 en el estado; no se encontró algoritmo de recomendaciones ni vista correspondiente.
- **Panel:** hay operaciones de estado para inventario, cupones y pedidos, sin panel administrativo.
- **Móvil:** proyecto Expo con pantalla inicial de plantilla; no implementa la tienda.
- **Datos:** catálogo, 40 usuarios semilla, cupones, regiones y utilidades de RUT y moneda en core. Los datos y pedidos son simulados; no se identificó backend de comercio.

## Verificación y cambios

- Instalación `pnpm install --frozen-lockfile`: correcta con pnpm 10.24.0 y Node 26.13.1. Se ejecutó mediante `npx` porque pnpm no estaba instalado globalmente.
- `pnpm typecheck`: correcto; solo core declara este script, por lo que no implica comprobación completa de móvil. El build web ejecuta su propio TypeScript.
- `pnpm build:web`: correcto localmente y en Vercel.
- `pnpm test`: inicialmente fallaba por ausencia de archivos de prueba. Se agregaron tres pruebas básicas para cupones, despacho y RUT; las tres pasan. No constituyen cobertura integral.
- Se configuró `vercel.json` en la raíz del monorepo para instalar con el lockfile, compilar la web y publicar `apps/web/dist`. Se creó y vinculó el proyecto Vercel `dharma-market-demo`.
- Se corrigieron el idioma HTML a `es` y el título a Dharma Market. No se hicieron commits ni push.

## Pendientes priorizados

1. Corregir la colisión de IDs de variantes entre productos y validar carrito e inventario con pruebas; revisar la migración del almacenamiento local existente.
2. Implementar vista de carrito, selección de variantes y flujo de checkout; integrar cupones y despacho, y definir pagos y persistencia real si se requieren.
3. Implementar recomendador y panel administrativo; completar la aplicación móvil.
4. Ampliar pruebas de estado, interfaz y flujos completos; comprobar imágenes externas y accesibilidad.
5. Revisar tarifas de todas las regiones, dependencia `add`, `tsconfig copy.json`, versiones de TypeScript, dependencias peer de Zustand, referencias TypeScript, configuración estricta de pnpm y token de color `success`.