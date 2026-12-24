"use client";

import { useState } from "react";
import { FaArrowLeft, FaCalendarDays, FaCheck, FaClock, FaCodeCompare, FaRegClock, FaXmark } from "react-icons/fa6";
import AttendanceMonthCalendar, { dayKind } from "@/components/portal-dashboard/employee-portal/AttendanceMonthCalendar";
import DayDetailsModal from "@/components/portal-dashboard/employee-portal/DayDetailsModal";
import { DAY_STYLE } from "@/components/portal-dashboard/employee-portal/historyUi";
import { HomeCard } from "@/components/portal-dashboard/employee-portal/homeUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HeroButton, HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { fmtDate, fmtDuration, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { type ShiftDay, type ShiftMonth, thisMonth } from "@/lib/shiftAttendance";
import { HeroArt, Loading, MonthStepper, TestTag, Tiles, UsedShifts } from "./shiftUi";

/** The day as the current calculation sees it, for the same coloured labels. */
const asNow = (d: ShiftDay): ShiftDay => ({ ...d, ...d.current!, late_by_min: d.current!.is_late ? d.late_by_min : 0 });
const label = (d: ShiftDay) => { const s = DAY_STYLE[dayKind(d)]; return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold ${s.text}`}><span className="text-[11px]" aria-hidden>{s.icon}</span>{s.label}{d.is_late && d.status !== "present" ? " + late" : ""}</span>; };

/** One person's month, judged by their shift. With `userId` it is HR looking at an employee. */
export default function ShiftAttendanceMonth({ orgId, userId, start, onBack }: { orgId: string; userId?: string; start?: { year: number; month: number }; onBack?: (period: { year: number; month: number }) => void }) {
  const [period, setPeriod] = useState(start ?? thisMonth());
  const [open, setOpen] = useState<ShiftDay | null>(null);
  const { data, loading, error, reload } = useEmployeePortal<ShiftMonth>(orgId, `/shift-attendance/${userId ? `manage/attendance/${userId}` : "me/attendance"}`, period);
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <Loading />;
  const s = data.summary;
  const changed = data.days.filter((d) => d.date <= data.period.today && d.current && (d.current.status !== d.status || Boolean(d.current.is_late) !== Boolean(d.is_late)));
  const compared = data.days.some((d) => d.current);

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero keepFacts eyebrow={<TestTag />} title={userId ? data.employee.user_name : "Shift based attendance calculation"}
        text={userId ? [data.employee.emp_code, data.employee.department_name, "shift based attendance"].filter(Boolean).join(" · ") : "Your attendance, worked out from the days and hours of your own shift."}
        art={<HeroArt src="/portal/employee/art-calendar-purple.webp" />}
        facts={[{ label: "Present", value: s.present, icon: <FaCheck /> }, { label: "Absent", value: s.absent, icon: <FaXmark /> }, { label: "Late", value: s.late, icon: <FaRegClock /> }]}
        actions={<div className="flex w-full flex-wrap gap-2.5">{onBack ? <HeroButton icon={<FaArrowLeft />} onClick={() => onBack(period)}>All</HeroButton> : null}<MonthStepper {...period} onChange={setPeriod} /><HeroRefresh busy={loading} onClick={reload} /></div>} />
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}

      <div className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
        <Tiles items={[
          { k: "Working days", v: s.working_days, tone: "bg-[#ece5ff]" }, { k: "Attendance", v: `${s.attendance_rate}%`, tone: "bg-[#d9f3e0]" }, { k: "Half days", v: s.half_day, tone: "bg-[#fdedbd]" }, { k: "Leave", v: s.leave, tone: "bg-[#deecfd]" },
          { k: "Weekly offs", v: s.weekly_off, tone: "bg-[#ebe8f2]" }, { k: "Holidays", v: s.holiday, tone: "bg-[#ead9fb]" }, { k: "Worked on off day", v: s.worked_off, tone: "bg-[#fee0c0]" }, { k: "Hours worked", v: `${Math.round(s.total_minutes / 60)}h`, tone: "bg-[#d5e8fd]" },
        ]} />
        <div className="grid items-start gap-[14px] xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <HomeCard icon={<FaCalendarDays />} iconClassName="bg-[#ece5ff] text-[#5a34cb]" title={data.period.label} subtitle="Tap a day for its punches and the reason">
            <AttendanceMonthCalendar appStyle allowFuture year={data.period.year} month={data.period.month} days={data.days} onSelect={(d) => setOpen(d as ShiftDay)} />
          </HomeCard>
          <div className="grid items-start gap-[14px] md:max-xl:grid-cols-2">
            <HomeCard icon={<FaClock />} iconClassName="bg-[#ffe6c4] text-[#94480a]" title={data.shifts.length > 1 ? "Shifts this month" : "Shift"} subtitle="What this month is judged by"><UsedShifts shifts={data.shifts} /></HomeCard>
            <HomeCard icon={<FaCodeCompare />} iconClassName="bg-[#deecfd] text-[#0b62c8]" title="Changed by the shift" subtitle="Compared with the current calculation">
              {changed.length ? (
                <ul className="max-h-[420px] divide-y divide-[#f0e8f0] overflow-y-auto pr-2.5 [scrollbar-width:thin]">
                  {changed.map((d) => (
                    <li key={d.date}><button type="button" onClick={() => setOpen(d)} className="w-full rounded-lg py-2 text-left text-[12.5px] leading-5 hover:bg-[#f6f2ff]">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3"><b className="font-semibold">{fmtDate(d.date, { weekday: "short", day: "numeric", month: "short" })}</b><span className="text-[11.5px] text-[#4a4d78] tabular-nums">{d.check_in ? `${fmtTime(d.check_in)} – ${fmtTime(d.check_out)}${d.duration_min ? ` · ${fmtDuration(d.duration_min)}` : ""}` : "No punch"}</span></span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2">{label(asNow(d))}<span aria-label="becomes">→</span>{label(d)}</span>
                    </button></li>
                  ))}
                </ul>
              ) : <p className="rounded-xl bg-[#eef9f0] px-3.5 py-3 text-[12.5px] leading-5 text-[#0a6b3b]">{compared ? "Nothing changes: both calculations give the same result this month." : "This month was judged by older rules, so the days cannot be compared."}</p>}
            </HomeCard>
          </div>
        </div>
      </div>
      {open ? <DayDetailsModal orgId={orgId} day={open} userId={userId} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
