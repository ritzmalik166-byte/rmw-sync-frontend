"use client";

import { EmptyIcon } from "@/components/portal-dashboard/kit";
import { CalendarDays } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { FaCalendarCheck, FaCalendarDays, FaCheck, FaChevronLeft, FaChevronRight, FaClockRotateLeft, FaGift, FaHourglassHalf, FaListUl, FaPen, FaPlus, FaTrashCan, FaXmark } from "react-icons/fa6";
import { ErrorNote, FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { HomeCard, HomeSkeleton, HomeStat } from "@/components/portal-dashboard/employee-portal/homeUi";
import { BTN, LeaveSheet, plural } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SearchBox, Spinner, Star } from "@/components/portal-dashboard/employees/manage/employeesUi";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { fmtDate } from "@/lib/employeePortal";
import { createCompanyHoliday, deleteCompanyHoliday, getCompanyHolidays, updateCompanyHoliday, type CompanyHolidayRow } from "@/services/organizationSettings";

type Holiday = CompanyHolidayRow & { day: string };

const pad = (n: number) => String(n).padStart(2, "0");
const daysUntil = (day: string, today: string) => Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
const signedIn = () => { const t = localStorage.getItem("token"); if (!t) throw new Error("You are not signed in."); return t; };
const inDays = (n: number) => (n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`);
const stepBtn = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11.5px] text-hr-primary transition hover:bg-white disabled:opacity-40";

function Stepper({ label, unit, onStep, className = "" }: { label: string; unit: string; onStep: (by: 1 | -1) => void; className?: string }) {
  return (
    <div role="group" aria-label={`Choose ${unit}`} className={`flex items-center rounded-xl bg-hr-fill p-1 ${className}`}>
      <button type="button" className={stepBtn} aria-label={`Previous ${unit}`} onClick={() => onStep(-1)}><FaChevronLeft aria-hidden /></button>
      <span className="min-w-[46px] flex-1 text-center text-[13px] font-semibold tabular-nums" aria-live="polite">{label}</span>
      <button type="button" className={stepBtn} aria-label={`Next ${unit}`} onClick={() => onStep(1)}><FaChevronRight aria-hidden /></button>
    </div>
  );
}

/** One month, weeks starting on Monday. A holiday is a button that opens it. */
function Month({ year, month, today, byDay, onOpen, className = "" }: { year: number; month: number; today: string; byDay: Map<string, Holiday>; onOpen: (h: Holiday) => void; className?: string }) {
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const total = new Date(year, month + 1, 0).getDate();
  const prefix = `${year}-${pad(month + 1)}`;
  const count = [...byDay.keys()].filter((d) => d.startsWith(prefix)).length;
  return (
    <section aria-label={fmtDate(`${prefix}-01`, { month: "long", year: "numeric" })} className={`rounded-xl border p-3 ${today.startsWith(prefix) ? "border-hr-line bg-hr-subtle" : "border-hr-line bg-white"} ${className}`}>
      <h3 className="flex h-6 items-center justify-between gap-2 text-[13px] font-semibold">
        {fmtDate(`${prefix}-01`, { month: "long" })}
        {count ? <span className="rounded-md bg-hr-absent-soft px-1.5 text-[11.5px] font-semibold leading-5 text-hr-absent-ink">{plural(count, "holiday")}</span> : null}
      </h3>
      <div className="mt-2 grid grid-cols-7 gap-0.5 text-center tabular-nums">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className={`text-[11px] font-semibold leading-5 ${i === 6 ? "text-hr-primary" : "text-hr-muted"}`} aria-hidden>{d}</span>)}
        {Array.from({ length: total }, (_, i) => {
          const day = `${prefix}-${pad(i + 1)}`, holiday = byDay.get(day), isToday = day === today;
          const style = i ? undefined : { gridColumnStart: blanks + 1 };
          const cell = "flex h-9 items-center justify-center rounded-lg text-[13px] sm:h-8 sm:text-[11.5px]";
          const ring = isToday ? "ring-2 ring-hr-success" : "";
          return holiday ? (
            <button key={day} type="button" style={style} title={holiday.holiday_name} aria-label={`${holiday.holiday_name}, ${fmtDate(day)}`} onClick={() => onOpen(holiday)}
              className={`${cell} ${ring} bg-hr-absent-soft font-semibold text-white transition`}>{i + 1}</button>
          ) : (
            <span key={day} style={style} className={`${cell} ${isToday ? "bg-hr-success font-semibold text-white" : (blanks + i) % 7 === 6 ? "bg-hr-half-soft font-semibold text-hr-primary" : "text-hr-ink"}`}>{i + 1}</span>
          );
        })}
      </div>
    </section>
  );
}

function HolidayRow({ holiday, today, withYear, onEdit, onDelete }: { holiday: Holiday; today: string; withYear: boolean; onEdit: () => void; onDelete: () => void }) {
  const away = daysUntil(holiday.day, today), past = away < 0;
  const icon = "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[12px] transition";
  return (
    <li className={`flex min-w-0 items-center gap-3 rounded-xl border p-2.5 ${away === 0 ? "border-hr-success/25 bg-hr-success-soft" : past ? "border-hr-line bg-white/40" : "border-hr-line bg-white"}`}>
      <span className={`flex h-[46px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[15px] ${away === 0 ? "bg-hr-success text-white" : past ? "bg-hr-fill text-hr-muted" : "bg-hr-leave text-white"}`}>
        <span className="text-[11px] font-semibold uppercase leading-3">{fmtDate(holiday.day, { month: "short" })}</span>
        <span className="text-[16.5px] font-semibold leading-6 tabular-nums">{Number(holiday.day.slice(8))}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-[13px] font-semibold leading-5">{holiday.holiday_name}</p>
        <p className="text-[11.5px] leading-[18px] text-hr-muted">{fmtDate(holiday.day, withYear ? { weekday: "short", year: "numeric" } : { weekday: "long" })} · <span className={`whitespace-nowrap ${past ? "" : "font-semibold text-hr-primary"}`}>{past ? "Past" : inDays(away)}</span></p>
        <p className="break-words text-[11.5px] leading-4 text-hr-muted">By {holiday.holiday_created_by_name?.trim() || "System"}{holiday.created_at ? `, ${fmtDate(holiday.created_at)}` : ""}</p>
      </div>
      <div className="flex shrink-0 gap-1.5 max-[359px]:flex-col">
        <button type="button" onClick={onEdit} aria-label={`Edit ${holiday.holiday_name}`} title="Edit" className={`${icon} bg-hr-half-soft text-hr-primary hover:bg-hr-primary hover:text-white`}><FaPen aria-hidden /></button>
        <button type="button" onClick={onDelete} aria-label={`Delete ${holiday.holiday_name}`} title="Delete" className={`${icon} bg-hr-absent-soft text-hr-absent-ink hover:bg-hr-absent hover:text-white`}><FaTrashCan aria-hidden /></button>
      </div>
    </li>
  );
}

export default function OrganizationHolidaysPage() {
  const orgParam = String(useParams()?.org_id ?? "");
  const ctx = useManagementDashboardContext();
  const orgId = Number(ctx?.organization?.id ?? orgParam);
  const today = getTodayLocalYmd();

  const [rows, setRows] = useState<CompanyHolidayRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<"list" | "calendar">("list");
  const [search, setSearch] = useState("");
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1); // phones show one month at a time
  const [form, setForm] = useState<Holiday | "new" | null>(null);
  const [removing, setRemoving] = useState<Holiday | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      if (!orgId) throw new Error("This organization could not be found.");
      setRows(await getCompanyHolidays(signedIn(), orgId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load holidays.");
    } finally {
      setBusy(false);
    }
  }, [orgId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const all = useMemo<Holiday[]>(() => (rows ?? []).map((h) => ({ ...h, day: String(h.holiday_date ?? "").slice(0, 10) })).filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.day)).sort((a, b) => a.day.localeCompare(b.day)), [rows]);
  const byDay = useMemo(() => new Map(all.map((h) => [h.day, h])), [all]);

  if (!rows && !error) return <HomeSkeleton />;

  const inYear = all.filter((h) => h.day.startsWith(`${year}-`));
  const ahead = inYear.filter((h) => h.day >= today).length;
  const next = all.find((h) => h.day >= today);
  const wait = next ? daysUntil(next.day, today) : null;
  const q = search.trim().toLowerCase();
  const list = q ? all.filter((h) => h.holiday_name?.toLowerCase().includes(q)) : inYear; // a search looks in every year
  const known = (v: number) => (rows ? v : "—");
  const thisYear = year === Number(today.slice(0, 4));

  const open = (what: Holiday | "new") => { setNotice(null); setForm(what); };
  const askDelete = (h: Holiday) => { setNotice(null); setRemoving(h); };
  const showDay = (day: string) => { setYear(Number(day.slice(0, 4))); setMonth(Number(day.slice(5, 7)) - 1); };
  const stepMonth = (by: 1 | -1) => { const d = new Date(year, month + by, 1); setYear(d.getFullYear()); setMonth(d.getMonth()); };
  const yearStepper = (className: string) => <Stepper label={String(year)} unit="year" onStep={(by) => setYear((y) => y + by)} className={className} />;

  return (
    <div className="space-y-4 text-hr-ink">
      <PageHero eyebrow={<><FaGift className="mr-1.5 inline text-hr-late-ink" aria-hidden />{next ? "Next holiday" : "Holidays"}</>}
        title={next ? next.holiday_name : rows ? "No holidays coming up" : "Holidays"}
        text={next ? <><b className="text-white">{inDays(wait!)}</b> · {fmtDate(next.day, { weekday: "long", day: "numeric", month: "long" })}</> : "Add your company holidays so everyone can plan."}
        facts={[{ label: `In ${year}`, value: known(inYear.length), icon: <FaCalendarDays /> }, { label: "Still to come", value: known(ahead), icon: <FaHourglassHalf /> }, { label: "Past", value: known(inYear.length - ahead), icon: <FaClockRotateLeft /> }]}
        actions={<><HeroButton icon={<FaPlus />} onClick={() => open("new")} disabled={!orgId}>Add holiday</HeroButton><HeroRefresh busy={busy} onClick={() => void load()} /></>} />

      <div className="hidden grid-cols-2 gap-[14px] lg:grid xl:grid-cols-4">
        <HomeStat tone="purple" icon={<FaCalendarDays />} label={`Holidays in ${year}`} value={known(inYear.length)} hint="Marked on the calendar" />
        <HomeStat tone="green" icon={<FaCalendarCheck />} label="Still to come" value={known(ahead)} hint={thisYear ? "Left this year" : `In ${year}`} />
        <HomeStat tone="orange" icon={<FaClockRotateLeft />} label="Past" value={known(inYear.length - ahead)} hint={`In ${year}`} />
        <HomeStat tone="blue" icon={<FaHourglassHalf />} label="Next holiday" value={wait === null ? "—" : wait === 0 ? "Today" : plural(wait)} hint={next ? fmtDate(next.day) : "None planned"} />
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-xl border border-hr-success/25 bg-hr-success-soft px-4 py-2.5 text-[13px] font-medium text-hr-success-ink">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1 break-words">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white"><FaXmark aria-hidden /></button>
        </p>
      ) : null}
      {error ? <ErrorNote>{error} <button type="button" onClick={() => void load()} className="ml-1 font-semibold underline">Try again</button></ErrorNote> : null}

      {/* up to small laptops these switch; wider screens show both */}
      <div className="flex gap-2 xl:hidden">
        <div role="group" aria-label="Show" className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-xl bg-hr-fill p-1">
          {([["list", "List", <FaListUl key="l" aria-hidden />], ["calendar", "Calendar", <FaCalendarDays key="c" aria-hidden />]] as const).map(([id, label, icon]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
              className={`flex h-9 items-center justify-center gap-2 rounded-lg text-[12.5px] font-semibold transition ${tab === id ? "bg-white text-hr-primary shadow-sm" : "text-hr-muted hover:bg-white"}`}>{icon}{label}</button>
          ))}
        </div>
        {yearStepper("")}
      </div>

      <div className="grid items-start gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
        <HomeCard className={`xl:sticky xl:top-4 xl:flex xl:max-h-[calc(100dvh-2rem)] xl:flex-col ${tab === "list" ? "" : "max-xl:hidden"}`} bodyClassName="xl:flex xl:min-h-0 xl:flex-1 xl:flex-col" icon={<FaGift />} iconClassName="bg-hr-late-soft text-[15px]! text-hr-late-ink" title="Company holidays" subtitle={q ? `${list.length} found in all years` : `${plural(list.length, "holiday")} in ${year}`}>
          <SearchBox value={search} onChange={setSearch} placeholder="Search holidays" className="mb-3" />
          {list.length ? (
            <ul className="grid gap-2 md:grid-cols-2 xl:min-h-0 xl:grid-cols-1 xl:overflow-y-auto">{list.map((h) => <HolidayRow key={String(h.id)} holiday={h} today={today} withYear={Boolean(q)} onEdit={() => open(h)} onDelete={() => askDelete(h)} />)}</ul>
          ) : (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-hr-field bg-white/40 px-4 py-8 text-center">
              <EmptyIcon icon={CalendarDays} />
              <p className="mt-2 text-[13.5px] font-semibold">{!rows ? "Holidays are not available" : q ? "No holidays match your search" : `No holidays in ${year}`}</p>
              {rows && !q ? <button type="button" onClick={() => open("new")} className={`${BTN.primary} mt-3`}><FaPlus aria-hidden /> Add holiday</button> : null}
            </div>
          )}
        </HomeCard>

        <HomeCard className={tab === "calendar" ? "" : "max-xl:hidden"} icon={<FaCalendarDays />} iconClassName="bg-hr-leave-soft text-[15px]! text-hr-primary" title="Calendar" subtitle="Tap a holiday to edit" action={yearStepper("max-xl:hidden")}>
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-hr-muted">
            {[["bg-hr-absent", "Holiday"], ["bg-hr-success", "Today"], ["bg-hr-half-soft", "Sunday"]].map(([c, l]) => <span key={l} className="inline-flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${c}`} aria-hidden />{l}</span>)}
          </div>
          <Stepper label={fmtDate(`${year}-${pad(month + 1)}-01`, { month: "long", year: "numeric" })} unit="month" onStep={stepMonth} className="mb-2.5 sm:hidden" />
          <div className="@container"><div className="grid gap-2.5 @min-[420px]:grid-cols-2 @min-[640px]:grid-cols-3">
            {Array.from({ length: 12 }, (_, m) => <Month key={m} year={year} month={m} today={today} byDay={byDay} onOpen={open} className={m === month ? "" : "max-sm:hidden"} />)}
          </div></div>
        </HomeCard>
      </div>

      {form ? <HolidaySheet key={form === "new" ? "new" : form.id} orgId={orgId} holiday={form === "new" ? null : form} onClose={() => setForm(null)}
        onSaved={(message, day) => { setForm(null); setNotice(message); showDay(day); void load(); }} /> : null}
      {removing ? <DeleteSheet holiday={removing} onClose={() => setRemoving(null)} onDone={() => { setNotice(`“${removing.holiday_name}” was deleted.`); setRemoving(null); void load(); }} /> : null}
    </div>
  );
}

