"use client";

import { type KeyboardEvent, type ReactNode, useCallback, useId, useMemo, useState } from "react";
import { FaArrowRotateLeft, FaArrowRotateRight, FaCropSimple, FaLeftRight, FaMagnifyingGlassMinus, FaMagnifyingGlassPlus, FaSliders, FaWandMagicSparkles } from "react-icons/fa6";
import { type Adjust, ADJUSTS, type FilterId, FILTERS, NO_ADJUST, photoMatrix } from "@/lib/photoFilters";
import { MAX_ZOOM, type Pic, type Place } from "@/lib/photoImage";
import { CENTRE, usePanZoom } from "./usePanZoom";

export type Edit = { place: Place; filter: FilterId; adjust: Adjust };
export const NO_EDIT: Edit = { place: CENTRE, filter: "none", adjust: NO_ADJUST };

const TOOLS = [
  { id: "crop", label: "Crop", icon: <FaCropSimple /> }, { id: "filters", label: "Filters", icon: <FaWandMagicSparkles /> }, { id: "adjust", label: "Adjust", icon: <FaSliders /> },
] as const;
const quiet = "inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#ddd3e8] bg-white px-3.5 text-[12.5px] font-semibold text-[#23265a] transition hover:bg-[#f1ecff] hover:text-[#5a34cb] disabled:opacity-50";

/** Tabs in one line; they scroll sideways on a narrow screen. Left and right arrow keys move between them. */
export function ToolTabs<K extends string>({ label, options, value, onChange }: { label: string; options: readonly { id: K; label: string; icon?: ReactNode }[]; value: K; onChange: (v: K) => void }) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (options.findIndex((o) => o.id === value) + step + options.length) % options.length;
    onChange(options[i].id);
    (e.currentTarget.children[i] as HTMLElement).focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className="flex gap-1 overflow-x-auto rounded-2xl border border-[#e0d6ea] bg-[#f3edf8] p-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === value} tabIndex={o.id === value ? 0 : -1} onClick={(e) => { onChange(o.id); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}
          className={`inline-flex h-9 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-[12.5px] font-semibold transition focus-visible:outline-2 focus-visible:outline-[#5a34cb] ${o.id === value ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "text-[#23265a] hover:bg-white/80"}`}>
          {o.icon ? <span aria-hidden>{o.icon}</span> : null}{o.label}
        </button>
      ))}
    </div>
  );
}

