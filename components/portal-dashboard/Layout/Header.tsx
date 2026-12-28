"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { FaBuilding, FaHouse, FaLeaf, FaRightFromBracket, FaUser, FaUsers } from "react-icons/fa6";
import HeaderNotificationsPanel from "@/components/portal-dashboard/Layout/HeaderNotificationsPanel";
import { useManagementDashboardContext } from "@/components/portal-dashboard/Layout/ManagementDashboardContext";
import { useManagementShell, type ShellNavSection } from "@/components/portal-dashboard/Layout/ManagementShellContext";
import { useEmployeeProfile } from "@/components/portal-dashboard/user-layout/EmployeeProfileContext";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import UserHeaderFeatureSearch from "@/components/portal-dashboard/user-layout/UserHeaderFeatureSearch";
import { SettingsMenu } from "@/components/portal-dashboard/user-layout/UserHeaderSettings";
import { activeTeamAssignments, displayTeamTitle, fetchEmployeeTeamAssignments, teamGroupHref, type EmployeeTeamAssignment } from "@/lib/employeeTeams";
import { buildManagementDashboardNavTiles } from "@/lib/managementDashboardNav";
import { isCurrentUserOrgAdmin } from "@/lib/orgAdminAccess";

const TILES: Record<string, string> = {
  "manage-organization-information": "bg-[#ece5ff] text-[#5a34cb]",
  "employees-features-management": "bg-[#ffe6c4] text-[#c85a00]",
  "dashboard-management": "bg-[#deecfd] text-[#0b62c8]",
  rules: "bg-[#ece5ff] text-[#5a34cb]",
};

const under = (pathname: string, path?: string) => Boolean(path) && (pathname === path || pathname.startsWith(`${path}/`));

/** Section of the open page: the longest matching path wins. */
function findSection(sections: ShellNavSection[], pathname: string) {
  let best: ShellNavSection | undefined;
  let length = 0;
  for (const s of sections) {
    for (const p of [s.path, ...s.children.map((c) => c.path)]) {
      if (p && p.length > length && under(pathname, p)) {
        length = p.length;
        best = s;
      }
    }
  }
  return best;
}

/** Title for pages that are not in any menu, such as a team page. */
function titleFromPath(pathname: string) {
  const word = pathname.split("/").filter((p) => p && !/^\d+$/.test(p)).at(-1) ?? "";
  const text = word.replace(/-/g, " ");
  return text ? text[0].toUpperCase() + text.slice(1) : "";
}

