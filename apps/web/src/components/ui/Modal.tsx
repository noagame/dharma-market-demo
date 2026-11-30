
import { useEffect } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
};

export function Modal({
  open,
  title,
  children,
  onClose
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-sumi/70" />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="dharma-modal-title"
        className="
          relative z-10 w-full max-w-lg
          bg-washi p-6 shadow-2xl
        "
      >
        <div className="flex justify-between items-center mb-6">
          <h2 id="dharma-modal-title" className="font-display text-xl">
            {title}
          </h2>

          <button
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="min-w-11 min-h-11"
          >
            ✕
          </button>
        </div>

        {children}
      </section>
    </div>,
    document.body
  );
}
