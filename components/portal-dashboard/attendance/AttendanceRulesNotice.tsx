"use client";

import { Info } from "lucide-react";
import { useParams } from "next/navigation";
import { formatLateLeaveExplanation } from "@/lib/attendanceRules";
import { attendanceRuleLabels } from "@/lib/attendancePolicy";
import { type RulesData, useEmployeePortal } from "@/lib/employeePortal";

type AttendanceRulesNoticeProps = {
  lateCount?: number;
  className?: string;
  compact?: boolean;
};

export default function AttendanceRulesNotice({
  lateCount,
  className = "",
  compact = false,
}: AttendanceRulesNoticeProps) {
  const orgId = String(useParams()?.org_id ?? "");
  const { data } = useEmployeePortal<RulesData>(orgId, "rules");
  const IN_OUT = { in: "Punch in: ", out: "Punch out: ", half_leave: "", month: "" };
  return (
    <div
      className={`rounded-xl border border-[#E4E7EC] bg-[#E8F4FB] p-4 ${className}`}
    >
      <div className="flex gap-3">
        <Info className="h-5 w-5 shrink-0 text-[#008CD3]" aria-hidden />
        <div className={`leading-relaxed text-[#4B5563] ${compact ? "text-[11.5px]" : "text-[12px]"}`}>
          <p className="font-medium text-[#1F2937]">Company attendance rules</p>
          <ul className={`mt-2 space-y-1 ${compact ? "text-[11.5px]" : ""}`}>
            {attendanceRuleLabels(data?.policy).map((rule) => (
              <li key={`${rule.group}${rule.label}`}>
                {rule.group ? IN_OUT[rule.group] : ""}{rule.label}: {rule.value}
              </li>
            ))}
          </ul>
          {lateCount != null ? (
            <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-[#1F2937]">
              <span className="font-medium">Why leave is counted: </span>
              {formatLateLeaveExplanation(lateCount)}
            </p>
          ) : null}
          <p className="mt-2 text-[#6B7280]">
            Sat/Sun are weekly off — absent is not counted on weekends without attendance.
          </p>
        </div>
      </div>
    </div>
  );
}
