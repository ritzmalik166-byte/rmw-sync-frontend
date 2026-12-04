"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { NAV_SECTIONS } from "@/components/website/landing/data";
import { getMe, type ApiError } from "@/services/auth";

const ADMIN_ORGS_SESSION_KEY = "admin_org_data";
const NAVBAR_AUTH_CACHE_KEY = "navbar_auth_cache_v1";

type DashboardType = "management" | "employee";

type CachedNavbarAuth = {
  isAuthenticated: boolean;
  role: string;
  orgId: string | null;
  dashboardType: DashboardType;
};

type Role = "admin" | "hr" | "manager" | "employee" | "";

function toRole(value: unknown): Role {
  const role = String(value || "").trim().toLowerCase();
  if (role === "admin" || role === "hr" || role === "manager" || role === "employee") {
    return role;
  }
  return "";
}

function pickOrgId(result: any): string | null {
  if (Array.isArray(result?.org_details) && result.org_details[0]?.id != null) {
    return String(result.org_details[0].id);
  }
  if (result?.org_details?.id != null) {
    return String(result.org_details.id);
  }
  if (result?.organization_id != null) {
    return String(result.organization_id);
  }
  if (result?.data?.org_id != null) {
    return String(result.data.org_id);
  }
  return null;
}

function pickDashboardType(result: any, orgId: string | null): DashboardType {
  const root = String(result?.dashboard_type || "").trim().toLowerCase();
  if (root === "management" || root === "employee") {
    return root;
  }

  if (orgId && Array.isArray(result?.org_details)) {
    const match = result.org_details.find(
      (org: { id?: string | number; dashboard_type?: string }) =>
        String(org?.id) === orgId,
    );
    const fromOrg = String(match?.dashboard_type || "").trim().toLowerCase();
    if (fromOrg === "management" || fromOrg === "employee") {
      return fromOrg;
    }
  }

  if (result?.org_details && !Array.isArray(result.org_details)) {
    const fromSingle = String(result.org_details.dashboard_type || "")
      .trim()
      .toLowerCase();
    if (fromSingle === "management" || fromSingle === "employee") {
      return fromSingle;
    }
  }

  return "employee";
}

