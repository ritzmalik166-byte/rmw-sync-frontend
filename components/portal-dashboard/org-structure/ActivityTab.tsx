"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { FaArrowsLeftRight, FaBuilding, FaCrown, FaPen, FaPlus, FaStar, FaTrash, FaUserMinus, FaUserPlus } from "react-icons/fa6";
import { FIELD } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { fmtDate, useEmployeePortal } from "@/lib/employeePortal";
import { type ActivityData, useStructureUpdates } from "@/lib/orgStructure";
import { Empty } from "./StructureLists";
import { plainBtn } from "./structureUi";

const LOOK: Record<string, [ReactNode, string]> = {
  CREATE_DEPARTMENT: [<FaBuilding key="i" />, "bg-[#6b42e0]"], UPDATE_DEPARTMENT: [<FaPen key="i" />, "bg-[#0b70e0]"], DELETE_DEPARTMENT: [<FaTrash key="i" />, "bg-[#d8123f]"],
  SET_DEPARTMENT_MANAGER: [<FaCrown key="i" />, "bg-[#c27c00]"], ADD_TO_DEPARTMENT: [<FaUserPlus key="i" />, "bg-[#0b9a55]"], REMOVE_FROM_DEPARTMENT: [<FaUserMinus key="i" />, "bg-[#c25700]"],
  CREATE_ORG_TEAM: [<FaPlus key="i" />, "bg-[#6b42e0]"], UPDATE_ORG_TEAM: [<FaPen key="i" />, "bg-[#0b70e0]"], DELETE_ORG_TEAM: [<FaTrash key="i" />, "bg-[#d8123f]"], MOVE_ORG_TEAM: [<FaArrowsLeftRight key="i" />, "bg-[#0b70e0]"],
  SET_TEAM_LEAD: [<FaStar key="i" />, "bg-[#c27c00]"], ADD_MEMBER_TO_TEAM: [<FaUserPlus key="i" />, "bg-[#0b9a55]"], REMOVE_MEMBER_FROM_TEAM: [<FaUserMinus key="i" />, "bg-[#c25700]"],
};
const timeOf = (at: string) => new Date(at.replace(" ", "T")).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** Who changed what, newest first. */
export default function ActivityTab({ orgId }: { orgId: string }) {
  const [by, setBy] = useState("");
  const [older, setOlder] = useState<{ key: string; items: ActivityData["items"]; more: boolean } | null>(null);
  const [before, setBefore] = useState(0);
  const first = useEmployeePortal<ActivityData>(orgId, "/org-structure/activity", by ? { by } : {});
  const next = useEmployeePortal<ActivityData>(before ? orgId : "", "/org-structure/activity", { ...(by ? { by } : {}), before });
  useStructureUpdates(first.reload);
  const choose = useCallback((v: string) => { setBy(v); setOlder(null); setBefore(0); }, []);

  useEffect(() => {
    if (!before || next.loading || !next.data) return;
    const page = next.data;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- appends the page that just arrived
    setOlder((o) => ({ key: by, items: [...(o?.items ?? []), ...page.items.filter((i) => !o?.items.some((x) => x.id === i.id))], more: page.more }));
  }, [before, by, next.loading, next.data]);

  if (first.error && !first.data) return <ErrorBlock message={first.error} onRetry={first.reload} />;
  if (!first.data) return <div className="space-y-2.5" aria-busy="true" aria-label="Loading the activity">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[68px] animate-pulse rounded-2xl bg-white/70" />)}</div>;
  const seen = new Set<number>();
  const items = [...first.data.items, ...(older?.items ?? [])].filter((i) => !seen.has(i.id) && seen.add(i.id));
  const more = older ? older.more : first.data.more;
  const days = [...new Set(items.map((i) => i.created_at.slice(0, 10)))];
  const today = new Date().toLocaleDateString("en-CA");
  if (!items.length && !by) return <Empty title="No activity yet" note="Every change to departments and teams is listed here with the name of the person who made it." />;
  return (
    <section className="hrms-card p-4 sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <h3 className="flex-1 text-[18px] font-bold tracking-[-0.02em]">Who changed what</h3>
        <select value={by} onChange={(e) => choose(e.target.value)} aria-label="Changed by" className={`${FIELD} sm:w-64!`}>
          <option value="">Everyone</option>
          {first.data.people.map((p) => <option key={p.user_id} value={p.user_id}>{p.user_name} ({p.changes})</option>)}
        </select>
      </header>
      <div className={first.loading ? "opacity-60" : ""}>
        {days.map((day) => (
          <div key={day} className="mt-5">
            <h4 className="text-[13px] font-semibold text-[#4a4d78]">{day === today ? "Today" : fmtDate(day)}</h4>
            <ul className="mt-2 divide-y divide-[#ebe2e8]">
              {items.filter((i) => i.created_at.startsWith(day)).map((i) => {
                const [icon, solid] = LOOK[i.action_type] ?? [<FaPen key="i" />, "bg-[#5c5f82]"];
                return (
                  <li key={i.id} className="flex items-start gap-3 py-3 sm:items-center">
                    <span className="relative shrink-0"><UserAvatar name={i.user_name} image={i.user_image} className="h-11 w-11 rounded-full text-[18px]" /><span className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] text-white ${solid}`} aria-hidden>{icon}</span></span>
                    <p className="min-w-0 flex-1 text-[14px] leading-5 [overflow-wrap:anywhere]"><b className="font-semibold">{i.user_name ?? "Someone who left"}</b><span className="block text-[#33366b]">{i.text}</span></p>
                    <time className="shrink-0 text-[12.5px] leading-5 tabular-nums text-[#4a4d78]">{timeOf(i.created_at)}</time>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {more ? <button type="button" disabled={next.loading && before > 0} onClick={() => setBefore(items[items.length - 1].id)} className={`${plainBtn} mt-4 w-full`}>{next.loading && before > 0 ? "Loading…" : "Show older changes"}</button> : null}
    </section>
  );
}
