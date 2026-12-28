"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { SignOutDialog } from "@/components/portal-dashboard/kit/AppHeader";
import { useManagementShellOptional } from "@/components/portal-dashboard/Layout/ManagementShellContext";

/**
 * The portal's navigation: desktop sidebar, phone bottom tabs and phone menu.
 * The employee and the management dashboards only pass their own links, so both always look the same.
 */
export type SidebarIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
export type SidebarLink = { id: string; label: string; icon: SidebarIcon; href: string; active: boolean; children?: SidebarLink[] };
export type SidebarGroup = { title: string; items: SidebarLink[]; /** starts folded unless it holds the open page */ folded?: boolean };
type SidebarAction = { label: string; icon: SidebarIcon; href: string };

export type PortalSidebarProps = {
  home: SidebarLink; groups: SidebarGroup[]; tabs: SidebarLink[]; action?: SidebarAction;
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
  `flex w-full items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-md px-2.5 text-left text-[13px] font-medium transition-colors focus-visible:-outline-offset-2 max-lg:min-h-10 lg:min-h-8 ${active ? "bg-hr-primary text-white" : "text-hr-nav-text hover:bg-hr-nav-hover hover:text-white"}`;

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
                              className={`flex w-full items-center truncate rounded-md px-2.5 text-left text-[12.5px] transition-colors focus-visible:-outline-offset-2 max-lg:min-h-9 lg:min-h-7 ${child.active ? "font-semibold text-white" : "text-hr-nav-text hover:text-white"}`}>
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

export default function PortalSidebar({ home, groups, tabs, action, orgName, note }: PortalSidebarProps) {
  const router = useRouter();
  const shell = useManagementShellOptional();
  const menuOpen = shell?.appsPanelOpen ?? false;
  const closeMenu = shell?.closeAppsPanel;
  const [confirming, setConfirming] = useState(false);
  const iconOnly = useSyncExternalStore(subscribeCollapsed, () => localStorage.getItem(COLLAPSED_KEY) === "1", () => false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeMenu?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeMenu]);

  // the page behind the phone menu stays still
  useEffect(() => {
    if (!menuOpen || window.matchMedia("(min-width: 1024px)").matches) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const go = useCallback((href: string) => {
    router.push(href);
    closeMenu?.();
  }, [router, closeMenu]);

  function signOut() {
    try {
      localStorage.removeItem("token");
    } catch {
      /* ignore */
    }
    setConfirming(false);
    router.push("/");
  }

  const CollapseIcon = iconOnly ? PanelLeftOpen : PanelLeftClose;
  return (
    <>
      <aside className={`hrms-sidebar sticky top-0 z-[10012] hidden h-dvh shrink-0 flex-col lg:flex ${SLIDE} ${iconOnly ? "w-[60px]" : "w-[232px]"}`} aria-label="Main navigation">
        <div className={`shrink-0 overflow-hidden pb-3.5 pt-4 ${SLIDE} ${iconOnly ? "pl-[11px]" : "pl-5"}`}><SidebarBrand onClick={() => go(home.href)} orgName={orgName} iconOnly={iconOnly} /></div>
        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pb-3 [scrollbar-color:#2c4a6b_transparent] [scrollbar-width:thin]">
          <SidebarNav home={home} groups={groups} note={note} onNavigate={go} iconOnly={iconOnly} />
        </nav>
        <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
          {action ? <ActionButton action={action} onClick={() => go(action.href)} iconOnly={iconOnly} /> : null}
          <button type="button" onClick={() => setSidebarCollapsed(!iconOnly)} aria-expanded={!iconOnly} aria-label={iconOnly ? "Expand sidebar" : "Collapse sidebar"} title={iconOnly ? "Expand sidebar" : undefined} className={rowCls(false)}>
            <CollapseIcon size={16} strokeWidth={1.8} className="shrink-0" aria-hidden />
            <span className={labelCls(iconOnly)}>Collapse</span>
          </button>
        </div>
      </aside>

      {/* Phone and tablet: tabs at the bottom. The full menu opens from the header. */}
      <nav className="fixed inset-x-0 bottom-0 z-[10040] border-t border-hr-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Primary navigation">
        <div className="mx-auto flex h-[62px] max-w-xl items-stretch px-1.5">
          {tabs.map(({ id, icon: Icon, href, active, label }) => (
            <button key={id} type="button" onClick={() => go(href)} aria-current={active ? "page" : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-2 transition-colors focus-visible:-outline-offset-2 ${active ? "border-hr-primary text-hr-primary" : "border-transparent text-hr-muted"}`}>
              <Icon className="text-[20px]" aria-hidden />
              <span className={`w-full truncate text-center text-[11px] leading-[14px] ${active ? "font-semibold" : "font-medium"}`}>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Phone and tablet: every page */}
      <div className="lg:hidden" inert={!menuOpen}>
        <div onClick={closeMenu} aria-hidden className={`fixed inset-0 z-[10045] bg-hr-nav/50 transition-opacity duration-300 motion-reduce:transition-none ${menuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} />
        <div role="dialog" aria-modal={menuOpen} aria-label="Navigation menu"
          className={`hrms-sidebar fixed left-0 top-0 z-[10046] flex h-full w-[min(18rem,86vw)] flex-col transition-transform duration-300 ease-out motion-reduce:transition-none ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex shrink-0 items-center justify-between gap-2 py-4 pl-5 pr-3">
            <SidebarBrand onClick={() => go(home.href)} orgName={orgName} />
            <button type="button" onClick={closeMenu} aria-label="Close menu" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-hr-nav-hover"><X size={20} aria-hidden /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4"><SidebarNav home={home} groups={groups} note={note} onNavigate={go} /></div>
          <div className="shrink-0 space-y-1 border-t border-white/10 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
            {action ? <ActionButton action={action} onClick={() => go(action.href)} /> : null}
            <button type="button" onClick={() => { closeMenu?.(); setConfirming(true); }} className={rowCls(false)}><LogOut size={16} strokeWidth={1.8} aria-hidden /> Sign out</button>
          </div>
        </div>
      </div>
      <SignOutDialog open={confirming} onClose={() => setConfirming(false)} onConfirm={signOut} />
    </>
  );
}
