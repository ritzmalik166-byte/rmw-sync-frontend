"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FaCompress, FaExpand, FaLocationCrosshairs, FaMagnifyingGlass, FaMinus, FaPlus, FaSitemap, FaXmark } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import { type MapNode, type TeamMapData, buildTeamTree, personNote } from "@/lib/teamMap";
import { type TeamMapHandle, createTeamMap } from "./teamMapEngine";

const panel = "rounded-2xl border border-[#e0d6ea] bg-white/90 shadow-[0_6px_18px_rgba(88,70,140,0.16)] backdrop-blur-sm";

function Tool({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="flex h-9 w-9 items-center justify-center rounded-xl text-[13.5px] text-[#23265a] transition hover:bg-[#ece5ff] hover:text-[#5a34cb] active:scale-95 disabled:opacity-40">
      {children}
    </button>
  );
}

/** The organization as a zoomable tree. Every person opens the shared profile popup. */
export default function TeamMap({ data, meId, focusId }: { data: TeamMapData; meId: number | null; focusId: number | null }) {
  const openProfile = useColleagueProfile();
  const [narrow] = useState(() => window.innerWidth < 640);
  const tree = useMemo(() => buildTeamTree(data, narrow), [data, narrow]);
  const box = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const minimap = useRef<HTMLCanvasElement>(null);
  const pulse = useRef<HTMLSpanElement>(null);
  const map = useRef<TeamMapHandle | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [full, setFull] = useState(false);
  const [query, setQuery] = useState("");
  const onMap = meId != null && tree.byUser.has(meId);

  useEffect(() => {
    if (!box.current || !backdrop.current || !canvas.current || !minimap.current || !pulse.current) return;
    const handle = createTeamMap({
      box: box.current, backdrop: backdrop.current, canvas: canvas.current, minimap: minimap.current, pulse: pulse.current, tree, meId,
      onPick: (n: MapNode) => n.person && openProfile(n.person),
      onZoom: setZoomPercent,
    });
    map.current = handle;
    return () => {
      handle.destroy();
      map.current = null;
    };
  }, [tree, meId, openProfile]);

  // "Show on map" from a profile popup
  useEffect(() => {
    if (focusId != null) map.current?.focus(focusId, true);
  }, [focusId, tree]);

  useEffect(() => {
    if (!full) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      // a profile popup on top closes first
      if (e.key === "Escape" && !document.getElementById("colleague-name")) setFull(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey, true);
    };
  }, [full]);

  const q = query.trim().toLowerCase();
  const found = q ? data.people.filter((p) => [p.user_name, p.designation, p.role_name, p.department_name].join(" ").toLowerCase().includes(q)) : [];
  const pick = (id: number) => {
    setQuery("");
    map.current?.focus(id, true);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const m = map.current;
    const act: Record<string, () => void> = {
      ArrowLeft: () => m?.panBy(80, 0), ArrowRight: () => m?.panBy(-80, 0), ArrowUp: () => m?.panBy(0, 80), ArrowDown: () => m?.panBy(0, -80),
      "+": () => m?.zoomBy(1.3), "=": () => m?.zoomBy(1.3), "-": () => m?.zoomBy(1 / 1.3), "0": () => m?.fit(),
    };
    if (!act[e.key]) return;
    e.preventDefault();
    act[e.key]();
  };

  return (
    <div ref={box} data-team-map
      className={`isolate overflow-hidden bg-[#f6effb] bg-[radial-gradient(#cdbff0_1.2px,transparent_1.3px)] [background-size:28px_28px] [font-family:var(--font-inter),system-ui,sans-serif] ${full ? "fixed inset-0 z-[20000]" : "relative h-full rounded-[18px] border border-[#e4d8ec] shadow-[0_8px_18px_rgba(88,70,140,0.14)]"}`}>
      <canvas ref={backdrop} className="absolute inset-0 h-full w-full" aria-hidden />
      <canvas ref={canvas} tabIndex={0} role="img" onKeyDown={onKeyDown}
        aria-label={`Team map with ${data.people.length} people. Use the arrow keys to move and plus or minus to zoom. To open someone’s profile with the keyboard, search for them.`}
        className="absolute inset-0 h-full w-full cursor-grab touch-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5a34cb]" />
      <span ref={pulse} className={`pointer-events-none absolute left-0 top-0 ${onMap ? "" : "hidden"}`} aria-hidden>
        <span className="absolute -inset-1.5 rounded-[inherit] border-[3px] border-[#7a50ee] opacity-70 motion-safe:animate-pulse" />
      </span>

      {/* search */}
      <div className="absolute left-3 top-3 w-[min(300px,calc(100%-76px))]">
        <label className={`${panel} flex h-10 items-center gap-2.5 px-3.5 focus-within:border-[#5a34cb]`}>
          <FaMagnifyingGlass className="shrink-0 text-[12px] text-[#5a34cb]" aria-hidden />
          <span className="sr-only">Find a person on the map</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a person" className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#0b0b4f] outline-none placeholder:text-[#5c5f82]" />
          {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-[#5c5f82] hover:text-[#5a34cb]"><FaXmark aria-hidden /></button> : null}
        </label>
        {q ? (
          <ul className={`${panel} mt-1.5 max-h-[264px] overflow-y-auto p-1.5`}>
            {found.slice(0, 20).map((p) => (
              <li key={p.user_id} className="flex items-center rounded-xl transition hover:bg-[#f1ecff]">
                <button type="button" onClick={() => pick(p.user_id)} className="flex min-w-0 flex-1 items-center gap-2.5 p-1.5 text-left">
                  <UserAvatar view={false} name={p.user_name} image={p.user_image} className="h-8 w-8 rounded-full text-[13.5px]" />
                  <span className="min-w-0"><span className="block truncate text-[12.5px] font-semibold leading-[18px] text-[#0b0b4f]">{p.user_name}{p.user_id === meId ? " (you)" : ""}</span><span className="block truncate text-[11.5px] leading-4 text-[#4a4d78]">{personNote(p)}</span></span>
                </button>
                <button type="button" onClick={() => openProfile(p)} className="mr-1.5 shrink-0 rounded-lg bg-[#ece5ff] px-2 py-1 text-[11.5px] font-semibold text-[#5a34cb] hover:bg-[#dfd4ff]" aria-label={`View ${p.user_name}’s profile`}>Profile</button>
              </li>
            ))}
            {!found.length ? <li className="px-3 py-2.5 text-[12px] text-[#4a4d78]">No one matches “{query.trim()}”.</li> : null}
          </ul>
        ) : null}
      </div>

      <div className={`${panel} absolute right-3 top-3 p-0.5`}>
        <Tool label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull((v) => !v)}>{full ? <FaCompress aria-hidden /> : <FaExpand aria-hidden />}</Tool>
      </div>

      {/* what the colours mean */}
      <ul className={`${panel} absolute bottom-3 left-3 flex flex-col gap-1.5 px-3 py-2 text-[11.5px] font-medium leading-4 text-[#23265a] sm:flex-row sm:gap-4`} aria-label="Map key">
        {onMap ? <li className="flex items-center gap-2"><span className="h-3 w-5 rounded bg-gradient-to-r from-[#7a50ee] to-[#5a34cb]" aria-hidden />You</li> : null}
        {onMap ? <li className="flex items-center gap-2"><span className="h-1 w-5 rounded-full bg-[#5a34cb]" aria-hidden />Your line</li> : null}
        <li className="flex items-center gap-2"><span className="h-3 w-5 rounded bg-[#2a1f6b]" aria-hidden />Owner</li>
      </ul>

      {/* minimap and zoom */}
      <div className="absolute bottom-3 right-3 flex flex-col items-end gap-2">
        <canvas ref={minimap} className={`${panel} hidden h-[118px] w-[190px] cursor-pointer touch-none md:block`} aria-hidden />
        <div className={`${panel} flex flex-col items-center p-0.5 sm:flex-row`} role="group" aria-label="Zoom">
          <Tool label="Zoom out" onClick={() => map.current?.zoomBy(1 / 1.4)}><FaMinus aria-hidden /></Tool>
          <span className="w-12 text-center text-[11.5px] font-semibold tabular-nums text-[#0b0b4f] max-sm:order-first max-sm:py-1">{zoomPercent}%</span>
          <Tool label="Zoom in" onClick={() => map.current?.zoomBy(1.4)}><FaPlus aria-hidden /></Tool>
          <span className="bg-[#e4dcea] max-sm:my-0.5 max-sm:h-px max-sm:w-7 sm:mx-1 sm:h-6 sm:w-px" aria-hidden />
          <Tool label="Show the whole tree" onClick={() => map.current?.fit()}><FaSitemap aria-hidden /></Tool>
          <Tool label="Find me" disabled={!onMap} onClick={() => meId != null && map.current?.focus(meId)}><FaLocationCrosshairs aria-hidden /></Tool>
        </div>
      </div>
    </div>
  );
}
