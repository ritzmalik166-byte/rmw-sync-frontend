"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Loader } from "../_components/ui";
import { getMe, type ApiError } from "@/services/auth";

const ADMIN_ORGS_SESSION_KEY = "admin_org_data";

type Organization = {
  id: number;
  org_name: string;
  owner_id: number;
  org_email: string;
  org_phone: string;
  created_at?: string;
};

type SessionAdminData = {
  user_role: string;
  org_details: Organization[];
};

export default function AdminPortalPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadAdminData = async () => {
      try {
        const cachedDataRaw = sessionStorage.getItem(ADMIN_ORGS_SESSION_KEY);
        if (cachedDataRaw) {
          const cachedData = JSON.parse(cachedDataRaw) as SessionAdminData;
          const isAdmin = (cachedData.user_role || "").toLowerCase() === "admin";
          const hasOrganizations =
            Array.isArray(cachedData.org_details) && cachedData.org_details.length > 0;

          if (isAdmin && hasOrganizations) {
            if (isMounted) {
              setOrganizations(cachedData.org_details);
              setIsLoading(false);
            }
            return;
          }
        }

        const token = localStorage.getItem("token");
        if (!token) {
          router.replace("/login");
          return;
        }

        const result = await getMe(token);
        // /api/auth/get-me returns role + org_details at the top level; keep data.* as fallback.
        const userRole = String(
          result.role || result.data?.user_role || result.data?.role_name || "",
        )
          .trim()
          .toLowerCase();

        if (userRole === "super_admin") {
          router.replace("/super-admin-panel");
          return;
        }

        const rawOrgDetails = Array.isArray(result.org_details)
          ? result.org_details
          : Array.isArray(result.data?.org_details)
            ? result.data.org_details
            : [];
        const orgDetails = rawOrgDetails as unknown as Organization[];

        if (userRole !== "admin" || orgDetails.length === 0) {
          if (isMounted) {
            setErrorMessage("Admin organizations not found.");
            setIsLoading(false);
          }
          return;
        }

        sessionStorage.setItem(
          ADMIN_ORGS_SESSION_KEY,
          JSON.stringify({ user_role: userRole, org_details: orgDetails }),
        );

        if (isMounted) {
          setOrganizations(orgDetails);
          setIsLoading(false);
        }
      } catch (error) {
        const apiError = error as ApiError;
        if (apiError.status === 401 || apiError.status === 403) {
          localStorage.removeItem("token");
          sessionStorage.removeItem(ADMIN_ORGS_SESSION_KEY);
          router.replace("/login");
          return;
        }

        if (isMounted) {
          setErrorMessage("Unable to load admin organizations right now.");
          setIsLoading(false);
        }
      }
    };

    loadAdminData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const totalOrganizations = useMemo(() => organizations.length, [organizations.length]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader text="Loading admin panel…" />
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="on-dark rounded-2xl night p-6 sm:p-10">
        <p className="t-sm">Admin Portal</p>
        <h1 className="t-h1 mt-2">Manage Your Organizations</h1>
        <p className="t-body mt-3 max-w-2xl">
          Centralized access to all organizations you own. Select one organization to enter and
          continue managing attendance, users, and roles.
        </p>
        <div className="mt-6 inline-flex items-center t-sm rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white">
          {totalOrganizations} Organization{totalOrganizations === 1 ? "" : "s"}
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 t-sm text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {organizations.map((organization) => (
          <article
            key={organization.id}
            className="card p-5 sm:p-6"
          >
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="t-sm">
                    Company #{organization.id}
                  </p>
                  <h2 className="mt-1 t-h3">{organization.org_name}</h2>
                </div>
                <span className="t-sm rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                  Active
                </span>
              </div>

              <div className="space-y-2 t-sm">
                <p>
                  <span className="font-medium text-[var(--ink)]">Email:</span> {organization.org_email}
                </p>
                <p>
                  <span className="font-medium text-[var(--ink)]">Phone:</span> {organization.org_phone}
                </p>
                <p>
                  <span className="font-medium text-[var(--ink)]">Owner ID:</span> {organization.owner_id}
                </p>
                <p>
                  <span className="font-medium text-[var(--ink)]">Created:</span>{" "}
                  {organization.created_at
                    ? new Date(organization.created_at).toLocaleString()
                    : "N/A"}
                </p>
              </div>

              <Link
                href={`/dashboard/${organization.id}/home`}
                className="btn btn-primary w-full"
              >
                Enter Organization
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

