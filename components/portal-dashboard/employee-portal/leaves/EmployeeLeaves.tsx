"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FaBriefcase, FaCheck, FaClipboardList, FaLeaf, FaHourglassHalf, FaPaperPlane, FaPen, FaPlane, FaRegClock, FaTrashCan,
} from "react-icons/fa6";
import { useAssignedLeaveTypes } from "@/hooks/useAssignedLeaveTypes";
import { fmtDate, type LeaveRequest, useEmployeePortal } from "@/lib/employeePortal";
import {
  deleteEmployeeLeave, fetchMyEmployeeLeaves, isLeaveEditable, isUnpaidLeaveTypeId, type EmployeeLeaveRow, type LeaveStatus,
} from "@/services/employeeLeaveManagement";
import { HeroButton, HeroRefresh, PageHero, TimeOffScene } from "@/components/portal-dashboard/home/PageHero";
import { HomeCard, HomeEmpty, HomeSkeleton, HomeStat } from "../homeUi";
import { Ring } from "../MobileHome";
import LeaveForm from "./LeaveForm";
import { ApproverList, BTN, dateRange, fromLegacy, fromPortal, LeaveSheet, LeaveTile, plural, STATUS_STYLE, StatusPill, type LeaveItem } from "./leaveUi";

const FILTERS: { id: "all" | LeaveStatus; label: string }[] = [
  { id: "all", label: "All" }, { id: "pending", label: "Pending" }, { id: "approved", label: "Approved" }, { id: "rejected", label: "Rejected" },
];
const TYPE_COLORS = ["#7145e2", "#1487f5", "#0dbb85", "#fba806", "#fb3358"];
const PAGE = 12; // fills whole rows of 2, 3 and 4 tiles

function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <p role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-[#fdd9de] px-4 py-3 text-[12.5px] text-[#9c0d2e]">
      {message}<button type="button" onClick={onRetry} className="shrink-0 font-semibold underline">Try again</button>
    </p>
  );
}