/** The person's own teams; loaded when the Settings popup opens. */
function TeamLinks({ orgId, onOpen }: { orgId: string; onOpen: () => void }) {
  const [teams, setTeams] = useState<EmployeeTeamAssignment[]>([]);
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    let cancelled = false;
    fetchEmployeeTeamAssignments(orgId, token)
      .then((r) => !cancelled && setTeams(activeTeamAssignments(r.teams)))
      .catch(() => { /* the other links still work */ });
    return () => { cancelled = true; };
  }, [orgId]);
  if (!teams.length) return null;
  return (
    <nav className="border-t border-[#e9e0ee] p-2.5" aria-label="My teams">
      <p className="px-3 pb-1 pt-0.5 text-[11.5px] font-semibold text-[#5a34cb]">My teams</p>
      {teams.map((t) => (
        <Link key={String(t.id ?? t.team_id)} href={teamGroupHref(orgId, t.team_id)} onClick={onOpen} className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-[#f3eefb]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#deecfd] text-[14px] text-[#0b62c8]" aria-hidden><FaUsers /></span>
          <span className="min-w-0 truncate text-[13px] font-semibold text-[#0b0b4f]">{displayTeamTitle(t.team_name)}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Header of the admin / HR / manager dashboard, in the same design as the employee one. */
export default function Header() {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const orgId = String(useParams()?.org_id ?? "");
  const base = `/dashboard/${orgId}`;
  const homeHref = orgId ? `${base}/home` : "/";
  const { appsPanelOpen, toggleAppsPanel, navSections } = useManagementShell();
  const user = useManagementDashboardContext()?.user;
  const profile = useEmployeeProfile();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const name = profile.name ?? user?.user_name?.trim() ?? null;
  const firstName = name?.split(/\s+/)[0];
  const isHome = pathname === homeHref;
  const section = findSection(navSections, pathname);
  const title = section?.name ?? (isHome ? "Dashboard" : titleFromPath(pathname));
  const subLinks = section && section.children.length > 1 ? section.children : [];
  const activeSub = subLinks.filter((c) => under(pathname, c.path)).sort((a, b) => b.path!.length - a.path!.length)[0]?.id;
  // phones: the strip of pages is wider than the screen, so bring the open one into view
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = strip.current, link = box?.querySelector<HTMLElement>("[aria-current=page]");
    if (box && link) box.scrollLeft += link.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - link.offsetWidth) / 2;
  }, [activeSub]);
  const organization = navSections.find((s) => s.id === "manage-organization-information");

  // Only pages this person may open are in navSections, so search can never offer a blocked one.
  const searchEntries = useMemo(() => {
    const open = new Set(navSections.flatMap((s) => [s.path, ...s.children.map((c) => c.path)]));
    const tiles = buildManagementDashboardNavTiles(orgId).filter((t) => open.has(t.href));
    const rules = navSections.find((s) => s.id === "rules");
    return [
      ...tiles.map((t) => ({ id: t.id, title: t.label, subtitle: t.description, href: t.href, icon: t.icon })),
      ...(rules?.path && rules.icon ? [{ id: rules.id, title: rules.name, subtitle: rules.description ?? "", href: rules.path, icon: rules.icon }] : []),
    ];
  }, [navSections, orgId]);

  const settings = navSections.flatMap((s) => (s.inSettings && s.path && s.icon ? [{
    href: s.path, label: s.name, description: s.description ?? "", icon: s.icon, tile: TILES[s.id] ?? TILES.rules, active: s === section,
  }] : []));
  const account = organization?.path ? { href: organization.path, label: "Organization", icon: <FaBuilding /> } : { href: `${base}/my-leaves`, label: "My Leaves", icon: <FaLeaf /> };

  function confirmLogout() {
    try {
      localStorage.removeItem("token");
    } catch {
      /* ignore */
    }
    setShowLogoutConfirm(false);
    router.push("/");
  }

  return (
    <>
      <header className="sticky top-0 z-[10010] w-full border-b border-[#e4dcea] bg-[#fdf3ec]/95 backdrop-blur-lg [font-family:var(--font-inter),system-ui,sans-serif] lg:relative lg:border-0 lg:bg-transparent lg:backdrop-blur-none">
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
              <span className="block truncate text-[15px] font-bold tracking-tight text-[#0b0b4f]">{title}</span>
              {isHome && firstName ? <span className="block truncate text-[11.5px] text-[#4a4d78]">Hi, {firstName} 👋</span> : null}
            </Link>
          </div>

          <div className="hidden min-w-0 pt-[18px] lg:block lg:max-w-[46%] min-[1500px]:max-w-none min-[1500px]:shrink-0">
            <nav className="flex items-center gap-3 whitespace-nowrap text-[12.5px] leading-5 text-[#5c5f82]" aria-label="Breadcrumb">
              <Link href={homeHref} className="hover:text-[#5a34cb]">Home</Link>
              <span aria-hidden>/</span>
              <span className="truncate font-medium text-[#0b0b4f]" aria-current="page">{title}</span>
            </nav>
            <h1 className="mt-1.5 truncate text-[22.5px] font-bold leading-8 tracking-[-0.03em] text-[#0b0b4f]">{title}</h1>
            <p className="mt-0.5 truncate text-[13px] leading-5 text-[#4a4d78]">
              {isHome ? <>Welcome back{firstName ? `, ${firstName}` : ""}! <span aria-hidden>👋</span></> : section?.description}
            </p>
          </div>

          {isHome ? <img src="/portal/employee/art-office.webp" alt="" className="pointer-events-none absolute bottom-0 right-[584px] hidden w-[338px] min-[1500px]:block" /> : null}

          <div className="flex shrink-0 items-center gap-2 lg:min-w-0 lg:flex-1 lg:shrink lg:pt-[21px]">
            <div className="min-w-0 lg:flex-1 lg:pl-6">
              <UserHeaderFeatureSearch entries={searchEntries} hint="Jump to employees, attendance, payroll, and more." />
            </div>
            <div className="lg:ml-5"><HeaderNotificationsPanel /></div>
            <div className="lg:ml-3"><SettingsMenu links={settings} footer={(close) => <TeamLinks orgId={orgId} onOpen={close} />} /></div>
            <div className="relative lg:ml-[18px]">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                aria-label="Account menu"
                className="block rounded-full shadow-[0_4px_12px_rgba(60,45,120,0.25)] transition active:scale-95"
              >
                <UserAvatar view={false} name={name} image={profile.image} loading={!name && profile.loading} className="h-9 w-9 rounded-full border-2 border-white text-[15px] lg:h-[51px] lg:w-[51px] lg:border-[3px] lg:text-[21px]" />
              </button>
              {accountOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setAccountOpen(false)} aria-hidden />
                  <div className="notifications-panel-enter hrms-popup absolute right-0 top-[calc(100%+10px)] z-20 w-56 p-1.5">
                    <Link href={`${base}/my-info`} onClick={() => setAccountOpen(false)} className="flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-[#0b0b4f] hover:bg-[#f1ecff]">
                      <FaUser className="text-[#5a34cb]" aria-hidden /> View profile
                    </Link>
                    <Link href={account.href} onClick={() => setAccountOpen(false)} className="flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-[#0b0b4f] hover:bg-[#f1ecff]">
                      <span className="text-[#5a34cb]" aria-hidden>{account.icon}</span> {account.label}
                    </Link>
                    {isCurrentUserOrgAdmin(user?.user_role_name) ? null : (
                      <Link href={`/user-dashboard/${orgId}/home`} onClick={() => setAccountOpen(false)} className="flex h-9 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-[#0b0b4f] hover:bg-[#f1ecff]">
                        <FaHouse className="text-[#5a34cb]" aria-hidden /> Employee dashboard
                      </Link>
                    )}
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
          <nav className="w-full px-3 pb-2.5 pt-0.5 sm:px-5 lg:pb-4 lg:pl-[34px] lg:pr-6 lg:pt-0" aria-label={`${title} pages`}>
            <div ref={strip} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl border border-[#e0d6ea] bg-white/80 p-1.5 shadow-[0_4px_12px_rgba(88,70,140,0.12),inset_0_1px_0_#fff] [scrollbar-width:none]">
              {subLinks.map((link) => {
                const active = link.id === activeSub;
                return (
                  <Link key={link.id} href={link.path ?? homeHref} aria-current={active ? "page" : undefined}
                    className={`inline-flex h-9 shrink-0 items-center rounded-xl px-3.5 text-[12.5px] font-semibold tracking-[-0.02em] transition focus-visible:outline-2 focus-visible:outline-[#5a34cb] ${active ? "bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)]" : "text-[#23265a] hover:bg-[#ece5ff] hover:text-[#5a34cb]"}`}>
                    {link.name}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>

      {showLogoutConfirm ? (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-[#1b1450]/45 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="header-logout-title">
          <div className="hrms-popup w-full max-w-sm p-5 text-[#0b0b4f]">
            <h2 id="header-logout-title" className="text-[16px] font-bold tracking-[-0.02em]">Sign out?</h2>
            <p className="mt-1.5 text-[13px] text-[#4a4d78]">You will need to sign in again to open the portal.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowLogoutConfirm(false)} className="h-9 rounded-xl border border-[#ddd3e8] bg-white px-4 text-[13px] font-semibold transition hover:border-[#5a34cb] hover:text-[#5a34cb]">Cancel</button>
              <button type="button" onClick={confirmLogout} className="h-9 rounded-xl bg-[#e0193f] px-4 text-[13px] font-semibold text-white transition hover:brightness-110">Sign out</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
