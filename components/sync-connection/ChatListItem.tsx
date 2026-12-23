"use client";

import { useContext } from "react";
import ChatAvatar from "./ChatAvatar";
import type { ChatParticipant } from "./types";
import { useChatContext } from "./ChatContext";
import { SocketContext } from "@/components/sockets/Socket.Provider";

export default function ChatListItem({ chat, subtitle, isActive = false, isGroup = false }: {
  chat: ChatParticipant; subtitle?: string | null; isActive?: boolean; isGroup?: boolean;
}) {
  const { selectChat } = useChatContext();
  const { getUserActiveStatus } = useContext(SocketContext);
  const unread = chat.unread_count ?? 0;
  return (
    <li>
      <button type="button" onClick={() => selectChat(chat)} aria-current={isActive || undefined}
        className={`flex w-full min-w-0 items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition ${isActive ? "bg-gradient-to-r from-[#e6dcff] to-[#f0eaff] shadow-[inset_0_0_0_1px_#cdbff5]" : "hover:bg-[#f3eefe]"}`}>
        <ChatAvatar name={chat.user_name} imageUrl={chat.user_profile} isGroup={isGroup} showOnline={!isGroup} isOnline={!isGroup && getUserActiveStatus(chat.user_id).isOnline} interactive={false} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={`truncate text-[14.5px] leading-5 ${unread ? "font-bold" : "font-semibold"}`}>{chat.user_name}</span>
            {chat.last_message_at ? <span className={`shrink-0 text-[12px] ${unread ? "font-semibold text-[#5a34cb]" : "text-[#5d6086]"}`}>{chat.last_message_at}</span> : null}
          </span>
          <span className="mt-0.5 flex items-center justify-between gap-2">
            <span className={`truncate text-[13px] leading-[18px] ${unread ? "font-medium text-[#23265a]" : "text-[#4a4d78]"}`}>
              {chat.is_typing ? <span className="font-semibold text-[#0a8a4a]">typing…</span> : subtitle ?? chat.user_last_message ?? "No messages yet"}
            </span>
            {unread ? <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#5a34cb] px-1.5 text-[11.5px] font-bold tabular-nums text-white" aria-label={`${unread} unread`}>{unread > 99 ? "99+" : unread}</span> : null}
          </span>
        </span>
      </button>
    </li>
  );
}
