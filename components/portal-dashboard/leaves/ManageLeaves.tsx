"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FaCalendarDays, FaCheck, FaClipboardList, FaClockRotateLeft, FaDownload, FaRotateRight, FaShareFromSquare, FaXmark } from "react-icons/fa6";
import { FIELD, LABEL } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { ApproverList, dateRange, plural, ROLE_LABEL, StatusPill } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { TeamScene } from "@/components/portal-dashboard/employees/manage/employeesUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { fmtDate } from "@/lib/employeePortal";
import { downloadLeavesToday } from "@/lib/leaveCsv";
import type { ManageLeavesTab } from "@/lib/manageEmployeeLeavesDeepLink";
import { isRegularizationTabItemActionable, mergeRegularizationQueues, regularizationDisplayStatus, type RegularizationTabItem } from "@/lib/regularizationQueue";
import { attendanceCategoryLabel, fetchAllAttendanceQueries, updateAttendanceQueryStatus, type AttendanceQueryRow } from "@/services/attendanceQueries";
import { fetchManagedLeaves, performLeaveReview, type LeaveAction, type LeaveStatus, type ManagedLeave } from "@/services/employeeLeaveManagement";
import { fetchAllRegularizationRequests, fetchMyRegularizationHrReviews, updateRegularizationHrReview, updateRegularizationRequest, type RegularizationHrReviewRow } from "@/services/regularization";
import { BY_STATUS, RequestPanel, RequestSheet, type Choice, type RequestFilter, type RequestItem } from "./requestUi";

type Kind = Exclude<ManageLeavesTab, "compoff">;
const KINDS: { id: Kind; title: string; short: string; icon: typeof FaCheck }[] = [
  { id: "leaves", title: "Leave requests", short: "Leave", icon: FaCalendarDays },
  { id: "attendance", title: "Attendance queries", short: "Attendance", icon: FaClipboardList },
  { id: "regularization", title: "Regularization", short: "Regularize", icon: FaClockRotateLeft },
];
const APPROVE = { id: "approved", label: "Approve", icon: <FaCheck />, tone: "bg-[#0b9a55]" } as const;
const REJECT = { id: "rejected", label: "Reject", icon: <FaXmark />, tone: "bg-[#d8123f]" } as const;
const forward = (to: string) => ({ id: "forwarded", label: `Forward to ${to}`, icon: <FaShareFromSquare />, tone: "bg-[#0b62c8]" }) as const;

const signedIn = () => { const t = localStorage.getItem("token"); if (!t) throw new Error("You are not signed in."); return t; };
const asStatus = (v: unknown): LeaveStatus => { const s = String(v).toLowerCase(); return s === "approved" || s === "rejected" ? s : "pending"; };
/** Local calendar day: some of these dates arrive as full timestamps. */
const dayOf = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : new Date(v).toLocaleDateString("en-CA"));
const forMe = (l: ManagedLeave) => l.leave_status === "pending" && l.my_turn !== null;
const lengthOf = (l: ManagedLeave) => (l.leave_duration === "half_day" ? `Half day${l.session_info ? `, ${l.session_info === "session_1" ? "morning" : "afternoon"}` : ""}` : plural(l.leave_days));

/** Loads something once, again on demand, and keeps the last good answer while refreshing. */
function useLoad<T>(load: (() => Promise<T>) | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!load) return;
    setLoading(true);
    try { setData(await load()); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load these requests."); }
    finally { setLoading(false); }
  }, [load]);
  useEffect(() => {
    const t = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(t);
  }, [reload]);
  return { data, loading, error, reload };
}

export function useManagedLeaves(orgId: string) {
  const load = useCallback(() => fetchManagedLeaves(signedIn(), orgId), [orgId]);
  const source = useLoad(load);
  return { ...source, waiting: source.data?.result.filter(forMe).length ?? 0 };
}

