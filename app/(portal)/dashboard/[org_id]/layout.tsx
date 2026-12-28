import type { Metadata } from "next";
import SocketProvider from "@/components/sockets/Socket.Provider";
import DashboardOrgClientLayout from "./DashboardOrgClientLayout";
import OrgMeetingAlerts from "@/components/meetings/OrgMeetingAlerts";
import { generateOrgStaticParams } from "@/lib/static-export";

/** The dashboards have their own icon; the public website keeps its own. */
export const metadata: Metadata = { icons: { icon: "/brand/rmw-hr-app-icon.png", shortcut: "/brand/rmw-hr-app-icon.png", apple: "/brand/rmw-hr-app-icon.png" } };

export function generateStaticParams() {
  return generateOrgStaticParams();
}

export default function DashboardOrgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardOrgClientLayout>
      <SocketProvider>{children}<OrgMeetingAlerts /></SocketProvider>
    </DashboardOrgClientLayout>
  );
}
