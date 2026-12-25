"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Native modal provides browser focus containment and an inert background. */
export default function AccessibleDialog({ label, onClose, busy = false, children, className = "" }: {
  label: string; onClose: () => void; busy?: boolean; children: ReactNode; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={label} aria-modal="true" className={`exown-dialog ${className}`}
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
      onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      {children}
    </dialog>
  );
}
