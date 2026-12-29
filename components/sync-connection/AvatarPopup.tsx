"use client";

import BackCloses from "@/components/portal-dashboard/kit/BackCloses";
import { useEffect } from "react";
import { FaXmark } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { useChatContext } from "./ChatContext";

export default function AvatarPopup() {
  const { avatarPreview, closeAvatarPreview } = useChatContext();

  useEffect(() => {
    if (!avatarPreview) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAvatarPreview();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [avatarPreview, closeAvatarPreview]);

  if (!avatarPreview) return null;
  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-hr-nav/75" onClick={closeAvatarPreview} role="dialog" aria-modal="true" aria-label={`${avatarPreview.name}'s photo`}><BackCloses onClose={closeAvatarPreview} />
      <button type="button" autoFocus aria-label="Close" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-[16px] text-white transition hover:bg-white/25"><FaXmark aria-hidden /></button>
      <div className="flex flex-col items-center gap-4">
        <UserAvatar view={false} name={avatarPreview.name} image={avatarPreview.imageUrl} className="h-64 w-64 rounded-full text-[92.5px] shadow-2xl ring-4 ring-white/20 sm:h-80 sm:w-80" />
        <p className="text-[16px] font-semibold text-white">{avatarPreview.name}</p>
      </div>
    </div>
  );
}
