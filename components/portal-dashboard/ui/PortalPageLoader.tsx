"use client";

import { Loader2 } from "lucide-react";

type LoaderSize = "sm" | "md" | "lg";

const SIZE = { sm: 20, md: 28, lg: 36 } as const;

export type PortalPageLoaderProps = {
  message?: string;
  overlay?: boolean;
  size?: LoaderSize;
  className?: string;
};

export default function PortalPageLoader({
  message = "Loading…",
  overlay = false,
  size = "lg",
  className = "",
}: PortalPageLoaderProps) {
  const content = (
    <div className={`flex flex-col items-center gap-4 ${className}`}>
      <Loader2 size={SIZE[size]} className="animate-spin text-hr-primary motion-reduce:animate-none" aria-hidden />
      {message ? (
        <p className="max-w-[220px] text-center text-[13px] font-medium text-hr-text">
          {message}
        </p>
      ) : null}
    </div>
  );

  if (overlay) {
    return (
      <div
        className="fixed inset-0 z-[10070] flex items-center justify-center bg-hr-nav/45"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="rounded-xl border border-hr-line bg-white/95 px-8 py-8 shadow-2xl">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex min-h-[40vh] items-center justify-center">
      {content}
    </div>
  );
}
