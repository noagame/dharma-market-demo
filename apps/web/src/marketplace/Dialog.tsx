import { useId, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

type Props = {
  title: string;
  kind?: "modal" | "drawer";
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({ title, kind = "modal", onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || !dialog.isConnected) return;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`market-dialog market-dialog--${kind}`}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          onClose();
        }
      }}
    >
      <div className="market-dialog__content">
        <div className="market-dialog__header">
          <h2 id={heading}>{title}</h2>
          <button type="button" className="market-icon-button" aria-label="Cerrar ventana" onClick={onClose}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
