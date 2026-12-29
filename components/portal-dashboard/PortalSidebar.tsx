"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Modal, buttonCls } from "@/components/portal-dashboard/kit";
import { leaveSheet, useBackToClose } from "@/components/portal-dashboard/kit/useBackToClose";
import { SignOutDialog } from "@/components/portal-dashboard/kit/AppHeader";
import { useManagementShellOptional } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { useMediaQuery } from "@/lib/useMediaQuery";

/**
 * The portal's navigation: a sidebar on desktops, a narrow rail of icons on tablets, and on phones tabs at the bottom with a "More" sheet.
 * The employee and the management dashboards only pass their own links, so both always look the same.
 */
export type SidebarIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
export type SidebarLink = { id: string; label: string; icon: SidebarIcon; href: string; active: boolean; children?: SidebarLink[] };
export type SidebarGroup = { title: string; items: SidebarLink[]; /** starts folded unless it holds the open page */ folded?: boolean };
type SidebarAction = { label: string; icon: SidebarIcon; href: string };

export type PortalSidebarProps = {
  home: SidebarLink; groups: SidebarGroup[]; /** Phones: the first four are shown; every other page is under More. */ tabs: SidebarLink[]; action?: SidebarAction;
  /** Pages the header keeps under Settings; phones have no room for that button, so they are under More. */
  settings?: SidebarLink[];
  /** Phones: more links at the end of the More sheet, mounted while it is open. */
  moreFooter?: (close: () => void) => ReactNode;
  /** Shown under the product name. */
  orgName?: string | null; note?: string;
};

export type TokenUser = { user_email?: string; user_role_name?: string };

export const subscribeNoop = () => () => {};

const COLLAPSED_KEY = "employee-sidebar-collapsed";
const COLLAPSED_EVENT = "employee-sidebar-collapsed-change";

function subscribeCollapsed(onChange: () => void) {
  window.addEventListener(COLLAPSED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(COLLAPSED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function setSidebarCollapsed(collapsed: boolean) {
  localStorage.setItem(COLLAPSED_KEY, collapsed ? "1" : "0");
  window.dispatchEvent(new Event(COLLAPSED_EVENT));
}

/** Shared timing so the width and the labels move together when the sidebar slides. */
const SLIDE = "transition-all duration-300 ease-in-out motion-reduce:transition-none";

/** Read display info from the JWT payload (no verification needed for UI labels). */
export function readTokenUser(token: string | null): TokenUser | null {
  try {
    const part = token?.split(".")[1];
    if (!part) return null;
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as TokenUser;
  } catch {
    return null;
  }
}

/** Slides its content open and closed; closed content cannot be clicked or tabbed to. */
function SmoothCollapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={`grid ${SLIDE} ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} inert={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

const labelCls = (iconOnly: boolean) => `min-w-0 flex-1 truncate ${SLIDE} ${iconOnly ? "opacity-0" : ""}`;
const rowCls = (active: boolean) =>
  `flex w-full items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-md px-2.5 text-left text-[13px] font-medium transition-colors focus-visible:-outline-offset-2 max-lg:min-h-11 lg:min-h-8 ${active ? "bg-hr-primary text-white" : "text-hr-nav-text hover:bg-hr-nav-hover hover:text-white"}`;

function SidebarBrand({ onClick, orgName, iconOnly = false }: { onClick: () => void; orgName?: string | null; iconOnly?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label="Go to dashboard" className={`flex min-w-0 items-center gap-2.5 text-left ${SLIDE}`}>
      <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[9px] bg-white p-[3px]"><img src="/brand/rmw-hr-icon.svg" alt="" className="h-full w-full object-contain" /></span>
      <span className={`min-w-0 whitespace-nowrap ${SLIDE} ${iconOnly ? "opacity-0" : ""}`}>
        <span className="block text-[14px] font-bold leading-[18px] text-white">RMW HR</span>
        {orgName ? <span className="block max-w-[150px] truncate text-[11px] leading-4 text-hr-nav-label">{orgName}</span> : null}
      </span>
    </button>
  );
}

/** Dashboard link + collapsible groups; shared by the desktop sidebar and the phone menu. */
function SidebarNav({ home, groups, note, onNavigate, iconOnly = false }: {
  home: SidebarLink; groups: SidebarGroup[]; note?: string; onNavigate: (href: string) => void; iconOnly?: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const row = (item: SidebarLink) => {
    const Icon = item.icon;
    return (
      <button type="button" onClick={() => onNavigate(item.href)} aria-current={item.active ? "page" : undefined} title={iconOnly ? item.label : undefined} className={rowCls(item.active)}>
        <Icon className="shrink-0 text-[16px]" aria-hidden />
        <span className={labelCls(iconOnly)}>{item.label}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col px-3">
      {row(home)}
      {note && !iconOnly ? <p className="px-2.5 pt-4 text-[12px] leading-5 text-hr-nav-text">{note}</p> : null}
      {groups.map((group) => {
        const open = iconOnly || !(collapsed[group.title] ?? (group.folded && !group.items.some((i) => i.active)));
        return (
          <div key={group.title} className="relative">
            <span className={`absolute inset-x-2 top-3 h-px bg-white/15 ${SLIDE} ${iconOnly ? "" : "opacity-0"}`} aria-hidden />
            <button type="button" onClick={() => setCollapsed((prev) => ({ ...prev, [group.title]: open }))} aria-expanded={open} disabled={iconOnly} aria-hidden={iconOnly || undefined}
              className={`group flex w-full items-end justify-between overflow-hidden whitespace-nowrap rounded-md px-2.5 pb-1 text-left text-[11px] font-semibold leading-4 text-hr-nav-label focus-visible:-outline-offset-2 ${SLIDE} ${iconOnly ? "h-6 opacity-0" : "h-[34px] hover:text-white"}`}>
              {group.title}
              <ChevronDown size={14} aria-hidden className={`transition motion-reduce:transition-none ${open ? "rotate-180 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : ""}`} />
            </button>
            <SmoothCollapse open={open}>
              <div className="flex flex-col gap-px">
                {group.items.map((item) => (
                  <div key={item.id}>
                    {row(item)}
                    {item.children?.length ? (
                      <SmoothCollapse open={item.active && !iconOnly}>
                        <div className="my-1 ml-[18px] flex flex-col border-l border-white/15 pl-2.5">
                          {item.children.map((child) => (
                            <button key={child.id} type="button" onClick={() => onNavigate(child.href)} aria-current={child.active ? "page" : undefined}
                              className={`flex w-full items-center truncate rounded-md px-2.5 text-left text-[12.5px] transition-colors focus-visible:-outline-offset-2 max-lg:min-h-11 lg:min-h-7 ${child.active ? "font-semibold text-white" : "text-hr-nav-text hover:text-white"}`}>
                              <span className="truncate">{child.label}</span>
                            </button>
                          ))}
                        </div>
                      </SmoothCollapse>
                    ) : null}
                  </div>
                ))}
              </div>
            </SmoothCollapse>
          </div>
        );
      })}
    </div>
  );
}