const PORTAL_ENTRANCE_PATH = "/dashboard";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [auth, setAuth] = useState<CachedNavbarAuth>({
    isAuthenticated: false,
    role: "",
    orgId: null,
    dashboardType: "employee",
  });
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const pathname = usePathname();
  const isHome = pathname === "/";

  useEffect(() => {
    let isMounted = true;

    const syncAuthState = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        if (isMounted) {
          sessionStorage.removeItem(NAVBAR_AUTH_CACHE_KEY);
          sessionStorage.removeItem(ADMIN_ORGS_SESSION_KEY);
          setAuth({ isAuthenticated: false, role: "", orgId: null, dashboardType: "employee" });
          setIsAuthLoading(false);
        }
        return;
      }

      const cached = sessionStorage.getItem(NAVBAR_AUTH_CACHE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as CachedNavbarAuth;
          if (isMounted) {
            setAuth({
              isAuthenticated: Boolean(parsed?.isAuthenticated),
              role: toRole(parsed?.role),
              orgId: parsed?.orgId ? String(parsed.orgId) : null,
              dashboardType:
                parsed?.dashboardType === "management" ? "management" : "employee",
            });
            setIsAuthLoading(false);
          }
          // Still call getMe below so auth stays fresh and expired tokens are cleared.
        } catch {
          sessionStorage.removeItem(NAVBAR_AUTH_CACHE_KEY);
        }
      }

      try {
        const result: any = await getMe(token);
        if (!isMounted) {
          return;
        }

        const resolvedUserId = result?.admin_details?.id ?? result?.user_details?.id;
        if (resolvedUserId !== undefined && resolvedUserId !== null) {
          localStorage.setItem("user_id", String(resolvedUserId));
        }

        const role = toRole(result?.role ?? result?.data?.user_role ?? result?.data?.role_name);
        const orgId = pickOrgId(result);
        const dashboardType = pickDashboardType(result, orgId);
        if (orgId) {
          localStorage.setItem("org_id", orgId);
        }
        localStorage.setItem("dashboard_type", dashboardType);
        const nextAuth: CachedNavbarAuth = {
          isAuthenticated: Boolean(result?.success) && Boolean(role),
          role,
          orgId,
          dashboardType,
        };
        setAuth(nextAuth);
        sessionStorage.setItem(NAVBAR_AUTH_CACHE_KEY, JSON.stringify(nextAuth));
        setIsAuthLoading(false);
        if (role === "admin" && Array.isArray(result?.org_details) && result.org_details.length > 0) {
          sessionStorage.setItem(
            ADMIN_ORGS_SESSION_KEY,
            JSON.stringify({
              user_role: role,
              org_details: result.org_details,
            }),
          );
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const apiError = error as ApiError;
        if (apiError.status === 401 || apiError.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("org_id");
          localStorage.removeItem("user_id");
          sessionStorage.removeItem(ADMIN_ORGS_SESSION_KEY);
          sessionStorage.removeItem(NAVBAR_AUTH_CACHE_KEY);
          localStorage.removeItem("dashboard_type");
          setAuth({ isAuthenticated: false, role: "", orgId: null, dashboardType: "employee" });
        }
        setIsAuthLoading(false);
      }
    };

    syncAuthState();

    return () => {
      isMounted = false;
    };
  }, []);

  // Scroll state + active section (scroll-spy) for the single-page landing.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isHome || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    NAV_SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [isHome]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const actions = useMemo((): { label: string; href: string; primary?: boolean }[] => {
    if (isAuthLoading) return [];
    if (auth.isAuthenticated && auth.role === "admin") {
      return [{ label: "Admin Panel", href: "/portal", primary: true }];
    }
    if (auth.isAuthenticated && (auth.role === "hr" || auth.role === "manager" || auth.role === "employee")) {
      return [
        {
          label: auth.dashboardType === "management" ? "Team Portal" : "My Portal",
          href: PORTAL_ENTRANCE_PATH,
          primary: true,
        },
      ];
    }
    return [
      { label: "Login", href: "/login" },
      { label: "Get started", href: "/register?plan=basic", primary: true },
    ];
  }, [auth, isAuthLoading]);

  // Transparent over the dark hero; frosted white once scrolled or on inner pages.
  const solid = scrolled || !isHome || isOpen;
  const linkBase = "text-slate-600 hover:text-ink";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        solid ? "border-b border-slate-200/70 bg-white/85 shadow-[0_8px_30px_-12px_rgba(16,12,60,0.18)] backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/#home" className="flex items-center gap-2.5" onClick={() => setIsOpen(false)}>
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-2 font-display text-base font-bold text-white shadow-lg shadow-brand/40">
            R
          </span>
          <span className={`font-display text-lg font-semibold tracking-tight text-ink`}>
            RMW<span className="lp-gradient-text">Sync</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_SECTIONS.map((s) => {
            const active = isHome && activeId === s.id;
            return (
              <a
                key={s.id}
                href={`/#${s.id}`}
                className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition ${
                  active ? "bg-brand/10 text-brand" : linkBase
                }`}
              >
                {s.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isAuthLoading ? <span className={`h-9 w-28 animate-pulse rounded-xl bg-slate-100`} /> : null}
          {actions.map((a) =>
            a.primary ? (
              <Link
                key={a.href}
                href={a.href}
                className="rounded-xl bg-gradient-to-r from-brand to-brand-2 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5"
              >
                {a.label}
              </Link>
            ) : (
              <Link key={a.href} href={a.href} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${linkBase}`}>
                {a.label}
              </Link>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl lg:hidden bg-slate-100 text-ink`}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
        >
          <span className={`absolute h-0.5 w-5 rounded bg-current transition ${isOpen ? "rotate-45" : "-translate-y-1.5"}`} />
          <span className={`absolute h-0.5 w-5 rounded bg-current transition ${isOpen ? "opacity-0" : ""}`} />
          <span className={`absolute h-0.5 w-5 rounded bg-current transition ${isOpen ? "-rotate-45" : "translate-y-1.5"}`} />
        </button>
      </div>

      <div
        className={`overflow-hidden border-t border-slate-100 bg-white transition-all duration-300 lg:hidden ${
          isOpen ? "max-h-[85vh] opacity-100" : "max-h-0 border-transparent opacity-0"
        }`}
      >
        <nav className="space-y-1 px-4 py-4">
          {NAV_SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`/#${s.id}`}
              onClick={() => setIsOpen(false)}
              className={`block rounded-xl px-4 py-3 text-base font-medium ${
                isHome && activeId === s.id ? "bg-brand/10 text-brand" : "text-ink hover:bg-slate-50"
              }`}
            >
              {s.label}
            </a>
          ))}
          <div className="grid gap-2 pt-3">
            {actions.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                onClick={() => setIsOpen(false)}
                className={`rounded-xl px-4 py-3 text-center text-sm font-semibold ${
                  a.primary ? "bg-gradient-to-r from-brand to-brand-2 text-white" : "bg-slate-100 text-ink"
                }`}
              >
                {a.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
