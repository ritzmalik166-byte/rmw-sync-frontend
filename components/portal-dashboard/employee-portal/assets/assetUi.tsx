"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  FaBatteryHalf, FaCamera, FaCar, FaChair, FaCheck, FaClockRotateLeft, FaCode, FaComputerMouse, FaCube, FaDesktop, FaDisplay, FaEnvelope, FaHardDrive, FaHeadset,
  FaHourglassHalf, FaIdCard, FaKey, FaKeyboard, FaLaptop, FaMobileScreen, FaPrint, FaScrewdriverWrench, FaSimCard, FaTabletScreenButton, FaTrashCan, FaXmark,
} from "react-icons/fa6";
import { fieldCls } from "@/components/portal-dashboard/kit";
import { fmtDate, fmtTime } from "@/lib/employeePortal";
import type { HandoverStatus, TicketStatus } from "@/lib/employeeAssets";

const PURPLE = "bg-hr-leave-soft text-hr-primary", BLUE = "bg-hr-half-soft text-hr-primary", GREEN = "bg-hr-success-soft text-hr-success-ink";
const ORANGE = "bg-hr-late-soft text-hr-late-ink", PINK = "bg-hr-absent-soft text-hr-absent-ink";
const TYPES: Record<string, { label: string; icon: ReactNode; tone: string }> = {
  laptop: { label: "Laptop", icon: <FaLaptop />, tone: PURPLE }, desktop: { label: "Desktop", icon: <FaDesktop />, tone: BLUE }, monitor: { label: "Monitor", icon: <FaDisplay />, tone: BLUE },
  mouse: { label: "Mouse", icon: <FaComputerMouse />, tone: ORANGE }, keyboard: { label: "Keyboard", icon: <FaKeyboard />, tone: GREEN }, headset: { label: "Headset", icon: <FaHeadset />, tone: PINK },
  charger: { label: "Charger", icon: <FaBatteryHalf />, tone: GREEN }, mobile: { label: "Mobile", icon: <FaMobileScreen />, tone: PINK }, tablet: { label: "Tablet", icon: <FaTabletScreenButton />, tone: PURPLE },
  sim: { label: "SIM card", icon: <FaSimCard />, tone: ORANGE }, printer: { label: "Printer", icon: <FaPrint />, tone: BLUE }, camera: { label: "Camera", icon: <FaCamera />, tone: PINK },
  storage: { label: "Storage", icon: <FaHardDrive />, tone: PURPLE }, software: { label: "Software", icon: <FaCode />, tone: BLUE }, email: { label: "Email account", icon: <FaEnvelope />, tone: ORANGE },
  id_card: { label: "ID card", icon: <FaIdCard />, tone: GREEN }, access_card: { label: "Access card", icon: <FaKey />, tone: ORANGE }, furniture: { label: "Furniture", icon: <FaChair />, tone: GREEN },
  vehicle: { label: "Vehicle", icon: <FaCar />, tone: PINK }, other: { label: "Other", icon: <FaCube />, tone: PURPLE },
};
export const ASSET_TYPES = Object.entries(TYPES).map(([id, t]) => ({ id, label: t.label }));
export const assetType = (id: string | null) => TYPES[id ?? "other"] ?? TYPES.other;
export const isPdf = (url: string | null) => Boolean(url && /\.pdf($|\?)|\/raw\/upload\//i.test(url));

/** The uploaded photo, or an icon of the asset type when there is none. */
export function AssetPicture({ type, url, name, className, iconClassName }: { type: string | null; url: string | null; name: string; className: string; iconClassName: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const t = assetType(type);
  if (url && !isPdf(url) && url !== failed) return <img src={url} alt={name} loading="lazy" onError={() => setFailed(url)} className={`bg-white object-cover ${className}`} />;
  return (
    <span className={`relative flex items-center justify-center overflow-hidden ${t.tone} ${className}`} aria-hidden>
      <span className={`relative drop- ${iconClassName}`}>{t.icon}</span>
    </span>
  );
}

export const when = (v: string | null) => (v ? `${fmtDate(v, { day: "numeric", month: "short", year: "numeric" })}, ${fmtTime(v)}` : "—");
export const isLate = (due: string) => new Date(due.replace(" ", "T")) < new Date();

type Pill = { label: string; icon: ReactNode; cls: string };
const WAIT = "bg-hr-late-soft text-hr-late-ink", BUSY = "bg-hr-half-soft text-hr-primary", GOOD = "bg-hr-success-soft text-hr-success-ink", BAD = "bg-hr-absent-soft text-hr-absent-ink", GREY = "bg-hr-fill text-hr-muted";
export const HANDOVER_PILL: Record<HandoverStatus, Pill> = {
  pending: { label: "To hand over", icon: <FaHourglassHalf />, cls: WAIT }, handed_over: { label: "Handed over", icon: <FaClockRotateLeft />, cls: BUSY },
  completed: { label: "Completed", icon: <FaCheck />, cls: GOOD }, cancelled: { label: "Cancelled", icon: <FaXmark />, cls: GREY },
};
export const TICKET_PILL: Record<TicketStatus, Pill> = {
  open: { label: "Waiting", icon: <FaHourglassHalf />, cls: WAIT }, in_progress: { label: "In progress", icon: <FaScrewdriverWrench />, cls: BUSY },
  resolved: { label: "Solved", icon: <FaCheck />, cls: GOOD }, rejected: { label: "Declined", icon: <FaXmark />, cls: BAD }, cancelled: { label: "Cancelled", icon: <FaXmark />, cls: GREY },
};
export function StatePill({ pill }: { pill: Pill }) {
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11.5px] font-semibold ${pill.cls}`}><span className="text-[11px]" aria-hidden>{pill.icon}</span>{pill.label}</span>;
}

/** Three-step progress line. `done` counts finished steps; `failed` marks the last one as stopped. */
export function Steps({ labels, done, failed = false }: { labels: string[]; done: number; failed?: boolean }) {
  return (
    <ol className="grid" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((l, i) => {
        const on = i < done, stop = failed && i === done - 1;
        return (
          <li key={l} className="relative flex flex-col items-center gap-1 text-center">
            {i ? <span className={`absolute right-[calc(50%+14px)] top-[9px] h-0.5 w-[calc(100%-28px)] rounded-full ${on ? "bg-hr-primary" : "bg-hr-leave-soft"}`} aria-hidden /> : null}
            <span className={`relative flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${stop ? "bg-hr-absent text-white" : on ? "bg-hr-primary text-white" : "border-2 border-hr-leave/25 bg-white"}`} aria-hidden>{stop ? <FaXmark /> : on ? <FaCheck /> : null}</span>
            <span className={`text-[11.5px] leading-4 ${on ? "font-semibold" : "text-hr-muted"}`}>{l}</span>
          </li>
        );
      })}
    </ol>
  );
}

export const FIELD = fieldCls;
export const AREA = `${fieldCls} !min-h-[88px] resize-none py-2.5`;
export const LABEL = "mb-1.5 block text-[12px] font-semibold text-hr-ink";

/** Two or more large buttons where one is chosen. */
export function Choice<T extends string>({ label, options, value, onChange, disabled = false }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-hr-fill p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} disabled={disabled} onClick={() => onChange(o.id)}
          className={`min-h-9 rounded-md px-1.5 max-md:min-h-11 py-1 text-[12px] font-semibold leading-4 transition disabled:opacity-60 ${value === o.id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>{o.label}</button>
      ))}
    </div>
  );
}

