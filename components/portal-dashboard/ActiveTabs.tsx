"use client";

import { Tabs } from "@/components/portal-dashboard/employee-portal/assets/assetUi";

export type Who = "active" | "inactive";
/** Active and inactive people are never in one list. Active: punched in since 1 November 2026 (server/services/org/activity.js). */
export const isWho = (who: Who, working: boolean | undefined) => (working !== false) === (who === "active");

export default function ActiveTabs({ value, onChange, active, inactive }: { value: Who; onChange: (v: Who) => void; active: number; inactive: number }) {
  return <Tabs label="Active or inactive employees" value={value} onChange={onChange} options={[{ id: "active", label: "Active", count: active }, { id: "inactive", label: "Inactive", count: inactive }]} />;
}
