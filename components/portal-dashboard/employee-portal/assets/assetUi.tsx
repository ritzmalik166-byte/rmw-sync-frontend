"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  FaBatteryHalf, FaCamera, FaCar, FaChair, FaCheck, FaClockRotateLeft, FaCode, FaComputerMouse, FaCube, FaDesktop, FaDisplay, FaEnvelope, FaHardDrive, FaHeadset,
  FaHourglassHalf, FaIdCard, FaKey, FaKeyboard, FaLaptop, FaMobileScreen, FaPrint, FaScrewdriverWrench, FaSimCard, FaTabletScreenButton, FaTrashCan, FaXmark,
} from "react-icons/fa6";
import { fmtDate, fmtTime } from "@/lib/employeePortal";
import type { HandoverStatus, TicketStatus } from "@/lib/employeeAssets";

const PURPLE = "from-[#efe5ff] to-[#d9c8fb] text-[#5a34cb]", BLUE = "from-[#e4f0fe] to-[#c4defc] text-[#0b62c8]", GREEN = "from-[#e4f8e8] to-[#c3ebd0] text-[#0a8a4a]";
const ORANGE = "from-[#fff0dd] to-[#fed6ab] text-[#d95f00]", PINK = "from-[#ffe9ee] to-[#fdcad4] text-[#d3123f]";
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
    <span className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${t.tone} ${className}`} aria-hidden>
      <span className="absolute -right-[12%] -top-[40%] aspect-square h-[110%] rounded-full bg-white/35" />
      <span className="absolute -bottom-[45%] -left-[8%] aspect-square h-[90%] rounded-full bg-white/25" />
      <span className={`relative drop-shadow-[0_4px_6px_rgba(60,40,140,0.2)] ${iconClassName}`}>{t.icon}</span>
    </span>
  );
}

export const when = (v: string | null) => (v ? `${fmtDate(v, { day: "numeric", month: "short", year: "numeric" })}, ${fmtTime(v)}` : "—");
export const isLate = (due: string) => new Date(due.replace(" ", "T")) < new Date();

type Pill = { label: string; icon: ReactNode; cls: string };
const WAIT = "bg-[#ffe6c4] text-[#94480a]", BUSY = "bg-[#ece5ff] text-[#4a29b0]", GOOD = "bg-[#c9ecd0] text-[#0a7040]", BAD = "bg-[#fdd9de] text-[#b80f36]", GREY = "bg-[#e9e5f1] text-[#4a4d78]";
export const HANDOVER_PILL: Record<HandoverStatus, Pill> = {
  pending: { label: "To hand over", icon: <FaHourglassHalf />, cls: WAIT }, handed_over: { label: "Handed over", icon: <FaClockRotateLeft />, cls: BUSY },
  completed: { label: "Completed", icon: <FaCheck />, cls: GOOD }, cancelled: { label: "Cancelled", icon: <FaXmark />, cls: GREY },
};
export const TICKET_PILL: Record<TicketStatus, Pill> = {
  open: { label: "Waiting", icon: <FaHourglassHalf />, cls: WAIT }, in_progress: { label: "In progress", icon: <FaScrewdriverWrench />, cls: BUSY },
  resolved: { label: "Solved", icon: <FaCheck />, cls: GOOD }, rejected: { label: "Declined", icon: <FaXmark />, cls: BAD }, cancelled: { label: "Cancelled", icon: <FaXmark />, cls: GREY },
};
export function StatePill({ pill }: { pill: Pill }) {
  return <span className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11.5px] font-semibold ${pill.cls}`}><span className="text-[10px]" aria-hidden>{pill.icon}</span>{pill.label}</span>;
}

/** Three-step progress line. `done` counts finished steps; `failed` marks the last one as stopped. */
export function Steps({ labels, done, failed = false }: { labels: string[]; done: number; failed?: boolean }) {
  return (
    <ol className="grid" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((l, i) => {
        const on = i < done, stop = failed && i === done - 1;
        return (
          <li key={l} className="relative flex flex-col items-center gap-1 text-center">
            {i ? <span className={`absolute right-[calc(50%+14px)] top-[9px] h-0.5 w-[calc(100%-28px)] rounded-full ${on ? "bg-[#6b42e0]" : "bg-[#e0d8ec]"}`} aria-hidden /> : null}
            <span className={`relative flex h-5 w-5 items-center justify-center rounded-full text-[9px] ${stop ? "bg-[#d8123f] text-white" : on ? "bg-[#5a34cb] text-white" : "border-2 border-[#d5cbe6] bg-white"}`} aria-hidden>{stop ? <FaXmark /> : on ? <FaCheck /> : null}</span>
            <span className={`text-[11.5px] leading-4 ${on ? "font-semibold" : "text-[#4a4d78]"}`}>{l}</span>
          </li>
        );
      })}
    </ol>
  );
}

export const FIELD = "h-10 w-full rounded-xl border border-[#ddd3e8] bg-white px-3 text-[13px] outline-none transition focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20 disabled:bg-[#f3eff5] disabled:text-[#6a6d8f]";
export const AREA = `${FIELD} h-auto min-h-[72px] resize-none py-2.5`;
export const LABEL = "mb-1.5 block text-[12px] font-semibold text-[#23265a]";

