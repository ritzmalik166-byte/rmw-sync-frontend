"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { FaBell, FaCheck, FaCube, FaFileArrowUp, FaSitemap, FaTriangleExclamation, FaUserPen, FaXmark } from "react-icons/fa6";
import { type LeaveRequest, type PortalNotification, fmtDate, postAttendancePolicy, useEmployeePortal } from "@/lib/employeePortal";

const SEEN_EVENT = "employee-notifications-seen";

function subscribeSeen(onChange: () => void) {
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Where a notification leads. */
function noteHref(orgId: string, type: string) {
  const base = `/user-dashboard/${orgId}`;
  // people on the management dashboard have their assets there
  if (type.startsWith("asset") && localStorage.getItem("dashboard_type") === "management") return `/dashboard/${orgId}/asset-management${type === "asset" ? "?view=mine" : ""}`;
  if (type.startsWith("asset")) return `${base}/assets${type === "asset_manage" ? "?view=manage" : ""}`;
  if (type.startsWith("profile")) return `${base}/${type === "profile_mine" ? "my-info" : "my-team"}`;
  if (type === "document_manage") return `/dashboard/${orgId}/organization-employees/manage-employees/document-requests`;
  if (type === "document") return localStorage.getItem("dashboard_type") === "management" ? `/dashboard/${orgId}` : `${base}/home`;
  if (type.startsWith("leave")) return `${base}/my-leaves`;
  if (type === "task_manage") return `/dashboard/${orgId}/tasks-management/manage-employees-tasks`;
  if (type === "task") return `${base}/tasks-management`;
  if (type === "structure") return `${base}/my-team/map`;
  return `${base}/attendance-history`;
}

/** Bell with month-end alerts and approved/rejected decisions on the employee's own leave requests. */
export default function UserHeaderNotifications({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useEmployeePortal<LeaveRequest[]>(orgId, "leave-requests");
  const alerts = useEmployeePortal<PortalNotification[]>(orgId, "notifications");
  const notes = alerts.data ?? [];
  const [notesSeen, setNotesSeen] = useState(false);
  const leavesHref = `/user-dashboard/${orgId}/my-leaves`;
  const seenKey = `employee-notifications-seen:${orgId}`;
  const seenRaw = useSyncExternalStore(subscribeSeen, () => localStorage.getItem(seenKey) ?? "", () => "");

  const items = useMemo(
    () =>
      (data ?? [])
        .filter((r) => r.status === "approved" || r.status === "rejected")
        .slice(0, 8)
        .map((r) => ({ ...r, key: `${r.source}-${r.id}-${r.status}` })),
    [data],
  );
  const seen = new Set(seenRaw.split(","));
  const unreadNotes = notesSeen ? 0 : notes.filter((n) => !n.is_read).length;
  const unreadLeaves = items.filter((i) => !seen.has(i.key)).length;
  const unread = unreadLeaves + unreadNotes;
  const total = items.length + notes.length;

  function toggle() {
    if (!open && unreadNotes) {
      setNotesSeen(true);
      postAttendancePolicy(orgId, "notifications/read").catch(() => setNotesSeen(false));
    }
    if (!open && unreadLeaves) {
      localStorage.setItem(seenKey, items.map((i) => i.key).join(","));
      window.dispatchEvent(new Event(SEEN_EVENT));
    }
    setOpen(!open);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg text-hr-text transition-colors hover:bg-hr-fill lg:h-11 lg:w-11"
      >
        <Bell size={19} strokeWidth={1.8} aria-hidden />
        {unread ? (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-hr-absent-ink px-1 text-[10.5px] font-semibold leading-none text-white" aria-hidden>{unread}</span>
        ) : null}
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="hrms-popup notifications-panel-enter fixed inset-x-3 top-[68px] z-20 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+12px)] sm:w-[360px]">
            <div className="hrms-popup-header flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[14px]" aria-hidden><FaBell /></span>
              <span className="flex-1 text-[14px] font-semibold tracking-[-0.02em]">Notifications</span>
              {total ? <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11.5px] font-semibold">{total}</span> : null}
            </div>
            {total ? (
              <ul className="max-h-[340px] space-y-1.5 overflow-y-auto p-2.5">
                {notes.map((n) => (
                  <li key={n.id}>
                    <Link href={noteHref(orgId, n.type)} onClick={() => setOpen(false)}
                      className={`flex items-start gap-3 rounded-lg px-3 py-2.5 transition hover:brightness-[0.97] ${n.type === "late_settlement" ? "bg-[#fff1de]" : "bg-hr-fill"}`}>
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13.5px] text-white ${n.type === "late_settlement" ? "bg-[#fb8c1a]" : "bg-hr-primary"}`} aria-hidden>
                        {n.type === "late_settlement" ? <FaTriangleExclamation /> : n.type.startsWith("asset") ? <FaCube /> : n.type.startsWith("profile") ? <FaUserPen /> : n.type.startsWith("document") ? <FaFileArrowUp /> : n.type === "structure" ? <FaSitemap /> : <FaCheck />}
                      </span>
                      <span className="min-w-0 text-[12.5px] leading-5 text-hr-ink">
                        <b className="font-semibold">{n.title}</b>
                        <span className="block text-[11.5px] leading-[18px] text-hr-muted">{n.body}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {items.map((i) => {
                  const approved = i.status === "approved";
                  return (
                    <li key={i.key}>
                      <Link href={leavesHref} onClick={() => setOpen(false)}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition hover:brightness-[0.97] ${approved ? "bg-[#e4f5e6]" : "bg-[#fde6e9]"}`}>
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13.5px] text-white ${approved ? "bg-[#0b9a55]" : "bg-[#f3184a]"}`} aria-hidden>
                          {approved ? <FaCheck /> : <FaXmark />}
                        </span>
                        <span className="min-w-0 text-[12.5px] leading-5 text-hr-ink">
                          <b className="font-semibold">{i.leave_type}</b> {i.status}
                          <span className="block text-[11.5px] text-hr-muted">
                            {fmtDate(i.start_date)}{i.end_date !== i.start_date ? ` – ${fmtDate(i.end_date)}` : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-4 py-9 text-center text-hr-muted">
                <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-hr-half-soft text-[17px] text-hr-primary" aria-hidden><FaBell /></span>
                <p className="text-[12.5px]">{error || alerts.error ? "Could not load notifications." : "No notifications yet."}</p>
              </div>
            )}
            <Link href={leavesHref} onClick={() => setOpen(false)}
              className="block border-t border-hr-line py-3 text-center text-[12.5px] font-semibold text-hr-primary transition hover:bg-hr-fill">
              View all my leaves →
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
