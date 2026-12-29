"use client";

import type { ReactNode } from "react";
import {
  FaArrowRightFromBracket, FaArrowRightToBracket, FaCheck, FaChevronRight, FaCircleHalfStroke, FaFingerprint, FaGift, FaMinus, FaMugHot,
  FaPenToSquare, FaPlane, FaRegClock, FaXmark,
} from "react-icons/fa6";
import { type AttendanceDay, fmtDate, fmtDuration, fmtTime } from "@/lib/employeePortal";
import { dayKind } from "./AttendanceMonthCalendar";

/** Building blocks for the attendance history and tasks pages. Colours are the tokens of the kit. */

type Kind = ReturnType<typeof dayKind>;

/** The employee an HR user or admin is looking at. Left out on the employee's own pages. */
export type ViewedPerson = { id: string; name: string; about: string; photo: ReactNode };

export const DAY_STYLE: Record<Kind, { label: string; icon: ReactNode; cell: string; solid: string; text: string }> = {
  present: { label: "Present", icon: <FaCheck />, cell: "border-hr-success/25 bg-hr-success-soft", solid: "bg-hr-success text-white", text: "text-hr-success-ink" },
  late: { label: "Late", icon: <FaRegClock />, cell: "border-hr-late/25 bg-hr-late-soft", solid: "bg-hr-late text-white", text: "text-hr-late-ink" },
  half_day: { label: "Half day", icon: <FaCircleHalfStroke />, cell: "border-hr-half/25 bg-hr-half-soft", solid: "bg-hr-half text-white", text: "text-hr-half-ink" },
  leave: { label: "Leave", icon: <FaPlane />, cell: "border-hr-leave/25 bg-hr-leave-soft", solid: "bg-hr-leave text-white", text: "text-hr-leave-ink" },
  absent: { label: "Absent", icon: <FaXmark />, cell: "border-hr-absent/25 bg-hr-absent-soft", solid: "bg-hr-absent text-white", text: "text-hr-absent-ink" },
  weekly_off: { label: "Weekly off", icon: <FaMugHot />, cell: "border-hr-line bg-hr-fill", solid: "bg-hr-idle text-hr-text", text: "text-hr-muted" },
  holiday: { label: "Holiday", icon: <FaGift />, cell: "border-hr-line bg-hr-fill", solid: "bg-hr-navy text-white", text: "text-hr-ink" },
  today: { label: "Today", icon: <FaFingerprint />, cell: "border-hr-primary bg-white", solid: "bg-hr-primary text-white", text: "text-hr-primary" },
  none: { label: "No record", icon: <FaMinus />, cell: "border-hr-line bg-white", solid: "bg-hr-fill text-hr-muted", text: "text-hr-muted" },
  upcoming: { label: "Upcoming", icon: null, cell: "border-dashed border-hr-field bg-transparent", solid: "bg-hr-fill text-hr-muted", text: "text-hr-muted" },
};

