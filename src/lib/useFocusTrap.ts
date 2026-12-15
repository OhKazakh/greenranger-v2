import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// While `open`: moves focus into the container, keeps Tab inside it, closes on
// Escape, and on close hands focus back to `opener` (Safari does not focus a
// button on click, so the opener is passed in rather than read from activeElement).
export function useFocusTrap(
  open: boolean,
  onClose: () => void,
  container: RefObject<HTMLElement | null>,
  opener: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open) return;
    const box = container.current;
    if (!box) return;
    const items = () => Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE));
    (items()[0] ?? box).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const list = items();
      if (list.length === 0) return e.preventDefault();
      const first = list[0];
      const last = list[list.length - 1];
      if (!box.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const openerEl = opener.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      openerEl?.focus();
    };
  }, [open, onClose, container, opener]);
}
