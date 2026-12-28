"use client";

import { useState } from "react";
import Link from "next/link";
import { FaCheck, FaChevronRight, FaRegClock, FaUsers, FaXmark } from "react-icons/fa6";
import ActiveTabs, { isWho, type Who } from "@/components/portal-dashboard/ActiveTabs";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { HeroRefresh, PageHero } from "@/components/portal-dashboard/home/PageHero";
import { SearchBox, count, plainBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeePortal } from "@/lib/employeePortal";
import { type AttendanceListData, type AttendanceRow, type Person } from "@/lib/shiftAttendance";
import { HeroArt, Loading, MonthStepper, Notice, SELECT, TestTag, chip } from "./shiftUi";

type Month = { year: number; month: number };

/** The active and inactive tabs, with search, department and "check" filters; `rows` are the people of the chosen tab. Shared by the attendance and salary lists. */
export function useListFilter<T extends Person & { check_shift: boolean }>(everyone: T[]) {
  const [who, setWho] = useState<Who>("active");
  const rows = everyone.filter((r) => isWho(who, r.working)), other = everyone.length - rows.length;
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const q = query.trim().toLowerCase();
  const departments = [...new Map(rows.filter((r) => r.department_id).map((r) => [String(r.department_id), r.department_name ?? ""]))].sort((a, b) => a[1].localeCompare(b[1]));
  const list = rows.filter((r) => (department === "all" || (department === "check" ? r.check_shift : String(r.department_id) === department)) && (!q || `${r.user_name} ${r.emp_code ?? ""}`.toLowerCase().includes(q)));
  const toCheck = rows.filter((r) => r.check_shift).length;
  const controls = (<>
    <div className="mb-2.5"><ActiveTabs value={who} active={who === "active" ? rows.length : other} inactive={who === "active" ? other : rows.length} onChange={(w) => { setWho(w); setDepartment("all"); }} /></div>
    <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
      <SearchBox value={query} onChange={setQuery} label="Name or code" />
      <select aria-label="Filter by department" value={department} onChange={(e) => setDepartment(e.target.value)} className={SELECT}>
        <option value="all">All departments</option>{departments.map(([id, name]) => <option key={id} value={id}>{name}</option>)}{toCheck ? <option value="check">Shift may be wrong ({toCheck})</option> : null}
      </select>
    </div>
  </>);
  return { rows, list, controls, toCheck, showCheck: () => setDepartment("check") };
}

/** People whose punches do not fit the shift they are on. */
export function CheckNotice({ n, orgId, onShow, effect }: { n: number; orgId: string; onShow: () => void; effect: string }) {
  if (!n) return null;
  return (
    <Notice action={<div className="flex gap-2 max-sm:w-full max-sm:[&>*]:flex-1"><button type="button" onClick={onShow} className={plainBtn}>Show them</button><Link href={`/dashboard/${orgId}/organization-settings/manage-company-shifts`} className={plainBtn}>Open shifts</Link></div>}>
      <b className="font-semibold">{count(n, "person", "people")} may be on the wrong shift.</b> They worked on their weekly offs and missed working days, {effect}.
    </Notice>
  );
}

const DOT: Record<string, string> = {
  present: "bg-[#22b26a]", late: "bg-[#fb7a0a]", half_day: "bg-[#fbc02d]", leave: "bg-[#3b8ff0]", absent: "bg-[#f3184a]", weekly_off: "bg-[#cfc9dc]", holiday: "bg-[#9b5de5]", pending: "border-2 border-[#5a34cb] bg-white",
};
const NAME: Record<string, string> = { present: "Present", late: "Late", half_day: "Half day", leave: "Leave", absent: "Absent", weekly_off: "Weekly off", holiday: "Holiday", pending: "Today" };

/** The month as one small bar per day. */
function Strip({ days }: { days: AttendanceRow["strip"] }) {
  return <span className="flex w-full gap-[2px]" aria-hidden>{days.map((d, i) => <span key={i} title={`${i + 1}: ${NAME[d] ?? "No record"}`} className={`h-5 min-w-0 flex-1 rounded-[3px] ${DOT[d] ?? "border border-[#e2dce8]"}`} />)}</span>;
}