function leaveItem(l: ManagedLeave): RequestItem {
  // whoever last passed the request up, while it is still undecided
  const passed = l.leave_status === "pending" ? l.reviewers_info.filter((r) => r.query_status === "forwarded").at(-1) : undefined;
  const waitingFor = l.reviewers_info.filter((r) => r.query_status === "pending").map((r) => r.reviewer_name).join(", ") || ROLE_LABEL[l.final_role];
  return {
    id: l.id, name: l.employee_name, image: l.employee_image, status: l.leave_status, mine: forMe(l), kind: l.leave_type_name, from: l.start_date, to: l.end_date,
    what: `${dateRange(l.start_date, l.end_date)} · ${l.leave_type_name} · ${lengthOf(l)}`,
    note: l.decision ? `${l.leave_status === "approved" ? "Approved" : "Rejected"} by ${l.decision.by} (${ROLE_LABEL[l.decision.role]})` : passed ? `Forwarded by ${passed.reviewer_name}` : l.leave_status === "pending" ? `Waiting for ${waitingFor}` : l.reason ?? "",
    remark: l.decision?.comment ?? passed?.review_comment, search: `${l.employee_name} ${l.emp_code ?? ""} ${l.team_name ?? ""} ${l.reason ?? ""}`,
  };
}

const regType = (t: string) => (t === "check_in" ? "Check-in" : t === "check_out" ? "Check-out" : "Check-in and check-out");
const regTimes = (r: RegularizationTabItem["row"]) => [r.request_type !== "check_out" && r.check_in_time ? `In ${r.check_in_time.slice(0, 5)}` : "", r.request_type !== "check_in" && r.check_out_time ? `Out ${r.check_out_time.slice(0, 5)}` : ""].filter(Boolean).join(" · ");
function regItem(i: RegularizationTabItem): RequestItem {
  const r = i.row, status = asStatus(r.reg_status), day = dayOf(r.action_date);
  return {
    id: r.id, name: r.employee_name || `Employee #${r.user_id}`, status, statusLabel: regularizationDisplayStatus(i) === "hr_pending" ? (r.forwarded_to_role === "admin" ? "With admin" : "With HR") : undefined, mine: isRegularizationTabItemActionable(i), kind: regType(r.request_type), from: day, to: day,
    what: [fmtDate(day), regType(r.request_type), regTimes(r)].filter(Boolean).join(" · "), note: r.reason, remark: r.review_comment, search: `${r.employee_name ?? ""} ${r.emp_code ?? ""} ${r.reason}`,
  };
}

/**
 * Everything employees have asked for, for managers, HR and admin: three lists side by side on desktop, tabs on phones and tablets.
 * `link` opens one request straight away (from notifications).
 */
