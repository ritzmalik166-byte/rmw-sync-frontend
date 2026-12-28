"use client";

import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { keepIn, MAX_ZOOM, type Place } from "@/lib/photoImage";

export const CENTRE: Place = { zoom: 1, x: 0, y: 0 };

/**
 * Move and zoom a picture with a mouse, a wheel or fingers. All lengths are in frames: a picture `w` = 1.5 is one and a half times as wide
 * as its frame when it is not zoomed, so the same place fits every screen size.
 */
export function usePanZoom({ w, h, place, onPlace }: { w: number; h: number; place: Place; onPlace: (p: Place) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const now = useRef(place);
  useLayoutEffect(() => { now.current = place; });
  const [moving, setMoving] = useState(false);

  const put = useCallback((zoom: number, x: number, y: number) => {
    const z = Math.min(MAX_ZOOM, Math.max(1, zoom));
    const next = { zoom: z, x: keepIn(x, w * z, 1), y: keepIn(y, h * z, 1) };
    now.current = next; // several moves can arrive before the next drawing
    onPlace(next);
  }, [w, h, onPlace]);

  /** Zooms, while the point (fx, fy) stays where it is. Measured from the middle of the frame. */
  const zoomTo = useCallback((zoom: number, fx = 0, fy = 0) => {
    const p = now.current, z = Math.min(MAX_ZOOM, Math.max(1, zoom)), by = z / p.zoom;
    put(z, fx - (fx - p.x) * by, fy - (fy - p.y) * by);
  }, [put]);

  const at = (e: { clientX: number; clientY: number }) => {
    const box = ref.current!.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 };
  };

  // React listens to the wheel passively, and then the page would scroll along
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); const p = at(e); zoomTo(now.current.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y); };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomTo]);

  const middle = () => {
    const all = [...fingers.current.values()], [a, b = a] = all;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const lift = (e: PointerEvent) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) setMoving(false); };

  return {
    ref, moving, zoomTo,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        if (e.button || fingers.current.size > 1) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        fingers.current.set(e.pointerId, at(e));
        setMoving(true);
      },
      onPointerMove: (e: PointerEvent) => {
        if (!fingers.current.has(e.pointerId)) return;
        const from = middle();
        fingers.current.set(e.pointerId, at(e));
        const to = middle(), p = now.current;
        const z = from.gap && to.gap ? Math.min(MAX_ZOOM, Math.max(1, p.zoom * (to.gap / from.gap))) : p.zoom, by = z / p.zoom;
        put(z, to.x - (from.x - p.x) * by, to.y - (from.y - p.y) * by);
      },
      onPointerUp: lift, onPointerCancel: lift,
    },
    nudge: (x: number, y: number) => { const p = now.current; put(p.zoom, p.x + x, p.y + y); },
  };
}
