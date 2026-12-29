"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type PortalResponseVariant = "success" | "error" | "info";

export type PortalResponseModalProps = {
  open: boolean;
  variant: PortalResponseVariant;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  onClose: () => void;
};

const VARIANT_STYLES: Record<
  PortalResponseVariant,
  {
    topBorder: string;
    headerBg: string;
    iconWrap: string;
    iconColor: string;
    button: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    topBorder: "border-t-hr-success",
    headerBg: "bg-hr-success-soft",
    iconWrap: "bg-hr-success-soft",
    iconColor: "text-hr-success-ink",
    button:
      "bg-hr-primary hover:bg-hr-primary-dark/20 focus-visible:ring-hr-primary/30",
    Icon: CheckCircle2,
  },
  error: {
    topBorder: "border-t-hr-absent",
    headerBg: "bg-hr-absent-soft",
    iconWrap: "bg-hr-absent-soft",
    iconColor: "text-hr-absent-ink",
    button:
      "bg-hr-absent hover:bg-hr-absent/20 focus-visible:ring-hr-absent/30",
    Icon: AlertCircle,
  },
  info: {
    topBorder: "border-t-hr-primary",
    headerBg: "bg-hr-fill",
    iconWrap: "bg-hr-half-soft",
    iconColor: "text-hr-primary",
    button:
      "bg-hr-primary hover:bg-hr-primary-dark/20 focus-visible:ring-hr-primary/30",
    Icon: Info,
  },
};

export default function PortalResponseModal({
  open,
  variant,
  title,
  message,
  detail,
  confirmLabel = "OK",
  onClose,
}: PortalResponseModalProps) {
  if (!open) return null;

  const styles = VARIANT_STYLES[variant];
  const Icon = styles.Icon;

  return (
    <div
      className="fixed inset-0 z-[10080] flex items-end justify-center bg-hr-nav/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-response-title"
    ><BackCloses onClose={onClose} />
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-transparent"
        onClick={onClose}
      />

      <div
        className={`relative w-full max-w-md overflow-hidden rounded-t-2xl border border-hr-line bg-white shadow-2xl sm:rounded-xl border-t-[3px] ${styles.topBorder}`}
      >
        <div className={`border-b border-hr-line px-5 py-5 sm:px-6 ${styles.headerBg}`}>
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${styles.iconWrap}`}
            >
              <Icon className={`h-6 w-6 ${styles.iconColor}`} strokeWidth={2.2} />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-hr-muted">
                {variant === "success"
                  ? "Success"
                  : variant === "error"
                    ? "Action failed"
                    : "Notice"}
              </p>
              <h3
                id="portal-response-title"
                className="mt-0.5 text-[16px] font-semibold text-hr-ink"
              >
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-hr-line p-2 text-hr-muted transition hover:bg-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3 px-5 py-5 sm:px-6">
          <p className="text-[13px] leading-relaxed text-hr-text">{message}</p>
          {detail ? (
            <div className="rounded-lg border border-hr-line bg-hr-subtle px-3.5 py-3 text-[12px] text-hr-muted">
              {detail}
            </div>
          ) : null}
        </div>

        <div className="border-t border-hr-line bg-hr-subtle px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-5 text-[13px] font-semibold text-white shadow-md transition focus-visible:outline-none focus-visible:ring-2 ${styles.button}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
