"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { LayoutGrid, LogOut } from "lucide-react";
import HeaderFeatureSearch from "@/components/portal-dashboard/Layout/HeaderFeatureSearch";
import HeaderNotificationsPanel from "@/components/portal-dashboard/Layout/HeaderNotificationsPanel";
import HeaderTeamsPanel from "@/components/portal-dashboard/Layout/HeaderTeamsPanel";
import { useManagementShell } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { btnGhostCls } from "@/components/portal-dashboard/home/dashboardTokens";

function headerIconBtnCls(active = false) {
  return `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 ${
    active
      ? "border-[#008CD3]/30 bg-[#E8F4FB] text-[#008CD3] shadow-sm"
      : "border-slate-200/90 bg-white text-slate-600 hover:border-[#008CD3]/25 hover:bg-sky-50/50 hover:text-[#008CD3]"
  }`;
}

function Header() {
  const router = useRouter();
  const params = useParams();
  const orgId = String(params?.org_id ?? "");
  const homeHref = orgId ? `/dashboard/${orgId}/home` : "/";
  const { appsPanelOpen, toggleAppsPanel, navSections } = useManagementShell();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const pathname = usePathname() ?? "";

  // Section of the current route (longest matching path) for the title and sub-page tabs.
  let section: (typeof navSections)[number] | undefined;
  let bestLen = -1;
  for (const s of navSections) {
    for (const p of [s.path, ...s.children.map((c) => c.path)]) {
      if (p && pathname.startsWith(p) && p.length > bestLen) {
        bestLen = p.length;
        section = s;
      }
    }
  }
  const subLinks = section && section.children.length > 1 ? section.children : [];
  let activeSubPath = "";
  for (const c of subLinks) {
    if (c.path && pathname.startsWith(c.path) && c.path.length > activeSubPath.length) activeSubPath = c.path;
  }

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
      <header className="sticky top-0 z-[10010] w-full border-b border-slate-200/80 bg-white/90 shadow-[0_1px_3px_rgba(15,23,42,0.05)] backdrop-blur-lg">
        <div className="mx-auto flex h-14 min-h-14 w-full max-w-[min(100%,1880px)] min-w-0 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleAppsPanel}
              className={headerIconBtnCls(appsPanelOpen)}
              aria-label={appsPanelOpen ? "Close apps menu" : "Open apps menu"}
              aria-expanded={appsPanelOpen}
            >
              <LayoutGrid className="h-[18px] w-[18px]" aria-hidden />
            </button>

            <Link
              href={homeHref}
              className="flex min-h-0 min-w-0 shrink-0 cursor-pointer items-center rounded-xl px-1 py-1 transition-opacity hover:opacity-80 md:max-w-[220px] lg:max-w-[260px]"
              aria-label="Go to home"
            >
              <img
                src="/portal/layout/logo.png"
                alt="Company"
                className="h-8 w-auto max-w-[min(160px,32vw)] shrink-0 object-contain object-left sm:h-9"
              />
            </Link>
          </div>

          {section ? (
            <div className="hidden min-w-0 shrink-0 lg:block">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{section.group}</p>
              <h1 className="truncate text-[15px] font-semibold leading-tight text-slate-900">{section.name}</h1>
            </div>
          ) : null}

          <div className="min-w-0 flex-1">
            <HeaderFeatureSearch />
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <HeaderTeamsPanel />
            <HeaderNotificationsPanel />

            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition-all duration-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95"
              aria-label="Sign out"
            >
              <LogOut className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        </div>
        {subLinks.length ? (
          <nav className="mx-auto flex w-full max-w-[min(100%,1880px)] gap-1 overflow-x-auto px-3 [scrollbar-width:none] sm:px-5 lg:px-6" aria-label={`${section?.name} pages`}>
            {subLinks.map((link) => {
              const active = Boolean(link.path) && link.path === activeSubPath;
              return (
                <Link key={link.id} href={link.path ?? homeHref} aria-current={active ? "page" : undefined}
                  className={`relative shrink-0 px-3 py-2.5 text-[13px] font-medium transition ${active ? "text-[#0077B6]" : "text-slate-500 hover:text-slate-800"}`}>
                  {link.name}
                  {active ? <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#008CD3]" /> : null}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </header>

      {showLogoutConfirm ? (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="header-logout-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xl">
            <h2
              id="header-logout-title"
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
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-rose-700"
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

export default Header;