/** Crop, zoom, turn, filters and colour sliders. The picture itself is only changed when it is saved. */
export default function PhotoEditor({ pic, edit, onEdit, onChangePicture, busy }: { pic: Pic; edit: Edit; onEdit: (e: Edit) => void; onChangePicture: (what: "turn" | "mirror") => void; busy: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [tool, setTool] = useState<(typeof TOOLS)[number]["id"]>("crop");
  const short = Math.min(pic.width, pic.height), w = pic.width / short, h = pic.height / short;
  const onPlace = useCallback((place: Place) => onEdit({ ...edit, place }), [edit, onEdit]);
  const { ref, handlers, moving, zoomTo, nudge } = usePanZoom({ w, h, place: edit.place, onPlace });
  const matrix = useMemo(() => photoMatrix(edit.filter, edit.adjust), [edit.filter, edit.adjust]);
  const { zoom, x, y } = edit.place;

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }[e.key];
    if (step) { e.preventDefault(); nudge(step[0], step[1]); } else if (e.key === "+" || e.key === "=") zoomTo(zoom * 1.15); else if (e.key === "-") zoomTo(zoom / 1.15);
  };
  const thumb = useMemo(() => ({ width: `${w * 100}%`, height: `${h * 100}%`, left: `${(1 - w) * 50}%`, top: `${(1 - h) * 50}%` }), [w, h]);

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id={`${id}-now`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={matrix.join(" ")} /></filter>
        {FILTERS.map((f) => <filter key={f.id} id={`${id}-${f.id}`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={f.matrix.join(" ")} /></filter>)}
      </svg>

      <div className="mx-auto w-full max-w-[min(360px,46dvh)] md:max-w-none">
        <div ref={ref} {...handlers} tabIndex={0} role="group" onKeyDown={onKey} onDoubleClick={() => zoomTo(zoom > 1 ? 1 : 2)}
          aria-label="Your photo. Drag to move it, scroll or pinch to zoom. With the keyboard: arrow keys, plus and minus."
          className={`relative aspect-square w-full touch-none select-none overflow-hidden rounded-[22px] bg-[#1b1352] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5a34cb] ${moving ? "cursor-grabbing" : "cursor-grab"}`}>
          <div className="absolute inset-0" style={{ transform: `translate(${x * 100}%, ${y * 100}%) scale(${zoom})` }}>
            <img src={pic.url} alt="" draggable={false} className="pointer-events-none absolute max-w-none" style={{ ...thumb, filter: `url(#${id}-now)` }} />
          </div>
          {/* everything in the square is saved; most pages show the circle */}
          <span className="pointer-events-none absolute inset-0 rounded-full border border-white/80 shadow-[0_0_0_400px_rgba(16,10,52,0.45)]" aria-hidden />
          {moving ? <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_33.1%,rgba(255,255,255,.55)_33.1%_33.5%,transparent_33.5%_66.5%,rgba(255,255,255,.55)_66.5%_66.9%,transparent_66.9%),linear-gradient(to_bottom,transparent_33.1%,rgba(255,255,255,.55)_33.1%_33.5%,transparent_33.5%_66.5%,rgba(255,255,255,.55)_66.5%_66.9%,transparent_66.9%)]" aria-hidden /> : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <ToolTabs label="Editing tools" options={TOOLS} value={tool} onChange={setTool} />
        {tool === "crop" ? (
          <>
            <div>
              <label htmlFor={`${id}-zoom`} className="flex justify-between text-[12.5px] font-semibold"><span>Zoom</span><span className="tabular-nums text-[#4a4d78]">{Math.round(zoom * 100)}%</span></label>
              <div className="mt-2 flex items-center gap-3">
                <button type="button" onClick={() => zoomTo(zoom / 1.2)} disabled={zoom <= 1} aria-label="Zoom out" className={`${quiet} w-9 shrink-0 px-0!`}><FaMagnifyingGlassMinus aria-hidden /></button>
                <input id={`${id}-zoom`} type="range" min={100} max={MAX_ZOOM * 100} value={Math.round(zoom * 100)} onChange={(e) => zoomTo(Number(e.target.value) / 100)} className="h-6 min-w-0 flex-1 accent-[#5a34cb]" />
                <button type="button" onClick={() => zoomTo(zoom * 1.2)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in" className={`${quiet} w-9 shrink-0 px-0!`}><FaMagnifyingGlassPlus aria-hidden /></button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={quiet} disabled={busy} onClick={() => onChangePicture("turn")}><FaArrowRotateRight aria-hidden /> Turn</button>
              <button type="button" className={quiet} disabled={busy} onClick={() => onChangePicture("mirror")}><FaLeftRight aria-hidden /> Mirror</button>
              <button type="button" className={quiet} disabled={zoom === 1 && !x && !y} onClick={() => onPlace(CENTRE)}><FaArrowRotateLeft aria-hidden /> Reset</button>
            </div>
            <p className="text-[12px] leading-[18px] text-[#4a4d78]">Drag the photo to move it. Scroll or pinch to zoom. Most pages show the part inside the circle.</p>
          </>
        ) : tool === "filters" ? (
          <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label="Filter">
            {FILTERS.map((f) => {
              const on = f.id === edit.filter;
              return (
                <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => onEdit({ ...edit, filter: f.id })} className="group min-w-0 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5a34cb]">
                  <span className={`relative block aspect-square overflow-hidden rounded-xl ring-2 transition ${on ? "ring-[#5a34cb] ring-offset-2" : "ring-transparent group-hover:ring-[#cdbff5]"}`}><img src={pic.url} alt="" draggable={false} className="absolute max-w-none" style={{ ...thumb, filter: `url(#${id}-${f.id})` }} /></span>
                  <span className={`mt-1.5 block truncate text-[11.5px] font-semibold ${on ? "text-[#5a34cb]" : "text-[#4a4d78]"}`}>{f.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            {ADJUSTS.map((a) => (
              <div key={a.id}>
                <label htmlFor={`${id}-${a.id}`} className="flex justify-between text-[12.5px] font-semibold"><span>{a.label}</span><span className="tabular-nums text-[#4a4d78]">{edit.adjust[a.id] > 0 ? "+" : ""}{edit.adjust[a.id]}</span></label>
                <input id={`${id}-${a.id}`} type="range" min={-100} max={100} value={edit.adjust[a.id]} onChange={(e) => onEdit({ ...edit, adjust: { ...edit.adjust, [a.id]: Number(e.target.value) } })} className="mt-1 h-6 w-full accent-[#5a34cb]" />
              </div>
            ))}
            <button type="button" className={`${quiet} self-start`} disabled={ADJUSTS.every((a) => !edit.adjust[a.id])} onClick={() => onEdit({ ...edit, adjust: NO_ADJUST })}><FaArrowRotateLeft aria-hidden /> Reset</button>
          </>
        )}
      </div>
    </div>
  );
}