function HolidaySheet({ orgId, holiday, onClose, onSaved }: { orgId: number; holiday: Holiday | null; onClose: () => void; onSaved: (message: string, day: string) => void }) {
  const [name, setName] = useState(holiday?.holiday_name ?? "");
  const [start, setStart] = useState(holiday?.day ?? "");
  const [end, setEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const title = name.trim();
    if (!title || !start) return setError("Please enter a name and a date.");
    if (end && end < start) return setError("The last day cannot be before the first day.");
    setSaving(true);
    setError(null);
    try {
      const token = signedIn();
      if (holiday) await updateCompanyHoliday(token, { holiday_id: holiday.id, holiday_name: title, holiday_date: start });
      else await createCompanyHoliday(token, { org_id: orgId, holiday_name: title, holiday_date: start, end_date: end || null });
      onSaved(holiday ? `“${title}” was updated.` : `“${title}” was added.`, start);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the holiday.");
      setSaving(false);
    }
  }

  return (
    <LeaveSheet icon={holiday ? <FaPen /> : <FaGift />} title={holiday ? "Edit holiday" : "Add holiday"} subtitle={holiday ? fmtDate(holiday.day) : "It will show on everyone's calendar"} busy={saving} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={saving} onClick={onClose}>Cancel</button><button type="submit" form="holiday-form" className={BTN.primary} disabled={saving}>{saving ? <Spinner /> : null}{holiday ? "Save changes" : "Add holiday"}</button></>}>
      <form id="holiday-form" onSubmit={save} className="space-y-4">
        <label className="block"><span className={LABEL}>Name<Star /></span>
          <input ref={input} className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Diwali" required disabled={saving} /></label>
        <div className={holiday ? "" : "grid gap-4 min-[400px]:grid-cols-2 min-[400px]:gap-3"}>
          <label className="block min-w-0"><span className={LABEL}>{holiday ? "Date" : "First day"}<Star /></span>
            <input type="date" className={FIELD} value={start} onChange={(e) => setStart(e.target.value)} required disabled={saving} /></label>
          {holiday ? null : (
            <label className="block min-w-0"><span className={LABEL}>Last day <span className="font-normal text-hr-muted">(optional)</span></span>
              <input type="date" className={FIELD} value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} disabled={saving} /></label>
          )}
        </div>
        {holiday ? null : <p className="text-[12px] leading-[18px] text-hr-muted">Leave the last day empty for a one-day holiday.</p>}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </form>
    </LeaveSheet>
  );
}

function DeleteSheet({ holiday, onClose, onDone }: { holiday: Holiday; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await deleteCompanyHoliday(signedIn(), { holiday_id: holiday.id });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the holiday.");
      setBusy(false);
    }
  }
  return (
    <LeaveSheet icon={<FaTrashCan />} title="Delete this holiday?" subtitle={`${holiday.holiday_name} · ${fmtDate(holiday.day)}`} busy={busy} onClose={onClose}
      footer={<><button type="button" className={BTN.plain} disabled={busy} onClick={onClose}>Keep it</button><button type="button" className={BTN.danger} disabled={busy} onClick={() => void remove()}>{busy ? <Spinner /> : null}Delete holiday</button></>}>
      <div className="space-y-3"><p className="text-[13px] leading-[21px]">It will become a normal working day on everyone&apos;s calendar. This cannot be undone.</p>{error ? <ErrorNote>{error}</ErrorNote> : null}</div>
    </LeaveSheet>
  );
}
