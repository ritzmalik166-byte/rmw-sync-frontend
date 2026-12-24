import { Suspense } from "react";
import { HomeSkeleton } from "@/components/portal-dashboard/employee-portal/homeUi";
import OrganizationInfo from "@/components/portal-dashboard/organization-info/OrganizationInfo";

export default function ManageOrganizationInformationPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <OrganizationInfo />
    </Suspense>
  );
}
