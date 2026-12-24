"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import AuthShell from "../_components/AuthShell";
import { Input, Loader, Modal } from "../_components/ui";
import { type ApiError, registerUser } from "@/services/auth";

const planLabels: Record<string, string> = {
  basic: "Basic (Free)",
  medium: "Medium (₹499/mo)",
  pro: "Pro (₹999/mo)",
  proplus: "Pro+ (₹1999/mo)",
};

const getUserIdentifier = (payload: {
  id?: string | number;
  user_id?: string | number;
  owner_id?: string | number;
  user?: { id?: string | number; user_id?: string | number; owner_id?: string | number };
}) =>
  payload.owner_id ??
  payload.user_id ??
  payload.id ??
  payload.user?.owner_id ??
  payload.user?.user_id ??
  payload.user?.id;

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPlan = searchParams.get("plan") || "basic";
  const selectedPlanLabel = useMemo(
    () => planLabels[selectedPlan] || planLabels.basic,
    [selectedPlan],
  );

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const result = await registerUser(formData);
      if (result.status !== 200) {
        setErrorMessage("Something went wrong on our side. Please try again in a moment.");
        return;
      }

      const userIdentifier = getUserIdentifier(result);

      if (typeof window !== "undefined" && userIdentifier) {
        sessionStorage.setItem("onboarding_owner_id", String(userIdentifier));
      }

      setShowSuccessModal(true);
    } catch (error) {
      const apiError = error as ApiError;

      if (apiError.status === 409) {
        setErrorMessage("An account with this email already exists. Try logging in instead.");
      } else if (apiError.status === 400) {
        setErrorMessage("Please fill in every field.");
      } else {
        setErrorMessage("Something went wrong on our side. Please try again in a moment.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <AuthShell
        title="Create your account"
        subtitle="Next, you will add your company details."
        panelTitle="Set up attendance and leave in one place"
        points={["Free for up to 10 employees", "Office-only web check-in", "Change your plan or add modules later"]}
        footer={
          <>
            Already have an account?{" "}
            <Link href="/login" className="link">
              Log in
            </Link>
          </>
        }
      >
        <p className="t-sm mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--tint)] px-4 py-3">
          <span>Plan: <b className="text-[var(--ink)]">{selectedPlanLabel}</b></span>
          <Link href="/pricing" className="link">Change</Link>
        </p>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <Input
            label="Full name"
            name="name"
            autoComplete="name"
            value={formData.name}
            onChange={(value) => setFormData((prev) => ({ ...prev, name: value }))}
            required
          />
          <Input
            label="Email"
            name="email"
            autoComplete="email"
            type="email"
            value={formData.email}
            onChange={(value) => setFormData((prev) => ({ ...prev, email: value }))}
            required
          />
          <Input
            label="Password"
            name="password"
            autoComplete="new-password"
            type="password"
            value={formData.password}
            onChange={(value) => setFormData((prev) => ({ ...prev, password: value }))}
            required
          />
          <Input
            label="Phone"
            name="phone"
            autoComplete="tel"
            type="tel"
            value={formData.phone}
            onChange={(value) => setFormData((prev) => ({ ...prev, phone: value }))}
            required
          />

          <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader text="Creating account…" /> : "Create account"}
          </button>
        </form>
      </AuthShell>

      <Modal
        isOpen={showSuccessModal}
        title="Account created"
        message="Next, add your company details to finish setting up."
        buttonLabel="Continue"
        onClose={() => {
          setShowSuccessModal(false);
          router.push("/create-organization");
        }}
      />

      <Modal
        isOpen={Boolean(errorMessage)}
        title="We could not create your account"
        message={errorMessage}
        buttonLabel="Close"
        onClose={() => setErrorMessage("")}
      />
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center"><Loader /></div>}>
      <RegisterPageContent />
    </Suspense>
  );
}
