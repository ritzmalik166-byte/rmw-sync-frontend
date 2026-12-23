"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { select } from "d3-selection";
import "d3-transition";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { FaBuilding, FaCompress, FaCrown, FaExpand, FaGripVertical, FaLock, FaMinus, FaPen, FaPlus, FaSitemap, FaStar, FaTrash, FaUserPlus, FaUsers, FaUsersRectangle, FaXmark } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { type Department, type Structure, type Team, toneOf } from "@/lib/orgStructure";
import { type MapPerson, personNote } from "@/lib/teamMap";
import type { Save } from "./StructureForms";
import { type Popup, askDelete } from "./StructurePopups";
import { type Dragged, type Drop, planDrop } from "./mapDrop";
import { SearchBox, count, matches } from "./structureUi";

const panel = "rounded-2xl border border-[#e0d6ea] bg-white/95 shadow-[0_8px_22px_rgba(60,40,130,0.16)] backdrop-blur";
/** A place that lights up while something is dragged over it (data-over is set directly, so nothing re-renders). */
const spot = "transition-shadow data-[over=yes]:ring-4 data-[over=yes]:ring-[#6b42e0] data-[over=no]:ring-4 data-[over=no]:ring-[#e88a9f]";
const small = "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[13px] text-[#4a4d78] transition hover:bg-white hover:text-[#5a34cb]";
const HOLD_MS = 260; // touch: hold this long to pick something up, so a quick swipe still moves the map

