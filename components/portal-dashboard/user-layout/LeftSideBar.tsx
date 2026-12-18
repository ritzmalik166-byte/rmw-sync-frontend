"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useParams, usePathname, useRouter } from "next/navigation";
import { MdCalendarMonth, MdClose, MdLogout, MdMenu } from "react-icons/md";
import { useManagementShellOptional } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import {
  MAX_USER_MOBILE_BOTTOM_SLOTS,
  USER_DASHBOARD_NAV_ITEMS,
  resolveUserDashboardHref,
  userBottomTabShortLabel,
  userDashboardRouteActive,
  userNavIconBadgeCls,
  USER_NAV_CHILDREN,
  USER_SIDEBAR_GROUPS,
} from "@/lib/userDashboardNav";

type TokenUser = { user_email?: string; user_role_name?: string };

const subscribeNoop = () => () => {};

/** Read display info from the JWT payload (no verification needed for UI labels). */
function readTokenUser(token: string | null): TokenUser | null {
  try {
    const part = token?.split(".")[1];
    if (!part) return null;
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as TokenUser;
  } catch {
    return null;
  }
}

const MOBILE_BOTTOM_LIGHT =
  "border-t border-slate-200/90 bg-white/95 text-slate-700 shadow-[0_-1px_0_0_rgba(15,23,42,0.06)] backdrop-blur-md";

