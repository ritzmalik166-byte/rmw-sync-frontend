"use client";

import type { ReactNode } from "react";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaCheck, FaChevronRight, FaCircleHalfStroke, FaFingerprint, FaGift, FaMinus, FaMugHot,
  FaPenToSquare, FaPlane, FaRegClock, FaXmark,
} from "react-icons/fa6";
import { type AttendanceDay, fmtDate, fmtDuration, fmtTime } from "@/lib/employeePortal";
import { dayKind } from "./AttendanceMonthCalendar";

/** Building blocks for the attendance history and tasks pages. Colours follow the illustrated home (./homeUi). */

type Kind = ReturnType<typeof dayKind>;

/** The employee an HR user or admin is looking at. Left out on the employee's own pages. */
export type ViewedPerson = { id: string; name: string; about: string; photo: ReactNode };

export const DAY_STYLE: Record<Kind, { label: string; icon: ReactNode; cell: string; solid: string; text: string }> = {
  present: { label: "Present", icon: <FaCheck />, cell: "border-[#bfe6cb] bg-gradient-to-br from-[#e8f8e8] to-[#d9f3e0]", solid: "bg-[#0b9a55] text-white", text: "text-[#0a7f45]" },
  late: { label: "Late", icon: <FaRegClock />, cell: "border-[#f8d3ab] bg-gradient-to-br from-[#ffefdd] to-[#fee0c0]", solid: "bg-[#fb7a0a] text-white", text: "text-[#a84a00]" },
  half_day: { label: "Half day", icon: <FaCircleHalfStroke />, cell: "border-[#f3dc9c] bg-gradient-to-br from-[#fff8e0] to-[#fdedbd]", solid: "bg-[#fba806] text-white", text: "text-[#855400]" },
  leave: { label: "Leave", icon: <FaPlane />, cell: "border-[#b7d5f7] bg-gradient-to-br from-[#e8f2fe] to-[#d5e8fd]", solid: "bg-[#0b70e0] text-white", text: "text-[#0b57b0]" },
  absent: { label: "Absent", icon: <FaXmark />, cell: "border-[#f9c0c9] bg-gradient-to-br from-[#ffecee] to-[#fdd9de]", solid: "bg-[#f3184a] text-white", text: "text-[#b80f36]" },
  weekly_off: { label: "Weekly off", icon: <FaMugHot />, cell: "border-[#e2dce8] bg-[#f3eff5]", solid: "bg-[#d9d6e4] text-[#4a4d78]", text: "text-[#5c5f82]" },
  holiday: { label: "Holiday", icon: <FaGift />, cell: "border-[#dcc6f3] bg-gradient-to-br from-[#f6ebfe] to-[#ead9fb]", solid: "bg-[#6b2fd0] text-white", text: "text-[#6b2fd0]" },
  today: { label: "Today", icon: <FaFingerprint />, cell: "border-[#cdbff5] bg-[#f1ecff]", solid: "bg-[#5a34cb] text-white", text: "text-[#5a34cb]" },
  none: { label: "No record", icon: <FaMinus />, cell: "border-[#e9e0e6] bg-white/60", solid: "bg-[#e9e5f1] text-[#5c5f82]", text: "text-[#5c5f82]" },
  upcoming: { label: "Upcoming", icon: null, cell: "border-dashed border-[#ddd3e2] bg-transparent", solid: "bg-[#e9e5f1] text-[#5c5f82]", text: "text-[#5c5f82]" },
};

