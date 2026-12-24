"use client";

import { useState } from "react";
import { FaChevronRight } from "react-icons/fa6";
import { HomeCard, HomeEmpty } from "@/components/portal-dashboard/employee-portal/homeUi";
import { count, plainBtn, SearchBox } from "@/components/portal-dashboard/org-structure/structureUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import type { AccessData, AccessPerson } from "@/lib/featureAccess";
import { CATEGORY, ServiceIcon } from "./accessUi";
import { dashboardReason, placeOf } from "./PersonAccess";

const PAGE = 24;
export const matchesPerson = (p: AccessPerson, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || `${p.user_name} ${p.designation ?? ""} ${p.department_name ?? ""} ${p.role_name ?? ""}`.toLowerCase().includes(q);
};

/** Who opens which dashboard, and why. Choosing somebody opens their switches. */
export default function DashboardsTab({ data, onOpen }: { data: AccessData; onOpen: (id: number) => void }) {
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const found = data.people.filter((p) => matchesPerson(p, query));
  const management = found.filter((p) => p.dashboard === "management"), employee = found.filter((p) => p.dashboard === "employee");

  return (
    <div className="space-y-4">
      <div className="hrms-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:px-5">
        <p className="min-w-0 flex-1 text-[12.5px] leading-5 text-[#4a4d78]"><b className="text-[#0b0b4f]">Dashboards are never set by hand.</b> They follow the features: switch on one management feature and the management dashboard opens, switch off the last one and it goes back.</p>
        <div className="sm:w-[280px]"><SearchBox value={query} onChange={(v) => { setQuery(v); setShown(PAGE); }} label="Search people" /></div>
      </div>

      <HomeCard icon={CATEGORY.management.icon} iconClassName={`${CATEGORY.management.tile} text-[14px]!`} title="Management dashboard" subtitle={count(management.length, "person", "people")}>
        {management.length ? (
          <ul className="grid gap-2.5 md:grid-cols-2 min-[1500px]:grid-cols-3">
            {management.map((p) => {
              const on = data.services.filter((s) => s.category === "management" && p.services[s.id]);
              return (
                <li key={p.user_id}>
                  <button type="button" onClick={() => onOpen(p.user_id)} className="group flex h-full w-full flex-col rounded-2xl border border-[#ebe2ee] bg-white/80 p-3.5 text-left transition hover:border-[#5a34cb]/50 hover:shadow-[0_6px_16px_rgba(88,70,140,0.12)]">
                    <span className="flex w-full items-center gap-3">
                      <UserAvatar name={p.user_name} image={p.user_image} className="h-10 w-10 rounded-xl text-[15px]" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-5">{p.user_name}</span><span className="block truncate text-[11.5px] leading-[18px] text-[#4a4d78]">{placeOf(p)}</span></span>
                      <FaChevronRight className="shrink-0 text-[11.5px] text-[#8a86a8] transition group-hover:translate-x-0.5 group-hover:text-[#5a34cb]" aria-hidden />
                    </span>
                    <span className="mt-2.5 block text-[11.5px] leading-[18px] text-[#4a4d78]">{dashboardReason(p, p.services, data.services)}</span>
                    {on.length ? (
                      <span className="mt-2.5 flex flex-wrap gap-1.5">
                        {on.slice(0, 4).map((s) => <span key={s.id} className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#f1ecff] px-2 text-[11.5px] font-medium text-[#3d2596]"><span aria-hidden><ServiceIcon id={s.id} /></span>{s.label}</span>)}
                        {on.length > 4 ? <span className="inline-flex h-7 items-center rounded-lg bg-[#efebf3] px-2 text-[11.5px] font-semibold text-[#3b3f6b]">+{on.length - 4} more</span> : null}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <HomeEmpty>{query ? "No one here matches your search" : "No one opens the management dashboard"}</HomeEmpty>}
      </HomeCard>

      <HomeCard icon={CATEGORY.employee.icon} iconClassName={`${CATEGORY.employee.tile} text-[14px]!`} title="Employee dashboard" subtitle={count(employee.length, "person", "people")}>
        {employee.length ? (
          <>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 min-[1500px]:grid-cols-4">
              {employee.slice(0, shown).map((p) => {
                const off = data.services.filter((s) => s.category === "employee" && !p.services[s.id]).length;
                return (
                  <li key={p.user_id}>
                    <button type="button" onClick={() => onOpen(p.user_id)} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl border border-[#ebe2ee] bg-white/80 px-3 py-2 text-left transition hover:border-[#5a34cb]/50">
                      <UserAvatar name={p.user_name} image={p.user_image} className="h-9 w-9 rounded-xl text-[13.5px]" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-5">{p.user_name}</span><span className="block truncate text-[11.5px] leading-[18px] text-[#4a4d78]">{off ? `${count(off, "feature")} switched off` : placeOf(p)}</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {employee.length > shown ? <div className="mt-3.5 flex justify-center"><button type="button" onClick={() => setShown(employee.length)} className={plainBtn}>Show all {employee.length}</button></div> : null}
          </>
        ) : <HomeEmpty>{query ? "No one here matches your search" : "Everyone opens the management dashboard"}</HomeEmpty>}
      </HomeCard>
    </div>
  );
}
