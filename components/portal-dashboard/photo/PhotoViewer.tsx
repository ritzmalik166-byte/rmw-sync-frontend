"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FaMagnifyingGlassMinus, FaMagnifyingGlassPlus, FaXmark } from "react-icons/fa6";
import { MAX_ZOOM } from "@/lib/photoImage";
import { CENTRE, usePanZoom } from "./usePanZoom";

type Shown = { name: string; image: string };
let shown: Shown | null = null;
const listeners = new Set<() => void>();
const show = (next: Shown | null) => { shown = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Placeholder faces that old accounts have are not real photos. */
export const isPhoto = (image: string | null | undefined): image is string => Boolean(image) && !/dicebear\.com|pravatar\.cc|ui-avatars\.com/i.test(image!);

/** Opens somebody's photo large, from anywhere in the two dashboards. */
export const openPhoto = (name: string | null | undefined, image: string) => show({ name: name?.trim() || "Profile photo", image });

const round = "flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-[16px] text-white transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40";

function Viewer({ name, image }: Shown) {
  const [place, setPlace] = useState(CENTRE);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const closeRef = useRef<HTMLButtonElement>(null);
  const { ref, moving, zoomTo, handlers } = usePanZoom({ w: 1, h: 1, place, onPlace: setPlace });
  const close = () => show(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    // capture: a popup underneath must not close on the same key
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      show(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); before?.focus?.(); };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Photo of ${name}`} onMouseDown={(e) => e.target === e.currentTarget && close()}
      className="drawer-backdrop-enter fixed inset-0 z-[100010] flex flex-col items-center justify-center gap-5 bg-[#100a34]/90 p-4 backdrop-blur-md [font-family:var(--font-inter),system-ui,sans-serif]">
      <button ref={closeRef} type="button" onClick={close} aria-label="Close" className={`${round} absolute right-4 top-4 z-10`}><FaXmark aria-hidden /></button>
      <div ref={ref} {...handlers} onDoubleClick={() => (place.zoom > 1 ? setPlace(CENTRE) : zoomTo(2.5))}
        className={`success-banner-enter relative aspect-square w-[min(92vw,calc(100dvh-190px),640px)] touch-none select-none overflow-hidden rounded-[28px] bg-white/5 shadow-[0_30px_80px_rgba(0,0,0,0.5)] ${place.zoom > 1 ? (moving ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"}`}>
        {state === "failed" ? <p className="flex h-full items-center justify-center px-6 text-center text-[14px] text-[#d3caf7]">This photo could not be opened.</p> : (
          <img src={image} alt={`Photo of ${name}`} draggable={false} onLoad={() => setState("ready")} onError={() => setState("failed")}
            className={`h-full w-full object-contain ${moving ? "" : "transition-transform duration-150"}`} style={{ transform: `translate(${place.x * 100}%, ${place.y * 100}%) scale(${place.zoom})` }} />
        )}
        {state === "loading" ? <span className="absolute inset-0 animate-pulse bg-white/10" role="status" aria-label="Loading photo" /> : null}
      </div>
      <div className="flex w-full max-w-[640px] items-center justify-center gap-3">
        <button type="button" className={round} aria-label="Zoom out" disabled={place.zoom <= 1} onClick={() => zoomTo(place.zoom / 1.4)}><FaMagnifyingGlassMinus aria-hidden /></button>
        <p className="min-w-0 max-w-[60%] truncate px-2 text-[16px] font-semibold text-white">{name}</p>
        <button type="button" className={round} aria-label="Zoom in" disabled={place.zoom >= MAX_ZOOM} onClick={() => zoomTo(place.zoom * 1.4)}><FaMagnifyingGlassPlus aria-hidden /></button>
      </div>
    </div>,
    document.body,
  );
}

/** Stands once in each dashboard and shows what `openPhoto` asks for. */
export default function PhotoViewerHost() {
  const now = useSyncExternalStore(subscribe, () => shown, () => null);
  useEffect(() => () => show(null), []);
  return now ? <Viewer key={now.image} {...now} /> : null;
}