function LeftSideBar() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const orgSlug = String(params?.org_id ?? "");
  const managementShell = useManagementShellOptional();
  const appsPanelOpen = managementShell?.appsPanelOpen ?? false;
  const closeAppsPanel = managementShell?.closeAppsPanel;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const token = useSyncExternalStore(
    subscribeNoop,
    () => localStorage.getItem("token"),
    () => null,
  );
  const tokenUser = useMemo(() => readTokenUser(token), [token]);

  const myLeavesHref = resolveUserDashboardHref(
    "/user-dashboard/[org_id]/my-leaves",
    orgSlug,
  );
  const applyLeaveHref = `${myLeavesHref}?apply=1`;

  const bottomNavItems = useMemo(
    () => USER_DASHBOARD_NAV_ITEMS.slice(0, MAX_USER_MOBILE_BOTTOM_SLOTS),
    [],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setMobileMenuOpen(false);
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

  const toggleMobileMenu = useCallback(() => {
    setMobileMenuOpen((open) => {
      const next = !open;
      if (managementShell) {
        managementShell.setAppsPanelOpen(next);
      }
      return next;
    });
  }, [managementShell]);

  const pushNav = useCallback(
    (href: string) => {
      router.push(href);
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

  function openLeaveFromMenu() {
    closeMobileMenu();
    router.push(applyLeaveHref);
  }

  function openLogoutFromMenu() {
    closeMobileMenu();
    setShowLogoutConfirm(true);
  }

  const mobileDrawerItemCls = (active: boolean) =>
    `flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-medium transition-colors duration-150 ${
      active
        ? "bg-sky-50/80 text-[#0077B6]"
        : "text-slate-800 active:bg-slate-50"
    }`;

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
      {/* Desktop (lg+): permanent left sidebar — light, square, compact */}
      <aside
        className="sticky top-0 z-[10012] hidden h-dvh w-[252px] shrink-0 flex-col border-r border-slate-200 bg-white text-slate-600 lg:flex"
        aria-label="Main navigation"
      >
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200 px-5">
          <button type="button" onClick={() => pushNav(resolveUserDashboardHref("/user-dashboard/[org_id]/home", orgSlug))} aria-label="Go to dashboard">
            <img src="/portal/layout/logo.png" alt="Company" className="h-7 w-auto max-w-[150px] object-contain object-left" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 [scrollbar-color:#E2E8F0_transparent] [scrollbar-width:thin]">
          {USER_SIDEBAR_GROUPS.map((group) => {
            const items = group.ids
              .map((id) => USER_DASHBOARD_NAV_ITEMS.find((i) => i.id === id))
              .filter((i): i is NonNullable<typeof i> => Boolean(i));
            if (!items.length) return null;
            return (
              <div key={group.title} className="mb-5">
                <p className="mb-1 px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{group.title}</p>
                {items.map((item) => {
                  const Icon = item.icon;
                  const href = resolveUserDashboardHref(item.href, orgSlug);
                  const isActive = userDashboardRouteActive(pathname, href);
                  const children = USER_NAV_CHILDREN[item.id] ?? [];
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => pushNav(href)}
                        aria-current={isActive ? "page" : undefined}
                        className={`relative flex h-10 w-full items-center gap-3 px-5 text-left text-[14px] font-medium tracking-[0.01em] transition-colors duration-150 ${
                          isActive ? "bg-sky-50 font-semibold text-slate-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        {isActive ? <span className="absolute inset-y-0 left-0 w-[2px] bg-[#008CD3]" aria-hidden /> : null}
                        <Icon className={`shrink-0 text-[18px] ${isActive ? "text-[#008CD3]" : "text-slate-400"}`} aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      </button>
                      {isActive && children.length ? (
                        <div className="pb-1">
                          {children.map((child) => {
                            const childHref = resolveUserDashboardHref(child.href, orgSlug);
                            const childActive = childHref === href ? pathname === href : userDashboardRouteActive(pathname, childHref);
                            return (
                              <button
                                key={child.href}
                                type="button"
                                onClick={() => pushNav(childHref)}
                                className={`flex h-9 w-full items-center gap-2.5 pl-[50px] pr-5 text-left text-[13px] transition-colors ${
                                  childActive ? "font-semibold text-[#0077B6]" : "text-slate-500 hover:text-slate-900"
                                }`}
                              >
                                <span className={`h-1 w-1 ${childActive ? "bg-[#008CD3]" : "bg-slate-300"}`} aria-hidden />
                                {child.label}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-200">
          <button
            type="button"
            onClick={openLeaveFromMenu}
            className="flex h-11 w-full items-center gap-3 px-5 text-[14px] font-semibold text-[#008CD3] transition-colors hover:bg-sky-50 hover:text-[#0077B6]"
          >
            <MdCalendarMonth className="text-[18px]" aria-hidden />
            Apply leave
          </button>
          <div className="flex items-center gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#008CD3] text-[13px] font-bold uppercase text-white">
              {(tokenUser?.user_email ?? "?")[0]}
            </span>
            <button type="button" onClick={() => pushNav(resolveUserDashboardHref("/user-dashboard/[org_id]/my-info", orgSlug))}
              className="min-w-0 flex-1 text-left leading-tight" title="View my info">
              <p className="truncate text-[13px] font-medium text-slate-800 hover:text-[#008CD3]">{tokenUser?.user_email ?? "Signed in"}</p>
              <p className="truncate text-[11.5px] uppercase tracking-[0.1em] text-slate-400">{tokenUser?.user_role_name ?? "employee"}</p>
            </button>
            <button type="button" onClick={openLogoutFromMenu} className="p-1 text-slate-400 transition-colors hover:text-rose-600" aria-label="Sign out" title="Sign out">
              <MdLogout className="text-[18px]" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      {/* Bottom tab bar: quick tabs + Menu */}
      <nav
        className={`fixed bottom-0 left-0 right-0 z-[10040] lg:hidden ${MOBILE_BOTTOM_LIGHT}`}
        style={{
          paddingBottom: "max(10px, env(safe-area-inset-bottom))",
        }}
        aria-label="Primary navigation"
      >
        <div className="mx-auto flex max-w-xl items-stretch">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const href = resolveUserDashboardHref(item.href, orgSlug);
            const isActive = userDashboardRouteActive(pathname, href);
            const theme = isActive;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => pushNav(href)}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 border-r border-slate-100 px-1 py-2 transition-colors duration-200 ${
                  theme ? "text-[#008CD3]" : "text-slate-600"
                }`}
              >
                <span className={userNavIconBadgeCls(item.id, isActive, "sm")}>
                  <Icon className="text-[15px]" aria-hidden />
                </span>
                <span className="line-clamp-2 w-full text-center text-[10px] font-semibold leading-tight">
                  {userBottomTabShortLabel(item)}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={toggleMobileMenu}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 transition-colors duration-200 ${
              mobileMenuOpen ? "text-[#008CD3]" : "text-slate-600"
            }`}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-300 ${
                mobileMenuOpen
                  ? "bg-[#E8F4FB] text-[#008CD3] ring-2 ring-[#008CD3]/15"
                  : "bg-slate-50 text-slate-600"
              }`}
            >
              <span className={`text-[20px] leading-none transition-transform duration-300 ${mobileMenuOpen ? "rotate-90" : ""}`}>
                {mobileMenuOpen ? <MdClose /> : <MdMenu />}
              </span>
            </span>
            <span className="line-clamp-2 w-full text-center text-[10px] font-semibold leading-tight">
              Menu
            </span>
          </button>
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
          className={`fixed left-0 top-0 z-[10046] flex h-full w-[min(20rem,88vw)] flex-col border-r border-slate-200/90 bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform ${
            mobileMenuOpen
              ? "pointer-events-auto translate-x-0"
              : "pointer-events-none -translate-x-full"
          }`}
          role="dialog"
          aria-modal={mobileMenuOpen}
          aria-label="Navigation menu"
          aria-hidden={!mobileMenuOpen}
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-[#F8FAFC] via-white to-[#F0F9FF]/40 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Workspace
              </p>
              <span className="truncate text-sm font-semibold text-slate-900">
                All features
              </span>
            </div>
            <button
              type="button"
              onClick={closeMobileMenu}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 text-slate-600 transition active:scale-95 hover:bg-slate-50"
              aria-label="Close menu"
            >
              <MdClose className="text-xl" />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
            <div className="border-b border-slate-100 px-4 py-4">
              <img
                src="/portal/layout/logo.png"
                alt="Company"
                className="h-8 w-auto max-w-[180px] object-contain object-left"
              />
            </div>
            {USER_DASHBOARD_NAV_ITEMS.map((item, index) => {
              const Icon = item.icon;
              const href = resolveUserDashboardHref(item.href, orgSlug);
              const isActive = userDashboardRouteActive(pathname, href);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pushNav(href)}
                  className={`${mobileDrawerItemCls(isActive)} apps-subitem-enter`}
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <span className={userNavIconBadgeCls(item.id, isActive)}>
                    <Icon className="text-[15px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block">{item.label}</span>
                    <span className="text-[11px] font-normal text-slate-500">
                      {item.description}
                    </span>
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={openLeaveFromMenu}
              className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-medium text-[#008CD3] transition active:bg-sky-50"
            >
              <span className={userNavIconBadgeCls("my-leaves", false)}>
                <MdCalendarMonth className="text-[15px]" aria-hidden />
              </span>
              Apply leave
            </button>
            <button
              type="button"
              onClick={openLogoutFromMenu}
              className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left text-sm font-medium text-rose-600 transition active:bg-rose-50"
            >
              <MdLogout className="shrink-0 text-xl" />
              Sign out
            </button>
          </div>
        </div>
      </div>

      {logoutDialog ? createPortal(logoutDialog, document.body) : null}
    </>
  );
}

export default LeftSideBar;
