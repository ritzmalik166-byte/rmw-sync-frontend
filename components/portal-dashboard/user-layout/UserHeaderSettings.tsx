"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { NavExit, NavRules } from "@/components/portal-dashboard/kit/navIcons";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";
import { useMyAccess } from "@/lib/featureAccess";
import { isNavItemOff, userDashboardRouteActive } from "@/lib/userDashboardNav";

const LINKS = [
  { path: "attendance-history/rules", label: "Rules & Policy", description: "Shift, leave & attendance rules", icon: NavRules, tile: "bg-hr-fill text-hr-text" },
  { path: "exit-process", label: "Exit Process", description: "Offboarding & exit requests", icon: NavExit, tile: "bg-hr-fill text-hr-text" },
];

export type SettingsLink = { href: string; label: string; description: string; icon: SidebarIcon; tile: string; active: boolean };

/** Gear menu in the header for the pages that are not everyday navigation. */
export default function UserHeaderSettings({ orgId }: { orgId: string }) {
  const pathname = usePathname();
  const off = useMyAccess(orgId)?.off;
  return (
    <SettingsMenu
      links={LINKS.filter((link) => !isNavItemOff(link.path.split("/")[0], off)).map((link) => {
        const href = `/user-dashboard/${orgId}/${link.path}`;
        return { ...link, href, active: userDashboardRouteActive(pathname, href) };
      })}
    />
  );
}

/** The gear button and its popup. `footer` is only mounted while the popup is open. */
export function SettingsMenu({ links, footer }: { links: SettingsLink[]; footer?: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Settings"
        title="Settings"
        className={`relative flex h-10 w-10 items-center justify-center rounded-lg text-hr-text transition-colors hover:bg-hr-fill lg:h-11 lg:w-11 ${open || links.some((l) => l.active) ? "bg-hr-half-soft !text-hr-primary" : ""}`}
      >
        <Settings size={19} strokeWidth={1.8} aria-hidden />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="hrms-popup notifications-panel-enter fixed inset-x-3 top-[68px] z-20 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+12px)] sm:w-[300px]">
            <div className="hrms-popup-header flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[14px]" aria-hidden><Settings size={16} /></span>
              <span className="text-[14px] font-semibold tracking-[-0.02em]">Settings</span>
            </div>
            <div className="max-h-[calc(100dvh-160px)] overflow-y-auto">
            <nav className="space-y-1 p-2.5" aria-label="Settings">
              {links.map(({ href, label, description, icon: Icon, tile, active }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition ${active ? "bg-hr-half-soft" : "hover:bg-hr-fill"}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[15px] ${tile}`} aria-hidden><Icon /></span>
                  <span className="min-w-0 leading-5">
                    <span className="block text-[13px] font-semibold text-hr-ink">{label}</span>
                    <span className="block text-[11.5px] text-hr-muted">{description}</span>
                  </span>
                </Link>
              ))}
            </nav>
            {footer?.(() => setOpen(false))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
