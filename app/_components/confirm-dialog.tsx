"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

// Accessible confirmation dialog built on the native <dialog> element
// (focus trapping, Esc to close and the backdrop come from the browser).
// m-auto: Tailwind's reset removes the browser's margin:auto that centres a modal dialog.
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = "accent",
  pending = false,
  confirmDisabled = false,
  wide = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  tone?: "accent" | "danger";
  pending?: boolean;
  /** e.g. while a required reason is still empty */
  confirmDisabled?: boolean;
  /** Wider dialog for forms (a message to edit) */
  wide?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault(); // Esc: let React state decide
        if (!pending) onCancel();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !pending) onCancel(); // click on the backdrop
      }}
      className={`m-auto ${wide ? "w-[min(40rem,calc(100vw-2rem))]" : "w-[min(28rem,calc(100vw-2rem))]"} rounded-xl border border-line bg-card p-0 text-foreground shadow-lg`}
    >
      <div className="p-5">
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="mt-2 text-sm text-muted">{children}</div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-subtle/50 px-5 py-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-subtle hover:text-foreground disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending || confirmDisabled}
          autoFocus
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
            tone === "danger" ? "bg-red-600 text-white hover:bg-red-700" : "bg-accent text-accent-foreground hover:bg-accent-hover"
          }`}
        >
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
