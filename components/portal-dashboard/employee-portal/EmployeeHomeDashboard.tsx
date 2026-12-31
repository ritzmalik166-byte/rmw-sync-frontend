"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlarmClock, CalendarCheck, ChartColumn, Clock, Fingerprint, Gift, Laptop, ListChecks, MessageSquare, PencilLine, Plane, ReceiptIndianRupee, RotateCw, Scale, Send, TriangleAlert, User, Users } from "lucide-react";
import MyDocumentRequests from "@/components/portal-dashboard/documents/MyDocumentRequests";
import MeetingCounter from "@/components/meetings/MeetingCounter";
import PunchCard from "@/components/portal-dashboard/punch/PunchCard";
import GreetingBanner from "@/components/portal-dashboard/home/GreetingBanner";
import { LeaveBalanceCard, MeetingsCard, TasksCard, WorkWeekCard } from "@/components/portal-dashboard/home/homeCards";
import { ManagementHomeSkeleton } from "@/components/portal-dashboard/home/ManagementHome";
import QuickActions, { type QuickAction } from "@/components/portal-dashboard/home/QuickActions";
import { Button, EmptyState, FloatingAction, SectionCard, StatCard, buttonCls, linkCls } from "@/components/portal-dashboard/kit";
import StackedBars from "@/components/portal-dashboard/kit/StackedBars";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { type AttendanceDay, type DashboardData, MONTHS, fmtDate, fmtDuration, fmtShiftTime, fmtTime, fmtYm, useEmployeePortal } from "@/lib/employeePortal";
import { useMyAccess } from "@/lib/featureAccess";
import { roleLabel } from "@/lib/orgAdminAccess";
import { isNavItemOff } from "@/lib/userDashboardNav";
import AttendanceMonthCalendar from "./AttendanceMonthCalendar";
import DayDetailsModal from "./DayDetailsModal";
import RegularizationModal from "./RegularizationModal";
import SandwichCard from "./SandwichCard";

const TREND = [
  { id: "present", label: "Present", bar: "bg-hr-success" },
  { id: "half_day", label: "Half day", bar: "bg-hr-half" },
  { id: "absent", label: "Absent", bar: "bg-hr-absent" },
  { id: "weekly_off", label: "Weekly off", bar: "bg-hr-idle" },
] as const;

