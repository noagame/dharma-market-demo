
import type { ReactNode } from "react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

type DrawerProps = {
  open: boolean;
  children: ReactNode;
  onClose: () => void;
};

export function Drawer({
  open,
  children,
  onClose
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <button
        aria-label="Cerrar carrito"
        className="absolute inset-0 bg-sumi/60"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        className="
          absolute right-0 top-0 h-full w-full max-w-md
          bg-washi shadow-2xl p-6
          overflow-y-auto
        "
      >
        {children}
      </aside>
    </div>,
    document.body
  );
}
