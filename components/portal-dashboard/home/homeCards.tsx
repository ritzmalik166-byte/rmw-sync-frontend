"use client";

import { useCallback, useContext, type ReactNode } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronRight, Gift, ListChecks, MessageSquare, Plane, Users, Video } from "lucide-react";
import { EmptyState, SectionCard, SkeletonRows, StatusChip, linkCls, type Tone } from "@/components/portal-dashboard/kit";
import { Problem } from "@/components/portal-dashboard/home/attendanceToday";
import { useLoad } from "@/components/portal-dashboard/home/useLoad";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { type AttendanceDay, type DashboardData, type DayStatus, type LeaveBalance, type MonthAttendance, fmtDate, fmtDuration, fmtTime, isLateDay, useEmployeePortal } from "@/lib/employeePortal";
import { activeTeamAssignments, displayTeamTitle, fetchEmployeeTeamAssignments, isTeamReportingManager, teamGroupHref } from "@/lib/employeeTeams";
import { buildManageLeavesHref } from "@/lib/manageEmployeeLeavesDeepLink";
import { fmtWhen, startOf, useMeetings, useNow } from "@/lib/meetings";
import { type MyTask, dueLabel, isOpenTask } from "@/lib/myTasks";
import { fetchChatOrgUsers } from "@/services/chatApplication";
import { getCompanyHolidays } from "@/services/organizationSettings";
import type { fetchLeavesWhereIAmReviewer } from "@/services/employeeLeaveManagement";

/** What a small card shows while it loads, when it fails, when it is empty and when it is not. */
function Body({ loading, error, empty, children }: { loading: boolean; error: string | null; empty: ReactNode; children: ReactNode }) {
  return <div className="mt-3.5">{loading ? <SkeletonRows /> : error ? <Problem>{error}</Problem> : empty || children}</div>;
}
const More = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className={linkCls}>{children}</Link>;
const rowCls = "-mx-2 flex min-w-0 items-center gap-3 rounded-lg px-2 py-2";
const shortDate = (v: string | null | undefined) => fmtDate(v, { day: "2-digit", month: "short" });

export function ApprovalsCard({ orgId, requests, loading, error, canOpen }: {
  orgId: string; requests: Awaited<ReturnType<typeof fetchLeavesWhereIAmReviewer>>; loading: boolean; error: string | null; canOpen: boolean;
}) {
  return (
    <SectionCard title="Leave to approve" subtitle={requests.length ? `${requests.length} waiting for your decision` : undefined} action={canOpen ? <More href={buildManageLeavesHref(orgId, "leaves")}>View all</More> : null}>
      <Body loading={loading} error={error} empty={requests.length ? null : <EmptyState icon={CalendarCheck} title="All caught up">No leave request is waiting for you.</EmptyState>}>
        <ul>
          {requests.slice(0, 4).map((r) => {
            const days = Number(r.leave_days) || 1;
            const inner = (
              <>
                <UserAvatar view={false} initials={2} name={r.employee_name} image={null} className="h-9 w-9 rounded-full text-[12px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold leading-[18px]">{r.employee_name || `Employee ${r.user_id}`}</span>
                  <span className="block text-[12px] leading-4 text-hr-muted">
                    {r.leave_type_name}, {shortDate(r.start_date)}{r.end_date?.slice(0, 10) !== r.start_date?.slice(0, 10) ? ` – ${shortDate(r.end_date)}` : ""} ({days === 0.5 ? "half day" : `${days} day${days === 1 ? "" : "s"}`})
                  </span>
                </span>
                {canOpen ? <span className="shrink-0 rounded-lg border border-hr-field px-2.5 py-1.5 text-[12px] font-semibold">Review</span> : null}
              </>
            );
            return <li key={r.id}>{canOpen ? <Link href={buildManageLeavesHref(orgId, "leaves", r.id)} className={`${rowCls} transition-colors hover:bg-hr-subtle`}>{inner}</Link> : <div className={rowCls}>{inner}</div>}</li>;
          })}
        </ul>
      </Body>
    </SectionCard>
  );
}

