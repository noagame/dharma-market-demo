import { NavLink, Navigate, Route, Routes } from "react-router-dom";

const sections = [
  { path: "dashboard", label: "Dashboard" },
  { path: "productos", label: "Productos" },
  { path: "inventario", label: "Inventario" },
  { path: "historial", label: "Historial" }
];

export default function AdminLayout() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 p-8">
      <nav aria-label="Administración" className="flex flex-wrap gap-4 border-b border-border pb-4">
        {sections.map(({ path, label }) => (
          <NavLink key={path} to={`/admin/${path}`} className={({ isActive }) => isActive ? "font-semibold underline" : ""}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        {sections.map(({ path, label }) => (
          <Route key={path} path={path} element={<h1 className="font-display text-3xl">{label}</h1>} />
        ))}
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </main>
  );
}
