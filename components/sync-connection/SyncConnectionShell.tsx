"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import MeetingChat, { MEETINGS_CHAT } from "@/components/meetings/MeetingChat";
import { useBackToClose } from "@/components/portal-dashboard/kit/useBackToClose";
import AvatarPopup from "./AvatarPopup";
import { ChatProvider, useChatContext } from "./ChatContext";
import LeftChatSidebar from "./LeftChatSidebar";
import OpenChatFromLink from "./OpenChatFromLink";
import RightChatInterface from "./RightChatInterface";

type SyncConnectionShellProps = {
  children: React.ReactNode;
};

export default function SyncConnectionShell({
  children,
}: SyncConnectionShellProps) {
  return (
    <ChatProvider>
      <Suspense fallback={null}>
        <OpenChatFromLink />
      </Suspense>
      <ChatFrame>{children}</ChatFrame>
      <AvatarPopup />
    </ChatProvider>
  );
}

/** One card with the list and the conversation. On phones and tablets an open conversation fills the screen, like an app. */
function ChatFrame({ children }: { children: React.ReactNode }) {
  const { selectedChat, mobileShowChat, setMobileShowChat } = useChatContext();
  const orgId = String(useParams()?.org_id ?? "");
  const full = Boolean(selectedChat && mobileShowChat);
  // on phones and tablets the back button returns to the list
  useBackToClose(full && typeof window !== "undefined" && window.innerWidth < 1024, () => setMobileShowChat(false));
  return (
    <div className={`hrms-card flex min-h-0 w-full min-w-0 flex-1 overflow-hidden text-hr-ink [font-family:var(--font-inter),system-ui,sans-serif] ${full ? "max-lg:fixed max-lg:inset-0 max-lg:z-[10050] max-lg:h-dvh max-lg:rounded-none! max-lg:border-0!" : "h-full"}`}>
      <LeftChatSidebar />
      {selectedChat?.user_id === MEETINGS_CHAT ? <MeetingChat orgId={orgId} /> : <RightChatInterface />}
      <div className="hidden" aria-hidden>{children}</div>
    </div>
  );
}
