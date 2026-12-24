"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Header from "@/components/portal-dashboard/Layout/Header";
import LeftSideBar from "@/components/portal-dashboard/Layout/LeftSideBar";
import RightMainSide from "@/components/portal-dashboard/Layout/RightMainSide";
import { ManagementDashboardProvider } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { ManagementShellProvider } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { EmployeeProfileProvider } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import UserDashboard from "@/components/portal-dashboard/user-layout/Dashboard";
import { useManagementDashboardData } from "@/components/portal-dashboard/Layout/useManagementDashboardData";
import OrgFeatureRouteGuard from "@/components/portal-dashboard/Layout/OrgFeatureRouteGuard";
import { useIsSyncConnectionRoute } from "@/lib/useIsSyncConnectionRoute";
import FeatureGate from "@/components/portal-dashboard/access/FeatureGate";
import { useMyAccess } from "@/lib/featureAccess";

function ManagementDashboardLayout({
  children,
  containScroll,
}: {
  children: React.ReactNode;
  containScroll: boolean;
}) {
  const { organization, user, organizationAddresses, loading } =
    useManagementDashboardData();

  useEffect(() => {
    if (organization?.id == null) return;
    try {
      sessionStorage.setItem(
        "org_details",
        JSON.stringify({ id: organization.id }),
      );
    } catch {
      /* ignore quota / private mode */
    }
  }, [organization?.id]);

  return (
    <ManagementDashboardProvider value={{ organization, user, organizationAddresses, loading }}>
      <ManagementShellProvider>
        <EmployeeProfileProvider>
        <main
          className={`hrms-canvas relative flex w-full ${
            containScroll
              ? "h-dvh max-h-dvh min-h-0 overflow-hidden"
              : "min-h-screen overflow-x-clip"
          }`}
        >
          <LeftSideBar />
          <section
            className={
              containScroll
                ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0"
                : "flex min-w-0 flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0"
            }
          >
            <Header />
            <div className={containScroll ? "min-h-0 flex-1 overflow-hidden" : "flex-1"}>
              <RightMainSide containScroll={containScroll}><FeatureGate>{children}</FeatureGate></RightMainSide>
            </div>
          </section>
        </main>
        </EmployeeProfileProvider>
      </ManagementShellProvider>
    </ManagementDashboardProvider>
  );
}

function readStoredDashboardType(): "management" | "employee" {
  if (typeof window === "undefined") return "employee";
  try {
    const cached = sessionStorage.getItem("navbar_auth_cache_v1");
    if (cached) {
      const parsed = JSON.parse(cached) as { dashboardType?: string };
      if (parsed?.dashboardType === "management") return "management";
    }
  } catch {
    /* ignore */
  }
  const stored = localStorage.getItem("dashboard_type");
  return stored === "management" ? "management" : "employee";
}

export default function DashboardOrgClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const orgId = params?.org_id;
  const [dashboardType, setDashboardType] = useState<"management" | "employee">("employee");
  const isSyncConnection = useIsSyncConnectionRoute();

  useEffect(() => {
    setDashboardType(readStoredDashboardType());
  }, [orgId]);

  useEffect(() => {
    if (!isSyncConnection) return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [isSyncConnection]);

  // The server knows best: a feature may have been switched on or off since the last sign-in.
  const access = useMyAccess(String(orgId ?? ""));
  const isManagement = (access?.dashboard ?? dashboardType) === "management";
  const router = useRouter();
  const onHome = usePathname() === `/dashboard/${orgId}/home`;
  useEffect(() => {
    if (onHome && access?.dashboard === "employee") router.replace(`/user-dashboard/${orgId}/home`);
  }, [onHome, access, orgId, router]);

  return (
    <>
      <OrgFeatureRouteGuard />
      {isManagement ? (
        <ManagementDashboardLayout containScroll={isSyncConnection}>
          {children}
        </ManagementDashboardLayout>
      ) : (
        <UserDashboard containScroll={isSyncConnection}>{children}</UserDashboard>
      )}
    </>
  );
}
