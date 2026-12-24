"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Input, Loader, Modal } from "../_components/ui";
import { type ApiError } from "@/services/auth";
import { createOrganization } from "@/services/organization";

function CreateOrganizationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orgData, setOrgData] = useState({
    organization_name: "",
    organization_email: "",
    organization_phone: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const ownerId = useMemo(() => {
    const ownerFromQuery = searchParams.get("owner_id");
    const ownerFromLocalStorage =
      typeof window !== "undefined" ? localStorage.getItem("user_id") : null;
    const ownerFromSession =
      typeof window !== "undefined" ? sessionStorage.getItem("onboarding_owner_id") : null;
    return ownerFromQuery || ownerFromLocalStorage || ownerFromSession || "";
  }, [searchParams]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    if (!ownerId) {
      setErrorMessage("We could not find your account. Please register or log in again.");
      setIsSubmitting(false);
      return;
    }

    try {
      await createOrganization({
        organization_name: orgData.organization_name,
        owner_id: ownerId,
        organization_email: orgData.organization_email,
        organization_phone: orgData.organization_phone,
      });
      setShowSuccessModal(true);
    } catch (error) {
      const apiError = error as ApiError;

      if (apiError.status === 400) {
        setErrorMessage("Please fill in every field.");
      } else if (apiError.status === 404) {
        setErrorMessage("We could not find your account. Please register or log in again.");
      } else {
        setErrorMessage("Something went wrong on our side. Please try again in a moment.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-xl items-center justify-center">
      <section className="card w-full p-5 sm:p-10">
        <h1 className="t-h1">Add your company</h1>
        <p className="t-body mt-2">These details appear on your portal. You can change them later.</p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <Input
            label="Company name"
            name="organization_name"
            value={orgData.organization_name}
            onChange={(value) => setOrgData((prev) => ({ ...prev, organization_name: value }))}
            required
          />
          <Input
            label="Company email"
            name="organization_email"
            type="email"
            value={orgData.organization_email}
            onChange={(value) => setOrgData((prev) => ({ ...prev, organization_email: value }))}
            required
          />
          <Input
            label="Company phone"
            name="organization_phone"
            type="tel"
            value={orgData.organization_phone}
            onChange={(value) => setOrgData((prev) => ({ ...prev, organization_phone: value }))}
            required
          />

          <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader text="Saving…" /> : "Save and continue"}
          </button>
        </form>
      </section>

      <Modal
        isOpen={showSuccessModal}
        title="Your company is ready"
        message="Log in to open your portal and add employees."
        buttonLabel="Continue"
        onClose={() => {
          setShowSuccessModal(false);
          router.push("/");
        }}
      />

      <Modal
        isOpen={Boolean(errorMessage)}
        title="We could not save your company"
        message={errorMessage}
        buttonLabel="Close"
        onClose={() => setErrorMessage("")}
      />
    </div>
  );
}

export default function CreateOrganizationPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center"><Loader /></div>}>
      <CreateOrganizationContent />
    </Suspense>
  );
}
