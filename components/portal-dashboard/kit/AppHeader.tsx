"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import { Button, Modal, PageHeader } from "@/components/portal-dashboard/kit";
import { leaveSheet } from "@/components/portal-dashboard/kit/useBackToClose";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";

export type HeaderTab = { id: string; label: string; href: string; active: boolean };
type AppHeaderProps = {
  homeHref: string; isHome: boolean; title: string; description?: string; tabs: HeaderTab[];
  /** Chat fills the screen, so it gets no title above it. */
  hideTitle?: boolean;
  search: ReactNode; notifications: ReactNode; settings: ReactNode;
  account: { name: string | null; image: string | null; loading: boolean; role: string; links: { label: string; href: string; icon: SidebarIcon }[] };
};

/** The top bar of both dashboards. Each dashboard passes its own links; the look and the account menu live here. */
export default function AppHeader({ homeHref, isHome, title, description, tabs, hideTitle = false, search, notifications, settings, account }: AppHeaderProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // the row of pages can be wider than the screen, so bring the open one into view
  const strip = useRef<HTMLDivElement>(null);
  const activeTab = tabs.find((t) => t.active)?.id;
  useEffect(() => {
    const box = strip.current, link = box?.querySelector<HTMLElement>("[aria-current=page]");
    if (box && link) box.scrollLeft += link.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - link.offsetWidth) / 2;
  }, [activeTab]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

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

  const itemCls = "flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-medium transition-colors";
  return (
    <>
      <header className="sticky top-0 z-[10010] w-full border-b border-hr-line bg-white pt-[env(safe-area-inset-top)] text-hr-ink lg:relative">
        <div className="flex h-14 items-center md:h-[60px] justify-between gap-2 px-3 sm:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {isHome ? null : (
              <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push(homeHref))} aria-label="Back" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-hr-text md:hidden">
                <ArrowLeft size={20} strokeWidth={1.8} aria-hidden />
              </button>
            )}
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 whitespace-nowrap text-[13px]">
              {isHome ? null : <><Link href={homeHref} className="text-hr-muted hover:text-hr-primary max-md:hidden">Home</Link><span className="text-hr-muted max-md:hidden" aria-hidden>/</span></>}
              <span aria-current="page" className="truncate font-semibold max-md:text-[16px]">{title}</span>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            {search}
            {notifications}
            <div className="max-md:hidden">{settings}</div>
            <div className="relative ml-1">
              <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Account menu" className="flex items-center gap-2 rounded-lg p-1 text-left transition-colors hover:bg-hr-fill">
                <UserAvatar view={false} initials={2} name={account.name} image={account.image} loading={account.loading} className="h-[34px] w-[34px] rounded-full !bg-[#1b3a5e] text-[12px] !text-white" />
                <span className="hidden max-w-[150px] pr-1 text-[12px] leading-4 xl:block">
                  <span className="block truncate font-semibold">{account.name ?? "Signed in"}</span>
                  <span className="block truncate text-hr-muted">{account.role}</span>
                </span>
              </button>
              {menuOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden />
                  <div className="notifications-panel-enter hrms-popup absolute right-0 top-[calc(100%+8px)] z-20 w-60 p-1.5">
                    {account.links.map(({ label, href, icon: Icon }) => (
                      <Link key={href} href={href} onClick={() => setMenuOpen(false)} className={`${itemCls} hover:bg-hr-fill`}><Icon className="text-[16px] text-hr-muted" aria-hidden /> {label}</Link>
                    ))}
                    <button type="button" onClick={() => { setMenuOpen(false); setConfirming(true); }} className={`${itemCls} text-hr-absent-ink hover:bg-hr-absent-soft`}><LogOut size={16} strokeWidth={1.8} aria-hidden /> Sign out</button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
        {tabs.length > 1 ? (
          <nav aria-label={`${title} pages`} className="border-t border-hr-hairline px-3 sm:px-5 lg:px-6">
            <div ref={strip} className="flex gap-6 overflow-x-auto [scrollbar-width:none]">
              {tabs.map((t) => (
                <Link key={t.id} href={t.href} aria-current={t.active ? "page" : undefined}
                  className={`flex h-11 shrink-0 items-center px-1 text-[13px] font-semibold transition-colors focus-visible:-outline-offset-2 ${t.active ? "text-hr-primary shadow-[inset_0_-2px_0_var(--color-hr-primary)]" : "text-hr-text hover:text-hr-ink"}`}>{t.label}</Link>
              ))}
            </div>
          </nav>
        ) : null}
      </header>
      {isHome || hideTitle ? null : <div className="hidden px-6 pt-5 lg:block"><PageHeader title={title} description={description} /></div>}
      <SignOutDialog open={confirming} onClose={() => setConfirming(false)} onConfirm={signOut} />
    </>
  );
}

export function SignOutDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Sign out?" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" onClick={onConfirm}>Sign out</Button></>}>
      You will need to sign in again to open the portal.
    </Modal>
  );
}