/** A titled category of day counts in the page header. */
export function HistoryStatGroup({ title, note, items }: {
  title: string; note: string; items: { kind: Kind; label: string; value: number; icon?: ReactNode }[];
}) {
  const wide = items.some((x) => x.value >= 100); // three-digit totals need a wider first column
  const compact = wide || items[1]?.value >= 10 || items.some((x) => !Number.isInteger(x.value));
  const tight = wide && items[1]?.value >= 10; // "520 | 31" needs smaller numbers to stay clear of the dividers
  return (
    <section className="@container min-w-0 rounded-xl border border-hr-absent/25 bg-white px-3.5 pb-3 pt-2.5 md:px-4 md:pb-4 md:pt-3.5">
      <header className="flex items-baseline justify-between gap-2">
        <h3 className="whitespace-nowrap text-[14px] font-semibold leading-6">{title}</h3>
        <p className="truncate text-[11.5px] leading-5 text-hr-muted">{note}</p>
      </header>
      <dl className={`mt-2 grid md:mt-3.5 ${wide ? "grid-cols-[1.35fr_1fr_1fr]" : "grid-cols-3"}`}>
        {items.map((x, i) => (
          <div key={x.label} className={`min-w-0 ${i ? "border-l border-hr-field pl-3" : ""}`}>
            <dd className={`flex items-center gap-1.5 font-semibold leading-10 tabular-nums ${tight ? "text-[16.5px] @min-[285px]:text-[18.5px] @min-[380px]:text-[22.5px]" : compact ? "text-[17.5px] @min-[285px]:gap-2 @min-[285px]:text-[21px] @min-[380px]:text-[24.5px]" : "text-[19.5px] @min-[285px]:gap-2.5 @min-[285px]:text-[24.5px]"}`}>
              <span className={`flex shrink-0 items-center justify-center rounded-xl max-sm:h-[26px]! max-sm:w-[26px]! max-sm:rounded-lg max-sm:text-[11.5px]! ${tight ? "h-7 w-7 text-[12px] @min-[380px]:h-9 @min-[380px]:w-9 @min-[380px]:text-[14px]" : compact ? "h-7 w-7 text-[12px] @min-[285px]:h-9 @min-[285px]:w-9 @min-[285px]:text-[14px]" : "h-8 w-8 text-[13.5px] @min-[285px]:h-9 @min-[285px]:w-10 @min-[285px]:text-[16px]"} ${DAY_STYLE[x.kind].solid}`} aria-hidden>{x.icon ?? DAY_STYLE[x.kind].icon}</span>
              {x.value}
            </dd>
            <dt className="mt-0.5 truncate text-[12px] md:mt-1.5 leading-5 @min-[285px]:text-[13px] text-hr-ink">{x.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The first block of a page: title, actions on the right, then stats. `art`: the employee's photo when HR looks at somebody. */
export function HistoryHero({ art, title, subtitle, actions, children }: { art?: ReactNode; title: string; subtitle: string; actions: ReactNode; children: ReactNode }) {
  return (
    <section className="hrms-card flex min-w-0 flex-col justify-between gap-4 px-4 py-4 text-hr-ink sm:px-5">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-3.5 md:min-w-[240px] md:flex-1">
          {art}
          <div className="min-w-0"><h2 className="text-[18px] font-semibold leading-7 [overflow-wrap:anywhere]">{title}</h2><p className="text-[13px] leading-5 text-hr-muted">{subtitle}</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:justify-end">{actions}</div>
      </div>
      {children}
    </section>
  );
}

/** Three coloured tiles, as on the home page's attendance card. */
export function HistoryTiles({ items, light }: { light?: boolean; items: { k: string; v: ReactNode; icon: ReactNode; bg: string; fg: string }[] }) {
  return (
    <div className="grid flex-1 grid-cols-3 gap-2 text-center sm:gap-3">
      {items.map((x) => (
        <div key={x.k} className={`flex flex-col justify-center rounded-xl px-1 py-2.5 ${x.bg}`}>
          <span className={`flex justify-center text-[16px] sm:text-[21px] ${x.fg}`} aria-hidden>{x.icon}</span>
          <p className="mt-1 text-[11.5px] uppercase leading-5 text-hr-text">{x.k}</p>
          <p className={`whitespace-nowrap leading-5 tabular-nums ${light ? "text-[13px] font-medium" : "text-[14px] font-semibold"}`}>{x.v}</p>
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
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-hr-fill p-1 lg:hidden" role="group" aria-label="Choose view">
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id}
          className={`flex items-center justify-center rounded-xl font-semibold ${options.length > 3 ? "h-10 gap-1.5 text-[12.5px] max-sm:h-[52px] max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px]" : "h-11 gap-1.5 text-[13px]"} transition active:scale-[0.98] sm:gap-2.5 sm:text-[13px] ${value === o.id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted"}`}>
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
        <span key={d} className="pb-0.5 text-center text-[11px] font-semibold uppercase leading-4 text-hr-muted">{d}</span>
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
            className={`flex min-h-[62px] min-w-0 flex-col rounded-xl border p-1 @min-[480px]:p-1.5 text-left transition focus-visible:outline-2 focus-visible:outline-hr-primary ${s.cell} ${d.date === today ? "ring-2 ring-hr-primary" : ""} ${matches && !matches(d) ? "opacity-30" : ""}`}>
            <span className="flex w-full flex-col items-center justify-between gap-1 @min-[400px]:flex-row">
              <span className={`text-[13px] font-semibold leading-6 tabular-nums @min-[400px]:text-[12.5px] @min-[400px]:leading-5 ${kind === "upcoming" ? "text-hr-muted" : ""}`}>{Number(d.date.slice(8))}</span>
              {s.icon ? <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] max-sm:h-4 max-sm:w-4 max-sm:text-[8px] @min-[400px]:h-[18px] @min-[400px]:w-[18px] @min-[400px]:text-[9px] ${s.solid}`} aria-hidden>{s.icon}</span> : null}
            </span>
            {kind !== "upcoming" ? (
              <span className={`mt-auto hidden w-full truncate text-[10px] font-semibold leading-4 @min-[400px]:block @min-[480px]:text-[11px] @min-[480px]:tracking-normal ${s.text}`} title={label}>
                {kind === "late" ? `Late ${d.late_by_min}m` : kind === "weekly_off" ? "Week off" : label}
              </span>
            ) : null}
            {d.check_in ? (
              <span className={`hidden w-full truncate text-[10px] leading-[14px] tabular-nums text-hr-text @min-[480px]:block @min-[480px]:text-[10.5px] ${d.duration_min ? "@min-[400px]:block" : ""}`}>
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
    <li className="@container relative rounded-xl border border-hr-line bg-white transition active:bg-hr-fill hover:border-hr-primary/50 hover:bg-hr-subtle">
      <div className="flex min-h-[58px] items-center gap-2 pr-2.5">
      <button type="button" onClick={onOpen} title={d.punch_records ? `Punches: ${d.punch_records}` : undefined}
        aria-label={`Details for ${fmtDate(d.date, { weekday: "long", day: "numeric", month: "long" })}`}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1.5 @min-[400px]:gap-3 text-left focus-visible:outline-2 focus-visible:outline-hr-primary">
        <span className={`flex h-[42px] w-[44px] shrink-0 flex-col items-center justify-center rounded-xl border ${s.cell}`}>
          <span className="text-[14px] font-semibold leading-5 tabular-nums">{d.date.slice(8)}</span>
          <span className="text-[10.5px] font-semibold uppercase leading-3 text-hr-muted">{d.weekday.slice(0, 3)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-5">
            <span className={`inline-flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold ${s.text}`}>
              <span className="text-[11px]" aria-hidden>{s.icon}</span><span className="truncate">{d.holiday_name || s.label}</span>
            </span>
            {d.late_by_min > 0 ? <span className="rounded-md bg-hr-late-soft px-1.5 font-semibold tabular-nums text-hr-late-ink">+{d.late_by_min}m late</span> : null}
            {early ? <span className="rounded-md bg-hr-absent-soft px-1.5 font-semibold tabular-nums text-hr-absent-ink">{d.early_by_min}m early out</span> : null}
          </span>
          {d.check_in || d.check_out ? (
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11.5px] @min-[340px]:gap-x-3 @min-[340px]:text-[11.5px] @min-[340px]:tracking-normal leading-5 tabular-nums text-hr-ink">
              <span className="inline-flex items-center gap-1 whitespace-nowrap @min-[340px]:gap-1.5"><FaArrowRightToBracket className="text-hr-success-ink" aria-label="In" />{fmtTime(d.check_in)}</span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap @min-[340px]:gap-1.5"><FaArrowRightFromBracket className="text-hr-absent-ink" aria-label="Out" />{fmtTime(d.check_out)}</span>
              {d.punch_count ? <span className="hidden items-center gap-1.5 whitespace-nowrap text-hr-muted @min-[400px]:inline-flex"><FaFingerprint className="text-hr-primary" aria-hidden />{d.punch_count}<span className="sr-only"> punches</span></span> : null}
            </span>
          ) : null}
        </span>
        {d.duration_min ? (
          <span className="w-[56px] shrink-0 text-right @min-[340px]:w-[62px]">
            <span className="block text-[12.5px] font-semibold leading-5 tabular-nums">{fmtDuration(d.duration_min)}</span>
            <span className="mt-1 block h-[5px] overflow-hidden rounded-full bg-hr-fill" title="Compared with your longest day this month">
              <span className="block h-full rounded-full bg-hr-primary" style={{ width: `${longest ? Math.min(100, (d.duration_min / longest) * 100) : 0}%` }} />
            </span>
          </span>
        ) : null}
      </button>
      {regularization ?? (onRegularize ? (
        <button type="button" onClick={onRegularize} title="Regularize this day"
          aria-label={`Regularize ${fmtDate(d.date, { day: "numeric", month: "long" })}`}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-hr-half-soft @min-[400px]:flex text-[13px] text-hr-primary transition hover:bg-hr-primary hover:text-white">
          <FaPenToSquare aria-hidden />
        </button>
      ) : <span className="hidden w-9 shrink-0 @min-[400px]:block" aria-hidden />)}
      {/* narrow rows: the whole row opens the details, where a correction can be requested */}
      {regularization ? null : <FaChevronRight className="pointer-events-none shrink-0 text-[11px] text-hr-muted @min-[400px]:hidden" aria-hidden />}
      </div>
    </li>
  );
}
