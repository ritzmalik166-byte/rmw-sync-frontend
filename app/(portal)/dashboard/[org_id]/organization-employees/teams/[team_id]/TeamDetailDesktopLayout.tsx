"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  BarChart3,
  ClipboardList,
  Crown,
  Eye,
  RefreshCw,
  Search,
  Settings2,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import type { OrgTeamDetail, OrgTeamMemberRow } from "@/services/orgTeams";
import type { EmployeeExitProcessRow } from "@/services/employeeExit";
import TeamMemberAttendancePanel from "../../team-group/TeamMemberAttendancePanel";

type AttendanceMember = { user_id: number; user_name: string };

type TeamDetailDesktopLayoutProps = {
  orgId: string;
  teamId: string;
  title: string;
  detail: OrgTeamDetail;
  loading: boolean;
  banner: { type: "ok" | "err"; text: string } | null;
  memberTableSearch: string;
  onMemberSearchChange: (value: string) => void;
  filteredMembers: OrgTeamMemberRow[];
  exitProcesses: EmployeeExitProcessRow[];
  exitListError: string | null;
  exitTotalRecords: number | null;
  exitListLimit: number;
  attendancePanelMember: AttendanceMember | null;
  onOpenAttendance: (member: AttendanceMember) => void;
  onCloseAttendance: () => void;
  onBack: () => void;
  onRefresh: () => void;
  onAddMembers: () => void;
  onChangeAdmin: () => void;
  onUpdateInfo: () => void;
  onRemoveMembers: () => void;
  fmtLong: (iso: string | null | undefined) => string;
  memberInitials: (name: string | null | undefined) => string;
  memberHasExitProcess: (m: OrgTeamMemberRow) => boolean;
  MemberExitStatusBadge: (props: { status: string }) => ReactNode;
  exitStatusPillClass: (status: string) => string;
  zohoCardCls: () => string;
  zohoDesktopPrimaryBtnCls: () => string;
  zohoDesktopSecondaryBtnCls: () => string;
  zohoDesktopDangerBtnCls: () => string;
  searchFieldCls: () => string;
  mobileLabelCls: string;
  mobileCaptionCls: string;
};