export default function ManageLeaves({ orgId, source, link = null, onLinkDone }: {
  orgId: string; source: ReturnType<typeof useManagedLeaves>; link?: { kind: Kind; id: number | null } | null; onLinkDone?: () => void;
}) {
  const org = Number(orgId);
  const leaves = useMemo(() => source.data?.result ?? [], [source.data]);
  const today = source.data?.today ?? "";
  // HR reviews are only for HR and admin, so wait until we know who is looking
  const known = Boolean(source.data || source.error), wide = source.data?.viewer.scope === "organization";
  const attendance = useLoad<AttendanceQueryRow[]>(useCallback(() => fetchAllAttendanceQueries(signedIn(), org), [org]));
  const loadReg = useCallback(async () => {
    const token = signedIn();
    const [own, hr] = await Promise.all([fetchAllRegularizationRequests(token, org, { is_ascending: "DESC" }), wide ? fetchMyRegularizationHrReviews(token, org, { is_ascending: "DESC" }) : []]);
    return mergeRegularizationQueues(own, hr);
  }, [org, wide]);
  const reg = useLoad<RegularizationTabItem[]>(known ? loadReg : null);

  const [tab, setTab] = useState<Kind | null>(null);
  const [target, setTarget] = useState<{ kind: Kind; id: number } | null>(null);
  const [usedLink, setUsedLink] = useState<string | null>(null);
  const [hrId, setHrId] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const linkKey = link?.id ? `${link.kind}:${link.id}` : null;
  const open = target ?? (link?.id && linkKey !== usedLink ? { kind: link.kind, id: link.id } : null);
  const shownTab = tab ?? link?.kind ?? "leaves";
  const close = () => { setTarget(null); setHrId(""); if (linkKey) { setUsedLink(linkKey); setTab((t) => t ?? link!.kind); onLinkDone?.(); } };
  const done = (message: string, reload: () => Promise<void>) => { close(); setNotice(message); void reload(); };

  const items: Record<Kind, RequestItem[]> = {
    leaves: useMemo(() => leaves.map(leaveItem), [leaves]),
    attendance: useMemo(() => (attendance.data ?? []).map((a) => {
      const status = asStatus(a.query_status), day = dayOf(a.attendance_date), name = a.employee_name || `Employee #${a.user_id}`;
      return { id: a.id, name, image: a.employee_image, status, mine: status === "pending" && Boolean(a.can_decide), kind: attendanceCategoryLabel(a.category), from: day, to: day, what: `${fmtDate(day)} · ${attendanceCategoryLabel(a.category)}`, note: a.query_message, remark: a.admin_response, search: `${name} ${a.query_message}` };
    }), [attendance.data]),
    regularization: useMemo(() => (reg.data ?? []).map(regItem), [reg.data]),
  };
  const waiting = (k: Kind) => items[k].filter((r) => r.mine).length;
  const total = KINDS.reduce((n, k) => n + waiting(k.id), 0);
  const away = leaves.filter((l) => l.leave_status === "approved" && l.start_date <= today && l.end_date >= today);
  const leaveFilters: RequestFilter[] = [
    { id: "mine", label: "For you", has: (r) => r.mine }, { id: "today", label: "Away today", has: (r) => r.status === "approved" && r.from <= today && r.to >= today }, ...BY_STATUS,
  ];
  const first = !source.data && !source.error;
  const busy = source.loading || attendance.loading || (known && reg.loading);
  const refresh = () => { void source.reload(); void attendance.reload(); void reg.reload(); };
  const hidden = (k: Kind) => (shownTab === k ? "" : "max-lg:hidden");
  const show = (kind: Kind) => (id: number) => { setNotice(null); setTarget({ kind, id }); };

  const leave = open?.kind === "leaves" ? leaves.find((l) => l.id === open.id) : undefined;
  const query = open?.kind === "attendance" ? attendance.data?.find((a) => a.id === open.id) : undefined;
  const regular = open?.kind === "regularization" ? reg.data?.find((i) => i.row.id === open.id) : undefined;
  const regSeniors = (source.data?.seniors ?? []).filter((p) => regular && p.id !== regular.row.user_id && (regular.row.forward_roles ?? ["hr", "admin"]).some((r) => r === p.role));
  const regForward = forward(regular?.row.forward_roles?.includes("hr") === false ? "admin" : "HR");

  return (
    <div className="space-y-[14px] text-[#0b0b4f]">
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-5 text-white shadow-[0_14px_30px_rgba(74,47,174,0.3)] sm:p-6">
        <span className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
        <TeamScene idPrefix="leave" className="pointer-events-none absolute bottom-0 right-4 hidden h-[150px] md:block xl:right-10" />
        <div className="relative md:max-w-[56%] xl:max-w-[62%]">
          <h2 className="text-[19.5px] font-bold leading-8 tracking-[-0.03em] sm:text-[22.5px] sm:leading-9">{first ? "Requests" : total ? `${plural(total, "request")} waiting for you` : "Nothing is waiting for you"}</h2>
          <div className="mt-2 flex min-h-9 items-center gap-3">
            {away.length ? <span className="flex -space-x-2.5" aria-hidden>{away.slice(0, 5).map((l) => <UserAvatar key={l.id} name={l.employee_name} image={l.employee_image} className="h-8 w-8 rounded-full border-2 border-[#4a2fae] text-[13px]" />)}</span> : null}
            <p className="text-[13px] leading-[21px] text-[#e6e0ff]">{first ? "Loading…" : away.length ? `${away.length} on leave today` : "Nobody is on leave today"}</p>
          </div>
          <div className="mt-4 flex gap-2.5">
            <button type="button" disabled={!away.length} onClick={() => downloadLeavesToday(away, today)} className="flex h-10 items-center justify-center gap-2.5 rounded-xl bg-white px-4 text-[13px] font-bold text-[#4a2fae] transition active:scale-[0.98] disabled:opacity-55 max-sm:flex-1"><FaDownload aria-hidden /> Export today&apos;s leave</button>
            <button type="button" disabled={busy} onClick={refresh} aria-label="Refresh" title="Refresh" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 transition hover:bg-white/25 disabled:opacity-50"><FaRotateRight className={busy ? "animate-spin" : ""} aria-hidden /></button>
          </div>
        </div>
      </section>

      <div role="group" aria-label="Requests" className="sticky top-2 z-10 grid grid-cols-3 gap-1 rounded-2xl bg-[#ece5f5] p-1 shadow-[0_4px_12px_rgba(88,70,140,0.12)] lg:hidden">
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={shownTab === k.id} onClick={() => setTab(k.id)}
            className={`flex min-h-[52px] min-w-0 items-center justify-center gap-5 rounded-xl px-1 text-[12.5px] font-semibold leading-4 transition max-sm:flex-col max-sm:gap-1 max-sm:text-[11.5px] ${shownTab === k.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
            <span className="relative text-[14px]"><k.icon aria-hidden />{waiting(k.id) ? <span className="absolute -right-3.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d8123f] px-1 text-[10.5px] font-bold leading-none text-white">{waiting(k.id)}</span> : null}</span>
            <span className="max-w-full truncate sm:hidden">{k.short}</span><span className="truncate max-sm:hidden">{k.title}</span>
          </button>
        ))}
      </div>

      {notice ? (
        <p role="status" className="success-banner-enter flex items-center gap-3 rounded-2xl border border-[#bfe6cb] bg-[#e2f6e6] px-4 py-3 text-[13px] font-medium text-[#0a5c36]">
          <FaCheck className="shrink-0" aria-hidden /><span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/70"><FaXmark aria-hidden /></button>
        </p>
      ) : null}

      <div className="grid gap-[14px] lg:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <RequestPanel className={`lg:max-xl:col-span-2 ${hidden("leaves")}`} icon={<FaCalendarDays />} title="Leave requests" kindLabel="All leave types" items={items.leaves} filters={leaveFilters} start={source.waiting ? "mine" : "all"}
          loading={source.loading} error={source.error} onRetry={() => void source.reload()} onOpen={show("leaves")} />
        <RequestPanel className={hidden("attendance")} icon={<FaClipboardList />} title="Attendance queries" kindLabel="All issues" items={items.attendance} start={waiting("attendance") ? "pending" : "all"}
          loading={attendance.loading} error={attendance.error} onRetry={() => void attendance.reload()} onOpen={show("attendance")} />
        <RequestPanel className={hidden("regularization")} icon={<FaClockRotateLeft />} title="Regularization" kindLabel="All types" items={items.regularization} start={waiting("regularization") ? "pending" : "all"}
          loading={reg.loading} error={reg.error} onRetry={() => void reg.reload()} onOpen={show("regularization")} />
      </div>

      {leave ? <LeaveReview key={leave.id} leave={leave} orgId={orgId} onClose={close} onSaved={(m) => done(m, source.reload)} /> : null}

      {query ? (
        <RequestSheet key={query.id} icon={<FaClipboardList />} title={items.attendance.find((i) => i.id === query.id)?.name ?? ""} subtitle={attendanceCategoryLabel(query.category)} status={<StatusPill status={asStatus(query.query_status)} />} sent={fmtDate(query.created_at)} onClose={close}
          facts={[["Date", fmtDate(dayOf(query.attendance_date))], asStatus(query.query_status) === "pending" ? ["Issue", attendanceCategoryLabel(query.category)] : [asStatus(query.query_status) === "rejected" ? "Rejected by" : "Approved by", query.approved_by_name || "—"]]} text={[["Explanation", query.query_message], ["Remark", query.admin_response]]}
          decide={asStatus(query.query_status) !== "pending" || !query.can_decide ? null : {
            legend: "Your decision", choices: [APPROVE, REJECT] as Choice<"approved" | "rejected">[], mustSay: () => true,
            save: async (a, remark) => { await updateAttendanceQueryStatus(signedIn(), { org_id: org, employee_id: query.user_id, query_id: query.id, updated_query_status: a, admin_response: remark, team_id: query.lead_team_id }); done(`The attendance query was ${a}.`, attendance.reload); },
          }} />
      ) : null}

      {regular ? (
        <RequestSheet key={regular.row.id} icon={<FaClockRotateLeft />} title={regular.row.employee_name || `Employee #${regular.row.user_id}`} subtitle={regType(regular.row.request_type)} status={<StatusPill status={asStatus(regular.row.reg_status)} />} sent={fmtDate(regular.row.created_at ?? regular.row.action_date)} onClose={close}
          facts={[["Date", fmtDate(dayOf(regular.row.action_date))], ["Time", regTimes(regular.row) || "—"], ["Manager", (regular.row as RegularizationHrReviewRow).reporting_manager_info?.user_name || regular.row.reporting_manager_name || "—"],
            ["Balance", regular.row.regularization_balance != null ? `${Math.max(0, regular.row.regularization_balance - (regular.row.regularization_used ?? 0))} of ${regular.row.regularization_balance} left` : "—"]]}
          text={[["Reason", regular.row.reason], ["Remark", regular.row.review_comment]]}
          decide={!isRegularizationTabItemActionable(regular) ? null : {
            // an employee's manager checks it first and HR approves; requests from managers and HR are decided by whoever they were sent to
            legend: "Your decision", choices: (regular.queue === "hr" ? [APPROVE, REJECT] : [...(regular.row.can_approve ? [APPROVE] : []), ...(regSeniors.length || !regular.row.can_approve ? [regForward] : []), REJECT]) as Choice<LeaveAction>[], mustSay: (a) => a === "rejected",
            extra: (a) => (a !== "forwarded" ? null : (
              <label className="block"><span className={LABEL}>Send to</span>
                <select className={FIELD} value={hrId} onChange={(e) => setHrId(e.target.value)}><option value="">{regForward.label === "Forward to HR" ? "Choose HR or admin" : "Choose an admin"}</option>
                  {regSeniors.map((p) => <option key={p.id} value={p.id}>{p.name} ({ROLE_LABEL[p.role]})</option>)}</select>
              </label>
            )),
            save: async (a, remark) => {
              const token = signedIn(), id = regular.row.id, review_comment = remark || undefined;
              if (a === "forwarded" && !hrId) throw new Error("Choose who should get it.");
              if (regular.queue === "hr") await updateRegularizationHrReview(token, org, id, { hr_action: a === "approved" ? "approved" : "rejected", review_comment });
              else if (a === "forwarded") await updateRegularizationRequest(token, org, id, { reg_status: "hr_pending", hr_id: Number(hrId), review_comment });
              else await updateRegularizationRequest(token, org, id, { reg_status: a, review_comment });
              done(`The regularization request was ${a}${a === "forwarded" ? ` to ${regSeniors.find((p) => p.id === Number(hrId))?.name ?? "HR"}` : ""}.`, reg.reload);
            },
          }} />
      ) : null}
    </div>
  );
}

