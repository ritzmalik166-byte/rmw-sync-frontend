"use client";

import { useState } from "react";
import { isPhoto, openPhoto } from "@/components/portal-dashboard/photo/PhotoViewer";

const TINTS = ["bg-hr-half-soft text-hr-half-ink", "bg-hr-leave-soft text-hr-leave-ink", "bg-hr-late-soft text-hr-late-ink", "bg-hr-success-soft text-hr-success-ink", "bg-hr-absent-soft text-hr-absent-ink"];

/** The employee's uploaded photo, or the first letters of their name on a soft tint. Size, shape and text size come from className.
 * A photo opens large when it is clicked, also inside a button or link. `view={false}` leaves the click to what is around it: menus and lists to choose from. */
export default function UserAvatar({ name, image, loading = false, view = true, initials = 1, className = "" }: {
  name: string | null | undefined; image: string | null | undefined; loading?: boolean; view?: boolean; initials?: 1 | 2; className?: string;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const label = name?.trim() ?? "";

  if (isPhoto(image) && image !== failedImage) {
    return (
      <img src={image} alt="" onError={() => setFailedImage(image)} title={view ? "View photo" : undefined}
        onClick={view ? (e) => { e.preventDefault(); e.stopPropagation(); openPhoto(label, image); } : undefined}
        className={`shrink-0 object-cover ${view ? "cursor-zoom-in" : ""} ${className}`} />
    );
  }

  const hash = [...label].reduce((sum, ch) => sum + (ch.codePointAt(0) ?? 0), 0);
  const words = label.split(/\s+/).filter(Boolean);
  const letters = [words[0], initials === 2 && words.length > 1 ? words.at(-1) : ""].map((w) => ([...(w ?? "")][0] ?? "").toUpperCase()).join("");
  return (
    <span className={`flex shrink-0 select-none items-center justify-center overflow-hidden font-semibold leading-none ${TINTS[loading ? 0 : hash % TINTS.length]} ${loading ? "animate-pulse motion-reduce:animate-none" : ""} ${className}`} aria-hidden>
      {loading ? "" : letters || "?"}
    </span>
  );
}
