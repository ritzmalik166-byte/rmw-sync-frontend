"use client";

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import ManageLeaves, { useManagedLeaves } from "@/components/portal-dashboard/leaves/ManageLeaves";
import EmployeeLeaves from "./EmployeeLeaves";

/** My leaves, plus the team's requests for anyone who approves leave without having the management dashboard. */
export default function LeavesHome() {
  const org = String(useParams()?.org_id ?? "");
  const router = useRouter(), path = usePathname();
  const team = useSearchParams().get("view") === "team";
  const source = useManagedLeaves(org);
  const approver = Boolean(source.data && (source.data.viewer.leads_team || source.data.result.some((l) => l.my_turn || l.reviewers_info.some((r) => r.query_status !== "pending"))));
  const tab = (on: boolean) => `flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition ${on ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`;
  return (
    <div className="space-y-4">
      {approver || team ? (
        <div role="group" aria-label="Leaves" className="grid grid-cols-2 gap-1 rounded-xl bg-[#ece5f5] p-1 sm:w-fit sm:min-w-[360px]">
          <button type="button" aria-pressed={!team} className={tab(!team)} onClick={() => router.replace(path, { scroll: false })}>My leaves</button>
          <button type="button" aria-pressed={team} className={tab(team)} onClick={() => router.replace(`${path}?view=team`, { scroll: false })}>Team requests{source.waiting ? <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-[#fb7a0a] px-1 text-[11.5px] font-bold text-white">{source.waiting}</span> : null}</button>
        </div>
      ) : null}
      {team ? <ManageLeaves orgId={org} source={source} /> : <EmployeeLeaves />}
    </div>
  );
}
