import { useEffect, useRef, useState } from "react";
import type { FormEvent, Ref } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Toast } from "../components/ui/Toast";
import { Field, fieldClass } from "./AdminUi";
import DashboardPage from "./DashboardPage";
import HistoryPage from "./HistoryPage";
import InventoryPage from "./InventoryPage";
import ProductsPage from "./ProductsPage";
import ProductEditorPage from "./ProductEditorPage";
import "./admin.css";

const roleKey = "dharma:admin:role";
const sections = [
  { path: "dashboard", label: "Resumen" },
  { path: "productos", label: "Productos" },
  { path: "inventario", label: "Inventario" },
  { path: "historial", label: "Historial" }
];

function useNotice() {
  const [notice, setNotice] = useState<{ message: string; type: "success" | "error" } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function notify(message: string, type: "success" | "error" = "success") {
    setNotice({ message, type });
  }

  return { notify, toast: notice && <Toast {...notice} /> };
}

function DemoAccess({ onEnter, main }: { onEnter: () => void; main: Ref<HTMLElement> }) {
  const [pin, setPin] = useState("");
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pin.trim() === "1234") onEnter();
    else setInvalid(true);
  }

  return (
    <main ref={main} className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8 sm:py-16">
      <div className="grid overflow-hidden rounded-brand border border-border bg-white">
        <div className="space-y-3 bg-indigo px-6 py-7 text-washi sm:px-9">
          <h1 tabIndex={-1} className="font-display text-4xl">Administración</h1>
          <p className="max-w-md text-sm leading-relaxed">Acceso de demostración sin autenticación real. Los cambios se guardan en este navegador.</p>
        </div>
        <form onSubmit={submit} className="grid gap-5 p-6 sm:p-9">
          <p id="admin-pin-hint" className="text-sm">Introduce el PIN de demostración <strong>1234</strong>.</p>
          <Field label="PIN de administrador">
            <input
              className={fieldClass}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              required
              aria-invalid={invalid}
              aria-describedby={invalid ? "admin-pin-hint admin-pin-error" : "admin-pin-hint"}
              value={pin}
              onChange={(event) => { setPin(event.target.value); setInvalid(false); }}
            />
          </Field>
          {invalid && <p id="admin-pin-error" role="alert" className="text-sm text-shu">El PIN ingresado es incorrecto.</p>}
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit">Entrar como administrador</Button>
            <Link to="/" className="py-2 text-sm text-indigo underline underline-offset-4">Ir a la tienda</Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function AdminLayout() {
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem(roleKey) === "admin");

  const { notify, toast } = useNotice();
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    main.current?.querySelector("h1")?.focus();
  }, [isAdmin, pathname]);

  function enter() {
    sessionStorage.setItem(roleKey, "admin");
    setIsAdmin(true);
  }

  function exit() {
    sessionStorage.removeItem(roleKey);
    setIsAdmin(false);
  }

  if (!isAdmin) return <DemoAccess onEnter={enter} main={main} />;

  return (
    <div className="washi-texture">
      <div className="border-b border-border bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-2 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <p className="font-display text-xl">Administración</p>
            <Button type="button" variant="ghost" className="!px-2" onClick={exit}>Salir de la demo</Button>
          </div>
          <nav aria-label="Administración" className="flex flex-wrap gap-x-3 sm:gap-x-6">
            {sections.map(({ path, label }) => (
              <NavLink
                key={path}
                to={"/admin/" + path}
                className={({ isActive }) => [
                  "inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-medium sm:px-2",
                  isActive ? "border-shu text-sumi" : "border-transparent text-indigo hover:border-stone"
                ].join(" ")}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
      <main ref={main} className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-9">
        <Routes>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="productos" element={<ProductsPage notify={notify} />} />
          <Route path="productos/nuevo" element={<ProductEditorPage notify={notify} />} />
          <Route path="productos/:id/editar" element={<ProductEditorPage notify={notify} />} />
          <Route path="inventario" element={<InventoryPage notify={notify} />} />
          <Route path="historial" element={<HistoryPage notify={notify} />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
        {toast}
      </main>
    </div>
  );
}
