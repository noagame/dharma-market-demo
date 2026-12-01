import { cloneElement, useEffect, useId, useRef } from "react";
import type { ReactElement, ReactNode } from "react";
import { Button } from "../components/ui/Button";

export const fieldClass = "min-h-11 w-full rounded-brand border border-border bg-white px-3 py-2 text-sm text-sumi";
const linkClass = "inline-flex min-h-11 items-center justify-center rounded-brand px-4 py-2 text-sm font-medium";
export const primaryLinkClass = linkClass + " bg-sumi text-washi hover:bg-shu";
export const outlineLinkClass = linkClass + " border border-sumi hover:bg-stone/35";

export function PageHeading({ title, description, action }: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 tabIndex={-1} className="font-display text-4xl leading-tight sm:text-5xl">{title}</h1>
        <p className="text-sm leading-relaxed text-indigo">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function Field({ label, children, hint }: {
  label: string;
  children: ReactElement<{ id?: string; "aria-describedby"?: string }>;
  hint?: string;
}) {
  const fieldId = useId();
  const id = children.props.id ?? fieldId;
  const hintId = hint ? fieldId + "-hint" : undefined;
  const description = [children.props["aria-describedby"], hintId].filter(Boolean).join(" ");

  return (
    <div className="grid min-w-0 content-start gap-2 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, "aria-describedby": description || undefined })}
      {hint && <span id={hintId} className="text-xs font-normal text-indigo">{hint}</span>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-brand border border-dashed border-border bg-white px-5 py-9 text-center text-sm text-indigo">{children}</p>;
}

export type Notify = (message: string, type?: "success" | "error") => void;

export function Dialog({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement;
    const pageHeading = element.closest("main")?.querySelector("h1");
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      else if (document.activeElement === document.body) pageHeading?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-brand border border-border bg-washi p-5 text-sumi shadow-2xl backdrop:bg-sumi/65 sm:p-7"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-3">
        <h2 id={titleId} className="pt-2 font-display text-2xl">{title}</h2>
        <Button type="button" variant="ghost" className="shrink-0" onClick={onClose}>Cerrar</Button>
      </div>
      {children}
    </dialog>
  );
}

export function Table({ columns, label, children }: {
  columns: string[];
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="max-w-full overflow-x-auto rounded-brand border border-border bg-white">
      <table role="table" aria-label={label} className="admin-table w-full text-left text-sm">
        <thead role="rowgroup" className="border-b border-border bg-washi/65 text-xs font-semibold text-indigo">
          <tr role="row">
            {columns.map((column) => <th role="columnheader" key={column} scope="col" className="px-4 py-3">{column}</th>)}
          </tr>
        </thead>
        <tbody role="rowgroup" className="sm:divide-y sm:divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ label, children, className = "" }: {
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return <td role="cell" data-label={label} className={"px-4 py-3 " + className}>{children}</td>;
}
