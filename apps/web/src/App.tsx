import { lazy, Suspense } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import MarketplaceLayout from "./marketplace/MarketplaceLayout";
import MarketplacePage from "./marketplace/MarketplacePage";
import ProductPage from "./marketplace/ProductPage";
import { useDharmaStore } from "./tienda";

const AdminLayout = lazy(() => import("./admin/AdminLayout"));

function AdminApp() {
  const totalItems = useDharmaStore((s) => s.cart.reduce((sum, item) => sum + item.quantity, 0));
  const resetDemo = useDharmaStore((s) => s.resetDemo);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-6 sm:px-8">
        <Link className="font-display text-3xl" to="/">
          Dharma <span className="text-shu">動</span>
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="underline" to="/admin">Admin</Link>
          <span>Carrito: {totalItems}</span>
          <button type="button" className="border border-sumi px-4 py-2" onClick={resetDemo}>
            Reiniciar demo
          </button>
        </div>
      </header>
      <Suspense fallback={<p role="status" className="p-8">Cargando administración…</p>}>
        <AdminLayout />
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-washi text-sumi">
      <Routes>
        <Route element={<MarketplaceLayout />}>
          <Route path="/" element={<MarketplacePage />} />
          <Route path="/producto/:slug" element={<ProductPage />} />
        </Route>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
