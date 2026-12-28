import type { Metadata, Viewport } from "next";
import SocketProvider from "@/components/sockets/Socket.Provider";
import DashboardOrgClientLayout from "./DashboardOrgClientLayout";
import OrgMeetingAlerts from "@/components/meetings/OrgMeetingAlerts";
import { generateOrgStaticParams } from "@/lib/static-export";

/** The dashboards have their own icon; the public website keeps its own. */
export const metadata: Metadata = { icons: { icon: "/brand/rmw-hr-app-icon.png", shortcut: "/brand/rmw-hr-app-icon.png", apple: "/brand/rmw-hr-app-icon.png" } };

/** Edge to edge on phones (the shell keeps clear of the notch), and the page shrinks above the keyboard. */
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#0b1f36" };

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
