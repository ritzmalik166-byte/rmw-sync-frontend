"use client";

import { useEffect, useMemo, useState } from "react";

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

export type NavAction = { label: string; href: string; primary?: boolean };

/** Keeps the header's login / portal buttons in step with the stored session. */
export function useNavActions(): { isLoading: boolean; actions: NavAction[]; isAuthenticated: boolean } {
  const [auth, setAuth] = useState<CachedNavbarAuth>({
    isAuthenticated: false,
    role: "",
    orgId: null,
    dashboardType: "employee",
  });
  const [isAuthLoading, setIsAuthLoading] = useState(true);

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

  const actions = useMemo((): NavAction[] => {
    if (isAuthLoading) return [];
    if (auth.isAuthenticated && auth.role === "admin") {
      return [{ label: "Admin panel", href: "/portal", primary: true }];
    }
    if (auth.isAuthenticated && (auth.role === "hr" || auth.role === "manager" || auth.role === "employee")) {
      return [
        {
          label: auth.dashboardType === "management" ? "Team portal" : "My portal",
          href: PORTAL_ENTRANCE_PATH,
          primary: true,
        },
      ];
    }
    return [
      { label: "Log in", href: "/login" },
    ];
  }, [auth, isAuthLoading]);

  return { isLoading: isAuthLoading, actions, isAuthenticated: auth.isAuthenticated };
}
