"use client";

import { useParams } from "next/navigation";
import MeetingAlerts from "./MeetingAlerts";

/** For the dashboard layouts, which are server components. */
export default function OrgMeetingAlerts() {
  const orgId = String(useParams()?.org_id ?? "");
  return orgId ? <MeetingAlerts orgId={orgId} /> : null;
}
