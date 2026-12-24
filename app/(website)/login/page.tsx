"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import AuthShell from "../_components/AuthShell";
import LoginOtpStep from "../_components/LoginOtpStep";
import { Input, Loader, Modal } from "../_components/ui";
import { type ApiError, getMe, loginUser, type OtpLogin } from "@/services/auth";

const LOGIN_REDIRECT_TO_CREATE_ORG_MESSAGES = new Set([
  "error fetching user role name",
  "user role not found",
  "error fetching user role",
  "user role name not found",
]);

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [otpLogin, setOtpLogin] = useState<OtpLogin | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    let cancelled = false;

    const redirectIfAuthenticated = async () => {
      try {
        const me: any = await getMe(token);
        if (cancelled) return;

        const role = String(me?.role ?? "").trim().toLowerCase();
        if (role === "super_admin") {
          router.replace("/super-admin-panel");
        } else if (role === "admin") {
          router.replace("/portal");
        } else if (role === "hr" || role === "manager" || role === "employee") {
          router.replace("/dashboard");
        }
      } catch {
        // Stay on login when session is invalid.
      }
    };

    void redirectIfAuthenticated();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const openSession = async (token: string) => {
    localStorage.setItem("token", token);

    try {
      const me: any = await getMe(token);
      const role = String(me?.role ?? "").trim().toLowerCase();
      if (role === "super_admin") {
        router.replace("/super-admin-panel");
      } else if (role === "admin") {
        router.replace("/portal");
      } else {
        router.replace("/dashboard");
      }
    } catch {
      router.replace("/dashboard");
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const result = await loginUser(formData);
      if (result.otp_required) {
        setOtpLogin(result);
      } else {
        await openSession(result.token);
      }
    } catch (error) {
      const apiError = error as ApiError;
      const message = (apiError.message || "").trim().toLowerCase();

      if (LOGIN_REDIRECT_TO_CREATE_ORG_MESSAGES.has(message)) {
        const ownerId = apiError.user_id;
        if (typeof window !== "undefined" && ownerId != null && ownerId !== "") {
          sessionStorage.setItem("onboarding_owner_id", String(ownerId));
          localStorage.setItem("user_id", String(ownerId));
        }
        router.replace("/create-organization");
        return;
      }

      if (apiError.status === 401) {
        setErrorMessage("The email or password is not correct. Please check both and try again.");
      } else if (apiError.status === 400) {
        setErrorMessage("Enter both your email and password.");
      } else if (apiError.status === 403) {
        setErrorMessage(apiError.message);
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
        title="Log in to RMW-HR"
        subtitle="Use the email and password for your company account."
        panelTitle="Your team's day, already up to date"
        points={["Today's attendance as people arrive", "Leave and correction requests to review", "Month-end sheet for payroll"]}
        footer={
          <>
            New here?{" "}
            <Link href="/register" className="link">
              Create an account
            </Link>
          </>
        }
      >
        {otpLogin ? (
          <LoginOtpStep
            login={otpLogin}
            onVerified={openSession}
            onBack={() => {
              setOtpLogin(null);
              setFormData((prev) => ({ ...prev, password: "" }));
            }}
          />
        ) : (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <Input
            label="Email"
            name="email"
            autoComplete="username"
            type="email"
            value={formData.email}
            onChange={(value) => setFormData((prev) => ({ ...prev, email: value }))}
            required
          />
          <Input
            label="Password"
            name="password"
            autoComplete="current-password"
            type="password"
            value={formData.password}
            onChange={(value) => setFormData((prev) => ({ ...prev, password: value }))}
            required
          />

          <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader text="Logging in…" /> : "Log in"}
          </button>
        </form>
        )}
      </AuthShell>

      <Modal
        isOpen={Boolean(errorMessage)}
        title="We could not log you in"
        message={errorMessage}
        buttonLabel="Try again"
        onClose={() => setErrorMessage("")}
      />
    </>
  );
}
