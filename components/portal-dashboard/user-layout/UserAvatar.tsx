"use client";

import { useState } from "react";

const GRADIENTS = [
  "from-[#8b5cf6] to-[#5a34cb]",
  "from-[#ff9a3d] to-[#f3184a]",
  "from-[#22c98d] to-[#0b8f50]",
  "from-[#4aa8ff] to-[#0b62c8]",
  "from-[#f76bb5] to-[#8a2fd0]",
];

/** Generated placeholder faces are not real photos, so the initial is shown for them too. */
const PLACEHOLDER_IMAGE = /dicebear\.com|pravatar\.cc|ui-avatars\.com/i;

/** The employee's uploaded photo, or the first letter of their name on a gradient. Size, shape and text size come from className. */
export default function UserAvatar({ name, image, loading = false, className = "" }: {
  name: string | null | undefined; image: string | null | undefined; loading?: boolean; className?: string;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const label = name?.trim() ?? "";

  if (image && image !== failedImage && !PLACEHOLDER_IMAGE.test(image)) {
    return <img src={image} alt="" onError={() => setFailedImage(image)} className={`shrink-0 object-cover ${className}`} />;
  }

  const hash = [...label].reduce((sum, ch) => sum + (ch.codePointAt(0) ?? 0), 0);
  return (
    <span
      className={`relative flex shrink-0 select-none items-center justify-center overflow-hidden bg-gradient-to-br font-extrabold leading-none text-white ${GRADIENTS[loading ? 0 : hash % GRADIENTS.length]} ${loading ? "animate-pulse" : ""} ${className}`}
      aria-hidden
    >
      <span className="absolute -left-[15%] -top-[35%] h-[80%] w-[90%] rounded-full bg-white/20" />
      <span className="absolute -bottom-[30%] -right-[20%] h-[65%] w-[65%] rounded-full bg-black/10" />
      <span className="relative drop-shadow-[0_2px_3px_rgba(20,10,70,0.35)]">{loading ? "" : ([...label][0]?.toUpperCase() ?? "?")}</span>
    </span>
  );
}
