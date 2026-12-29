"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import { FaBuilding, FaCrown, FaRotateRight, FaUserCheck, FaUsers, FaUsersRectangle } from "react-icons/fa6";
import { ErrorBlock } from "@/components/portal-dashboard/employee-portal/ui";
import { ghostBtn } from "@/components/portal-dashboard/tasks/taskUi";
import { useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import { type ColleagueData, useEmployeePortal } from "@/lib/employeePortal";
import { useStructureUpdates } from "@/lib/orgStructure";
import type { TeamMapData } from "@/lib/teamMap";
import { jwtUserId } from "@/services/chatApplication";

const TeamMap = dynamic(() => import("@/components/portal-dashboard/my-team/TeamMap"), { ssr: false });

export default function TeamMapPage() {
  return <Suspense fallback={null}><TeamMapContent /></Suspense>;
}

function TeamMapContent() {
  const orgId = String(useParams()?.org_id ?? "");
  const focusId = Number(useSearchParams().get("user")) || null;
  const openProfile = useColleagueProfile();
  const { data, loading, error, reload } = useEmployeePortal<TeamMapData>(orgId, "team-map");
  useStructureUpdates(reload);
  const meId = typeof window === "undefined" ? null : jwtUserId(localStorage.getItem("token"));
  const me = useEmployeePortal<ColleagueData>(orgId, "colleague", { colleague_id: meId ?? 0 });
  const boss = me.data?.reports_to;
  const facts = data ? [
    { k: "People", v: data.people.length, icon: <FaUsers />, cls: "bg-hr-leave" },
    { k: data.departments.length === 1 ? "Department" : "Departments", v: data.departments.length, icon: <FaBuilding />, cls: "bg-hr-primary", roomy: true },
    { k: data.teams.length === 1 ? "Team" : "Teams", v: data.teams.length, icon: <FaUsersRectangle />, cls: "bg-hr-primary" },
    { k: "Your team", v: me.data?.teams.join(", ") || (me.data ? "None yet" : "…"), icon: <FaUserCheck />, cls: "bg-hr-success" },
  ] : [];

  return (
    // fills the screen below the header, so the map itself never needs page scrolling
    <div className="flex h-[calc(100dvh-248px-env(safe-area-inset-bottom))] min-h-[460px] flex-col gap-3 text-hr-ink sm:gap-4 lg:h-[calc(100dvh-222px)] xl:h-[calc(100dvh-200px)] lg:min-h-[440px]">
      <section className="hrms-card shrink-0 px-3.5 py-3 sm:px-5">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="min-w-0 flex-1 lg:flex-none">
            <h2 className="text-[16px] font-semibold leading-6 sm:text-[19.5px] sm:leading-8">Team map</h2>
            <p className="truncate text-[11.5px] leading-[18px] text-hr-muted sm:text-[13px] md:max-xl:hidden">Tap a person for their profile</p>
          </div>
          <dl className="ml-auto hidden min-w-0 items-center divide-x divide-hr-line md:flex">
            {facts.map((f) => (
              <div key={f.k} className={`min-w-0 items-center gap-2.5 px-4 first:pl-0 ${"roomy" in f ? "hidden min-[1600px]:flex" : "flex"}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[13.5px] text-white ${f.cls}`} aria-hidden>{f.icon}</span>
                <div className="flex min-w-0 flex-col-reverse"><dt className="text-[11.5px] leading-4 text-hr-muted">{f.k}</dt><dd className="max-w-[150px] truncate text-[14px] font-semibold leading-5 tabular-nums">{f.v}</dd></div>
              </div>
            ))}
            {boss ? (
              <button type="button" onClick={() => openProfile(boss)} aria-haspopup="dialog" className="group hidden min-w-0 items-center gap-2.5 pl-4 text-left xl:flex">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-hr-late text-[13.5px] text-white" aria-hidden><FaCrown /></span>
                <span className="min-w-0"><span className="block max-w-[150px] truncate text-[13.5px] font-semibold leading-5 group-hover:text-hr-primary">{boss.user_name}</span><span className="block text-[11.5px] leading-4 text-hr-muted">You report to</span></span>
              </button>
            ) : null}
          </dl>
          <button type="button" onClick={() => { reload(); me.reload(); }} className={`${ghostBtn} shrink-0 max-sm:w-10 max-sm:px-0! md:max-xl:w-10 md:max-xl:px-0!`} aria-label="Refresh">
            <FaRotateRight className={loading ? "animate-spin" : ""} aria-hidden /><span className="max-sm:hidden md:max-xl:hidden">Refresh</span>
          </button>
        </div>
      </section>

      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      <div className="min-h-0 flex-1">
        {data ? <TeamMap data={data} meId={meId} focusId={focusId} /> : loading ? <div className="h-full animate-pulse rounded-xl bg-white" aria-busy="true" aria-label="Loading the team map" /> : null}
      </div>
    </div>
  );
}