/** A titled category of day counts in the page header. */
export function HistoryStatGroup({ title, note, items }: {
  title: string; note: string; items: { kind: Kind; label: string; value: number; icon?: ReactNode }[];
}) {
  const wide = items.some((x) => x.value >= 100); // three-digit totals need a wider first column
  const compact = wide || items[1]?.value >= 10 || items.some((x) => !Number.isInteger(x.value));
  const tight = wide && items[1]?.value >= 10; // "520 | 31" needs smaller numbers to stay clear of the dividers
  return (
    <section className="@container min-w-0 rounded-xl border border-[#e4d8dc] bg-white/55 px-3.5 pb-3 pt-2.5 md:px-4 md:pb-4 md:pt-3.5">
      <header className="flex items-baseline justify-between gap-2">
        <h3 className="whitespace-nowrap text-[14px] font-bold leading-6 tracking-[-0.02em]">{title}</h3>
        <p className="truncate text-[11.5px] leading-5 text-[#4a4d78]">{note}</p>
      </header>
      <dl className={`mt-2 grid md:mt-3.5 ${wide ? "grid-cols-[1.35fr_1fr_1fr]" : "grid-cols-3"}`}>
        {items.map((x, i) => (
          <div key={x.label} className={`min-w-0 ${i ? "border-l border-[#d9cfd2] pl-3" : ""}`}>
            <dd className={`flex items-center gap-1.5 font-bold leading-10 tracking-[-0.03em] tabular-nums ${tight ? "text-[16.5px] @min-[285px]:text-[18.5px] @min-[380px]:text-[22.5px]" : compact ? "text-[17.5px] @min-[285px]:gap-2 @min-[285px]:text-[21px] @min-[380px]:text-[24.5px]" : "text-[19.5px] @min-[285px]:gap-2.5 @min-[285px]:text-[24.5px]"}`}>
              <span className={`flex shrink-0 items-center justify-center rounded-xl max-sm:h-[26px]! max-sm:w-[26px]! max-sm:rounded-lg max-sm:text-[11.5px]! ${tight ? "h-7 w-7 text-[12px] @min-[380px]:h-9 @min-[380px]:w-9 @min-[380px]:text-[14px]" : compact ? "h-7 w-7 text-[12px] @min-[285px]:h-9 @min-[285px]:w-9 @min-[285px]:text-[14px]" : "h-8 w-8 text-[13.5px] @min-[285px]:h-9 @min-[285px]:w-10 @min-[285px]:text-[16px]"} ${DAY_STYLE[x.kind].solid}`} aria-hidden>{x.icon ?? DAY_STYLE[x.kind].icon}</span>
              {x.value}
            </dd>
            <dt className="mt-0.5 truncate text-[12px] md:mt-1.5 leading-5 @min-[285px]:text-[13px] text-[#23265a]">{x.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Wide cream card on the left of the page header: artwork, title, actions on the right, then stats. */
export function HistoryHero({ art, title, subtitle, actions, children }: {
  /** An image path, or any element such as the employee's photo. */
  art: ReactNode; title: string; subtitle: string; actions: ReactNode; children: ReactNode;
}) {
  return (
    <div className="relative min-w-0 xl:px-[11px]">
      <div className="absolute inset-x-0 bottom-2 top-2 hidden rounded-[18px] border border-white bg-[#faf1ee] shadow-[0_6px_18px_rgba(88,70,140,0.12)] xl:block" aria-hidden />
      <section className="relative flex h-full flex-col justify-between gap-4 overflow-hidden rounded-[18px] border border-[#eadfd9] bg-[#fbf0e6] px-4 pb-4 pt-4 shadow-[0_8px_18px_rgba(88,70,140,0.14),inset_0_1px_0_#fff] sm:px-6 md:pb-5 md:pt-5 xl:min-h-[290px]">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 976 214" preserveAspectRatio="none" aria-hidden>
          <path d="M170 60C300 -20 420 0 500 60S640 130 700 90S860 40 976 60V214H170Z" fill="#f5e8df" opacity="0.6" />
          <path d="M560 214C660 150 700 70 800 60S920 120 976 90V214Z" fill="#f2e4de" opacity="0.6" />
        </svg>
        {/* a person's name can be long, so wide actions drop to their own line instead of squeezing it */}
        <div className={`relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between ${typeof art === "string" ? "" : "md:flex-wrap"}`}>
          <div className={`flex min-w-0 items-center gap-3.5 ${typeof art === "string" ? "" : "md:min-w-[320px] md:flex-1"}`}>
            {typeof art === "string" ? <img src={art} alt="" className="h-[50px] w-auto shrink-0 sm:h-[68px] xl:max-[1399px]:hidden" /> : art}
            <div className="min-w-0">
              <h2 className={`text-[22.5px] font-bold tracking-[-0.03em] xl:max-[1399px]:text-[20px] ${typeof art === "string" ? "whitespace-nowrap leading-9" : "leading-8 [overflow-wrap:anywhere]"}`}>{title}</h2>
              <p className="text-[13px] leading-5 text-[#4a4d78]">{subtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">{actions}</div>
        </div>
        {children}
      </section>
    </div>
  );
}

/** Three coloured tiles, as on the home page's attendance card. */
export function HistoryTiles({ items, light }: { light?: boolean; items: { k: string; v: ReactNode; icon: ReactNode; bg: string; fg: string }[] }) {
  return (
    <div className="grid flex-1 grid-cols-3 gap-2 text-center sm:gap-3">
      {items.map((x) => (
        <div key={x.k} className={`flex flex-col justify-center rounded-xl px-1 py-2.5 ${x.bg}`}>
          <span className={`flex justify-center text-[16px] sm:text-[21px] ${x.fg}`} aria-hidden>{x.icon}</span>
          <p className="mt-1 text-[11.5px] uppercase leading-5 text-[#3b3f6b]">{x.k}</p>
          <p className={`whitespace-nowrap leading-5 tabular-nums ${light ? "text-[13px] font-medium" : "text-[14px] font-bold tracking-[-0.02em]"}`}>{x.v}</p>
        </div>
      ))}
    </div>
  );
}

/** Phone and tablet only: shows one panel at a time instead of a long scroll. */
export function HistoryViewSwitch<T extends string>({ value, onChange, options }: {
  value: T; onChange: (id: T) => void; options: { id: T; label: string; icon: ReactNode }[];
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl border border-[#e0d6ea] bg-white/80 p-1.5 shadow-[0_4px_12px_rgba(88,70,140,0.1)] lg:hidden" role="group" aria-label="Choose view">
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id}
          className={`flex items-center justify-center rounded-xl font-semibold ${options.length > 3 ? "h-10 gap-1.5 text-[12.5px] max-sm:h-[52px] max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px]" : "h-10 gap-1.5 text-[12.5px]"} transition active:scale-[0.98] sm:gap-2.5 sm:text-[13px] ${value === o.id ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "text-[#4a4d78]"}`}>
          <span aria-hidden>{o.icon}</span>{o.label}
        </button>
      ))}
    </div>
  );
}

export function HistoryCalendar({ year, month, days, today, onSelect, matches }: {
  year: number; month: number; days: AttendanceDay[]; today: string; onSelect: (day: AttendanceDay) => void;
  /** Days that do not match the page's filter are faded. */
  matches?: (day: AttendanceDay) => boolean;
}) {
  const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Monday first
  return (
    <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
        <span key={d} className="pb-0.5 text-center text-[11px] font-semibold uppercase leading-4 text-[#4a4d78]">{d}</span>
      ))}
      {Array.from({ length: lead }, (_, i) => <span key={`lead-${i}`} aria-hidden />)}
      {days.map((d) => {
        const kind = dayKind(d);
        const s = DAY_STYLE[kind];
        const label = d.holiday_name || s.label;
        return (
          <button key={d.date} type="button" onClick={() => onSelect(d)}
            aria-label={`${fmtDate(d.date, { weekday: "long", day: "numeric", month: "long" })}, ${label}`}
            aria-current={d.date === today ? "date" : undefined}
            className={`flex min-h-[62px] min-w-0 flex-col rounded-xl border p-1 @min-[480px]:p-1.5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_5px_12px_rgba(88,70,140,0.18)] focus-visible:outline-2 focus-visible:outline-[#5a34cb] ${s.cell} ${d.date === today ? "ring-2 ring-[#5a34cb]" : ""} ${matches && !matches(d) ? "opacity-30" : ""}`}>
            <span className="flex w-full flex-col items-center justify-between gap-1 @min-[400px]:flex-row">
              <span className={`text-[13px] font-bold leading-6 tabular-nums @min-[400px]:text-[12.5px] @min-[400px]:leading-5 ${kind === "upcoming" ? "text-[#5c5f82]" : ""}`}>{Number(d.date.slice(8))}</span>
              {s.icon ? <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] max-sm:h-4 max-sm:w-4 max-sm:text-[8px] @min-[400px]:h-[18px] @min-[400px]:w-[18px] @min-[400px]:text-[9px] ${s.solid}`} aria-hidden>{s.icon}</span> : null}
            </span>
            {kind !== "upcoming" ? (
              <span className={`mt-auto hidden w-full truncate text-[10px] font-semibold leading-4 tracking-[-0.02em] @min-[400px]:block @min-[480px]:text-[11px] @min-[480px]:tracking-normal ${s.text}`} title={label}>
                {kind === "late" ? `Late ${d.late_by_min}m` : kind === "weekly_off" ? "Week off" : label}
              </span>
            ) : null}
            {d.check_in ? (
              <span className={`hidden w-full truncate text-[10px] leading-[14px] tabular-nums text-[#3b3f6b] @min-[480px]:block @min-[480px]:text-[10.5px] ${d.duration_min ? "@min-[400px]:block" : ""}`}>
                {d.duration_min ? fmtDuration(d.duration_min) : `In ${fmtTime(d.check_in)}`}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** One day in the records list. `longest` (minutes) is the full width of the worked-hours bar. */
export function HistoryDayRow({ day: d, longest, regularization, onOpen, onRegularize }: {
  day: AttendanceDay; longest: number; regularization?: ReactNode; onOpen: () => void; onRegularize?: () => void;
}) {
  const s = DAY_STYLE[dayKind(d)];
  const early = d.early_by_min > 0 && Boolean(d.check_out);
  return (
    <li className="@container relative rounded-xl border border-[#e9e0ee] bg-white/60 transition active:bg-[#f1ecff] hover:border-[#5a34cb]/50 hover:bg-[#f6f2ff]">
      <div className="flex min-h-[58px] items-center gap-2 pr-2.5">
      <button type="button" onClick={onOpen} title={d.punch_records ? `Punches: ${d.punch_records}` : undefined}
        aria-label={`Details for ${fmtDate(d.date, { weekday: "long", day: "numeric", month: "long" })}`}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1.5 @min-[400px]:gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#5a34cb]">
        <span className={`flex h-[42px] w-[44px] shrink-0 flex-col items-center justify-center rounded-xl border ${s.cell}`}>
          <span className="text-[14px] font-bold leading-5 tabular-nums">{d.date.slice(8)}</span>
          <span className="text-[10.5px] font-semibold uppercase leading-3 text-[#4a4d78]">{d.weekday.slice(0, 3)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-5">
            <span className={`inline-flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold ${s.text}`}>
              <span className="text-[11px]" aria-hidden>{s.icon}</span><span className="truncate">{d.holiday_name || s.label}</span>
            </span>
            {d.late_by_min > 0 ? <span className="rounded-md bg-[#ffdcb5] px-1.5 font-semibold tabular-nums text-[#a84a00]">+{d.late_by_min}m late</span> : null}
            {early ? <span className="rounded-md bg-[#fdd9de] px-1.5 font-semibold tabular-nums text-[#b80f36]">{d.early_by_min}m early out</span> : null}
          </span>
          {d.check_in || d.check_out ? (
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11.5px] tracking-[-0.01em] @min-[340px]:gap-x-3 @min-[340px]:text-[11.5px] @min-[340px]:tracking-normal leading-5 tabular-nums text-[#23265a]">
              <span className="inline-flex items-center gap-1 whitespace-nowrap @min-[340px]:gap-1.5"><FaArrowRightToBracket className="text-[#0a9f55]" aria-label="In" />{fmtTime(d.check_in)}</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap @min-[340px]:gap-1.5"><FaArrowRightFromBracket className="text-[#f3184a]" aria-label="Out" />{fmtTime(d.check_out)}</span>
              {d.punch_count ? <span className="hidden items-center gap-1.5 whitespace-nowrap text-[#4a4d78] @min-[400px]:inline-flex"><FaFingerprint className="text-[#5a34cb]" aria-hidden />{d.punch_count}<span className="sr-only"> punches</span></span> : null}
            </span>
          ) : null}
        </span>
        {d.duration_min ? (
          <span className="w-[56px] shrink-0 text-right @min-[340px]:w-[62px]">
            <span className="block text-[12.5px] font-bold leading-5 tracking-[-0.02em] tabular-nums">{fmtDuration(d.duration_min)}</span>
            <span className="mt-1 block h-[5px] overflow-hidden rounded-full bg-[#e3e6f2]" title="Compared with your longest day this month">
              <span className="block h-full rounded-full bg-[#1487f5]" style={{ width: `${longest ? Math.min(100, (d.duration_min / longest) * 100) : 0}%` }} />
            </span>
          </span>
        ) : null}
      </button>
      {regularization ?? (onRegularize ? (
        <button type="button" onClick={onRegularize} title="Regularize this day"
          aria-label={`Regularize ${fmtDate(d.date, { day: "numeric", month: "long" })}`}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ece5ff] @min-[400px]:flex text-[13px] text-[#5a34cb] transition hover:bg-[#5a34cb] hover:text-white">
          <FaPenToSquare aria-hidden />
        </button>
      ) : <span className="hidden w-9 shrink-0 @min-[400px]:block" aria-hidden />)}
      {/* narrow rows: the whole row opens the details, where a correction can be requested */}
      {regularization ? null : <FaChevronRight className="pointer-events-none shrink-0 text-[11px] text-[#8d87a8] @min-[400px]:hidden" aria-hidden />}
      </div>
    </li>
  );
}
