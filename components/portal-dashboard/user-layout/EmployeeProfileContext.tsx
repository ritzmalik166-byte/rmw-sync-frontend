"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useParams } from "next/navigation";
import PhotoViewerHost from "@/components/portal-dashboard/photo/PhotoViewer";
import { type ProfileData, useEmployeePortal } from "@/lib/employeePortal";

type EmployeeProfileValue = { name: string | null; image: string | null; orgName: string | null; loading: boolean; reload: () => void };

const EmployeeProfileContext = createContext<EmployeeProfileValue>({ name: null, image: null, orgName: null, loading: false, reload: () => {} });

/** Loads the signed-in employee once for the sidebar, header and home dashboard. */
export function EmployeeProfileProvider({ children }: { children: ReactNode }) {
  const params = useParams();
  const { data, loading, reload } = useEmployeePortal<ProfileData>(String(params?.org_id ?? ""), "profile");
  const name = data?.profile.user_name?.trim() || null;
  const image = data?.profile.user_image?.trim() || null;
  const orgName = data?.organization?.org_name?.trim() || null;
  const pending = loading && !data;
  const value = useMemo(() => ({ name, image, orgName, loading: pending, reload }), [name, image, orgName, pending, reload]);
  return <EmployeeProfileContext.Provider value={value}>{children}<PhotoViewerHost /></EmployeeProfileContext.Provider>;
}

export function useEmployeeProfile() {
  return useContext(EmployeeProfileContext);
}
