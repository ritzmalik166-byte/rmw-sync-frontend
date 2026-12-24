import type Lenis from "lenis";

/** The active smooth scroller, if any. Set by SmoothScroll. */
let lenis: Lenis | null = null;

export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};

/** Stops the page behind a menu or popup from scrolling. */
export function lockScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
  if (locked) lenis?.stop();
  else lenis?.start();
}

/** Jumps to the section named in the address, for links such as /#app. */
export function jumpToHash() {
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (!target) return;
  if (lenis) {
    lenis.resize(); // the last page may have been shorter
    lenis.scrollTo(target, { immediate: true, force: true });
  } else target.scrollIntoView();
}

export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y);
  else window.scrollTo({ top: y });
}
