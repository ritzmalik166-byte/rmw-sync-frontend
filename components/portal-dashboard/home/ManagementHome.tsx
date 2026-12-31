"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlarmClock, Download, Gift, Laptop, ListPlus, MessageSquare, Plane, ReceiptIndianRupee, Send, User, UserCheck, UserPlus, UserX, Video, Wallet, type LucideIcon } from "lucide-react";
import MyDocumentRequests from "@/components/portal-dashboard/documents/MyDocumentRequests";
import OverdueDocuments from "@/components/portal-dashboard/documents/OverdueDocuments";
import MeetingCounter from "@/components/meetings/MeetingCounter";
import PunchCard from "@/components/portal-dashboard/punch/PunchCard";
import ExportAllEmployeesAttendanceModal from "@/components/portal-dashboard/attendance/ExportAllEmployeesAttendanceModal";
import { FloatingAction, IconTile, Skeleton, StatCard, buttonCls, type Tone } from "@/components/portal-dashboard/kit";
import { DepartmentsCard, PeopleToday, TrendCard, cameIn, countBuckets, toPeople } from "@/components/portal-dashboard/home/attendanceToday";
import { ApprovalsCard, HolidaysCard, LeaveBalanceCard, MeetingsCard, OnlineCard, TasksCard, TeamsCard, WorkWeekCard } from "@/components/portal-dashboard/home/homeCards";
import GreetingBanner from "@/components/portal-dashboard/home/GreetingBanner";
import QuickActions from "@/components/portal-dashboard/home/QuickActions";
import { useLoad } from "@/components/portal-dashboard/home/useLoad";
import type { RightMainSideOrganization, RightMainSideUser } from "@/components/portal-dashboard/Layout/RightMainSide";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import { useBiometricAttendanceFeed } from "@/hooks/useBiometricAttendanceFeed";
import { getTodayLocalYmd } from "@/lib/attendanceDates";
import { ymdToMonthYear } from "@/lib/attendanceKpiFilters";
import { type DashboardData, fmtDate, fmtDuration, fmtTime, useEmployeePortal } from "@/lib/employeePortal";
import { roleLabel } from "@/lib/orgAdminAccess";
import { fetchBiometricManageAttendance } from "@/services/attendanceHistory";
import { countPendingHandoverItems, fetchHandoverAssignedToMe } from "@/services/handoverAssigned";
import { fetchLeavesWhereIAmReviewer } from "@/services/employeeLeaveManagement";

const POLL_MS = 60_000;
const ATTENDANCE = "/attendance-management/manage-attendance";