function LeaveReview({ leave, orgId, onClose, onSaved }: { leave: ManagedLeave; orgId: string; onClose: () => void; onSaved: (message: string) => void }) {
  const turn = leave.my_turn, was = leave.decision;
  const next = turn?.forward_to ? ROLE_LABEL[turn.forward_to] : "";
  return (
    <RequestSheet<LeaveAction> icon={<FaCalendarDays />} title={leave.employee_name} subtitle={`${leave.leave_type_name} · ${dateRange(leave.start_date, leave.end_date)}`} status={<StatusPill status={leave.leave_status} />} sent={fmtDate(leave.created_at)} onClose={onClose}
      facts={[["Length", lengthOf(leave)], ["Employee code", leave.emp_code || "—"], ["Team", leave.team_name || "No team"], ["Phone", leave.employee_phone ? <a key="phone" href={`tel:${leave.employee_phone.replace(/[^\d+]/g, "")}`} className="text-[#4a29b0] hover:underline">{leave.employee_phone}</a> : "—"]]}
      text={[["Reason", leave.reason]]}
      decide={turn && {
        legend: `Your decision as ${turn.role === "reporting_manager" ? "reporting manager" : ROLE_LABEL[turn.role]}`,
        note: was ? `${was.by} (${ROLE_LABEL[was.role]}) already ${leave.leave_status} this. Your decision will replace theirs.` : null,
        choices: [APPROVE, REJECT, forward(next)].filter((c) => turn.actions.includes(c.id)),
        mustSay: (a) => a !== "approved" || turn.overrides === "rejected",
        save: async (action, remark) => {
          await performLeaveReview(signedIn(), orgId, { leave_id: leave.id, action, review_comment: remark });
          onSaved(`${leave.employee_name}'s leave was ${action}${action === "forwarded" ? ` to ${next}` : ""}.`);
        },
      }}>
      {leave.reviewers_info.length ? <div><h3 className="mb-2 text-[12px] font-semibold text-[#4a4d78]">Approvers</h3><ApproverList reviewers={leave.reviewers_info} /></div> : null}
    </RequestSheet>
  );
}