/** Edit the structure by dragging people and teams, or by tapping them. Every drag has the same action in a popup. */
export default function StructureMap({ s, open, save, busy, blocked }: { s: Structure; open: (p: Popup) => void; save: Save; busy: boolean; /** A popup is open. */ blocked: boolean }) {
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), ghost = useRef<HTMLDivElement>(null);
  const zoomer = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const [percent, setPercent] = useState(100);
  const [full, setFull] = useState(false);
  const [tray, setTray] = useState(() => window.innerWidth >= 1024);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [drag, setDrag] = useState<{ what: Dragged; drop: Drop } | null>(null);
  const owner = s.people.find((p) => p.is_owner);
  const old = s.teamsIn(null);

  // ---- pan and zoom
  const sheet = useRef(tray);
  useEffect(() => { sheet.current = tray; }, [tray]);
  /** Shows everything; `readable` instead keeps the names large enough to read and starts at the top. */
  const fit = useCallback((ms = 350, readable = false) => {
    const el = stage.current, w = world.current;
    if (!el || !w || !zoomer.current) return;
    // the open people panel covers the left side on wide screens
    const left = sheet.current && el.clientWidth >= 760 && window.innerWidth >= 1024 ? 290 : 0;
    const W = el.clientWidth - left, H = el.clientHeight, k = Math.min(1, Math.max(readable ? 0.72 : 0.2, Math.min((W - 40) / w.offsetWidth, readable ? 1 : (H - 140) / w.offsetHeight)));
    // the owner stays in the middle, and the top of the tree is never off the screen
    const t = zoomIdentity.translate(left + (W - w.offsetWidth * k) / 2, Math.max(64, (H - 60 - w.offsetHeight * k) / 2)).scale(k);
    select(el).transition().duration(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms).call(zoomer.current.transform, t);
  }, []);
  useEffect(() => {
    const el = stage.current!;
    const z = zoom<HTMLDivElement, unknown>().scaleExtent([0.15, 2])
      // a mouse press on a card drags the card; a finger moves the map unless it is held still first
      .filter((e: Event) => !(e as MouseEvent).button && (e.type !== "mousedown" || !(e.target as Element).closest("[data-drag],button")))
      .on("zoom", (e) => {
        world.current!.style.transform = `translate(${e.transform.x}px,${e.transform.y}px) scale(${e.transform.k})`;
        setPercent(Math.round(e.transform.k * 100));
      });
    zoomer.current = z;
    select(el).call(z).on("dblclick.zoom", null);
    fit(0, true);
    return () => void select(el).on(".zoom", null);
  }, [fit]);
  const zoomBy = (k: number) => zoomer.current && select(stage.current!).transition().duration(200).call(zoomer.current.scaleBy, k);
  const show = (id: number) => {
    const card = world.current!.querySelector<HTMLElement>(`[data-card="${id}"]`), el = stage.current!, z = zoomer.current;
    if (!card || !z) return;
    const a = card.getBoundingClientRect(), b = world.current!.getBoundingClientRect(), k = b.width / world.current!.offsetWidth;
    const x = (a.left + a.width / 2 - b.left) / k, y = (a.top + a.height / 2 - b.top) / k;
    select(el).transition().duration(500).call(z.transform, zoomIdentity.translate(el.clientWidth / 2 - x, el.clientHeight / 2 - y));
    card.animate([{ boxShadow: "0 0 0 0 rgba(107,66,224,.9)" }, { boxShadow: "0 0 0 14px rgba(107,66,224,0)" }], { duration: 900, iterations: 3 });
  };

  // ---- dragging. The latest values are read through a ref, so the listeners are set up once.
  const latest = useRef({ s, picked, busy, blocked, save, open });
  useEffect(() => { latest.current = { s, picked, busy, blocked, save, open }; });
  useEffect(() => {
    const root = box.current!;
    let from: { id: number; x: number; y: number; el: HTMLElement; touch: boolean } | null = null;
    let active: { what: Dragged; place: HTMLElement | null; drop: Drop } | null = null;
    let hold = 0, frame = 0, x = 0, y = 0, moved = false, ready = false;

    const mark = (el: HTMLElement | null, drop: Drop) => {
      if (active?.place && active.place !== el) delete active.place.dataset.over;
      if (el && drop) el.dataset.over = drop.ok ? "yes" : "no";
    };
    const look = () => {
      if (!active) return;
      const under = document.elementFromPoint(x, y);
      const el = root.contains(under) ? under!.closest<HTMLElement>(active.what.kind === "team" ? '[data-drop^="department:"]' : "[data-drop]") : null;
      if (el === active.place) return;
      const drop = el ? planDrop(latest.current.s, active.what, el.dataset.drop!) : null;
      mark(el, drop);
      active.place = el;
      active.drop = drop;
      setDrag({ what: active.what, drop });
    };
    // near an edge the map moves along, so far-away places can be reached; not before the pointer has been away from the edges, or picking
    // somebody up from the people panel would already move it
    const glide = () => {
      if (!active) return;
      const r = stage.current!.getBoundingClientRect(), edge = 56, pull = (v: number, a: number, b: number) => (v < a + edge ? Math.min(1, (a + edge - v) / edge) : v > b - edge ? -Math.min(1, (v - b + edge) / edge) : 0);
      const dx = pull(x, r.left, r.right), dy = pull(y, r.top, r.bottom);
      if (!dx && !dy) ready = true;
      const onTray = document.elementFromPoint(x, y)?.closest("[data-tray]");
      if ((dx || dy) && ready && zoomer.current && !onTray) {
        const k = world.current!.getBoundingClientRect().width / world.current!.offsetWidth;
        select(stage.current!).call(zoomer.current.translateBy, (dx * 11) / k, (dy * 11) / k);
        look();
      }
      frame = requestAnimationFrame(glide);
    };
    const place = () => { if (ghost.current) ghost.current.style.transform = `translate(${x + 14}px,${y + 14}px)`; };
    const begin = () => {
      if (!from) return;
      const now = latest.current, [kind, idText] = from.el.dataset.drag!.split(":"), id = Number(idText);
      const what: Dragged = kind === "team" ? { kind: "team", id } : { kind: "person", ids: now.picked.has(id) ? [...now.picked] : [id] };
      active = { what, place: null, drop: null };
      moved = true;
      ready = false;
      root.dataset.dragging = "";
      document.body.style.userSelect = "none";
      window.getSelection()?.removeAllRanges();
      if (from.touch) navigator.vibrate?.(12);
      setDrag({ what, drop: null });
      requestAnimationFrame(place);
      look();
      frame = requestAnimationFrame(glide);
    };
    const stop = () => {
      window.clearTimeout(hold);
      cancelAnimationFrame(frame);
      mark(null, null);
      from = active = null;
      delete root.dataset.dragging;
      document.body.style.userSelect = "";
      setDrag(null);
    };
    const down = (e: PointerEvent) => {
      moved = false;
      if (from) return stop(); // a second finger: that is a pinch
      const el = (e.target as Element).closest<HTMLElement>("[data-drag]");
      if (!el || e.button || latest.current.busy || latest.current.blocked) return;
      const inner = (e.target as Element).closest("button");
      if (inner && inner !== el) return;
      from = { id: e.pointerId, x: e.clientX, y: e.clientY, el, touch: e.pointerType !== "mouse" };
      x = e.clientX; y = e.clientY;
      if (from.touch) hold = window.setTimeout(begin, HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      x = e.clientX; y = e.clientY;
      if (!active) {
        if (Math.hypot(x - from.x, y - from.y) < (from.touch ? 9 : 5)) return;
        if (from.touch) return stop();
        begin();
      }
      place();
      look();
    };
    const up = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      const drop = active?.drop;
      stop();
      if (!drop?.ok) return;
      setPicked(new Set());
      if (drop.ask) latest.current.open(drop.ask); else void latest.current.save(drop.changes, drop.done);
    };
    const cancel = (e: PointerEvent) => { if (from?.id === e.pointerId) stop(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && active) { e.stopPropagation(); stop(); } };
    // while something is held, the finger must not move the map or scroll the list
    const touch = (e: TouchEvent) => { if (active) { e.preventDefault(); e.stopPropagation(); } };
    // the click that ends a drag is not a tap
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    const menu = (e: Event) => { if (from?.touch) e.preventDefault(); };
    root.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
    root.addEventListener("touchmove", touch, { passive: false, capture: true });
    root.addEventListener("click", click, true);
    root.addEventListener("contextmenu", menu);
    return () => {
      stop();
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      root.removeEventListener("touchmove", touch, { capture: true });
      root.removeEventListener("click", click, true);
      root.removeEventListener("contextmenu", menu);
    };
  }, []);

  useEffect(() => {
    if (!full) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-structure-dialog]") && !document.getElementById("colleague-name")) setFull(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);

  const tap = useCallback((id: number, add: boolean) => {
    if (!add) return open({ kind: "person", id });
    setPicked((now) => { const next = new Set(now); if (!next.delete(id)) next.add(id); return next; });
  }, [open]);
  const arrows = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || !zoomer.current) return;
    const step: Record<string, [number, number]> = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] };
    if (step[e.key]) select(stage.current!).call(zoomer.current.translateBy, ...step[e.key]);
    else if (e.key === "+" || e.key === "=") zoomBy(1.3);
    else if (e.key === "-") zoomBy(1 / 1.3);
    else if (e.key === "0") fit();
    else return;
    e.preventDefault();
  };

  // HR places people in departments; a manager places their own people in teams
  const found = useMemo(() => (query.trim() ? s.people.filter((p) => matches(p, query)) : s.me.full ? s.withoutDepartment : s.departments.filter((d) => s.canManage(d.id)).flatMap(s.looseIn)), [query, s]);
  const waiting = s.me.full ? "No department" : "Not in a team";
  const dragName = drag?.what.kind === "team" ? s.team.get(drag.what.id)?.team_name : drag ? (drag.what.ids.length === 1 ? s.person.get(drag.what.ids[0])?.user_name : count(drag.what.ids.length, "person", "people")) : "";
  return (
    <div ref={box} data-structure-map
      className={`isolate select-none overflow-hidden bg-[#f6effb] bg-[radial-gradient(#cdbff0_1.2px,transparent_1.3px)] [background-size:26px_26px] text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif] [-webkit-touch-callout:none] ${full ? "fixed inset-0 z-[20000]" : "relative h-[calc(100dvh-306px-env(safe-area-inset-bottom))] min-h-[400px] rounded-[18px] border border-[#e4d8ec] shadow-[0_8px_18px_rgba(88,70,140,0.14)] lg:h-[calc(100dvh-280px)] lg:min-h-[480px]"}`}>
      <div ref={stage} tabIndex={0} onKeyDown={arrows} role="group" aria-label="Editable map of departments and teams. Arrow keys move it, plus and minus zoom. Tab goes to the people and teams; press Enter on one to change it."
        className="absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5a34cb]">
        <div ref={world} className="absolute left-0 top-0 flex w-max origin-top-left flex-col items-center">
          {owner ? (
            <button type="button" onClick={() => tap(owner.user_id, false)} className="flex w-[260px] items-center gap-3 rounded-[22px] bg-gradient-to-br from-[#2a1f6b] to-[#5a34cb] p-3 text-left text-white shadow-[0_10px_24px_rgba(42,31,107,0.35)]">
              <UserAvatar name={owner.user_name} image={owner.user_image} className="h-12 w-12 rounded-full border-2 border-white/70 text-[20px]" />
              <span className="min-w-0"><span className="block truncate text-[15.5px] font-bold leading-5">{owner.user_name}</span><span className="block text-[13px] leading-[18px] text-[#e0d8ff]">Organization owner</span></span>
            </button>
          ) : null}
          {s.departments.length || old.length ? <span className="h-8 w-[3px] bg-[#cbbde6]" aria-hidden /> : null}
          <div className="flex items-start">
            {s.departments.map((d) => <Branch key={d.id}><DepartmentFrame d={d} s={s} open={open} tap={tap} picked={picked} /></Branch>)}
            {old.length ? (
              <Branch>
                <section className="rounded-[24px] border-2 border-dashed border-[#c9c0d8] bg-white/55 p-3.5" aria-label="Teams without a department">
                  <h3 className="px-1 text-[16px] font-bold leading-6">No department</h3>
                  <p className="mb-3 px-1 text-[13px] leading-[18px] text-[#4a4d78]">{s.departments.length ? "Drag a team into its department" : "Create a department, then drag this in"}</p>
                  <div className="flex items-start gap-3">{old.map((t) => <TeamFrame key={t.id} t={t} s={s} open={open} tap={tap} picked={picked} />)}</div>
                </section>
              </Branch>
            ) : null}
          </div>
          {!s.departments.length ? (
            <button type="button" onClick={() => open({ kind: "department" })} className="mt-8 flex w-[300px] flex-col items-center gap-2 rounded-[24px] border-2 border-dashed border-[#a88ff0] bg-white/70 px-6 py-8 text-center transition hover:bg-white">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5a34cb] text-[18px] text-white"><FaPlus aria-hidden /></span>
              <span className="text-[16px] font-bold">Create the first department</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* people: those without a department, or everyone matching the search */}
      {tray ? (
        <aside data-tray data-drop="out" aria-label="People"
          className={`${panel} ${spot} absolute z-10 flex flex-col overflow-hidden max-lg:inset-x-2 max-lg:bottom-[72px] max-lg:h-[46%] lg:bottom-3 lg:left-3 lg:top-3 lg:w-[278px] ${drag ? "max-lg:pointer-events-none max-lg:opacity-0" : ""}`}>
          <header className="flex items-center gap-2 py-2 pl-4 pr-1.5">
            <h3 className="min-w-0 flex-1 truncate text-[14.5px] font-bold">{query.trim() ? "Search results" : waiting} <span className="font-semibold tabular-nums text-[#5a34cb]">{found.length}</span></h3>
            <button type="button" onClick={() => setTray(false)} aria-label="Hide people" className={small}><FaXmark aria-hidden /></button>
          </header>
          <div className="px-2.5 pb-2"><SearchBox value={query} onChange={setQuery} label="Find anyone" /></div>
          <ul className="min-h-0 flex-1 touch-pan-y space-y-1.5 overflow-y-auto overscroll-contain px-2.5 pb-2.5">
            {found.map((p) => (
              <li key={p.user_id} className="flex items-center gap-1">
                <PersonCard p={p} note={query.trim() ? s.placeOf(p.user_id) : personNote(p)} draggable={s.me.full || s.canManage(s.departmentOf(p.user_id)?.id ?? null)} picked={picked.has(p.user_id)} tap={tap} />
                {query.trim() && (s.departmentOf(p.user_id) || s.teamOf(p.user_id)) ? <button type="button" onClick={() => { show(p.user_id); if (window.innerWidth < 1024) setTray(false); }} aria-label={`Show ${p.user_name} on the map`} title="Show on the map" className={small}><FaSitemap aria-hidden /></button> : null}
              </li>
            ))}
            {!found.length ? <li className="px-3 py-8 text-center text-[13.5px] leading-5 text-[#4a4d78]">{query.trim() ? "No one matches" : s.me.full ? "Everyone has a department" : "Everyone in your department has a team"}</li> : null}
          </ul>
        </aside>
      ) : null}

      <div className={`${panel} absolute right-3 top-3 z-10 p-0.5`}><Tool label={full ? "Exit full screen" : "Full screen"} icon={full ? <FaCompress aria-hidden /> : <FaExpand aria-hidden />} onClick={() => setFull((v) => !v)} /></div>

      {picked.size ? (
        <div className={`${panel} absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-1 py-1 pl-4 pr-1 text-[13.5px] font-semibold`}>
          {picked.size} selected<button type="button" onClick={() => setPicked(new Set())} aria-label="Clear the selection" className={small}><FaXmark aria-hidden /></button>
        </div>
      ) : null}

      <div role="toolbar" aria-label="Map tools" className={`${panel} absolute bottom-3 left-1/2 z-10 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center p-1 ${tray ? "lg:left-[calc(50%+145px)]" : ""}`}>
        <Tool label="People" icon={<FaUsers aria-hidden />} onClick={() => setTray((v) => !v)} text="People" on={tray} />
        <Tool label="New department" icon={<FaBuilding aria-hidden />} onClick={() => open({ kind: "department" })} text="Department" />
        <Tool label="New team" icon={<FaUsersRectangle aria-hidden />} onClick={() => open({ kind: "team" })} text="Team" />
        <span className="mx-1 h-6 w-px shrink-0 bg-[#e0d6ea]" aria-hidden />
        <Tool label="Zoom out" icon={<FaMinus aria-hidden />} onClick={() => zoomBy(1 / 1.35)} />
        <button type="button" onClick={() => fit()} title="Show everything" aria-label={`Zoom ${percent}%. Show everything`} className="h-11 w-12 shrink-0 rounded-xl text-[13px] font-semibold tabular-nums hover:bg-[#f1ecff]">{percent}%</button>
        <Tool label="Zoom in" icon={<FaPlus aria-hidden />} onClick={() => zoomBy(1.35)} />
      </div>

      {/* follows the pointer and says what letting go will do */}
      <div ref={ghost} className={`pointer-events-none fixed left-0 top-0 z-[30000] ${drag ? "" : "hidden"}`} aria-hidden>
        <div className="flex max-w-[280px] items-center gap-2 rounded-xl border-2 border-[#6b42e0] bg-white px-3 py-2 text-[13.5px] font-semibold shadow-[0_14px_30px_rgba(40,24,110,0.35)]"><FaGripVertical className="shrink-0 text-[#6b42e0]" /><span className="truncate">{dragName}</span></div>
        {drag?.drop ? <p className={`mt-1.5 w-max max-w-[260px] rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold leading-4 text-white ${drag.drop.ok ? "bg-[#5a34cb]" : "bg-[#b80f36]"}`}>{drag.drop.label}</p> : null}
      </div>
    </div>
  );
}

