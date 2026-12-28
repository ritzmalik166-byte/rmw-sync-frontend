"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { MdClose, MdLogout } from "react-icons/md";
import { FaChevronDown, FaChevronLeft } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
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
  account: { name?: string | null; email?: string | null; role: string; image?: string | null; loading?: boolean; links: { label: string; icon: SidebarIcon; href: string }[] };
  /** Fades the artwork when the links are long enough to run over it. */
  dimScene?: boolean; note?: string;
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

/** Shared timing so the width, margins and labels move together when the sidebar slides. */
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

function SidebarBrand({ onClick, iconOnly = false }: { onClick: () => void; iconOnly?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-label="Go to dashboard" className="flex items-center gap-2 text-left">
      <img src="/portal/employee/logo-mark.webp" alt="" className="h-[52px] w-[47px] shrink-0 object-contain" />
      <span className={`whitespace-nowrap leading-none text-white ${SLIDE} ${iconOnly ? "opacity-0" : ""}`}>
        <span className="block text-[21px] font-bold tracking-tight">RMW</span>
        <span className="mt-1 block text-[13px]">HRMS Portal</span>
      </span>
    </button>
  );
}

/** Dashboard pill + collapsible groups; shared by the desktop sidebar and the mobile drawer. */
function SidebarNav({ home, groups, note, onNavigate, iconOnly = false }: {
  home: SidebarLink; groups: SidebarGroup[]; note?: string; onNavigate: (href: string) => void; iconOnly?: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const homeActive = home.active;
  const HomeIcon = home.icon;
  const rowCls = `overflow-hidden whitespace-nowrap ${SLIDE} ${iconOnly ? "ml-[13px] w-[calc(100%-26px)]" : "ml-[21px] w-[calc(100%-35px)]"}`;
  const labelCls = `min-w-0 flex-1 truncate ${SLIDE} ${iconOnly ? "opacity-0" : ""}`;

  return (
    <>
      <button
        type="button"
        onClick={() => onNavigate(home.href)}
        aria-current={homeActive ? "page" : undefined}
        title={iconOnly ? home.label : undefined}
        className={`${rowCls} flex h-11 items-center gap-3.5 rounded-[20px] px-3 text-left text-[14px] font-semibold text-white ${
          homeActive
            ? "bg-gradient-to-r from-[#6640d6] to-[#5a34cb] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_16px_rgba(8,4,48,0.35)]"
            : "hover:bg-white/10"
        }`}
      >
        <span className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full ${homeActive ? "bg-white text-[#5a34cb]" : "text-white"}`}>
          <HomeIcon className="text-[15px]" aria-hidden />
        </span>
        <span className={labelCls}>{home.label}</span>
      </button>

      {note && !iconOnly ? <p className="px-[30px] pt-5 text-[12.5px] leading-5 text-[#d6d1f3]">{note}</p> : null}

      {groups.map((group, index) => {
        const open = iconOnly || !(collapsed[group.title] ?? (group.folded && !group.items.some((i) => i.active)));
        return (
          <div key={group.title} className="relative">
            <span className={`absolute left-6 right-6 top-3 h-px bg-white/15 ${SLIDE} ${iconOnly ? "" : "opacity-0"}`} aria-hidden />
            <button
              type="button"
              onClick={() => setCollapsed((prev) => ({ ...prev, [group.title]: open }))}
              aria-expanded={open}
              disabled={iconOnly}
              aria-hidden={iconOnly || undefined}
              className={`group flex w-full items-end justify-between overflow-hidden whitespace-nowrap pb-[7px] pl-[30px] pr-[27px] text-left text-[13px] font-semibold leading-5 text-white ${SLIDE} ${iconOnly ? "h-6 opacity-0" : "h-[47px]"}`}
            >
              {group.title}
              <FaChevronDown
                className={`mb-1 text-[11px] transition-all duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""} group-hover:opacity-100 group-focus-visible:opacity-100 ${index === 0 || !open ? "opacity-100" : "opacity-0"}`}
                aria-hidden
              />
            </button>
            <SmoothCollapse open={open}>
            {group.items.map((item) => {
              const Icon = item.icon;
              const { href, active: isActive, children = [] } = item;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(href)}
                    aria-current={isActive ? "page" : undefined}
                    title={iconOnly ? item.label : undefined}
                    className={`${rowCls} flex h-[34px] items-center gap-3 rounded-xl pl-[16px] text-left text-[13px] text-white ${
                      isActive ? "bg-[#5f3ad0] font-semibold" : "hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-[22px] shrink-0 text-[16.5px]" aria-hidden />
                    <span className={labelCls}>{item.label}</span>
                  </button>
                  {children.length ? (
                    <SmoothCollapse open={isActive && !iconOnly}>
                    <div className="mb-1 ml-[21px] mr-[14px] mt-1 rounded-2xl border border-white/10 bg-[#0f0a3c]/45 p-1.5 shadow-[inset_0_1px_4px_rgba(8,4,48,0.35)]">
                      {children.map((child) => {
                        const ChildIcon = child.icon;
                        const childActive = child.active;
                        return (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => onNavigate(child.href)}
                            aria-current={childActive ? "page" : undefined}
                            className={`group/child flex h-8 w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-1.5 text-left text-[12.5px] transition focus-visible:outline-2 focus-visible:outline-white ${
                              childActive ? "bg-white font-semibold text-[#2a1a78] shadow-[0_4px_12px_rgba(8,4,48,0.4)]" : "font-medium text-[#d6d1f3] hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11.5px] transition ${
                              childActive ? "bg-gradient-to-br from-[#7145e2] to-[#5a34cb] text-white" : "bg-white/10 text-[#c9bffb] group-hover/child:text-white"
                            }`} aria-hidden>
                              <ChildIcon />
                            </span>
                            <span className="truncate">{child.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    </SmoothCollapse>
                  ) : null}
                </div>
              );
            })}
            </SmoothCollapse>
          </div>
        );
      })}
    </>
  );
}