export function HolidaysCard({ orgId, canManage }: { orgId: string; canManage: boolean }) {
  const { data, loading, error } = useLoad(useCallback((token: string) => getCompanyHolidays(token, orgId), [orgId]));
  const today = getTodayLocalYmd();
  const upcoming = (data ?? []).map((h) => ({ ...h, day: String(h.holiday_date ?? "").slice(0, 10) })).filter((h) => h.day >= today).sort((a, b) => a.day.localeCompare(b.day)).slice(0, 4);
  return (
    <SectionCard title="Upcoming holidays" action={canManage ? <More href={`/dashboard/${orgId}/organization-settings/organization-holidays`}>{upcoming.length ? "Manage" : "Add holiday"}</More> : null}>
      <Body loading={loading} error={error} empty={upcoming.length ? null : <EmptyState icon={Gift} title="No holidays coming up">{canManage ? "Add your company holidays so everyone can plan." : "HR has not published any yet."}</EmptyState>}>
        <ul className="space-y-3">
          {upcoming.map((h) => (
            <li key={String(h.id)} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] bg-hr-fill" aria-hidden>
                <span className="text-[14px] font-bold leading-4">{h.day.slice(8)}</span><span className="text-[10px] font-semibold leading-3 text-hr-muted">{fmtDate(h.day, { month: "short" })}</span>
              </span>
              <span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-[18px]">{h.holiday_name}</span><span className="block text-[12px] leading-4 text-hr-muted">{fmtDate(h.day, { weekday: "long", day: "numeric", month: "short" })}</span></span>
            </li>
          ))}
        </ul>
      </Body>
    </SectionCard>
  );
}

export function OnlineCard({ orgId, myId, canChat }: { orgId: string; myId: string; canChat: boolean }) {
  const { getUserActiveStatus } = useContext(SocketContext);
  const { data, loading, error } = useLoad(useCallback((token: string) => fetchChatOrgUsers(token, orgId), [orgId]));
  const online = (data ?? []).filter((u) => String(u.user_id) !== myId && getUserActiveStatus(u.user_id).isOnline);
  const chat = `/dashboard/${orgId}/sync-connection`;
  return (
    <SectionCard title="Online now" subtitle={online.length ? `${online.length} using the portal` : undefined} action={canChat ? <More href={chat}>Open chat</More> : null}>
      <Body loading={loading} error={error} empty={online.length ? null : <EmptyState icon={MessageSquare} title="No one else is online">People appear here when they open the portal.</EmptyState>}>
        <ul className="grid max-h-[220px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1 overflow-y-auto">
          {online.map((u) => {
            const inner = (
              <>
                <span className="relative">
                  <UserAvatar view={false} initials={2} name={u.user_name} image={u.user_profile} className="h-9 w-9 rounded-full text-[12px]" />
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-hr-success" aria-hidden />
                </span>
                <span className="mt-1 w-full truncate text-[12px]">{u.user_name?.split(/\s+/)[0]}</span>
              </>
            );
            const cls = "flex flex-col items-center rounded-lg px-1 py-1.5 text-center";
            return <li key={String(u.user_id)}>{canChat ? <Link href={`${chat}?user=${u.user_id}`} aria-label={`Chat with ${u.user_name}`} className={`${cls} transition-colors hover:bg-hr-subtle focus-visible:-outline-offset-2`}>{inner}</Link> : <div className={cls}>{inner}</div>}</li>;
          })}
        </ul>
      </Body>
    </SectionCard>
  );
}