/** Home of the admin / HR / manager dashboard. */
export default function ManagementHome({ organization, user, orgId }: { organization: RightMainSideOrganization; user: RightMainSideUser; orgId: string }) {
  const base = `/dashboard/${orgId}`;
  const profile = useEmployeeProfile();
  const { navSections } = useManagementShell();
  const isAdmin = (user.user_role_name ?? "").trim().toLowerCase() === "admin";
  const name = profile.name ?? user.user_name?.trim() ?? user.user_email?.split("@")[0] ?? "there";
  // navSections holds only the pages this person may open
  const can = (path: string) => navSections.some((s) => [s.path, ...s.children.map((c) => c.path)].includes(base + path));

  const today = getTodayLocalYmd();
  const period = ymdToMonthYear(today);
  const attendance = useLoad(useCallback((token: string) => fetchBiometricManageAttendance(token, orgId, { date: today, ...ymdToMonthYear(today) }), [orgId, today]));
  const approvals = useLoad(useCallback((token: string) => fetchLeavesWhereIAmReviewer(token, orgId, { my_query_status: "pending", is_ascending: "DESC" }), [orgId]));
  const handover = useLoad(useCallback((token: string) => fetchHandoverAssignedToMe(token, orgId).then(countPendingHandoverItems), [orgId]));
  // the admin has no attendance or leave of their own
  const mine = useEmployeePortal<DashboardData>(isAdmin ? "" : orgId, "dashboard");
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { reload: reloadAttendance } = attendance;
  const { reload: reloadApprovals } = approvals;
  const { lastEvent } = useBiometricAttendanceFeed(orgId);
  useEffect(() => {
    if (lastEvent?.attendance_date === today && !lastEvent.event_type.startsWith("duplicate")) reloadAttendance();
  }, [lastEvent, today, reloadAttendance]);
  useEffect(() => {
    const timer = window.setInterval(() => { reloadAttendance(); reloadApprovals(); }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [reloadAttendance, reloadApprovals]);

  function refresh() {
    reloadAttendance();
    reloadApprovals();
    mine.reload();
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 900);
  }

  const people = useMemo(() => toPeople(attendance.data?.employees_attendance_data), [attendance.data]);
  const known = Boolean(attendance.data);
  const counts = countBuckets(people);
  const arrived = cameIn(counts);
  const inOffice = people.filter((p) => p.row.attendance_check_in_time && !p.row.attendance_check_out_time).length;
  const share = (n: number, of = people.length) => (of ? Math.round((n / of) * 100) : 0);
  const show = (n: number) => (known ? n : "–");
  const attendanceHref = can(ATTENDANCE) ? base + ATTENDANCE : undefined;

  const checkIn = mine.data?.today?.check_in;
  const worked = mine.data?.today?.duration_min;
  const fact = isAdmin ? (known ? `${inOffice} ${inOffice === 1 ? "person is" : "people are"} in the office now` : null)
    : !mine.data ? null : checkIn ? `Checked in at ${fmtTime(checkIn)}${worked ? `, ${fmtDuration(worked)} worked` : ""}` : "Not checked in yet";

  const links: { path: string; query?: string; label: string; icon: LucideIcon; tone: Tone }[] = [
    { path: "/organization-employees/employee-onboarding", label: "Add employee", icon: UserPlus, tone: "blue" },
    { path: "/tasks-management/assign-task-to-employees", label: "Assign task", icon: ListPlus, tone: "violet" },
    { path: "/organization-payroll-management/manage-employee-salary", label: "Payroll", icon: Wallet, tone: "amber" },
    { path: "/organization-settings/organization-holidays", label: "Holidays", icon: Gift, tone: "red" },
    { path: "/meetings", label: "Meetings", icon: Video, tone: "green" },
    { path: "/my-leaves", query: "?apply=1", label: "Apply leave", icon: Plane, tone: "blue" },
    { path: "/my-salary", label: "My salary", icon: ReceiptIndianRupee, tone: "amber" },
    { path: "/asset-management", label: "Assets", icon: Laptop, tone: "gray" },
    { path: "/sync-connection", label: "Chat", icon: MessageSquare, tone: "red" },
  ];
  const actions = links.filter((a) => can(a.path)).slice(0, 6).map((a) => ({ ...a, href: base + a.path + (a.query ?? "") }));

  const trend = <TrendCard orgId={orgId} today={today} people={known ? people : null} />;
  return (
    <div className="space-y-4 text-hr-ink max-md:pb-14">
      <GreetingBanner name={name} image={profile.image} lines={[
        `${fmtDate(today, { weekday: "long", day: "numeric", month: "long" })} · ${roleLabel(user.user_role_name)} · ${organization.org_name?.trim() || "Your organization"}`, fact,
      ]}>
        {attendanceHref ? <button type="button" onClick={() => setExporting(true)} disabled={!known} className={buttonCls("outline")}><Download size={16} aria-hidden /> Export report</button> : null}
        {isAdmin ? null : <Link href={`${base}/my-info`} className={buttonCls("outline")}><User size={16} aria-hidden /> My profile</Link>}
        {isAdmin && can("/organization-employees/employee-onboarding") ? <Link href={`${base}/organization-employees/employee-onboarding`} className={buttonCls("gold", "max-md:hidden")}><UserPlus size={16} aria-hidden /> Add employee</Link> : null}
        {!isAdmin && can("/my-leaves") ? <Link href={`${base}/my-leaves?apply=1`} className={buttonCls("gold", "max-md:hidden")}><Send size={16} aria-hidden /> Apply leave</Link> : null}
      </GreetingBanner>

      <MyDocumentRequests orgId={orgId} />
      {can("/organization-employees/manage-employees") ? <OverdueDocuments orgId={orgId} /> : null}
      <MeetingCounter orgId={orgId} />
      {isAdmin ? null : <PunchCard orgId={orgId} onPunched={refresh} />}
      {handover.data ? (
        <Link href={`${base}/asset-management`} className="hrms-card flex items-center gap-3 px-5 py-3 text-[13px] font-semibold transition-colors hover:bg-hr-subtle">
          <IconTile icon={Laptop} tone="amber" />
          <span className="min-w-0 flex-1">{handover.data} asset item{handover.data === 1 ? " needs" : "s need"} your attention</span>
          <span className="text-[12px] text-hr-primary">Open</span>
        </Link>
      ) : null}

      {isAdmin ? null : <WorkWeekCard orgId={orgId} mine={mine} today={today} historyHref={can("/my-attendance-history") ? `${base}/my-attendance-history` : undefined} />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard loading={attendance.loading} tone="green" icon={UserCheck} label="Came in" value={show(arrived)} share={share(arrived)} hint={known ? `${share(arrived)}% of ${people.length} people` : "Not available"} />
        <StatCard loading={attendance.loading} tone="amber" icon={AlarmClock} label="Late" value={show(counts.late)} share={share(counts.late, arrived)} hint={!known ? "Not available" : arrived ? `${share(counts.late, arrived)}% of people who came in` : "No one has come in yet"} />
        <StatCard loading={attendance.loading} tone="red" icon={UserX} label="Not in" value={show(counts.absent)} share={share(counts.absent)} hint={known ? "No punch so far today" : "Not available"} />
        <StatCard loading={attendance.loading} tone="violet" icon={Plane} label="On leave" value={show(counts.leave)} share={share(counts.leave)} hint={known ? "Approved leave today" : "Not available"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {trend}
        {isAdmin ? <DepartmentsCard orgId={orgId} people={known ? people : null} /> : <LeaveBalanceCard mine={mine} leavesHref={can("/my-leaves") ? `${base}/my-leaves` : undefined} />}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <PeopleToday people={people} error={attendance.error} loading={attendance.loading} refreshing={refreshing} onRefresh={refresh} attendanceHref={attendanceHref} />
          {isAdmin ? null : <TeamsCard orgId={orgId} myName={name} />}
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <TasksCard orgId={orgId} href={isAdmin ? undefined : `/user-dashboard/${orgId}/tasks-management`} />
            <MeetingsCard orgId={orgId} />
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <QuickActions actions={actions} />
          <ApprovalsCard orgId={orgId} requests={approvals.data ?? []} loading={approvals.loading} error={approvals.data ? null : approvals.error} canOpen={can("/organization-employees/manage-employee-leaves")} />
          <HolidaysCard orgId={orgId} canManage={can("/organization-settings/organization-holidays")} />
          <OnlineCard orgId={orgId} myId={String(user.user_id)} canChat={can("/sync-connection")} />
        </div>
      </div>

      {isAdmin && can("/organization-employees/employee-onboarding") ? <FloatingAction href={`${base}/organization-employees/employee-onboarding`} icon={UserPlus}>Add employee</FloatingAction> : null}
      {!isAdmin && can("/my-leaves") ? <FloatingAction href={`${base}/my-leaves?apply=1`} icon={Send}>Apply leave</FloatingAction> : null}

      <ExportAllEmployeesAttendanceModal open={exporting} onClose={() => setExporting(false)} orgId={orgId} employees={people.map((p) => p.row)} defaultMonth={period.month} defaultYear={period.year} filterDescription={`Daily view: ${fmtDate(today)} · Active employees`} />
    </div>
  );
}

export function ManagementHomeSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading the dashboard">
      <Skeleton className="h-[112px] rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[118px] rounded-xl" />)}</div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]"><Skeleton className="h-[270px] rounded-xl" /><Skeleton className="h-[270px] rounded-xl" /></div>
      <Skeleton className="h-[420px] rounded-xl" />
    </div>
  );
}
