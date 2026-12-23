"use client";

import { useParams } from "next/navigation";
import TaskDesk from "@/components/portal-dashboard/tasks/desk/TaskDesk";

export default function ManageEmployeesTasksPage() {
  const params = useParams();
  return <TaskDesk orgId={String(params?.org_id ?? "")} />;
}
