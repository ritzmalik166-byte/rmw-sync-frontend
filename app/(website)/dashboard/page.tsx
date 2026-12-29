"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Loader } from "../_components/ui";
import { getMe, type ApiError } from "@/services/auth";

const USER_DASHBOARD_CACHE_KEY = "website_dashboard_data_v1";

type UserInfo = {
  id?: number | string;
  user_name?: string;
  user_email?: string;
  user_phone?: string;
  created_at?: string;
};

type OrgInfo = {
  id: number | string;
  org_name?: string;
  org_email?: string;
  org_phone?: string;
  owner_id?: number | string;
  created_at?: string;
  dashboard_type?: DashboardType;
};

type DashboardType = "management" | "employee";

type DashboardPayload = {
  role: string;
  user: UserInfo | null;
  organizations: OrgInfo[];
  dashboardType: DashboardType;
};

function normalizeOrganizations(orgDetails: unknown): OrgInfo[] {
  if (Array.isArray(orgDetails)) {
    return orgDetails.filter((o) => o && (o as OrgInfo).id != null) as OrgInfo[];
  }
  if (orgDetails && (orgDetails as OrgInfo).id != null) {
    return [orgDetails as OrgInfo];
  }
  return [];
}

function resolveOrgDashboardType(org: OrgInfo, fallback: DashboardType): DashboardType {
  const fromOrg = String(org.dashboard_type ?? "").trim().toLowerCase();
  if (fromOrg === "management" || fromOrg === "employee") {
    return fromOrg;
  }
  return fallback;
}

function buildOrgHomeHref(orgId: string | number, dashboardType: DashboardType): string {
  return dashboardType === "management"
    ? `/dashboard/${orgId}/home`
    : `/user-dashboard/${orgId}/home`;
}

function dashboardTypeLabel(dashboardType: DashboardType): string {
  return dashboardType === "management" ? "Management dashboard" : "Employee dashboard";
}

