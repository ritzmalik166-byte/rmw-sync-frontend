"use client";

import { Suspense, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { resolveStaticExportId } from "@/lib/static-export";

/** Tasks open in a popup on the tasks page now; older links are sent there. */
function OpenTask() {
  const params = useParams(), search = useSearchParams(), router = useRouter();
  const id = Number(resolveStaticExportId(search, "task_id", String(params?.task_id ?? "")));
  const list = `/dashboard/${String(params?.org_id ?? "")}/tasks-management/manage-employees-tasks`;
  useEffect(() => router.replace(id ? `${list}?task=${id}` : list), [router, id, list]);
  return null;
}

export default function ManageTaskDetailPage() {
  return <Suspense fallback={null}><OpenTask /></Suspense>;
}