export function TeamsCard({ orgId, myName }: { orgId: string; myName: string }) {
  const { data, loading, error } = useLoad(useCallback((token: string) => fetchEmployeeTeamAssignments(orgId, token), [orgId]));
  const teams = activeTeamAssignments(data?.teams);
  return (
    <SectionCard title="My teams" subtitle={teams.length ? `${teams.length} active team${teams.length === 1 ? "" : "s"}` : undefined}>
      <Body loading={loading} error={error} empty={teams.length ? null : <EmptyState icon={Users} title="No team yet">HR will add you to a team.</EmptyState>}>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3">
          {teams.map((t) => (
            <li key={String(t.id ?? t.team_id)} className="min-w-0">
              <Link href={teamGroupHref(orgId, t.team_id)} className="flex items-center gap-3 rounded-[10px] border border-hr-line px-3 py-2.5 transition-colors hover:bg-hr-subtle">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-hr-half-soft text-hr-half-ink" aria-hidden><Users size={18} strokeWidth={1.8} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold leading-[18px]">{displayTeamTitle(t.team_name)}</span>
                  <span className="block truncate text-[12px] leading-4 text-hr-muted">{Number(t.total_number_of_members ?? 0) || "–"} members, {isTeamReportingManager(myName, t.team_admin_name) ? "you lead this team" : `led by ${t.team_admin_name?.trim() || "–"}`}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-hr-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Body>
    </SectionCard>
  );
}

/** `href`: the person's task page. The admin has none, so their rows are plain. */
export function TasksCard({ orgId, href }: { orgId: string; href?: string }) {
  const { data, loading, error } = useEmployeePortal<MyTask[]>(orgId, "/task-management/get-my-tasks");
  const now = useNow();
  const open = (data ?? []).filter(isOpenTask).sort((a, b) => a.task_deadline.localeCompare(b.task_deadline));
  const tones: Record<ReturnType<typeof dueLabel>["tone"], Tone> = { late: "red", soon: "amber", calm: "gray", done: "green" };
  return (
    <SectionCard title="My tasks" subtitle={open.length ? `${open.length} open` : undefined} action={href ? <More href={href}>View all</More> : null}>
      <Body loading={loading && !data} error={data ? null : error} empty={open.length ? null : <EmptyState icon={ListChecks} title="No open tasks">Tasks given to you will show here.</EmptyState>}>
        <ul>
          {open.slice(0, 4).map((t) => {
            const due = dueLabel(t, now);
            return (
              <li key={t.task_id} className="flex items-center gap-3 border-b border-hr-hairline py-2.5 first:pt-0 last:border-b-0 last:pb-0">
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-[18px]">{t.task_title}</span>{t.assigned_by_name ? <span className="block truncate text-[12px] leading-4 text-hr-muted">From {t.assigned_by_name}</span> : null}</span>
                <StatusChip tone={tones[due.tone]}>{due.text}</StatusChip>
              </li>
            );
          })}
        </ul>
      </Body>
    </SectionCard>
  );
}

export function MeetingsCard({ orgId }: { orgId: string }) {
  const { data, error, drift } = useMeetings(orgId);
  const now = useNow(drift);
  const next = (data?.meetings ?? []).filter((m) => m.status === "live" || (m.status === "scheduled" && startOf(m) + m.duration_min * 60_000 > now)).sort((a, b) => startOf(a) - startOf(b));
  return (
    <SectionCard title="Meetings" subtitle={next.length ? `${next.length} coming up` : undefined} action={<More href={`/dashboard/${orgId}/meetings`}>{data?.can_create ? "Schedule" : "View all"}</More>}>
      <Body loading={!data && !error} error={data ? null : error} empty={next.length ? null : <EmptyState icon={Video} title="No meetings coming up">Meetings you are invited to will show here.</EmptyState>}>
        <ul>
          {next.slice(0, 4).map((m) => (
            <li key={m.id} className="flex items-center gap-3 border-b border-hr-hairline py-2.5 first:pt-0 last:border-b-0 last:pb-0">
              <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-[18px]">{m.title}</span><span className="block truncate text-[12px] leading-4 text-hr-muted">{fmtWhen(m.starts_at)}, host: {m.is_owner ? "you" : m.owner_name}</span></span>
              {m.status === "live" ? <StatusChip tone="green">Live now</StatusChip> : null}
            </li>
          ))}
        </ul>
      </Body>
    </SectionCard>
  );
}

// ---------------------------------------------------------------- the person's own week and leave

const DAY_LOOK: Record<DayStatus, { label: string; tone: Tone }> = {
  present: { label: "Present", tone: "green" }, half_day: { label: "Half day", tone: "blue" }, absent: { label: "Absent", tone: "red" }, leave: { label: "On leave", tone: "violet" },
  weekly_off: { label: "Weekly off", tone: "gray" }, holiday: { label: "Holiday", tone: "gray" }, other: { label: "Other", tone: "gray" }, pending: { label: "No punch yet", tone: "amber" },
  no_record: { label: "No record", tone: "gray" }, upcoming: { label: "Upcoming", tone: "gray" },
};

const WEEK_TEXT: Record<Tone, string> = { green: "text-hr-success-ink", amber: "text-hr-late-ink", red: "text-hr-absent-ink", blue: "text-hr-half-ink", violet: "text-hr-leave-ink", gray: "text-hr-muted" };

function lookOf(d: AttendanceDay | undefined): { label: string; tone: Tone } {
  if (!d) return { label: "–", tone: "gray" };
  if (d.status === "pending" && d.check_in) return isLateDay(d) ? { label: "Late", tone: "amber" } : DAY_LOOK.present;
  return d.status === "present" && isLateDay(d) ? { label: "Late", tone: "amber" } : DAY_LOOK[d.status];
}

/** Monday to Sunday of the week that holds `today`. */
function weekOf(today: string) {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(d);
    day.setDate(d.getDate() + i);
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  });
}

type Mine = { data: DashboardData | null; error: string | null };

/** The machine records the punches, so there is nothing to press here. */
export function WorkWeekCard({ orgId, mine, today, historyHref }: { orgId: string; mine: Mine; today: string; historyHref?: string }) {
  const week = weekOf(today);
  // a week can reach into another month, which is not in the dashboard answer
  const other = week.find((d) => d.slice(0, 7) !== today.slice(0, 7));
  const extra = useEmployeePortal<MonthAttendance>(other ? orgId : "", "attendance", other ? { year: Number(other.slice(0, 4)), month: Number(other.slice(5, 7)) } : {});
  const days = new Map([...(mine.data?.month.days ?? []), ...(extra.data?.days ?? [])].map((d) => [d.date, d]));
  const now = mine.data?.today;
  if (now) days.set(today, now);
  const facts = [["Check-in", fmtTime(now?.check_in)], ["Check-out", fmtTime(now?.check_out)], ["Worked today", fmtDuration(now?.duration_min)], ["Punches", String(now?.punches?.length ?? 0)]];
  return (
    <SectionCard title="My work week" subtitle={`${shortDate(week[0])} – ${shortDate(week[6])}`} action={historyHref ? <More href={historyHref}>View history</More> : null}>
      <Body loading={!mine.data && !mine.error} error={mine.data ? null : mine.error} empty={null}>
        <ul className="grid auto-cols-[minmax(132px,1fr)] grid-flow-col gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {week.map((date) => {
            const d = days.get(date), look = lookOf(d);
            return (
              <li key={date} aria-current={date === today ? "date" : undefined} className={`min-w-0 rounded-[10px] border px-3 py-2.5 ${date === today ? "border-hr-primary bg-hr-half-soft" : "border-hr-line"}`}>
                <p className="whitespace-nowrap text-[12px] font-semibold leading-4">{fmtDate(date, { weekday: "short" })} {Number(date.slice(8))}</p>
                <p className={`mt-1 whitespace-nowrap text-[12px] leading-4 ${WEEK_TEXT[look.tone]}`}>{look.label}{d?.check_in ? `, ${fmtTime(d.check_in)}` : ""}</p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 border-t border-hr-hairline pt-3">
          {facts.map(([k, v]) => <div key={k}><dt className="text-[12px] leading-4 text-hr-muted">{k}</dt><dd className="text-[13px] font-semibold leading-5">{v}</dd></div>)}
        </dl>
      </Body>
    </SectionCard>
  );
}

const RING = ["var(--color-hr-primary)", "var(--color-hr-late)", "var(--color-hr-success)"];

function LeaveRing({ leave, color }: { leave: LeaveBalance; color: string }) {
  const total = Number(leave.total_leaves) || 0, left = Number(leave.remaining_leaves) || 0;
  const share = total > 0 ? Math.min(100, Math.max(0, (left / total) * 100)) : 0;
  return (
    <li className="min-w-0 text-center">
      <span className="relative mx-auto block h-[92px] w-[92px]">
        <svg viewBox="0 0 92 92" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="46" cy="46" r="40.5" fill="none" strokeWidth="11" stroke="var(--color-hr-track)" />
          {share ? <circle cx="46" cy="46" r="40.5" fill="none" strokeWidth="11" stroke={color} pathLength={100} strokeDasharray={`${share} 100`} /> : null}
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center"><b className="text-[20px] font-bold leading-6">{left}</b><span className="text-[11px] leading-3 text-hr-muted">left</span></span>
      </span>
      <p className="mt-2 truncate text-[12px] font-semibold leading-4" title={leave.leave_type_name}>{leave.leave_type_name}</p>
      <p className="text-[12px] leading-4 text-hr-muted">{Number(leave.used_leaves) || 0} of {total} used</p>
    </li>
  );
}

export function LeaveBalanceCard({ mine, leavesHref }: { mine: Mine; leavesHref?: string }) {
  const leaves = (mine.data?.leaves ?? []).filter((l) => Number(l.total_leaves) > 0);
  return (
    <SectionCard title="My leave balance" subtitle={leaves.length > 3 ? `3 of ${leaves.length} leave types` : undefined} action={leavesHref ? <More href={leavesHref}>View all</More> : null}>
      <Body loading={!mine.data && !mine.error} error={mine.data ? null : mine.error} empty={leaves.length ? null : <EmptyState icon={Plane} title="No leave balance yet">HR has not given you a leave quota.</EmptyState>}>
        <ul className="grid grid-cols-3 gap-2 pt-2">{leaves.slice(0, 3).map((l, i) => <LeaveRing key={l.leave_type_id} leave={l} color={RING[i]} />)}</ul>
        {leavesHref ? <p className="mt-4"><More href={`${leavesHref}?apply=1`}>Apply for leave</More></p> : null}
      </Body>
    </SectionCard>
  );
}
