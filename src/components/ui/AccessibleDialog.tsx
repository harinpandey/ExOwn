"use client";

import { useEffect, useRef, type ReactNode, type KeyboardEvent } from "react";

/** Native modal makes the page inert. Explicit wrap keeps sequential keyboard focus
 * within the dialog instead of allowing it to cycle through browser chrome. */
function keepTabInside(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const dialog = event.currentTarget;
  const elements = Array.from(dialog.querySelectorAll<HTMLElement>(
    'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [contenteditable="true"], [tabindex]'
  )).filter(element =>
    element.tabIndex >= 0 && !element.matches(":disabled") &&
    !element.closest("[inert], [hidden]") && element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility === "visible"
  ).sort((a, b) => (a.tabIndex || Number.MAX_SAFE_INTEGER) - (b.tabIndex || Number.MAX_SAFE_INTEGER));
  const first = elements[0], last = elements[elements.length - 1];
  const active = document.activeElement;
  if (!first || !last) {
    event.preventDefault();
    dialog.focus();
  } else if (!active || !elements.some(element => element === active || element.contains(active))) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && (active === first || first.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || last.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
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
      onKeyDown={keepTabInside}
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
      onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      {children}
    </dialog>
  );
}