/** Home of the employee dashboard, built from the same blocks as the management home. */
export default function EmployeeHomeDashboard() {
  const orgId = String(useParams()?.org_id ?? "");
  const base = `/user-dashboard/${orgId}`;
  const mine = useEmployeePortal<DashboardData>(orgId, "dashboard");
  const { data, loading, error, reload } = mine;
  const { image, loading: imageLoading } = useEmployeeProfile();
  const off = useMyAccess(orgId)?.off;
  const [selectedDay, setSelectedDay] = useState<AttendanceDay | null>(null);
  const [regDay, setRegDay] = useState<AttendanceDay | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (error && !data) return <div className="hrms-card p-5 text-hr-ink"><EmptyState icon={TriangleAlert} tone="red" title="Could not load your dashboard" action={<Button onClick={reload}>Try again</Button>}>{error}</EmptyState></div>;
  if (!data) return <ManagementHomeSkeleton />;

  const { profile, today, month, trend, leaves, shift, biometric, holidays, recent_punches } = data;
  const s = month.summary;
  const todayYmd = getTodayLocalYmd();
  const has = (id: string) => !isNavItemOff(id, off);
  const attendance = has("attendance-history"), leave = has("my-leaves");
  const daysSoFar = s.present + s.half_day + s.absent + s.leave;
  const daysPresent = s.present + s.half_day * 0.5;
  const totalLeft = leaves.reduce((sum, l) => sum + (Number(l.remaining_leaves) || 0), 0);
  const totalQuota = leaves.reduce((sum, l) => sum + (Number(l.total_leaves) || 0), 0);
  const share = (n: number, of: number) => (of > 0 ? (n / of) * 100 : 0);
  const from = shift.portal?.start_time ?? shift.essl?.begin_time, to = shift.portal?.end_time ?? shift.essl?.end_time;
  const hasShift = Boolean(shift.portal?.shift_name ?? shift.essl?.shift_name);
  const monthName = MONTHS[month.month - 1];

  const actions: (QuickAction & { id: string })[] = [
    { id: "my-leaves", href: `${base}/my-leaves?apply=1`, label: "Apply leave", icon: Plane, tone: "blue" },
    { id: "attendance-history", href: `${base}/attendance-history`, label: "Daily records", icon: CalendarCheck, tone: "green" },
    { id: "attendance-history", href: `${base}/attendance-history`, label: "Regularize", icon: PencilLine, tone: "amber" },
    { id: "tasks-management", href: `${base}/tasks-management`, label: "Tasks", icon: ListChecks, tone: "violet" },
    { id: "my-team", href: `${base}/my-team`, label: "My team", icon: Users, tone: "blue" },
    { id: "chat", href: `${base}/sync-connection`, label: "Chat", icon: MessageSquare, tone: "green" },
    { id: "my-salary", href: `${base}/my-salary`, label: "My salary", icon: ReceiptIndianRupee, tone: "amber" },
    { id: "assets", href: `${base}/assets`, label: "Assets", icon: Laptop, tone: "gray" },
    { id: "attendance-history", href: `${base}/attendance-history/rules`, label: "Rules & policy", icon: Scale, tone: "gray" },
  ];

  return (
    <div className="space-y-4 text-hr-ink max-md:pb-14">
      <GreetingBanner name={profile.user_name} image={image} loading={imageLoading} lines={[
        [fmtDate(todayYmd, { weekday: "long", day: "numeric", month: "long" }), profile.emp_code ?? profile.device_code, roleLabel(profile.role_name ?? "employee"), profile.department_name !== "Default" ? profile.department_name : null, profile.essl_status ?? "Active"].filter(Boolean).join(" · "),
        `${hasShift ? `Shift ${fmtShiftTime(from)} – ${fmtShiftTime(to)}` : "No shift assigned"} · ${today?.check_in ? `Checked in at ${fmtTime(today.check_in)}` : "Not checked in yet"}`,
      ]}>
        <Link href={`${base}/my-info`} className={buttonCls("outline")}><User size={16} aria-hidden /> View my info</Link>
        {leave ? <Link href={`${base}/my-leaves?apply=1`} className={buttonCls("gold", "max-md:hidden")}><Send size={16} aria-hidden /> Apply leave</Link> : null}
      </GreetingBanner>

      <MyDocumentRequests orgId={orgId} />
      <MeetingCounter orgId={orgId} />
      <PunchCard orgId={orgId} onPunched={reload} />
      {notice ? (
        <p role="status" className="flex items-center justify-between gap-3 rounded-xl bg-hr-success-soft px-4 py-1 text-[13px] font-medium text-hr-success-ink">
          {notice}<button type="button" onClick={() => setNotice(null)} className="min-h-11 px-2 font-semibold underline">Dismiss</button>
        </p>
      ) : null}

      <WorkWeekCard orgId={orgId} mine={mine} today={todayYmd} historyHref={attendance ? `${base}/attendance-history` : undefined}
        action={<Button onClick={reload} disabled={loading} aria-label="Refresh attendance"><RotateCw size={16} className={loading ? "animate-spin motion-reduce:animate-none" : ""} aria-hidden /><span className="max-sm:hidden">Refresh</span></Button>} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard tone="green" icon={CalendarCheck} label={`Present in ${monthName}`} value={daysPresent} share={s.attendance_rate} hint={`${s.attendance_rate}% attendance, ${s.half_day} half day${s.half_day === 1 ? "" : "s"}, ${s.absent} absent`} />
        <StatCard tone="amber" icon={AlarmClock} label="Late marks" value={s.late} share={share(s.late, daysSoFar)} hint={`${Math.floor(s.late / 3)} leave(s) from lates, ${s.early_exit} early exit`} />
        <StatCard tone="blue" icon={Clock} label="Average hours" value={<span className="max-sm:text-[22px]">{fmtDuration(s.avg_minutes)}</span>} share={share(s.avg_minutes, shift.essl?.duration_min || 540)} hint={`${fmtDuration(s.total_minutes)} this month`} />
        <StatCard tone="violet" icon={Plane} label="Leave balance" value={totalLeft} share={share(totalLeft, totalQuota)} hint={leaves.map((l) => `${l.short_name ?? l.leave_type_name} ${l.remaining_leaves}`).join(", ") || "No leave types"} />
      </div>

      <SandwichCard data={month.sandwich} month={`${monthName} ${month.year}`} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <SectionCard title="Attendance trend" subtitle="Days in the last 6 months" className="flex flex-col" action={attendance ? <Link href={`${base}/attendance-history/analytics`} className={linkCls}>Full analytics</Link> : null}>
          {trend.length ? (
            <StackedBars legend={[...TREND]} items={trend.map((t) => ({ key: t.ym, label: fmtYm(t.ym).split(" ")[0], title: fmtYm(t.ym), current: t.ym === todayYmd.slice(0, 7), parts: TREND.map((x) => ({ ...x, n: Number(t[x.id]) || 0 })) }))} />
          ) : <div className="mt-3.5"><EmptyState icon={ChartColumn} title="No attendance yet">Nothing was found for your employee code.</EmptyState></div>}
        </SectionCard>
        <LeaveBalanceCard all mine={mine} leavesHref={leave ? `${base}/my-leaves` : undefined} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <SectionCard title={`${monthName} ${month.year}`} subtitle={`${s.present_credit} present-day credit. Choose a date for its details.`} action={attendance ? <Link href={`${base}/attendance-history`} className={linkCls}>View calendar</Link> : null}>
            <div className="mt-3.5"><AttendanceMonthCalendar compact allowFuture onSelect={setSelectedDay} year={month.year} month={month.month} days={month.days} /></div>
          </SectionCard>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            {has("tasks-management") ? <TasksCard orgId={orgId} href={`${base}/tasks-management`} /> : null}
            <MeetingsCard orgId={orgId} base={base} />
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <QuickActions actions={actions.filter((a) => has(a.id))} />
          <SectionCard title="Recent punches" subtitle="From the biometric machine" action={attendance ? <Link href={`${base}/attendance-history/punches`} className={linkCls}>View all</Link> : null}>
            <div className="mt-3">
              {recent_punches.length ? (
                <ul className="divide-y divide-hr-hairline">
                  {recent_punches.map((p) => (
                    <li key={p.punch_at} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                      <span><span className="block font-semibold leading-[18px]">{fmtTime(p.punch_at)}</span><span className="block text-[12px] leading-4 text-hr-muted">{fmtDate(p.punch_at, { weekday: "short", day: "2-digit", month: "short" })}</span></span>
                      <span className="min-w-0 truncate text-[12px] text-hr-muted">{p.device_name ?? `Device ${p.essl_device_id ?? "–"}`}</span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState icon={Fingerprint} title="No punches found" />}
              <p className="mt-2 border-t border-hr-hairline pt-3 text-[12px] leading-[18px] text-hr-muted">
                Machine code <b className="font-semibold text-hr-ink">{biometric.device_code ?? "–"}</b>. {biometric.enrolled.length ? biometric.enrolled.map((b) => `${b.templates} ${b.type.toLowerCase()} template${b.templates === 1 ? "" : "s"}`).join(", ") : "Not enrolled on any device"}.
              </p>
            </div>
          </SectionCard>
          <SectionCard title="Upcoming holidays">
            <div className="mt-3.5">
              {holidays.length ? (
                <ul className="space-y-3">
                  {holidays.map((h) => (
                    <li key={`${h.holiday_date}${h.holiday_name}`} className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-hr-fill" aria-hidden><span className="text-[14px] font-bold leading-4">{h.holiday_date.slice(8, 10)}</span><span className="text-[11px] font-semibold leading-3 text-hr-muted">{fmtDate(h.holiday_date, { month: "short" })}</span></span>
                      <span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-[18px]">{h.holiday_name}</span><span className="block text-[12px] leading-4 text-hr-muted">{fmtDate(h.holiday_date, { weekday: "long", day: "numeric", month: "short" })}</span></span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState icon={Gift} title="No holidays coming up">HR has not published any yet.</EmptyState>}
            </div>
          </SectionCard>
        </div>
      </div>
      {data.last_sync ? <p className="text-right text-[12px] text-hr-muted">Biometric data last synced {new Date(data.last_sync).toLocaleString("en-IN")}</p> : null}
      {leave ? <FloatingAction href={`${base}/my-leaves?apply=1`} icon={Send}>Apply leave</FloatingAction> : null}

      {selectedDay ? <DayDetailsModal orgId={orgId} day={selectedDay} onClose={() => setSelectedDay(null)} onRegularize={(day) => { setSelectedDay(null); setRegDay(day); }} /> : null}
      {regDay ? <RegularizationModal orgId={Number(orgId)} day={regDay} maxDate={todayYmd} onClose={() => setRegDay(null)} onSubmitted={(message) => { setRegDay(null); setNotice(message); reload(); }} /> : null}
    </div>
  );
}