function ActionButton({ action, onClick, iconOnly = false }: { action: SidebarAction; onClick: () => void; iconOnly?: boolean }) {
  const Icon = action.icon;
  return (
    <button type="button" onClick={onClick} title={iconOnly ? action.label : undefined}
      className="flex min-h-10 w-full items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-lg border border-white/20 px-2.5 text-left text-[13px] font-semibold text-white transition-colors hover:bg-hr-nav-hover">
      <Icon className="shrink-0 text-[16px]" aria-hidden />
      <span className={labelCls(iconOnly)}>{action.label}</span>
    </button>
  );
}

export default function PortalSidebar({ home, groups, tabs, action, settings = [], moreFooter, orgName, note }: PortalSidebarProps) {
  const router = useRouter();
  const shell = useManagementShellOptional();
  const menuOpen = shell?.appsPanelOpen ?? false;
  const closeMenu = shell?.closeAppsPanel;
  const [confirming, setConfirming] = useState(false);
  const collapsed = useSyncExternalStore(subscribeCollapsed, () => localStorage.getItem(COLLAPSED_KEY) === "1", () => false);
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
  const isPhone = useMediaQuery("(max-width: 767px)");
  // tablets always start with the rail; opened, it lies over the page
  const over = isTablet && menuOpen;
  const iconOnly = isTablet ? !menuOpen : collapsed;

  useEffect(() => {
    if (!over) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeMenu?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, closeMenu]);
  useBackToClose(over, () => closeMenu?.());

  const go = useCallback((href: string) => {
    leaveSheet();
    router.push(href);
    closeMenu?.();
  }, [router, closeMenu]);

  function signOut() {
    try {
      localStorage.removeItem("token");
    } catch {
      /* ignore */
    }
    leaveSheet();
    setConfirming(false);
    router.push("/");
  }

  const CollapseIcon = iconOnly ? PanelLeftOpen : PanelLeftClose;
  const shown = tabs.slice(0, 4);
  const rest = [...groups, { title: "Settings", items: settings }].map((g) => ({ ...g, items: g.items.filter((i) => !shown.some((t) => t.id === i.id)) })).filter((g) => g.items.length);
  const inMore = !shown.some((t) => t.active);
  const tabCls = (active: boolean) => `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-2 transition-colors focus-visible:-outline-offset-2 ${active ? "border-hr-primary text-hr-primary" : "border-transparent text-hr-muted"}`;
  const tabLabel = (active: boolean) => `w-full truncate text-center text-[11px] leading-[14px] ${active ? "font-semibold" : "font-medium"}`;
  return (
    <>
      {over ? <><div className="w-[60px] shrink-0" aria-hidden /><div onClick={closeMenu} className="drawer-backdrop-enter fixed inset-0 z-[10011] bg-hr-nav/50" aria-hidden /></> : null}
      <aside className={`hrms-sidebar top-0 z-[10012] hidden h-dvh shrink-0 flex-col pt-[env(safe-area-inset-top)] md:flex ${over ? "fixed left-0" : "sticky"} ${SLIDE} ${iconOnly ? "w-[60px]" : "w-[232px]"}`} aria-label="Main navigation">
        <div className={`shrink-0 overflow-hidden pb-3.5 pt-4 ${SLIDE} ${iconOnly ? "pl-[11px]" : "pl-5"}`}><SidebarBrand onClick={() => go(home.href)} orgName={orgName} iconOnly={iconOnly} /></div>
        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pb-3 [scrollbar-color:#2c4a6b_transparent] [scrollbar-width:thin]">
          <SidebarNav home={home} groups={groups} note={note} onNavigate={go} iconOnly={iconOnly} />
        </nav>
        <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
          {action ? <ActionButton action={action} onClick={() => go(action.href)} iconOnly={iconOnly} /> : null}
          <button type="button" onClick={() => (isTablet ? shell?.toggleAppsPanel() : setSidebarCollapsed(!iconOnly))} aria-expanded={!iconOnly} aria-label={iconOnly ? "Expand sidebar" : "Collapse sidebar"} title={iconOnly ? "Expand sidebar" : undefined} className={rowCls(false)}>
            <CollapseIcon size={16} strokeWidth={1.8} className="shrink-0" aria-hidden />
            <span className={labelCls(iconOnly)}>Collapse</span>
          </button>
        </div>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-[10040] border-t border-hr-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Primary navigation">
        <div className="mx-auto flex h-[62px] max-w-xl items-stretch px-1.5">
          {shown.map(({ id, icon: Icon, href, active, label }) => (
            <button key={id} type="button" onClick={() => go(href)} aria-current={active ? "page" : undefined} className={tabCls(active)}>
              <Icon className="text-[20px]" aria-hidden /><span className={tabLabel(active)}>{label}</span>
            </button>
          ))}
          <button type="button" onClick={() => shell?.setAppsPanelOpen(true)} aria-haspopup="dialog" aria-expanded={isPhone && menuOpen} className={tabCls(inMore)}>
            <Menu size={20} strokeWidth={1.8} aria-hidden /><span className={tabLabel(inMore)}>More</span>
          </button>
        </div>
      </nav>

      <Modal open={isPhone && menuOpen} onClose={() => closeMenu?.()} title="More" subtitle={orgName}>
        {action ? <Link href={action.href} onClick={closeMenu} className={buttonCls("primary", "mb-3 w-full")}><action.icon className="text-[16px]" aria-hidden /> {action.label}</Link> : null}
        {rest.map((g) => (
          <section key={g.title} className="mb-4">
            <h3 className="mb-1.5 text-[12px] font-semibold leading-4 text-hr-muted">{g.title}</h3>
            <ul className="overflow-hidden rounded-xl border border-hr-line">
              {g.items.map(({ id, icon: Icon, label, href, active }) => (
                <li key={id} className="border-b border-hr-hairline last:border-b-0">
                  <Link href={href} onClick={closeMenu} aria-current={active ? "page" : undefined} className={`flex min-h-12 items-center gap-3 px-3.5 text-[14px] font-medium focus-visible:-outline-offset-2 ${active ? "bg-hr-half-soft text-hr-primary" : ""}`}>
                    <Icon className={`shrink-0 text-[18px] ${active ? "" : "text-hr-muted"}`} aria-hidden /><span className="min-w-0 flex-1 truncate">{label}</span><ChevronRight size={16} className="shrink-0 text-hr-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {moreFooter ? <div className="-mx-2.5 mb-4">{moreFooter(() => closeMenu?.())}</div> : null}
        <button type="button" onClick={() => { closeMenu?.(); setConfirming(true); }} className={buttonCls("secondary", "w-full !text-hr-absent-ink")}><LogOut size={16} strokeWidth={1.8} aria-hidden /> Sign out</button>
      </Modal>
      <SignOutDialog open={confirming} onClose={() => setConfirming(false)} onConfirm={signOut} />
    </>
  );
}