/** Two or more large buttons where one is chosen. */
export function Choice<T extends string>({ label, options, value, onChange, disabled = false }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-[#ece5f5] p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} disabled={disabled} onClick={() => onChange(o.id)}
          className={`min-h-9 rounded-lg px-1.5 py-1 text-[12px] font-semibold leading-4 transition disabled:opacity-60 ${value === o.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>{o.label}</button>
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
      <span className={LABEL}>{label} <span className="font-normal text-[#4a4d78]">(optional)</span></span>
      {photo && preview ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#ddd3e8] bg-white p-2">
          <img src={preview} alt="Selected photo" className="h-10 w-14 rounded-lg object-cover" /><span className="min-w-0 flex-1 truncate text-[12px]">{photo.name}</span>
          <button type="button" onClick={() => onPick(null)} aria-label="Remove photo" className="flex h-8 w-8 items-center justify-center rounded-lg text-[#b80f36] transition hover:bg-[#fdd9de]"><FaTrashCan aria-hidden /></button>
        </div>
      ) : (
        <label className="flex h-[60px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#bfaee6] bg-[#f8f5ff] text-[12.5px] font-semibold text-[#5a34cb] transition focus-within:ring-2 focus-within:ring-[#6b42e0]/40 hover:bg-[#f1ecff]">
          <FaCamera aria-hidden /> Add a photo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => choose(e.target.files?.[0] ?? null)} />
        </label>
      )}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-xl bg-[#fdd9de] px-3 py-2.5 text-[12.5px] font-medium text-[#9c0d2e]">{children}</p>;
}

export function Tabs<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string; count: number; alert?: boolean }[] }) {
  return (
    <div role="group" aria-label={label} className="grid shrink-0 auto-cols-fr grid-flow-col gap-1 rounded-xl bg-[#ece5f5] p-1">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-1 py-1 text-[12px] max-[359px]:flex-col max-[359px]:gap-0.5 max-[359px]:py-1.5 sm:px-2 font-semibold leading-4 transition ${value === o.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
          {o.label}
          <span className={`flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[11px] font-bold tabular-nums ${o.alert ? "bg-[#fb7a0a] text-white" : value === o.id ? "bg-white/20" : "bg-white"}`}>{o.count}</span>
        </button>
      ))}
    </div>
  );
}

/** Header artwork: a small desk with the usual equipment. */
export function AssetsScene({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 420 220" className={className} aria-hidden>
      <defs>
        <linearGradient id="as-screen" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#8f6bff" /><stop offset="1" stopColor="#ff8c6e" /></linearGradient>
        <linearGradient id="as-monitor" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#37d7c4" /><stop offset="1" stopColor="#2f6df0" /></linearGradient>
        <linearGradient id="as-metal" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#cfc6ee" /></linearGradient>
      </defs>
      <ellipse cx="215" cy="198" rx="195" ry="16" fill="#140d40" opacity=".28" />
      <rect x="26" y="180" width="372" height="12" rx="6" fill="url(#as-metal)" />
      {/* monitor */}
      <path d="M118 150h34l7 30h-48z" fill="#b9aee2" />
      <rect x="54" y="42" width="164" height="112" rx="12" fill="url(#as-metal)" /><rect x="62" y="50" width="148" height="90" rx="7" fill="url(#as-monitor)" />
      <path d="M62 122c30-28 48-6 74-26s44-24 74-10v47a7 7 0 0 1-7 7H69a7 7 0 0 1-7-7z" fill="#fff" opacity=".25" />
      <circle cx="84" cy="70" r="8" fill="#fff" opacity=".85" /><rect x="98" y="64" width="46" height="5" rx="2.5" fill="#fff" opacity=".85" /><rect x="98" y="73" width="30" height="4" rx="2" fill="#fff" opacity=".5" />
      {/* laptop */}
      <rect x="190" y="92" width="128" height="80" rx="9" fill="#2a2168" /><rect x="197" y="99" width="114" height="66" rx="5" fill="url(#as-screen)" />
      <path d="m243 118 26 14-26 14z" fill="#fff" opacity=".9" /><path d="M174 172h160l12 8H162z" fill="url(#as-metal)" />
      {/* phone, mouse, mug */}
      <g transform="rotate(8 362 146)"><rect x="344" y="112" width="36" height="68" rx="8" fill="#2a2168" /><rect x="348" y="118" width="28" height="54" rx="4" fill="#ffb14d" /><circle cx="362" cy="138" r="7" fill="#fff" opacity=".9" /><rect x="353" y="152" width="18" height="4" rx="2" fill="#fff" opacity=".8" /></g>
      <path d="M66 180c0-13 9-20 21-20s21 7 21 20z" fill="url(#as-metal)" /><path d="M87 160v9" stroke="#7145e2" strokeWidth="3" strokeLinecap="round" />
      {/* headset */}
      <path d="M262 82a30 30 0 0 1 60 0" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" /><rect x="254" y="72" width="14" height="26" rx="7" fill="#ff8c6e" /><rect x="316" y="72" width="14" height="26" rx="7" fill="#ff8c6e" />
      <circle cx="352" cy="58" r="17" fill="#2fe39b" /><path d="m344 58 6 6 11-12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="34" cy="62" r="5" fill="#ffb14d" /><circle cx="236" cy="28" r="6" fill="#ff8c6e" /><circle cx="394" cy="98" r="4" fill="#b9a5ff" />
    </svg>
  );
}