/** `pageHero` swaps the phone card for the full page header used on the management dashboard. */
export default function EmployeeLeaves({ pageHero = false }: { pageHero?: boolean }) {
  const params = useParams();
  const router = useRouter();
  const search = useSearchParams();
  const org = String(params?.org_id ?? "");
  const orgId = Number(org);
  const path = usePathname();

  const balance = useAssignedLeaveTypes(orgId, true);
  const older = useEmployeePortal<LeaveRequest[]>(org, "leave-requests");
  const [leaves, setLeaves] = useState<EmployeeLeaveRow[] | null>(null);
  const [leavesError, setLeavesError] = useState<string | null>(null);

  const [filter, setFilter] = useState<"all" | LeaveStatus>("all");
  const [shown, setShown] = useState(PAGE);
  const [detail, setDetail] = useState<LeaveItem | null>(null);
  const [editing, setEditing] = useState<EmployeeLeaveRow | null>(null);
  const [formType, setFormType] = useState("");
  const [formNo, setFormNo] = useState(0);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [removing, setRemoving] = useState<LeaveItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadLeaves = useCallback(async () => {
    try {
      setLeaves(await fetchMyEmployeeLeaves(localStorage.getItem("token") ?? "", orgId));
      setLeavesError(null);
    } catch (e) {
      setLeavesError(e instanceof Error ? e.message : "Could not load your leave requests");
    }
  }, [orgId]);
  useEffect(() => { void Promise.resolve().then(loadLeaves); }, [loadLeaves]);

  const items = useMemo(
    () => [...(leaves ?? []).map(fromPortal), ...(older.data ?? []).filter((r) => r.source === "legacy").map(fromLegacy)].sort((a, b) => b.start.localeCompare(a.start)),
    [leaves, older.data],
  );

  const ready = (leaves !== null || Boolean(leavesError)) && (balance.options.length > 0 || Boolean(balance.error));
  const teamId = search.get("team_id") ?? "";
  const showForm = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // "Apply leave" links elsewhere point at ?apply=1: jump to the form, then drop the flag so the link works again
  const wantsForm = search.get("apply") === "1";
  useEffect(() => {
    if (!wantsForm || !ready) return;
    const timer = setTimeout(() => {
      showForm();
      router.replace(teamId ? `${path}?team_id=${encodeURIComponent(teamId)}` : path, { scroll: false });
    }, 100);
    return () => clearTimeout(timer);
  }, [wantsForm, ready, router, path, teamId]);

  const resetForm = () => {
    setEditing(null);
    setFormType("");
    setFormNo((n) => n + 1);
  };
  const startEdit = (leave: EmployeeLeaveRow | null) => {
    if (!leave) return;
    setEditing(leave);
    setFormType(leave.leave_type_name?.toLowerCase() === "unpaid leave" ? "0" : String(leave.leave_type_id));
    showForm();
  };

  if (!ready) return <HomeSkeleton />;

  const types = balance.options.filter((o) => !isUnpaidLeaveTypeId(o.leave_type_id));
  const sum = (k: "total_leaves" | "used_leaves" | "remaining_leaves") => types.reduce((a, t) => a + (Number(t[k]) || 0), 0);
  const total = sum("total_leaves"), used = sum("used_leaves"), left = sum("remaining_leaves");
  const by = (s: LeaveStatus) => items.filter((i) => i.status === s);
  const pending = by("pending"), approved = by("approved"), rejected = by("rejected");
  const counts = { all: items.length, pending: pending.length, approved: approved.length, rejected: rejected.length };
  const pendingDays = pending.reduce((a, i) => a + i.days, 0);
  const today = localToday();
  const upcoming = approved.filter((i) => i.end >= today);
  const list = filter === "all" ? items : by(filter);
  const na = (v: number) => (balance.error ? "—" : v);

  function saved(message: string) {
    resetForm();
    setNotice(message);
    window.setTimeout(() => noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
    void loadLeaves();
    void balance.reload();
  }

  async function refresh() {
    setRefreshing(true);
    older.reload();
    await Promise.all([loadLeaves(), balance.reload()]);
    setRefreshing(false);
  }

  async function remove() {
    if (!removing?.leave) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteEmployeeLeave(localStorage.getItem("token") ?? "", orgId, removing.leave.id);
      if (editing?.id === removing.leave.id) resetForm();
      setRemoving(null);
      setNotice("Your leave request was deleted.");
      await loadLeaves();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Could not delete the request");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4 text-[#0b0b4f]">
      {notice ? (
        <p ref={noticeRef} role="status" className="flex items-center justify-between gap-3 rounded-xl bg-[#c9ecd0] px-4 py-2.5 text-[12.5px] font-medium text-[#0a7040]">
          {notice}<button type="button" onClick={() => setNotice(null)} className="font-semibold underline">Dismiss</button>
        </p>
      ) : null}
      {balance.error ? <LoadError message={balance.error} onRetry={() => void balance.reload()} /> : null}
      {leavesError ? <LoadError message={leavesError} onRetry={() => void loadLeaves()} /> : null}
      {older.error ? <LoadError message={`Older requests are missing: ${older.error}`} onRetry={older.reload} /> : null}

      {/* phones: one hero card; larger screens: the same numbers as stat cards */}
      {pageHero ? (
        <PageHero eyebrow={<><FaLeaf className="mr-1.5 inline text-[11px] text-[#2fe39b]" aria-hidden />My leaves</>}
          title={balance.error ? "Your leave" : left ? `${plural(left)} of leave left` : "No paid leave left"}
          text={upcoming.length ? `Next leave: ${dateRange(upcoming[upcoming.length - 1].start, upcoming[upcoming.length - 1].end)}` : "You have no leave coming up."}
          art={<>
            <TimeOffScene className="hidden h-auto w-[180px] sm:block lg:w-[220px]" />
            <span className="sm:hidden lg:block">
              <Ring value={total ? (left / total) * 100 : 0} size={104} stroke={10} color="#2fe39b" track="rgba(255,255,255,0.18)">
                <b className="block text-[21px] leading-7 tracking-[-0.03em] tabular-nums">{na(left)}</b><span className="block text-[11px] leading-3 text-[#d9d2fa]">of {na(total)} left</span>
              </Ring>
            </span>
          </>}
          facts={[{ label: "Assigned", value: na(total), icon: <FaPlane /> }, { label: "Used", value: na(used), icon: <FaRegClock /> }, { label: "Pending", value: pending.length, icon: <FaHourglassHalf /> }]}
          actions={<><HeroButton icon={<FaPaperPlane />} onClick={showForm}>Apply leave</HeroButton><HeroRefresh busy={refreshing} onClick={() => void refresh()} /></>} />
      ) : (
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2a1f6b] via-[#4a2fae] to-[#7145e2] p-4 text-white shadow-[0_14px_30px_rgba(74,47,174,0.35)] sm:hidden">
        <span className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#ff8c6e]/25 blur-2xl" aria-hidden />
        <div className="relative flex items-center gap-5">
          <Ring value={total ? (left / total) * 100 : 0} size={112} stroke={10} color="#2fe39b" track="rgba(255,255,255,0.18)">
            <b className="block text-[23.5px] leading-8 tracking-[-0.03em] tabular-nums">{na(left)}</b>
            <span className="block text-[11px] leading-3 text-[#d9d2fa]">days left</span>
          </Ring>
          <dl className="min-w-0 flex-1 space-y-1.5">
            {[["Total assigned", na(total)], ["Used", na(used)], ["Pending requests", pending.length]].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-2 border-b border-white/15 pb-1.5 last:border-0 last:pb-0">
                <dt className="text-[12px] text-[#e6e0ff]">{k}</dt><dd className="text-[15px] font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <button type="button" onClick={showForm} className="relative mt-4 flex h-10 w-full items-center justify-center gap-2.5 rounded-2xl bg-white text-[13px] font-bold text-[#4a2fae] transition active:scale-[0.98]"><FaPaperPlane aria-hidden /> Apply leave</button>
      </section>
      )}
      <div className={`hidden grid-cols-2 gap-[14px] xl:grid-cols-4 ${pageHero ? "lg:grid" : "sm:grid"}`}>
        <HomeStat tone="purple" icon={<FaPlane />} art="/portal/employee/art-calendar-purple.webp" label="Total assigned" value={na(total)} hint={`${plural(types.length, "leave type")}`} />
        <HomeStat tone="green" icon={<FaCheck />} art="/portal/employee/art-calendar-green.webp" label="Balance left" value={na(left)} hint={types.map((t) => `${t.leave_type_name} ${Number(t.remaining_leaves) || 0}`).slice(0, 2).join(" · ") || "No leave types"} />
        <HomeStat tone="blue" icon={<FaRegClock />} art="/portal/employee/art-hourglass.webp" label="Leaves used" value={na(used)} hint={upcoming.length ? `${plural(upcoming.length, "leave")} coming up` : "None coming up"} />
        <HomeStat tone="orange" icon={<FaHourglassHalf />} art="/portal/employee/art-clock.webp" artFloating label="Pending requests" value={pending.length} hint={pending.length ? `${plural(pendingDays)} awaiting approval` : "Nothing waiting"} />
      </div>

      <div className="grid gap-x-[14px] gap-y-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div ref={formRef} className="min-w-0 scroll-mt-20 lg:scroll-mt-4">
          <LeaveForm key={`${editing?.id ?? "new"}-${formNo}`} orgId={orgId} teamId={teamId} leave={editing} pickedType={formType} onPickType={setFormType}
            balances={balance.options} onCancel={resetForm} onSaved={saved} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <HomeCard icon={<FaBriefcase />} title="Leave balance" subtitle="Choose a type to apply">
            {types.length ? (
              <ul className="grid gap-x-8 gap-y-0.5 md:grid-cols-3 xl:grid-cols-1">
                {types.map((t, n) => {
                  const all = Number(t.total_leaves) || 0, rest = Number(t.remaining_leaves) || 0;
                  return (
                    <li key={t.leave_type_id}>
                      <button type="button" disabled={rest <= 0} onClick={() => { setFormType(String(t.leave_type_id)); showForm(); }} className="-mx-2 block w-[calc(100%+1rem)] rounded-xl px-2 py-2 text-left transition hover:bg-[#f1ecff] disabled:hover:bg-transparent">
                        <span className="flex items-baseline justify-between gap-3 text-[13px]"><span className="truncate font-semibold">{t.leave_type_name}</span><span className="shrink-0 text-[12px] tabular-nums text-[#4a4d78]"><b className="text-[13px] text-[#0b0b4f]">{rest}</b> of {all} left</span></span>
                        <span className="mt-2 block h-[7px] overflow-hidden rounded-full bg-[#e3e0ee]"><span className="block h-full rounded-full" style={{ width: `${all ? Math.min(100, (rest / all) * 100) : 0}%`, background: TYPE_COLORS[n % TYPE_COLORS.length] }} /></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : <HomeEmpty>{balance.error ? "Balance not available." : "No leave has been assigned to you yet."}</HomeEmpty>}
          </HomeCard>

          <HomeCard icon={<FaClipboardList />} title="My requests" subtitle="Choose one to see details or edit it"
            className="xl:flex xl:min-h-[400px] xl:grow xl:basis-0 xl:flex-col" bodyClassName="xl:flex xl:min-h-0 xl:flex-1 xl:flex-col">
            <div role="tablist" aria-label="Requests by status" className="mb-3 grid shrink-0 grid-cols-4 gap-1 rounded-xl bg-[#ece5f5] p-1">
              {FILTERS.map((f) => {
                const on = filter === f.id;
                return (
                  <button key={f.id} type="button" role="tab" id={`requests-tab-${f.id}`} aria-selected={on} aria-controls="requests-panel" onClick={() => { setFilter(f.id); setShown(PAGE); }}
                    className={`rounded-lg px-1 py-1.5 text-center transition ${on ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
                    <span className="block text-[13.5px] font-bold leading-[18px] tabular-nums">{counts[f.id]}</span>
                    <span className="block text-[11.5px] font-semibold leading-4">{f.label}</span>
                  </button>
                );
              })}
            </div>
            {/* scrolls inside the card on desktop, so this column ends level with the form */}
            <div role="tabpanel" id="requests-panel" aria-labelledby={`requests-tab-${filter}`} className="xl:-mr-2 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:pr-2 xl:pt-0.5 xl:[scrollbar-color:#cdbff5_transparent] xl:[scrollbar-width:thin]">
              {list.length ? (
                <ul className="grid gap-2.5 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-2">{list.slice(0, shown).map((i) => <LeaveTile key={i.key} item={i} onOpen={() => setDetail(i)} />)}</ul>
              ) : <HomeEmpty>{filter === "all" ? "You have not applied for leave yet." : `No ${filter} requests.`}</HomeEmpty>}
              {list.length > shown ? <button type="button" onClick={() => setShown((n) => n + PAGE)} className={`${BTN.plain} mt-3 w-full`}>Show {Math.min(PAGE, list.length - shown)} more</button> : null}
            </div>
          </HomeCard>
        </div>
      </div>

      {detail ? (
        <LeaveSheet icon={STATUS_STYLE[detail.status].icon} title={detail.type} subtitle={dateRange(detail.start, detail.end)} onClose={() => setDetail(null)}
          footer={detail.leave && isLeaveEditable(detail.leave) ? <>
            <button type="button" onClick={() => { setRemoving(detail); setDetail(null); }} className={`${BTN.plain} text-[#b80f36]`}><FaTrashCan aria-hidden /> Delete</button>
            <button type="button" onClick={() => { startEdit(detail.leave); setDetail(null); }} className={BTN.primary}><FaPen aria-hidden /> Edit request</button>
          </> : undefined}>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3"><StatusPill status={detail.status} />{detail.appliedAt ? <span className="text-[12px] text-[#4a4d78]">Applied {fmtDate(detail.appliedAt)}</span> : null}</div>
            <dl className="grid grid-cols-2 gap-2.5">
              {[
                ["Days", plural(detail.days)], ["Duration", detail.duration],
                ...(detail.leave?.session_info ? [["Half", detail.leave.session_info === "session_1" ? "Morning" : "Afternoon"]] : []),
                ...(detail.leave?.timing ? [["Time", detail.leave.timing.slice(0, 5)]] : []),
              ].map(([k, v]) => <div key={k} className="rounded-xl bg-[#f1ecff] px-3 py-2"><dt className="text-[11.5px] text-[#4a4d78]">{k}</dt><dd className="text-[13.5px] font-bold">{v}</dd></div>)}
            </dl>
            {detail.reason ? <div><h3 className="text-[12px] font-semibold text-[#4a4d78]">Reason</h3><p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-[21px]">{detail.reason}</p></div> : null}
            {detail.leave?.reviewers_info.length ? <div><h3 className="mb-2 text-[12px] font-semibold text-[#4a4d78]">Approvers</h3><ApproverList reviewers={detail.leave.reviewers_info} /></div> : null}
            {!detail.leave ? <p className="text-[12px] text-[#4a4d78]">This is from the older leave system, so approver details are not available.</p> : null}
          </div>
        </LeaveSheet>
      ) : null}

      {removing ? (
        <LeaveSheet icon={<FaTrashCan />} title="Delete this request?" subtitle={`${removing.type} · ${dateRange(removing.start, removing.end)}`} busy={deleting} onClose={() => { setRemoving(null); setDeleteError(null); }}
          footer={<>
            <button type="button" disabled={deleting} onClick={() => { setRemoving(null); setDeleteError(null); }} className={BTN.plain}>Keep it</button>
            <button type="button" disabled={deleting} onClick={() => void remove()} className={BTN.danger}>{deleting ? "Deleting…" : "Delete request"}</button>
          </>}>
          <p className="text-[13px] leading-[21px]">It will be removed for you and your approvers. This cannot be undone.</p>
          {deleteError ? <p role="alert" className="mt-3 rounded-xl bg-[#fdd9de] px-3 py-2.5 text-[12.5px] text-[#9c0d2e]">{deleteError}</p> : null}
        </LeaveSheet>
      ) : null}
    </div>
  );
}
