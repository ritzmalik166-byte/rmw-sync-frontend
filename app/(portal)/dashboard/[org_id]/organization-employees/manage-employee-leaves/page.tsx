"use client";

import { Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import ManageLeaves, { useManagedLeaves } from "@/components/portal-dashboard/leaves/ManageLeaves";
import { buildManageLeavesHref, parseManageLeavesTab } from "@/lib/manageEmployeeLeavesDeepLink";

function Requests() {
  const orgId = String(useParams()?.org_id ?? "");
  const router = useRouter();
  const search = useSearchParams();
  const source = useManagedLeaves(orgId);
  // links from notifications look like ?tab=leaves&id=12
  const tab = parseManageLeavesTab(search.get("tab"));
  const kind = tab && tab !== "compoff" ? tab : null;
  return (
    <ManageLeaves key={kind} orgId={orgId} source={source} link={kind && { kind, id: Number(search.get("id")) || null }}
      onLinkDone={() => { if (kind) router.replace(buildManageLeavesHref(orgId, kind), { scroll: false }); }} />
  );
}

export default function ManageEmployeeLeavesPage() {
  return <Suspense fallback={<HomeSkeleton />}><Requests /></Suspense>;
}
