"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaGear, FaRightFromBracket, FaScaleBalanced } from "react-icons/fa6";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";
import { useMyAccess } from "@/lib/featureAccess";
import { isNavItemOff, userDashboardRouteActive } from "@/lib/userDashboardNav";

const LINKS = [
  { path: "attendance-history/rules", label: "Rules & Policy", description: "Shift, leave & attendance rules", icon: FaScaleBalanced, tile: "bg-[#ece5ff] text-[#5a34cb]" },
  { path: "exit-process", label: "Exit Process", description: "Offboarding & exit requests", icon: FaRightFromBracket, tile: "bg-[#fdd9de] text-[#f3184a]" },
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
        className={`group flex h-10 w-10 items-center justify-center rounded-full border text-[19px] shadow-[0_2px_6px_rgba(60,45,120,0.1)] transition active:scale-95 lg:h-11 lg:w-11 ${
          open || links.some((l) => l.active)
            ? "border-[#5a34cb] bg-[#5a34cb] text-white"
            : "border-[#e4deea] bg-[#fbf5f5] text-[#171a55] hover:text-[#5a34cb]"
        }`}
      >
        <FaGear className={`transition-transform duration-300 ${open ? "rotate-90" : "group-hover:rotate-45"}`} aria-hidden />
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden />
          <div className="hrms-popup notifications-panel-enter fixed inset-x-3 top-[68px] z-20 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+12px)] sm:w-[300px]">
            <div className="hrms-popup-header flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-[16px]" aria-hidden><FaGear /></span>
              <span className="text-[16px] font-bold tracking-[-0.02em]">Settings</span>
            </div>
            <div className="max-h-[calc(100dvh-160px)] overflow-y-auto">
            <nav className="space-y-1 p-2.5" aria-label="Settings">
              {links.map(({ href, label, description, icon: Icon, tile, active }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition ${active ? "bg-[#ece5ff]" : "hover:bg-[#f3eefb]"}`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[17px] ${tile}`} aria-hidden><Icon /></span>
                  <span className="min-w-0 leading-5">
                    <span className="block text-[14px] font-semibold text-[#0b0b4f]">{label}</span>
                    <span className="block text-[12.5px] text-[#4a4d78]">{description}</span>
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
