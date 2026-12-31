"use client";

import Link from "next/link";
import { FileClock } from "lucide-react";
import { IconTile } from "@/components/portal-dashboard/kit";
import { useNow } from "@/lib/meetings";
import { isLate, useDocumentRequests } from "@/services/documentRequests";

/** Management home: who missed the last date for their documents. */
export default function OverdueDocuments({ orgId }: { orgId: string }) {
  const { data } = useDocumentRequests(orgId, "all");
  const now = useNow();
  const late = [...new Set((data?.requests ?? []).filter((r) => isLate(r, now)).map((r) => r.user_name))];
  if (!late.length) return null;
  return (
    <Link href={`/dashboard/${orgId}/organization-employees/manage-employees/document-requests?show=late`} className="hrms-card flex items-center gap-3 !border-hr-absent px-5 py-3 text-[13px] text-hr-ink transition-colors hover:bg-hr-subtle">
      <IconTile icon={FileClock} tone="red" />
      <span className="min-w-0 flex-1"><b className="block font-semibold">{late.length} {late.length === 1 ? "employee" : "employees"} missed the last date for documents</b><span className="block truncate text-[12px] text-hr-muted">{late.slice(0, 4).join(", ")}{late.length > 4 ? ` and ${late.length - 4} more` : ""}. Give more time, call or send a message.</span></span>
      <span className="text-[12px] font-semibold text-hr-primary">Open</span>
    </Link>
  );
}
