"use client";

import LeftSideBar from "@/components/portal-dashboard/user-layout/LeftSideBar";
import RightMainSide from "@/components/portal-dashboard/user-layout/RightMainSide";
import UserHeader from "@/components/portal-dashboard/user-layout/UserHeader";
import { ManagementShellProvider } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { EmployeeProfileProvider } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import { ColleagueProfileProvider } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import { useIsSyncConnectionRoute } from "@/lib/useIsSyncConnectionRoute";
import FeatureGate from "@/components/portal-dashboard/access/FeatureGate";
import { useEffect } from "react";

function UserDashboardComponent({
  children,
  containScroll = false,
}: {
  children: React.ReactNode;
  containScroll?: boolean;
}) {
  return (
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
        <UserHeader />
        <div className={containScroll ? "min-h-0 flex-1 overflow-hidden" : "flex-1"}>
          <RightMainSide containScroll={containScroll}><FeatureGate>{children}</FeatureGate></RightMainSide>
        </div>
      </section>
    </main>
  );
}

export default function UserDashboardOrgClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The new home dashboard scrolls normally; only chat needs a fixed-height shell.
  const containScroll = useIsSyncConnectionRoute();

  useEffect(() => {
    if (!containScroll) return;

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
  }, [containScroll]);

  return (
    <ManagementShellProvider>
      <EmployeeProfileProvider>
      <ColleagueProfileProvider>
        <UserDashboardComponent containScroll={containScroll}>
          {children}
        </UserDashboardComponent>
      </ColleagueProfileProvider>
      </EmployeeProfileProvider>
    </ManagementShellProvider>
  );
}
