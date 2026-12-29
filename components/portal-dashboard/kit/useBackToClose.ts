"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Makes the back button (browser, or Android system back) close an open sheet before it leaves the page.
 * An open sheet owns one extra history entry, marked with its id. Closing it another way takes that entry away again.
 */
const openSheets = new Set<string>();
const closing = new Map<string, ReturnType<typeof setTimeout>>();
const current = (): string | undefined => (window.history.state as { sheet?: string } | null)?.sheet;

/** Call just before code (not a link) opens another page from inside a sheet, so that closing the sheet does not undo it. */
let leftAt = 0;
export const leaveSheet = () => { leftAt = Date.now(); };

let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  // Going back over an entry whose sheet is gone (a link inside the sheet was followed): one more step.
  window.addEventListener("popstate", () => {
    const id = current();
    if (id && !openSheets.has(id)) window.history.back();
  });
}

export function useBackToClose(open: boolean, onClose: () => void) {
  const id = useId();
  const leaving = useRef(false);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    if (!open) return;
    listen();
    leaving.current = false;
    clearTimeout(closing.get(id));
    closing.delete(id);
    openSheets.add(id);
    const before = current();
    const state = { ...(window.history.state as object | null), sheet: id };
    if (before && closing.has(before)) {
      // one sheet follows another: take over its entry
      clearTimeout(closing.get(before));
      closing.delete(before);
      window.history.replaceState(state, "");
    } else if (before !== id) window.history.pushState(state, "");

    const onPop = () => { if (current() !== id) close.current(); };
    const onClick = (e: MouseEvent) => { if ((e.target as Element | null)?.closest?.("a[href]:not([target=_blank])")) leaving.current = true; };
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick, true);
      openSheets.delete(id);
      if (leaving.current || Date.now() - leftAt < 500) return;
      closing.set(id, setTimeout(() => {
        closing.delete(id);
        if (current() === id) window.history.back();
      }, 0));
    };
  }, [open, id]);
}