/** Choose one photo (PNG, JPG or WebP, up to 5 MB) and see it before it is sent. */
export function PhotoInput({ photo, onPick, onProblem, label = "Photo" }: { photo: File | null; onPick: (f: File | null) => void; onProblem: (message: string | null) => void; label?: string }) {
  const preview = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  function choose(f: File | null) {
    if (f && !/^image\/(png|jpeg|webp)$/.test(f.type)) return onProblem("Use a PNG, JPG or WebP photo.");
    if (f && f.size > 5 * 1024 * 1024) return onProblem("The photo must be 5 MB or smaller.");
    onProblem(null);
    onPick(f);
  }
  return (
    <div>
      <span className={LABEL}>{label} <span className="font-normal text-hr-muted">(optional)</span></span>
      {photo && preview ? (
        <div className="flex items-center gap-3 rounded-xl border border-hr-field bg-white p-2">
          <img src={preview} alt="Selected photo" className="h-10 w-14 rounded-lg object-cover" /><span className="min-w-0 flex-1 truncate text-[12px]">{photo.name}</span>
          <button type="button" onClick={() => onPick(null)} aria-label="Remove photo" className="flex h-8 w-8 items-center justify-center rounded-lg text-hr-absent-ink transition hover:bg-hr-absent-soft"><FaTrashCan aria-hidden /></button>
        </div>
      ) : (
        <label className="flex h-[60px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed border-hr-leave/25 bg-hr-subtle text-[12.5px] font-semibold text-hr-primary transition focus-within:ring-2 focus-within:ring-hr-primary/40 hover:bg-hr-fill">
          <FaCamera aria-hidden /> Add a photo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
        </label>
      )}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl bg-hr-absent-soft px-3 py-2.5 text-[12.5px] font-medium text-hr-absent-ink">{children}</p>;
}

export function Tabs<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string; count: number; alert?: boolean }[] }) {
  return (
    <div role="group" aria-label={label} className="grid shrink-0 auto-cols-fr grid-flow-col gap-1 rounded-xl bg-hr-fill p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-md max-md:min-h-11 px-1 py-1 text-[12px] max-[359px]:flex-col max-[359px]:gap-0.5 max-[359px]:py-1.5 sm:px-2 font-semibold leading-4 transition ${value === o.id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>
          {o.label}
          <span className={`flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[11px] font-semibold tabular-nums ${o.alert ? "bg-hr-late-ink text-white" : value === o.id ? "bg-hr-half-soft" : "bg-white"}`}>{o.count}</span>
        </button>
      ))}
    </div>
  );
}