function Tool({ label, icon, onClick, text, on }: { label: string; icon: ReactNode; onClick: () => void; text?: string; on?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={on} title={label}
      className={`flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[14px] font-semibold transition active:scale-95 ${text ? "md:px-3" : ""} ${on ? "bg-[#5f3ad0] text-white" : "text-[#33366b] hover:bg-[#f1ecff] hover:text-[#5a34cb]"}`}>
      {icon}{text ? <span className="max-md:hidden">{text}</span> : null}
    </button>
  );
}

/** One child of the owner, with its part of the line above it. */
function Branch({ children }: { children: ReactNode }) {
  return (
    <div className="group/branch relative px-5 pt-8">
      <span className="absolute left-0 top-0 h-[3px] w-1/2 bg-[#cbbde6] group-first/branch:hidden" aria-hidden />
      <span className="absolute right-0 top-0 h-[3px] w-1/2 bg-[#cbbde6] group-last/branch:hidden" aria-hidden />
      <span className="absolute left-1/2 top-0 h-8 w-[3px] -translate-x-1/2 bg-[#cbbde6]" aria-hidden />
      {children}
    </div>
  );
}

type FrameProps = { s: Structure; open: (p: Popup) => void; tap: (id: number, add: boolean) => void; picked: ReadonlySet<number> };