export default function WebsiteDashboardPage() {
  const router = useRouter();
  const [payload, setPayload] = useState<DashboardPayload>({
    role: "",
    user: null,
    organizations: [],
    dashboardType: "employee",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const cachedRaw = sessionStorage.getItem(USER_DASHBOARD_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as DashboardPayload;
          if (isMounted && Array.isArray(cached.organizations)) {
            if (cached.role === "admin") {
              router.replace("/portal");
              return;
            }
            setPayload(cached);
            setIsLoading(false);
          }
        }
      } catch {
        sessionStorage.removeItem(USER_DASHBOARD_CACHE_KEY);
      }

      try {
        const result: any = await getMe(token);
        if (!isMounted) return;

        const role = String(result?.role || result?.data?.user_role || "").toLowerCase();
        if (role === "super_admin") {
          router.replace("/super-admin-panel");
          return;
        }
        if (role === "admin") {
          router.replace("/portal");
          return;
        }

        const user = (result?.admin_details ?? result?.user_details ?? null) as UserInfo | null;
        const organizations = normalizeOrganizations(result?.org_details);
        const rootDashboard = String(result?.dashboard_type || "").trim().toLowerCase();
        const dashboardType: DashboardType =
          rootDashboard === "management" ? "management" : "employee";

        const resolvedUserId = result?.admin_details?.id ?? result?.user_details?.id;
        if (resolvedUserId !== undefined && resolvedUserId !== null) {
          localStorage.setItem("user_id", String(resolvedUserId));
        }

        const nextPayload: DashboardPayload = { role, user, organizations, dashboardType };
        localStorage.setItem("dashboard_type", dashboardType);
        if (organizations[0]?.id != null) {
          localStorage.setItem("org_id", String(organizations[0].id));
        }
        setPayload(nextPayload);
        sessionStorage.setItem(USER_DASHBOARD_CACHE_KEY, JSON.stringify(nextPayload));
        setIsLoading(false);
      } catch (error) {
        const apiError = error as ApiError;
        if (apiError.status === 401 || apiError.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("org_id");
          localStorage.removeItem("user_id");
          localStorage.removeItem("dashboard_type");
          sessionStorage.removeItem(USER_DASHBOARD_CACHE_KEY);
          router.replace("/login");
          return;
        }

        if (isMounted) {
          setErrorMessage("Unable to load your portal entrance right now.");
          setIsLoading(false);
        }
      }
    };

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const portalTitle = useMemo(() => {
    if (payload.dashboardType === "management") return "Team portal";
    return "My portal";
  }, [payload.dashboardType]);

  const portalSubtitle = useMemo(() => {
    if (payload.role === "hr") return "Review your organization details before entering the management workspace.";
    if (payload.role === "manager") return "Review your organization details before entering the management workspace.";
    if (payload.role === "employee") return "Review your organization details before entering your employee workspace.";
    return "Review your organization details before continuing.";
  }, [payload.role]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader text="Loading your portal…" />
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="on-dark rounded-2xl night p-6 sm:p-10">
        <p className="t-sm">{portalTitle}</p>
        <h1 className="t-h1 mt-2">
          Welcome back, {payload.user?.user_name || "User"}
        </h1>
        <p className="t-body mt-3 max-w-2xl">{portalSubtitle}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="inline-flex items-center t-sm rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white capitalize">
            Role: {payload.role || "—"}
          </span>
          <span className="inline-flex items-center t-sm rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white">
            {dashboardTypeLabel(payload.dashboardType)}
          </span>
          <span className="inline-flex items-center t-sm rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white">
            {payload.organizations.length} Organization
            {payload.organizations.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 t-sm text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <article className="card p-5 sm:p-6 self-start">
          <h2 className="t-h3">
            Your profile
          </h2>
          <div className="mt-4 space-y-3 t-sm">
            <p>
              <span className="font-medium text-[var(--ink)]">Name:</span>{" "}
              {payload.user?.user_name || "—"}
            </p>
            <p>
              <span className="font-medium text-[var(--ink)]">Email:</span>{" "}
              {payload.user?.user_email || "—"}
            </p>
            <p>
              <span className="font-medium text-[var(--ink)]">Phone:</span>{" "}
              {payload.user?.user_phone || "—"}
            </p>
            <p>
              <span className="font-medium text-[var(--ink)]">Member since:</span>{" "}
              {payload.user?.created_at
                ? new Date(payload.user.created_at).toLocaleDateString()
                : "—"}
            </p>
          </div>
        </article>

        <div className="space-y-4">
          <div>
            <h2 className="t-h3">Your companies</h2>
            <p className="mt-1 t-sm">
              Select an organization to enter your {payload.dashboardType === "management" ? "management" : "employee"} dashboard.
            </p>
          </div>

          {payload.organizations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--field)] bg-white px-4 py-8 text-center t-sm">
              No organization found for this account.
            </div>
          ) : (
            payload.organizations.map((org) => {
              const orgDashboardType = resolveOrgDashboardType(org, payload.dashboardType);
              const enterHref = buildOrgHomeHref(org.id, orgDashboardType);

              return (
                <article
                  key={String(org.id)}
                  className="card p-5 sm:p-6"
                >
                  <div className="relative z-10 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="t-sm">
                          Company #{String(org.id)}
                        </p>
                        <h3 className="mt-1 t-h3">
                          {org.org_name || `Company #${String(org.id)}`}
                        </h3>
                      </div>
                      <span
                        className={`t-sm rounded-md px-2 py-0.5 font-medium ${
                          orgDashboardType === "management"
                            ? "bg-sky-50 text-sky-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {orgDashboardType === "management" ? "Management" : "Employee"}
                      </span>
                    </div>

                    <div className="space-y-2 t-sm">
                      <p>
                        <span className="font-medium text-[var(--ink)]">Email:</span>{" "}
                        {org.org_email || "—"}
                      </p>
                      <p>
                        <span className="font-medium text-[var(--ink)]">Phone:</span>{" "}
                        {org.org_phone || "—"}
                      </p>
                      <p>
                        <span className="font-medium text-[var(--ink)]">Created:</span>{" "}
                        {org.created_at
                          ? new Date(org.created_at).toLocaleDateString()
                          : "—"}
                      </p>
                    </div>

                    <Link
                      href={enterHref}
                      onClick={() => {
                        const dashboardType = orgDashboardType;
                        localStorage.setItem("org_id", String(org.id));
                        localStorage.setItem("dashboard_type", dashboardType);
                        sessionStorage.setItem("org_details", JSON.stringify(org));
                      }}
                      className="btn btn-primary w-full"
                    >
                      Enter {orgDashboardType === "management" ? "Management" : "Employee"} Dashboard
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