/** HR: everyone's month, judged by their shift. */
export default function ShiftAttendanceList({ orgId, period, onPeriod, onOpen }: { orgId: string; period: Month; onPeriod: (p: Month) => void; onOpen: (userId: number) => void }) {
  const { data, loading, error, reload } = useEmployeePortal<AttendanceListData>(orgId, "/shift-attendance/manage/attendance", period);
  const { rows, list, controls, toCheck, showCheck } = useListFilter(data?.employees ?? []);
  if (!data) return error ? <ErrorBlock message={error} onRetry={reload} /> : <Loading />;
  const sum = (key: "present" | "absent" | "late") => rows.reduce((t, e) => t + e.summary[key], 0);
  const grid = "xl:grid xl:grid-cols-[minmax(170px,1.1fr)_minmax(150px,0.9fr)_minmax(200px,1.5fr)_250px_16px] xl:items-center xl:gap-4";
  return (
    <div className="space-y-4 text-[#0b0b4f]">
      <PageHero keepFacts eyebrow={<TestTag />} title="Shift based attendance calculation" text="Everyone's month, worked out from their own shift. The current attendance pages are unchanged." art={<HeroArt src="/portal/employee/art-calendar-purple.webp" />}
        facts={[{ label: "Days present", value: sum("present"), icon: <FaCheck /> }, { label: "Days absent", value: sum("absent"), icon: <FaXmark /> }, { label: "Late marks", value: sum("late"), icon: <FaRegClock /> }]}
        actions={<><MonthStepper {...period} onChange={onPeriod} /><HeroRefresh busy={loading} onClick={reload} /></>} />
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      <CheckNotice n={toCheck} orgId={orgId} onShow={showCheck} effect="which counts as absences" />
      <HomeCard className={loading ? "opacity-60 transition-opacity" : ""} icon={<FaUsers />} iconClassName="bg-[#e4d2fb] text-[#5a34cb]" title={data.period.label} subtitle={`${count(list.length, "employee")}. Open one to see the days.`}>
        {controls}
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[#4a4d78]" aria-label="Colours">{Object.entries(NAME).map(([k, v]) => <li key={k} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded-[3px] ${DOT[k]}`} aria-hidden />{v}</li>)}</ul>
        {list.length ? (
          <ul className="space-y-2">
            {list.map((e) => (
              <li key={e.user_id}>
                <button type="button" onClick={() => onOpen(e.user_id)} className={`block w-full space-y-2.5 rounded-2xl border border-[#ebe2ee] bg-white/70 px-3 py-2.5 text-left transition hover:border-[#5a34cb]/50 hover:bg-[#f8f5ff] xl:space-y-0 ${grid}`}>
                  <span className="flex min-w-0 items-center gap-3"><UserAvatar name={e.user_name} image={e.user_image} className="h-9 w-9 rounded-full text-[14px]" /><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-5">{e.user_name}</span><span className="block truncate text-[11.5px] leading-[18px] text-[#4a4d78]">{[e.emp_code, e.department_name].filter(Boolean).join(" · ") || "No department"}</span></span><FaChevronRight className="shrink-0 text-[11.5px] text-[#8d87a8] xl:hidden" aria-hidden /></span>
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px] leading-[18px]"><span className="min-w-0 truncate">{e.shifts.map((s) => s.shift_name).join(", then ")}</span>{e.check_shift ? <span className={`${chip} bg-[#ffe6c4] text-[#94480a]`}>Check shift</span> : null}</span>
                  <Strip days={e.strip} />
                  <span className="grid grid-cols-4 gap-1 text-center">
                    {([["Present", e.summary.present, "text-[#0a7f45]"], ["Half", e.summary.half_day, "text-[#855400]"], ["Absent", e.summary.absent, "text-[#b80f36]"], ["Late", e.summary.late, "text-[#a84a00]"]] as const).map(([k, v, c]) => <span key={k} className="min-w-0"><b className={`block text-[13.5px] font-bold leading-5 tabular-nums ${v ? c : "text-[#8d87a8]"}`}>{v}</b><span className="block text-[11px] leading-4 text-[#4a4d78]">{k}</span></span>)}
                  </span>
                  <FaChevronRight className="hidden text-[11.5px] text-[#8d87a8] xl:block" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <HomeEmpty>No one matches.</HomeEmpty>}
      </HomeCard>
    </div>
  );
}
