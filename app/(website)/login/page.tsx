"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import Button from "@/components/website/ui/Button";
import Input from "@/components/website/ui/Input";
import Loader from "@/components/website/ui/Loader";
import Modal from "@/components/website/ui/Modal";
import AuthShell from "@/components/website/layout/AuthShell";
import LoginOtpStep from "@/components/website/ui/LoginOtpStep";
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
        setErrorMessage("Invalid credentials");
      } else if (apiError.status === 400) {
        setErrorMessage("All fields required");
      } else if (apiError.status === 403) {
        setErrorMessage(apiError.message);
      } else {
        setErrorMessage("Something went wrong");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <AuthShell
        eyebrow="Welcome back"
        title={<>Sign in to <span className="lp-gradient-text">RMW-HR</span></>}
        subtitle="Sign in to continue managing your portal."
        panelTitle={<>Attendance, leave &amp; HR, <span className="lp-gradient-text">finally in sync.</span></>}
        panelText="Pick up right where your team left off: live punches, approvals and payroll inputs in one place."
        points={["Real-time biometric attendance", "Leave, regularization & comp-off approvals", "Payroll-ready reports in a click"]}
        footer={
          <>
            New here?{" "}
            <Link href="/register" className="font-semibold text-[#B47A1E] underline-offset-4 hover:text-[#875512] hover:underline">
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
            type="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={(value) => setFormData((prev) => ({ ...prev, email: value }))}
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={(value) => setFormData((prev) => ({ ...prev, password: value }))}
            required
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader text="Logging in..." /> : "Login"}
          </Button>
        </form>
        )}
      </AuthShell>

      <Modal
        isOpen={Boolean(errorMessage)}
        title="Error"
        message={errorMessage}
        buttonLabel="Close"
        onClose={() => setErrorMessage("")}
      />
    </>
  );
}
