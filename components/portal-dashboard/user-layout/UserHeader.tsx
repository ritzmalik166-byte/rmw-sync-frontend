"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { FaRightFromBracket, FaTableColumns, FaUser } from "react-icons/fa6";
import UserHeaderNotifications from "@/components/portal-dashboard/user-layout/UserHeaderNotifications";
import UserHeaderSettings from "@/components/portal-dashboard/user-layout/UserHeaderSettings";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import UserHeaderFeatureSearch from "@/components/portal-dashboard/user-layout/UserHeaderFeatureSearch";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { btnGhostCls } from "@/components/portal-dashboard/home/dashboardTokens";
import { useMyAccess } from "@/lib/featureAccess";
import { useStructureAccess } from "@/lib/orgStructure";
import {
  USER_BOTTOM_TABS,
  USER_DASHBOARD_NAV_ITEMS,
  USER_NAV_CHILDREN,
  buildUserFeatureSearchCatalog,
  isNavItemOff,
  resolveUserDashboardHref,
  userDashboardRouteActive,
} from "@/lib/userDashboardNav";

export default function UserHeader() {
  const router = useRouter();
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const homeHref = orgId ? `/user-dashboard/${orgId}/home` : "/";
  const { appsPanelOpen, toggleAppsPanel } = useManagementShell();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const pathname = usePathname();
  const profile = useEmployeeProfile();
  const access = useMyAccess(orgId);
  const firstName = profile.name?.split(/\s+/)[0];

  // Section of the current route (for the page title) and its sub-page links, if any.
  const section = USER_DASHBOARD_NAV_ITEMS.find((item) =>
    userDashboardRouteActive(pathname, resolveUserDashboardHref(item.href, orgId)),
  );
  const sectionHref = section ? resolveUserDashboardHref(section.href, orgId) : "";
  const isHome = section?.id === "dashboard";
  const mayManage = useStructureAccess(orgId)?.can_create ?? false;
  const subLinks = (section ? USER_NAV_CHILDREN[section.id] ?? [] : []).filter((c) => !c.managers || mayManage);

  const searchEntries = useMemo(() => buildUserFeatureSearchCatalog(orgId).filter((e) => !isNavItemOff(e.id, access?.off)), [orgId, access]);

  const confirmLogout = useCallback(() => {
    try {
      localStorage.removeItem("token");
    } catch {
      /* ignore */
    }
    setShowLogoutConfirm(false);
    router.push("/");
  }, [router]);

  return (
    <>
      <header className="sticky top-0 z-[10010] w-full border-b border-[#e4dcea] bg-[#fdf3ec]/95 backdrop-blur-lg [font-family:var(--font-inter),system-ui,sans-serif] lg:static lg:z-20 lg:border-0 lg:bg-transparent lg:backdrop-blur-none">
        <div className="relative flex h-16 w-full min-w-0 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:h-[117px] lg:items-start lg:gap-0 lg:pl-[43px] lg:pr-7">
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleAppsPanel}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#221a59] text-white transition active:scale-95"
              aria-label={appsPanelOpen ? "Close apps menu" : "Open apps menu"}
              aria-expanded={appsPanelOpen}
            >
              <LayoutGrid className="h-[18px] w-[18px]" aria-hidden />
            </button>
            <Link href={homeHref} className="min-w-0 px-1 leading-tight" aria-label="Go to home">
              <span className="block truncate text-[15px] font-bold tracking-tight text-[#0b0b4f]">{(!isHome && USER_BOTTOM_TABS.find((t) => t.id === section?.id)?.label) || section?.label || "RMW HRMS"}</span>
              {isHome && firstName ? <span className="block truncate text-[11.5px] text-[#4a4d78]">Hi, {firstName} 👋</span> : null}
            </Link>
          </div>

          <div className="hidden min-w-0 shrink-0 pt-[18px] lg:block">
            <nav className="flex items-center gap-3 text-[12.5px] leading-5 text-[#5c5f82]" aria-label="Breadcrumb">
              <Link href={homeHref} className="hover:text-[#5a34cb]">Home</Link>
              <span aria-hidden>/</span>
              <span className="font-medium text-[#0b0b4f]" aria-current="page">{section?.label ?? "Page"}</span>
            </nav>
            <h1 className="mt-1.5 truncate text-[22.5px] font-bold leading-8 tracking-[-0.03em] text-[#0b0b4f]">{section?.label ?? ""}</h1>
            <p className="mt-0.5 truncate text-[13px] leading-5 text-[#4a4d78]">
              {isHome ? <>Welcome back{firstName ? `, ${firstName}` : ""}! <span aria-hidden>👋</span></> : section?.description}
            </p>
          </div>

          {isHome ? (
            <>
              <span className="pointer-events-none absolute left-[310px] top-[45px] hidden text-[17px] min-[1700px]:block" aria-hidden>🖐️</span>
              <img src="/portal/employee/art-office.webp" alt="" className="pointer-events-none absolute bottom-0 right-[584px] hidden w-[338px] min-[1500px]:block" />
            </>
          ) : null}

          {section?.id === "tasks-management" ? (
            <img src="/portal/employee/art-tasks.svg" alt="" className="pointer-events-none absolute bottom-0 right-[608px] hidden w-[230px] min-[1280px]:block min-[1440px]:w-[318px]" />
          ) : null}

          {section?.id === "my-salary" ? (
            <img src="/portal/employee/art-salary.svg" alt="" className="pointer-events-none absolute bottom-0 right-[596px] hidden w-[158px] min-[1280px]:block min-[1440px]:right-[600px] min-[1440px]:w-[330px]" />
          ) : null}

          {section?.id === "my-info" ? (
            <img src="/portal/employee/art-profile.svg" alt="" className="pointer-events-none absolute bottom-0 right-[600px] hidden w-[180px] min-[1280px]:block min-[1440px]:w-[318px]" />
          ) : null}

          <div className="flex shrink-0 items-center gap-2 lg:min-w-0 lg:flex-1 lg:shrink lg:pt-[21px]">
            <div className="min-w-0 lg:flex-1 lg:pl-6">
              <UserHeaderFeatureSearch entries={searchEntries} />
            </div>
            <div className="lg:ml-5">
              <UserHeaderNotifications orgId={orgId} />
            </div>
            <div className="lg:ml-3">
              <UserHeaderSettings orgId={orgId} />
            </div>
            <div className="relative lg:ml-[18px]">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-label="Account menu"
                className="block rounded-full shadow-[0_4px_12px_rgba(60,45,120,0.25)] transition active:scale-95"
              >
                <UserAvatar view={false} name={profile.name} image={profile.image} loading={profile.loading} className="h-9 w-9 rounded-full border-2 border-white text-[15px] lg:h-[51px] lg:w-[51px] lg:border-[3px] lg:text-[21px]" />
              </button>
              {accountOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setAccountOpen(false)} aria-hidden />
                  <div className="notifications-panel-enter hrms-popup absolute right-0 top-[calc(100%+10px)] z-20 w-60 p-1.5">
                    <Link href={`/user-dashboard/${orgId}/my-info`} onClick={() => setAccountOpen(false)} className="flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-[#0b0b4f] hover:bg-[#f1ecff]">
                      <FaUser className="text-[#5a34cb]" aria-hidden /> My Info
                    </Link>
                    {access?.dashboard === "management" ? (
                      <Link href={`/dashboard/${orgId}/home`} onClick={() => setAccountOpen(false)} className="flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-[#0b0b4f] hover:bg-[#f1ecff]">
                        <FaTableColumns className="text-[#5a34cb]" aria-hidden /> Management dashboard
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => { setAccountOpen(false); setShowLogoutConfirm(true); }}
                      className="flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <FaRightFromBracket aria-hidden /> Sign out
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
        {subLinks.length ? (
          <div className="relative xl:-mt-5">
            {/* papercraft scene standing on the cards, in the gap between the title and the tabs */}
            {section?.id === "my-team" ? (
              <img src="/portal/employee/art-team.svg" alt="" className={`pointer-events-none absolute bottom-0 hidden min-[1280px]:block ${subLinks.length > 2 ? "right-[480px] w-[340px] min-[1440px]:w-[400px]" : "right-[322px] w-[470px] min-[1440px]:w-[500px]"}`} />
            ) : (
              <img src="/portal/employee/art-attendance.svg" alt="" className="pointer-events-none absolute bottom-0 right-[636px] hidden w-[262px] min-[1440px]:block min-[1600px]:w-[400px]" />
            )}
            <nav className="w-full px-3 pb-2.5 pt-0.5 sm:px-5 lg:pb-4 xl:flex xl:justify-end lg:pl-[34px] lg:pr-6 lg:pt-0" aria-label={`${section?.label} pages`}>
              <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl xl:inline-flex border border-[#e0d6ea] bg-white/80 p-1.5 shadow-[0_4px_12px_rgba(88,70,140,0.12),inset_0_1px_0_#fff]">
                {subLinks.map((link) => {
                  const href = resolveUserDashboardHref(link.href, orgId);
                  const active = href === sectionHref ? pathname === href : userDashboardRouteActive(pathname, href);
                  return (
                    <Link key={link.href} href={href} aria-current={active ? "page" : undefined}
                      className={`inline-flex h-[50px] min-w-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1 text-[11px] font-semibold tracking-[-0.02em] active:scale-[0.97] sm:h-9 sm:flex-row sm:gap-2 sm:text-[13px] transition focus-visible:outline-2 focus-visible:outline-[#5a34cb] lg:gap-2.5 lg:px-5 lg:text-[13px] ${active ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "text-[#23265a] hover:bg-[#ece5ff] hover:text-[#5a34cb]"}`}>
                      <span className={`text-[14px] ${active ? "" : "text-[#5a34cb]"}`} aria-hidden><link.icon /></span>
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      {showLogoutConfirm ? (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-header-logout-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xl">
            <h2
              id="user-header-logout-title"
              className="text-base font-semibold text-slate-900"
            >
              Sign out?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              You will need to sign in again to access the portal.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className={btnGhostCls()}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-rose-700"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
