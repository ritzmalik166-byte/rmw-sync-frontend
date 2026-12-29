"use client";

import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { FaUsers } from "react-icons/fa6";
import { useChatContext } from "./ChatContext";

type ChatAvatarProps = {
  name: string;
  imageUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  showOnline?: boolean;
  isOnline?: boolean;
  isGroup?: boolean;
  className?: string;
  /** When false, renders a span instead of a button (for use inside other buttons). */
  interactive?: boolean;
};

const SIZE_MAP = {
  xs: "h-8 w-8 text-[12px]",
  sm: "h-10 w-10 text-[15px]",
  md: "h-10 w-10 text-[16.5px]",
  lg: "h-20 w-20 text-[27px]",
};

export default function ChatAvatar({ name, imageUrl, size = "md", showOnline = false, isOnline = false, isGroup = false, className = "", interactive = true }: ChatAvatarProps) {
  const { openAvatarPreview } = useChatContext();
  const content = (
    <>
      {isGroup && !imageUrl ? (
        <span className={`${SIZE_MAP[size]} flex items-center justify-center rounded-xl bg-hr-leave text-white`} aria-hidden><FaUsers /></span>
      ) : (
        <UserAvatar view={!interactive} name={name} image={imageUrl} className={`${SIZE_MAP[size]} ${isGroup ? "rounded-xl" : "rounded-full"}`} />
      )}
      {showOnline ? <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${isOnline ? "bg-hr-success" : "bg-hr-idle"}`} aria-hidden /> : null}
    </>
  );
  const wrapper = `relative shrink-0 rounded-full ${className}`;
  if (!interactive) return <span className={wrapper}>{content}</span>;
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); openAvatarPreview({ name, imageUrl }); }} className={`${wrapper} transition`} aria-label={`View ${name}'s photo`}>
      {content}
    </button>
  );
}