export default function TeamDetailDesktopLayout({
  orgId,
  teamId,
  title,
  detail,
  loading,
  banner,
  memberTableSearch,
  onMemberSearchChange,
  filteredMembers,
  exitProcesses,
  exitListError,
  exitTotalRecords,
  exitListLimit,
  attendancePanelMember,
  onOpenAttendance,
  onCloseAttendance,
  onBack,
  onRefresh,
  onAddMembers,
  onChangeAdmin,
  onUpdateInfo,
  onRemoveMembers,
  fmtLong,
  memberInitials,
  memberHasExitProcess,
  MemberExitStatusBadge,
  exitStatusPillClass,
  zohoCardCls,
  zohoDesktopPrimaryBtnCls,
  zohoDesktopSecondaryBtnCls,
  zohoDesktopDangerBtnCls,
  searchFieldCls,
  mobileLabelCls,
  mobileCaptionCls,
}: TeamDetailDesktopLayoutProps) {
  return (
    <div className="hidden lg:block">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes teamDetailPanelIn {
              from { opacity: 0; transform: translateY(8px); }
              to { opacity: 1; transform: translateY(0); }
            }
            .team-detail-panel-in {
              animation: teamDetailPanelIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            @media (prefers-reduced-motion: reduce) {
              .team-detail-panel-in { animation: none; }
            }
          `,
        }}
      />
      <div className="flex w-full flex-col gap-3">
        {banner ? (
          <div
            className={`flex shrink-0 items-start gap-3 rounded-xl border px-4 py-2.5 text-sm ${
              banner.type === "ok"
                ? "border-hr-success/30 bg-hr-success-soft text-hr-success-ink"
                : "border-hr-absent/25 bg-hr-absent-soft text-hr-absent-ink"
            }`}
          >
            <p className="min-w-0 font-medium leading-snug">{banner.text}</p>
          </div>
        ) : null}

        <div className="grid items-start gap-[14px] 2xl:grid-cols-[minmax(0,1fr)_minmax(460px,38%)]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <span className="h-7 w-1 shrink-0 rounded-full bg-hr-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <h2 className="text-[13.5px] font-semibold tracking-tight text-hr-ink">
                  Team management
                </h2>
                <p className="text-[11px] text-hr-muted">
                  {title} · {detail.total_number_of_members} members · Admin:{" "}
                  {detail.admin_name ?? "—"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button type="button" onClick={onBack} className={zohoDesktopSecondaryBtnCls()}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button type="button" onClick={onRefresh} className={zohoDesktopSecondaryBtnCls()}>
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
                <button type="button" onClick={onAddMembers} className={zohoDesktopPrimaryBtnCls()}>
                  <UserPlus className="h-4 w-4" />
                  Add
                </button>
                <button type="button" onClick={onChangeAdmin} className={zohoDesktopSecondaryBtnCls()}>
                  <Crown className="h-4 w-4" />
                  Admin
                </button>
                <button type="button" onClick={onUpdateInfo} className={zohoDesktopSecondaryBtnCls()}>
                  <Settings2 className="h-4 w-4" />
                  Info
                </button>
                <button type="button" onClick={onRemoveMembers} className={zohoDesktopDangerBtnCls()}>
                  <UserMinus className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </div>

            <div className={`${zohoCardCls()} shrink-0`}>
              <div className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-primary text-white shadow-sm">
                  <Users className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h1 className="text-[18.5px] font-semibold tracking-tight text-hr-ink">{title}</h1>
                  <p className="mt-0.5 line-clamp-2 text-[12px] text-hr-muted">
                    {detail.team_info?.trim() ||
                      "Manage roster, attendance history, and exit records in one view."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-y divide-hr-line border-t border-hr-line xl:grid-cols-4 xl:divide-y-0">
                <div className="px-4 py-2.5">
                  <p className={mobileLabelCls}>Members</p>
                  <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-hr-primary">
                    {detail.total_number_of_members}
                  </p>
                </div>
                <div className="px-4 py-2.5">
                  <p className={mobileLabelCls}>Admin</p>
                  <p className="mt-0.5 truncate text-[12px] font-semibold text-hr-ink">
                    {detail.admin_name ?? "—"}
                  </p>
                </div>
                <div className="px-4 py-2.5">
                  <p className={mobileLabelCls}>Created</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-hr-ink">
                    {fmtLong(detail.created_at)}
                  </p>
                </div>
                <div className="px-4 py-2.5">
                  <p className={mobileLabelCls}>Updated</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-hr-ink">
                    {fmtLong(detail.updated_at)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-7 w-1 shrink-0 rounded-full bg-hr-primary" aria-hidden />
                <div>
                  <h2 className="text-[13.5px] font-semibold text-hr-ink">Team roster</h2>
                  <p className="text-[11px] text-hr-muted">
                    {attendancePanelMember
                      ? `Viewing ${attendancePanelMember.user_name}'s attendance`
                      : "Click View attendance to open history in the attendance panel"}
                  </p>
                </div>
              </div>
              <div className="relative w-full max-w-xs sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hr-muted" />
                <input
                  type="search"
                  placeholder="Search members…"
                  value={memberTableSearch}
                  onChange={(e) => onMemberSearchChange(e.target.value)}
                  className={searchFieldCls()}
                />
              </div>
            </div>

            <div className={`${zohoCardCls()} flex min-h-[240px] shrink-0 flex-col`}>
              <div className="flex shrink-0 items-center gap-2 border-b border-hr-line bg-hr-subtle px-4 py-2.5">
                <Users className="h-4 w-4 shrink-0 text-hr-primary" aria-hidden />
                <h3 className="text-[12px] font-semibold text-hr-ink">
                  All members ({filteredMembers.length})
                </h3>
              </div>
              <div className="min-h-0 flex-1 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-hr-line bg-hr-subtle text-[11px] font-semibold uppercase tracking-wide text-hr-muted">
                      <th className="px-4 py-2">Member</th>
                      <th className="px-4 py-2">Contact</th>
                      <th className="px-4 py-2">Joined</th>
                      <th className="px-4 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hr-line">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-12 text-center text-hr-muted">
                          No members match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((m) => {
                        const isAdmin = Number(m.user_id) === Number(detail.admin_id);
                        const selected =
                          attendancePanelMember?.user_id === Number(m.user_id);
                        return (
                          <tr
                            key={m.team_member_id}
                            className={`transition ${selected ? "bg-hr-fill/60" : "hover:bg-hr-subtle"}`}
                          >
                            <td className="px-4 py-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                                    isAdmin
                                      ? "bg-hr-late-soft text-hr-late-ink"
                                      : "bg-hr-fill text-hr-primary"
                                  }`}
                                >
                                  {memberInitials(m.user_name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-hr-ink">
                                    {m.user_name}
                                  </p>
                                  {isAdmin ? (
                                    <span className="text-[11px] font-semibold text-hr-success-ink">
                                      Team admin
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="min-w-0 px-4 py-2 text-xs text-hr-muted">
                              <div className="truncate">{m.user_email}</div>
                              {m.user_phone ? (
                                <div className="truncate text-hr-muted">{m.user_phone}</div>
                              ) : null}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 text-hr-text">
                              {fmtLong(m.joined_date)}
                            </td>
                            <td className="px-4 py-2 text-right">
                              <div className="flex flex-col items-end gap-1.5">
                                {memberHasExitProcess(m) ? (
                                  <MemberExitStatusBadge
                                    status={String(m.exit_process_application_status)}
                                  />
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenAttendance({
                                      user_id: Number(m.user_id),
                                      user_name: m.user_name,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-hr-line bg-hr-fill px-2.5 py-1.5 text-[11px] font-semibold text-hr-primary transition hover:bg-hr-primary hover:text-white"
                                >
                                  <BarChart3 className="h-3.5 w-3.5" />
                                  Attendance
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={`${zohoCardCls()} flex min-h-0 max-h-[280px] shrink-0 flex-col`}>
              <div className="flex shrink-0 items-center gap-2 border-b border-hr-line bg-hr-subtle px-4 py-2.5">
                <ClipboardList className="h-4 w-4 shrink-0 text-hr-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[12px] font-semibold text-hr-ink">Exit & offboarding</h3>
                  <p className={mobileCaptionCls}>
                    {exitTotalRecords ?? exitProcesses.length} record
                    {(exitTotalRecords ?? exitProcesses.length) !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-3">
                {exitListError ? (
                  <p className="rounded-lg border border-hr-absent/25 bg-hr-absent-soft px-3 py-2 text-[11.5px] text-hr-absent-ink">
                    {exitListError}
                  </p>
                ) : exitProcesses.length === 0 ? (
                  <p className="py-8 text-center text-[11.5px] text-hr-muted">
                    No exit processes for this team yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {exitProcesses.slice(0, 8).map((row) => (
                      <li
                        key={row.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-hr-line bg-hr-subtle px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[11.5px] font-semibold text-hr-ink">
                            {row.employee_name ?? `Employee #${row.employee_id}`}
                          </p>
                          <p className="text-[11px] capitalize text-hr-muted">{row.action_type}</p>
                        </div>
                        <Link
                          href={`/dashboard/${orgId}/organization-employees/teams/0/exit/0?team_id=${encodeURIComponent(teamId)}&exit_process_id=${encodeURIComponent(String(row.id))}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-hr-line bg-white px-2 py-1 text-[11px] font-semibold text-hr-primary hover:bg-hr-fill"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="flex h-[calc(100dvh-190px)] min-h-[520px] min-w-0 flex-col 2xl:sticky 2xl:top-[76px]">
            {attendancePanelMember ? (
              <TeamMemberAttendancePanel
                orgId={orgId}
                teamId={detail.team_id}
                employeeId={attendancePanelMember.user_id}
                employeeName={attendancePanelMember.user_name}
                onClose={onCloseAttendance}
                accessMode="org_admin"
              />
            ) : (
              <div
                className={`${zohoCardCls()} team-detail-panel-in flex min-h-0 flex-1 flex-col items-center justify-center p-8 text-center`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-hr-fill text-hr-primary">
                  <BarChart3 className="h-7 w-7" aria-hidden />
                </span>
                <h3 className="mt-4 text-[14px] font-semibold text-hr-ink">Attendance history</h3>
                <p className="mt-2 max-w-xs text-[12px] leading-relaxed text-hr-muted">
                  Select a team member and click{" "}
                  <span className="font-semibold text-hr-primary">View attendance</span> to see
                  monthly KPIs, charts, and check-in logs here without scrolling the whole page.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] text-hr-muted">
                  <span className="rounded-full bg-hr-subtle px-2.5 py-1">Day / month filters</span>
                  <span className="rounded-full bg-hr-subtle px-2.5 py-1">Status charts</span>
                  <span className="rounded-full bg-hr-subtle px-2.5 py-1">Activity log</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