function ActionButton({ action, onClick, iconOnly = false }: { action: SidebarAction; onClick: () => void; iconOnly?: boolean }) {
  const Icon = action.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      title={iconOnly ? action.label : undefined}
      className={`flex h-[47px] items-center justify-center overflow-hidden whitespace-nowrap rounded-[20px] bg-gradient-to-r from-[#6a40cf] to-[#7145e2] text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_rgba(8,4,48,0.45)] hover:brightness-110 active:scale-[0.98] ${SLIDE} ${iconOnly ? "w-[54px]" : "w-[162px]"}`}
    >
      <Icon className="shrink-0 text-[14px]" aria-hidden />
      <span className={`overflow-hidden ${SLIDE} ${iconOnly ? "ml-0 max-w-0 opacity-0" : "ml-2 max-w-[118px]"}`}>{action.label}</span>
    </button>
  );
}

export default function PortalSidebar({ home, groups, tabs, action, account, dimScene = false, note }: PortalSidebarProps) {
  const router = useRouter();
  const managementShell = useManagementShellOptional();
  const appsPanelOpen = managementShell?.appsPanelOpen ?? false;
  const closeAppsPanel = managementShell?.closeAppsPanel;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const iconOnly = useSyncExternalStore(
    subscribeCollapsed,
    () => localStorage.getItem(COLLAPSED_KEY) === "1",
    () => false,
  );
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setMobileMenuOpen(false);
      setAccountMenuOpen(false);
      closeAppsPanel?.();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeAppsPanel]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!managementShell) return;
    if (typeof window === "undefined") return;
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    if (!isDesktop) {
      setMobileMenuOpen(appsPanelOpen);
    }
  }, [appsPanelOpen, managementShell]);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
    closeAppsPanel?.();
  }, [closeAppsPanel]);

  const pushNav = useCallback(
    (href: string) => {
      router.push(href);
      setAccountMenuOpen(false);
      closeMobileMenu();
      closeAppsPanel?.();
    },
    [router, closeMobileMenu, closeAppsPanel],
  );

  function confirmLogout() {
    try {
      localStorage.removeItem("token");
    } catch {
      /* ignore */
    }
    setShowLogoutConfirm(false);
    closeMobileMenu();
    router.push("/");
  }

  function openLogoutFromMenu() {
    closeMobileMenu();
    setAccountMenuOpen(false);
    setShowLogoutConfirm(true);
  }

  const goHome = () => pushNav(home.href);

  const logoutDialog =
    showLogoutConfirm && typeof document !== "undefined" ? (
      <div
        className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-logout-dialog-title"
        onClick={(e) =>
          e.target === e.currentTarget && setShowLogoutConfirm(false)
        }
      >
        <div className="relative w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xl">
          <h3
            id="user-logout-dialog-title"
            className="text-base font-semibold text-slate-900"
          >
            Sign out?
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            You will be signed out of the portal. You must sign in again to continue.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmLogout}
              className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <>
      {/* Desktop (lg+): permanent illustrated sidebar */}
      <aside
        className={`hrms-sidebar sticky top-0 z-[10012] hidden h-dvh shrink-0 flex-col [font-family:var(--font-inter),system-ui,sans-serif] lg:flex ${SLIDE} ${iconOnly ? "w-20" : "w-[238px]"}`}
        aria-label="Main navigation"
      >
        {/* decoration: the ribbon overlaps the sidebar edge on purpose */}
        <svg className={`pointer-events-none absolute -right-2 top-0 h-[580px] w-[246px] ${SLIDE} ${iconOnly ? "opacity-0" : ""}`} viewBox="0 0 246 580" aria-hidden>
          <defs>
            <linearGradient id="hrms-ribbon" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8b6fdc" />
              <stop offset="1" stopColor="#6d55d6" />
            </linearGradient>
          </defs>
          <path d="M238 458C224 478 190 498 188 524C187 550 214 562 238 572Z" fill="#4a2370" opacity="0.6" />
          <path d="M219 82C221 104 236 112 238 126V206C243 178 243 148 239 124L238 70Z" fill="url(#hrms-ribbon)" />
        </svg>
        <button
          type="button"
          onClick={() => { setAccountMenuOpen(false); setSidebarCollapsed(!iconOnly); }}
          aria-expanded={!iconOnly}
          aria-label={iconOnly ? "Expand sidebar" : "Collapse sidebar"}
          title={iconOnly ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-[17px] top-[48px] z-10 flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#8b5cf6] to-[#5a34cb] text-[12px] text-white shadow-[0_4px_12px_rgba(40,24,110,0.4)] transition hover:scale-110 active:scale-95"
        >
          <FaChevronLeft className={`transition-transform duration-300 ${iconOnly ? "rotate-180" : ""}`} aria-hidden />
        </button>

        <div className={`flex h-[123px] shrink-0 items-start overflow-hidden pt-[23px] ${SLIDE} ${iconOnly ? "pl-[13px]" : "pl-[22px]"}`}>
          <SidebarBrand onClick={goHome} iconOnly={iconOnly} />
        </div>

        <div
          className={`hrms-sidebar-scene pointer-events-none absolute inset-x-0 bottom-[73px] transition-opacity duration-300 ${dimScene ? "opacity-25" : ""}`}
          aria-hidden
        />

        <nav className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pb-2 [scrollbar-color:#4b3f94_transparent] [scrollbar-width:thin]">
          <SidebarNav home={home} groups={groups} note={note} onNavigate={pushNav} iconOnly={iconOnly} />
        </nav>

        <div className={`relative shrink-0 pb-[8px] pt-1 ${SLIDE} ${iconOnly ? "pl-[13px]" : "pl-[50px]"}`}>
          {action ? <ActionButton action={action} onClick={() => pushNav(action.href)} iconOnly={iconOnly} /> : null}
        </div>

        <div className="relative h-[73px] shrink-0 border-t border-white/10 bg-gradient-to-r from-[#452e7d] to-[#241a5c]">
          {accountMenuOpen ? (
            <>
              <div className="fixed inset-0" onClick={() => setAccountMenuOpen(false)} aria-hidden />
              <div id="sidebar-account-menu" className="hrms-popup absolute bottom-[calc(100%+6px)] left-4 w-[206px] p-1.5">
                {account.links.map(({ label, icon: Icon, href }) => (
                  <button key={href} type="button" onClick={() => pushNav(href)} className="flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-[#0b0b4f] hover:bg-[#f1ecff]">
                    <Icon className="text-[13px] text-[#5a34cb]" aria-hidden /> {label}
                  </button>
                ))}
                <button type="button" onClick={openLogoutFromMenu} className="flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-rose-600 hover:bg-rose-50">
                  <MdLogout className="text-[15px]" aria-hidden /> Sign out
                </button>
              </div>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => setAccountMenuOpen((open) => !open)}
            aria-expanded={accountMenuOpen}
            aria-controls="sidebar-account-menu"
            aria-label="Account menu"
            className={`relative flex h-full w-full items-center gap-2.5 overflow-hidden whitespace-nowrap text-left ${SLIDE} ${iconOnly ? "pl-[16.5px]" : "pl-[21px] pr-5"}`}
          >
            <UserAvatar view={false} name={account.name ?? account.email} image={account.image} loading={account.loading} className="h-[47px] w-[47px] rounded-full border-2 border-white text-[19.5px]" />
            <span className={`min-w-0 flex-1 leading-tight text-white ${SLIDE} ${iconOnly ? "opacity-0" : ""}`}>
              <span className="block truncate text-[12px]" title={account.email ?? undefined}>{account.email ?? "Signed in"}</span>
              <span className="mt-1 block truncate text-[11.5px] uppercase tracking-wide text-[#c9c3ea]">{account.role}</span>
            </span>
            <FaChevronDown className={`shrink-0 text-[11.5px] text-white ${SLIDE} ${iconOnly ? "opacity-0" : ""} ${accountMenuOpen ? "rotate-180" : ""}`} aria-hidden />
          </button>
        </div>
      </aside>

      {/* Phone/tablet: app-style bottom tabs. The full menu opens from the header. */}
      <nav
        className="fixed inset-x-0 bottom-0 z-[10040] rounded-t-[24px] border-t border-[#e9e0f2] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(60,40,140,0.12)] backdrop-blur-md [font-family:var(--font-inter),system-ui,sans-serif] lg:hidden"
        aria-label="Primary navigation"
      >
        <div className="mx-auto flex h-[66px] max-w-xl items-stretch px-1.5">
          {tabs.map((item) => {
            const { icon: Icon, href, active: isActive } = item;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => pushNav(href)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 transition-transform active:scale-95 ${isActive ? "text-[#5a34cb]" : "text-[#6a6d8f]"}`}
              >
                <span className={`flex h-[30px] w-[52px] items-center justify-center rounded-full text-[16px] transition-all duration-300 ${
                  isActive ? "bg-gradient-to-r from-[#7145e2] to-[#5a34cb] text-white shadow-[0_4px_10px_rgba(90,52,203,0.35)]" : ""
                }`}>
                  <Icon aria-hidden />
                </span>
                <span className={`w-full truncate text-center text-[11px] leading-[14px] ${isActive ? "font-bold" : "font-medium"}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile drawer: all routes */}
      <div className="lg:hidden" aria-hidden={!mobileMenuOpen}>
        <div
          className={`fixed inset-0 z-[10045] bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            mobileMenuOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }`}
          onClick={closeMobileMenu}
          aria-hidden={!mobileMenuOpen}
        />
        <div
          className={`fixed left-0 top-0 z-[10046] hrms-sidebar flex h-full w-[min(18rem,86vw)] flex-col shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform ${
            mobileMenuOpen
              ? "pointer-events-auto translate-x-0"
              : "pointer-events-none -translate-x-full"
          }`}
          role="dialog"
          aria-modal={mobileMenuOpen}
          aria-label="Navigation menu"
          aria-hidden={!mobileMenuOpen}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 py-4 pl-[22px] pr-4">
            <SidebarBrand onClick={goHome} />
            <button
              type="button"
              onClick={closeMobileMenu}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
              aria-label="Close menu"
            >
              <MdClose className="text-xl" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
            <SidebarNav home={home} groups={groups} note={note} onNavigate={pushNav} />
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            {action ? <ActionButton action={action} onClick={() => pushNav(action.href)} /> : <span />}
            <button
              type="button"
              onClick={openLogoutFromMenu}
              className="flex h-[47px] items-center gap-2 whitespace-nowrap rounded-[20px] px-1 text-[13px] font-medium text-white transition hover:bg-white/10"
            >
              <MdLogout className="text-lg" aria-hidden />
              Sign out
            </button>
          </div>
        </div>
      </div>

      {logoutDialog ? createPortal(logoutDialog, document.body) : null}
    </>
  );
}
