/**
 * What a panel that opens over the page owes the keyboard: the focus goes into it, Tab goes round inside it, and when it closes
 * the focus is back on what opened it. Escape stays with each panel, because Settings has lists of its own that Escape closes first.
 */
import { useEffect, useRef, type RefObject } from "react";

const CAN_FOCUS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const shown = (el: HTMLElement) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
const inside = (panel: HTMLElement) => [...panel.querySelectorAll<HTMLElement>(CAN_FOCUS)].filter(shown);

export function useHoldFocus(ref: RefObject<HTMLElement | null>, open: boolean, { first, back }: { first?: string; back?: string } = {}) {
  // read while drawing: a field inside may ask for the focus before any effect runs
  const opener = useRef<Element | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) opener.current = document.activeElement;
  wasOpen.current = open;
  useEffect(() => {
    const panel = ref.current;
    if (!open || !panel) return undefined;
    if (!panel.contains(document.activeElement)) {
      const target = first ? panel.querySelector<HTMLElement>(first) : null;
      if (!target) panel.tabIndex = -1;
      (target ?? panel).focus({ preventScroll: true });
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.defaultPrevented) return;
      const active = document.activeElement;
      // a list or a dialog that opened on top holds its own focus
      if (active !== document.body && !panel.contains(active)) return;
      const items = inside(panel);
      if (!items.length) return event.preventDefault();
      const [start, end] = [items[0], items[items.length - 1]];
      const outside = active === document.body || active === panel;
      if (event.shiftKey ? outside || active === start : active === document.body || active === end) {
        event.preventDefault();
        (event.shiftKey ? end : start).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // after this turn: taking the panel away sends the focus to the body on its own
      window.setTimeout(() => {
        if (wasOpen.current && panel.isConnected) return; // still open: React only ran the effect again
        const active = document.activeElement;
        if (active && active !== document.body && !panel.contains(active)) return;
        const from = opener.current;
        const home =
          from instanceof HTMLElement && from !== document.body && from.isConnected && shown(from)
            ? from
            : back
              ? [...document.querySelectorAll<HTMLElement>(back)].find(shown)
              : null;
        home?.focus({ preventScroll: true });
      }, 0);
    };
  }, [open, ref, first, back]);
}