const PersonCard = memo(function PersonCard({ p, note, draggable, picked, tap, badge }: { p: MapPerson; note: string; draggable: boolean; picked: boolean; tap: (id: number, add: boolean) => void; badge?: "manager" | "lead" }) {
  return (
    <button type="button" data-card={p.user_id} data-drag={draggable ? `person:${p.user_id}` : undefined} onClick={(e) => tap(p.user_id, draggable && (e.shiftKey || e.ctrlKey || e.metaKey))} aria-haspopup="dialog"
      className={`flex h-[52px] w-full min-w-0 items-center gap-2.5 rounded-[14px] border bg-white px-2 text-left transition hover:border-[#a88ff0] hover:shadow-[0_4px_12px_rgba(88,70,140,0.18)] ${draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} ${picked ? "border-[#5a34cb] ring-2 ring-[#5a34cb]" : "border-[#e4dbf0]"}`}>
      <UserAvatar name={p.user_name} image={p.user_image} className="pointer-events-none h-9 w-9 rounded-full text-[15px]" />
      <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold leading-[18px]">{p.user_name}</span><span className="block truncate text-[12px] leading-4 text-[#4a4d78]">{note}</span></span>
      {badge ? <span className="shrink-0 pr-1 text-[14px] text-[#c27c00]" aria-hidden>{badge === "manager" ? <FaCrown /> : <FaStar />}</span> : null}
    </button>
  );
});

/** The empty place of a manager or lead: drop somebody here, or tap to choose. */
function Vacant({ label, onClick }: { label: string; onClick?: () => void }) {
  const cls = "flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-[#c3b3ea] bg-white/60 px-3 text-[13px] font-semibold";
  return onClick ? <button type="button" onClick={onClick} className={`${cls} text-[#5a34cb] transition hover:bg-white`}><FaPlus className="text-[11px]" aria-hidden />{label}</button> : <p className={`${cls} text-[#5c5f82]`}>None yet</p>;
}

function DepartmentFrame({ d, s, open, tap, picked }: FrameProps & { d: Department }) {
  const tone = toneOf(d.id), manager = s.person.get(d.manager_id ?? 0), teams = s.teamsIn(d.id), loose = s.looseIn(d), mine = s.canManage(d.id);
  const unit = { unit: "department", id: d.id } as const;
  // the manager is shown where they belong; a second department only shows the name
  return (
    <section data-drop={`department:${d.id}`} aria-label={`Department ${d.department_name}`} className={`min-w-[270px] rounded-[24px] border-2 p-3.5 ${tone.soft} ${tone.line} ${spot}`}>
      <header className="flex items-center gap-2 pl-1">
        <span className={`h-3.5 w-3.5 shrink-0 rounded-[5px] ${tone.solid}`} aria-hidden />
        <h3 className="w-0 flex-1 truncate text-[17px] font-bold leading-9 tracking-[-0.02em]" title={d.department_name}>{d.department_name}</h3>
        <span className={`text-[13px] font-bold tabular-nums ${tone.ink}`}>{s.departmentPeople.get(d.id)!.length}<span className="sr-only"> people</span></span>
        {mine ? <button type="button" onClick={() => open({ kind: "department", id: d.id })} aria-label={`Edit ${d.department_name}`} title="Edit" className={small}><FaPen aria-hidden /></button> : <span className={`${small} hover:bg-transparent`} title="Another manager looks after this department"><FaLock aria-hidden /></span>}
        {s.me.full ? <button type="button" onClick={() => open(askDelete(s, unit))} aria-label={`Delete ${d.department_name}`} title="Delete" className={`${small} -ml-1`}><FaTrash aria-hidden /></button> : null}
      </header>

      <div className="mx-auto mt-2 w-[242px]">
        <p className="mb-1 text-center text-[12.5px] font-semibold text-[#4a4d78]">Manager</p>
        <div data-drop={`manager:${d.id}`} className={`rounded-[14px] ${spot}`}>
          {manager ? <PersonCard p={manager} note={s.manages(manager.user_id).length > 1 ? `Manages ${s.manages(manager.user_id).length} departments` : personNote(manager)} draggable={s.me.full} picked={picked.has(manager.user_id)} tap={tap} badge="manager" /> : <Vacant label="Choose a manager" onClick={s.me.full ? () => open({ kind: "head", ...unit }) : undefined} />}
        </div>
      </div>

      <div className="mt-4 flex items-start justify-center gap-3">
        {teams.map((t) => <TeamFrame key={t.id} t={t} s={s} open={open} tap={tap} picked={picked} />)}
        {loose.length || !teams.length ? (
          <div className="w-[242px] rounded-[18px] border-2 border-dashed border-[#d3c8e4] bg-white/45 p-2.5">
            <p className="px-1 pb-2 text-[13.5px] font-semibold leading-5 text-[#4a4d78]">{loose.length ? <>Not in a team yet <span className="tabular-nums">{loose.length}</span></> : s.me.full ? "Drag people here" : "HR adds the people"}</p>
            <div className={loose.length > 8 ? "grid w-max grid-cols-2 gap-1.5 [&>*]:w-[218px]" : "space-y-1.5"}>{loose.map((p) => <PersonCard key={p.user_id} p={p} note={personNote(p)} draggable={mine} picked={picked.has(p.user_id)} tap={tap} />)}</div>
          </div>
        ) : null}
      </div>

      {mine ? (
        <div className="mt-3 flex justify-center gap-2">
          <button type="button" onClick={() => open({ kind: "team", departmentId: d.id })} className="flex h-10 items-center gap-2 rounded-xl bg-white/80 px-3.5 text-[13.5px] font-semibold text-[#5a34cb] transition hover:bg-white"><FaPlus aria-hidden /> Team</button>
          {s.me.full ? <button type="button" onClick={() => open({ kind: "add", ...unit })} className="flex h-10 items-center gap-2 rounded-xl bg-white/80 px-3.5 text-[13.5px] font-semibold text-[#5a34cb] transition hover:bg-white"><FaUserPlus aria-hidden /> People</button> : null}
        </div>
      ) : null}
    </section>
  );
}

function TeamFrame({ t, s, open, tap, picked }: FrameProps & { t: Team }) {
  const lead = s.person.get(t.lead_id ?? 0), people = s.teamPeople.get(t.id)!.filter((p) => p.user_id !== t.lead_id), mine = s.canManage(t.department_id);
  // people in an old team without a department keep that team when they are given a department
  return (
    <section data-drop={`team:${t.id}`} aria-label={`Team ${t.team_name}`} className={`${people.length > 8 ? "w-[462px]" : "w-[242px]"} shrink-0 rounded-[18px] border border-[#ddd2ec] bg-[#fdfaff] p-2.5 shadow-[0_4px_12px_rgba(88,70,140,0.1)] ${spot}`}>
      <header data-drag={s.me.full ? `team:${t.id}` : undefined} className={`flex items-center gap-1 ${s.me.full ? "cursor-grab active:cursor-grabbing" : ""}`}>
        {s.me.full ? <FaGripVertical className="shrink-0 text-[12px] text-[#a79bc4]" aria-hidden /> : null}
        <h4 className="min-w-0 flex-1 truncate pl-1 text-[14.5px] font-bold leading-9" title={t.team_name}>{t.team_name}</h4>
        {mine ? <button type="button" onClick={() => open({ kind: "team", id: t.id })} aria-label={`Edit ${t.team_name}`} title="Edit" className={small}><FaPen aria-hidden /></button> : null}
        {mine ? <button type="button" onClick={() => open(askDelete(s, { unit: "team", id: t.id }))} aria-label={`Delete ${t.team_name}`} title="Delete" className={`${small} -ml-1`}><FaTrash aria-hidden /></button> : null}
      </header>
      <p className="mb-1 mt-1 px-1 text-[12.5px] font-semibold text-[#4a4d78]">Team lead</p>
      <div data-drop={`lead:${t.id}`} className={`rounded-[14px] ${spot}`}>
        {lead ? <PersonCard p={lead} note={personNote(lead)} draggable={mine} picked={picked.has(lead.user_id)} tap={tap} badge="lead" /> : <Vacant label="Choose a lead" onClick={mine ? () => open({ kind: "head", unit: "team", id: t.id }) : undefined} />}
      </div>
      <p className="mb-1 mt-2.5 px-1 text-[12.5px] font-semibold text-[#4a4d78]">Members <span className="tabular-nums">{people.length}</span></p>
      <div className={`grid gap-1.5 ${people.length > 8 ? "grid-cols-2" : ""}`}>{people.map((p) => <PersonCard key={p.user_id} p={p} note={personNote(p)} draggable={mine} picked={picked.has(p.user_id)} tap={tap} />)}</div>
      {mine ? <button type="button" onClick={() => open({ kind: "add", unit: "team", id: t.id })} className="mt-1.5 flex h-10 w-full items-center justify-center gap-2 rounded-[14px] text-[13px] font-semibold text-[#5a34cb] transition hover:bg-[#f1ecff]"><FaUserPlus aria-hidden /> Add people</button> : null}
    </section>
  );
}
