"use client";

import { MeetingsChatRow } from "@/components/meetings/MeetingChat";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaComments, FaMagnifyingGlass, FaPenToSquare, FaPhone, FaUserPlus, FaUsers, FaXmark } from "react-icons/fa6";
import { getSyncConnectionBase } from "@/lib/syncConnectionPaths";
import ChatListItem from "./ChatListItem";
import CreateGroupPanel from "./CreateGroupPanel";
import { useChatContext } from "./ChatContext";
import type { ChatParticipant, ChatTab } from "./types";
import ChatAvatar from "./ChatAvatar";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import {
  dedupeIndividualChats,
  fetchChatOrgUsers,
  fetchMyIndividualChatsViaSocket,
  getIndividualChatKey,
  jwtUserId,
  mergeChatListUpdate,
  sortIndividualChatsByLastMessage,
  type ChatListUpdateSocketResponse,
  type ChatOrgUser,
  type TypingIndicatorPayload,
} from "@/services/chatApplication";

function useIsLgScreen() {
  const [isLg, setIsLg] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsLg(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isLg;
}

const TABS: { id: ChatTab; label: string; path: string }[] = [{ id: "individual", label: "Chats", path: "" }, { id: "groups", label: "Groups", path: "/groups" }];

function tabFromPathname(pathname: string | null, base: string): ChatTab {
  if (pathname?.startsWith(`${base}/groups`)) return "groups";
  if (pathname?.startsWith(`${base}/calls`)) return "calls";
  if (pathname?.startsWith(`${base}/status`)) return "status";
  return "individual";
}

export default function LeftChatSidebar() {
  const params = useParams();
  const pathname = usePathname();
  const orgId = String(params?.org_id ?? "");
  const base = useMemo(
    () => getSyncConnectionBase(pathname, orgId),
    [pathname, orgId],
  );

  const {
    individualChats,
    groupChats,
    refreshGroupChats,
    selectedChat,
    searchQuery,
    setSearchQuery,
    setActiveTab,
    mobileShowChat,
    selectChat,
    setIndividualChats,
    newChatOpen: showNewChatPicker,
    setNewChatOpen: setShowNewChatPicker,
  } = useChatContext();
  const { socket, isConnected, getUserActiveStatus } = useContext(SocketContext);
  const router = useRouter();
  const isLgScreen = useIsLgScreen();

  const typingClearTimeoutsRef = useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [orgUsers, setOrgUsers] = useState<ChatOrgUser[]>([]);
  const [loadingOrgUsers, setLoadingOrgUsers] = useState(false);
  const [loadingChats, setLoadingChats] = useState(false);

  const currentUserId = useMemo(() => {
    if (typeof window === "undefined") return null;
    return jwtUserId(localStorage.getItem("token"));
  }, []);

  const activeTab = tabFromPathname(pathname, base);

  const isActivelyViewingUser = useCallback(
    (userId: string) => {
      if (!selectedChat || selectedChat.user_id !== userId) return false;
      if (activeTab !== "individual") return false;
      return isLgScreen || mobileShowChat;
    },
    [selectedChat, activeTab, isLgScreen, mobileShowChat],
  );

  useEffect(() => {
    if (!socket || currentUserId == null) return;

    const scheduleTypingClear = (userId: string) => {
      const existing = typingClearTimeoutsRef.current.get(userId);
      if (existing) clearTimeout(existing);
      typingClearTimeoutsRef.current.set(
        userId,
        setTimeout(() => {
          setIndividualChats((prev) =>
            prev.map((chat) =>
              chat.user_id === userId ? { ...chat, is_typing: false } : chat,
            ),
          );
          typingClearTimeoutsRef.current.delete(userId);
        }, 3000),
      );
    };

    const handleTyping = (payload: TypingIndicatorPayload) => {
      const userId = String(payload.user_id);
      if (Number(payload.user_id) === currentUserId) return;
      if (isActivelyViewingUser(userId)) return;

      setIndividualChats((prev) => {
        if (!prev.some((chat) => chat.user_id === userId)) return prev;
        return prev.map((chat) =>
          chat.user_id === userId ? { ...chat, is_typing: true } : chat,
        );
      });
      scheduleTypingClear(userId);
    };

    const handleTypingStop = (payload: TypingIndicatorPayload) => {
      const userId = String(payload.user_id);
      const existing = typingClearTimeoutsRef.current.get(userId);
      if (existing) {
        clearTimeout(existing);
        typingClearTimeoutsRef.current.delete(userId);
      }
      setIndividualChats((prev) =>
        prev.map((chat) =>
          chat.user_id === userId ? { ...chat, is_typing: false } : chat,
        ),
      );
    };

    socket.on("typing_indicator", handleTyping);
    socket.on("typing_stop", handleTypingStop);

    return () => {
      socket.off("typing_indicator", handleTyping);
      socket.off("typing_stop", handleTypingStop);
      typingClearTimeoutsRef.current.forEach((timeout) => clearTimeout(timeout));
      typingClearTimeoutsRef.current.clear();
    };
  }, [socket, currentUserId, isActivelyViewingUser, setIndividualChats]);

  useEffect(() => {
    if (!selectedChat) return;
    const userId = selectedChat.user_id;
    if (!isActivelyViewingUser(userId)) return;

    const existing = typingClearTimeoutsRef.current.get(userId);
    if (existing) {
      clearTimeout(existing);
      typingClearTimeoutsRef.current.delete(userId);
    }

    setIndividualChats((prev) =>
      prev.map((chat) =>
        chat.user_id === userId ? { ...chat, is_typing: false } : chat,
      ),
    );
  }, [selectedChat, isActivelyViewingUser, setIndividualChats]);

  useEffect(() => {
    if (
      !socket ||
      !isConnected ||
      !orgId ||
      currentUserId == null ||
      activeTab !== "individual"
    ) {
      return;
    }

    let cancelled = false;

    const onChatListUpdate = (payload: ChatListUpdateSocketResponse) => {
      if (!payload.success || !payload.data) return;
      setIndividualChats((prev) =>
        mergeChatListUpdate(prev, payload.data!),
      );
    };

    socket.on("receive_chat_list_update", onChatListUpdate);

    setLoadingChats(true);
    fetchMyIndividualChatsViaSocket(
      socket,
      currentUserId,
      Number(orgId),
    )
      .then((chats) => {
        if (!cancelled) setIndividualChats(dedupeIndividualChats(chats));
      })
      .catch(() => {
        if (!cancelled) setIndividualChats([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingChats(false);
      });

    return () => {
      cancelled = true;
      socket.off("receive_chat_list_update", onChatListUpdate);
    };
  }, [
    socket,
    isConnected,
    orgId,
    currentUserId,
    activeTab,
    setIndividualChats,
  ]);

  const loadOrgUsers = useCallback(async () => {
    setLoadingOrgUsers(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const users = await fetchChatOrgUsers(token, orgId);
      const currentUserId = jwtUserId(token);
      setOrgUsers(
        users.filter((u) => Number(u.user_id) !== Number(currentUserId ?? -1)),
      );
    } catch {
      setOrgUsers([]);
    } finally {
      setLoadingOrgUsers(false);
    }
  }, [orgId]);

  // needed for the "Online now" row as well as for a new chat
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the API
    if (orgId) void loadOrgUsers();
  }, [orgId, loadOrgUsers]);

  const openNewChatPicker = useCallback(() => {
    setShowNewChatPicker(true);
    setSearchQuery("");
  }, [setSearchQuery, setShowNewChatPicker]);

  const closeNewChatPicker = useCallback(() => {
    setShowNewChatPicker(false);
    setSearchQuery("");
  }, [setSearchQuery, setShowNewChatPicker]);

  useEffect(() => {
    if (activeTab !== "individual") {
      setShowNewChatPicker(false);
    }
    if (activeTab === "calls" || activeTab === "status") {
      setSearchQuery("");
    }
  }, [activeTab, setSearchQuery, setShowNewChatPicker]);

  const filteredIndividuals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? individualChats
      : individualChats.filter(
          (c) =>
            c.user_name.toLowerCase().includes(q) ||
            c.user_last_message?.toLowerCase().includes(q),
        );
    return sortIndividualChatsByLastMessage(list);
  }, [individualChats, searchQuery]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groupChats;
    return groupChats.filter(
      (g) =>
        g.user_name.toLowerCase().includes(q) ||
        g.user_last_message?.toLowerCase().includes(q),
    );
  }, [groupChats, searchQuery]);

  const filteredOrgUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orgUsers;
    return orgUsers.filter(
      (u) =>
        u.user_name.toLowerCase().includes(q) ||
        u.user_email.toLowerCase().includes(q),
    );
  }, [orgUsers, searchQuery]);

  const onlineUsers = orgUsers.filter((u) => getUserActiveStatus(u.user_id).isOnline).slice(0, 20);
  const unread = individualChats.reduce((n, c) => n + (c.unread_count ?? 0), 0);
  const isGroups = activeTab === "groups";
  const soon = activeTab === "calls" || activeTab === "status";
  const q = searchQuery.trim();

  /** Reuse the conversation when there already is one, so its messages load. */
  const openPerson = (user: ChatOrgUser) => {
    const known = individualChats.find((c) => c.user_id === String(user.user_id));
    selectChat(known ?? { user_id: String(user.user_id), user_name: user.user_name, user_profile: user.user_profile, unread_count: 0 });
    closeNewChatPicker();
  };
  const switchTab = (tab: ChatTab) => {
    if (tab !== activeTab) selectChat(null); // a person's chat is not a group, and the other way round
    setSearchQuery("");
    setActiveTab(tab);
  };

  return (
    <aside aria-label="Chats" className={`relative h-full w-full min-w-0 flex-col bg-[#fffbfa] lg:w-[340px] lg:shrink-0 lg:border-r lg:border-[#e9e0ee] xl:w-[370px] ${mobileShowChat ? "hidden lg:flex" : "flex"}`}>
      <div className="shrink-0 space-y-3 px-3.5 pb-3 pt-3.5">
        <div className="flex h-9 items-center gap-2">
          {showNewChatPicker ? <button type="button" onClick={closeNewChatPicker} aria-label="Back to chats" className="-ml-1.5 flex h-9 w-9 items-center justify-center rounded-xl text-[13.5px] transition hover:bg-[#f1ecff]"><FaArrowLeft aria-hidden /></button> : null}
          <h2 className="min-w-0 flex-1 truncate text-[16.5px] font-bold tracking-[-0.03em]">{showNewChatPicker ? "New chat" : "Messages"}</h2>
          {showNewChatPicker ? null : (
            <button type="button" onClick={() => { if (soon) router.push(base); if (isGroups) setShowCreateGroup(true); else openNewChatPicker(); }} className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6b42e0] to-[#5a34cb] px-3.5 text-[12.5px] font-semibold text-white shadow-[0_3px_8px_rgba(90,52,203,0.3)] transition hover:brightness-110">
              {isGroups ? <><FaUserPlus aria-hidden /> New group</> : <><FaPenToSquare aria-hidden /> New chat</>}
            </button>
          )}
        </div>
        {showNewChatPicker ? null : (
          <nav aria-label="Kind of chat" className="grid grid-cols-2 gap-1 rounded-xl bg-[#ece5f5] p-1">
            {TABS.map((t) => (
              <Link key={t.id} href={`${base}${t.path}`} onClick={() => switchTab(t.id)} aria-current={activeTab === t.id ? "page" : undefined}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-semibold transition ${activeTab === t.id ? "bg-[#5f3ad0] text-white shadow" : "text-[#4a4d78] hover:bg-white/70"}`}>
                {t.label}
                {t.id === "individual" && unread ? <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-[#fb7a0a] px-1 text-[11px] font-bold tabular-nums text-white">{unread > 99 ? "99+" : unread}</span> : null}
              </Link>
            ))}
          </nav>
        )}
        {soon ? null : (
          <div className="relative">
            <FaMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-[#5a34cb]" aria-hidden />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search" placeholder={showNewChatPicker ? "Search by name or email" : isGroups ? "Search groups" : "Search chats"}
              className="h-10 w-full rounded-xl border border-[#ddd3e8] bg-white pl-10 pr-10 text-[16px] outline-none transition placeholder:text-[#6a6d8f] focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20 sm:text-[13px]" />
            {q ? <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search" className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-lg text-[#4a4d78] hover:bg-[#f1ecff]"><FaXmark aria-hidden /></button> : null}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 [scrollbar-color:#cdbff5_transparent] [scrollbar-width:thin]">
        {activeTab === "individual" && !showNewChatPicker && !q && onlineUsers.length ? (
          <section aria-label="Online now" className="mb-2 border-b border-[#efe7f2] pb-2.5">
            <h3 className="px-2.5 text-[12px] font-semibold leading-5 text-[#23265a]">Online now <span className="text-[#0a8a4a]">{onlineUsers.length}</span></h3>
            <ul className="mt-1.5 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
              {onlineUsers.map((u) => (
                <li key={u.user_id}><button type="button" onClick={() => openPerson(u)} title={u.user_name} className="flex w-[62px] flex-col items-center gap-1 rounded-xl py-1.5 transition hover:bg-[#f3eefe]"><ChatAvatar name={u.user_name} imageUrl={u.user_profile} size="sm" showOnline isOnline interactive={false} /><span className="w-full truncate px-0.5 text-center text-[11.5px] leading-4">{u.user_name.split(" ")[0]}</span></button></li>
              ))}
            </ul>
          </section>
        ) : null}

        {activeTab === "individual" && !showNewChatPicker && !q ? <MeetingsChatRow orgId={orgId} /> : null}

        {soon ? <Empty icon={activeTab === "calls" ? <FaPhone /> : <FaComments />} title={activeTab === "calls" ? "Calls are not available yet" : "Status is not available yet"} text="You can send messages and files to anyone in the company." /> : showNewChatPicker ? (
          loadingOrgUsers && !orgUsers.length ? <ListSkeleton /> : filteredOrgUsers.length === 0 ? <Empty icon={<FaMagnifyingGlass />} title="Nobody found" text="Check the spelling, or try another name." /> : (
            <ul className="space-y-0.5">
              {filteredOrgUsers.map((u) => (
                <li key={u.user_id}><button type="button" onClick={() => openPerson(u)} className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition hover:bg-[#f3eefe]"><ChatAvatar name={u.user_name} imageUrl={u.user_profile} size="sm" showOnline isOnline={getUserActiveStatus(u.user_id).isOnline} interactive={false} /><span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-5">{u.user_name}</span><span className="block truncate text-[12px] leading-[18px] text-[#4a4d78]">{u.user_email}</span></span></button></li>
              ))}
            </ul>
          )
        ) : isGroups ? (
          filteredGroups.length ? (
            <ul className="space-y-0.5">{filteredGroups.map((g) => <ChatListItem key={g.user_id} chat={g} isGroup subtitle={g.member_count ? `${g.member_count} members · ${g.user_last_message}` : g.user_last_message} isActive={selectedChat?.user_id === g.user_id} />)}</ul>
          ) : <Empty icon={<FaUsers />} title={q ? "No group found" : "No groups yet"} text={q ? "Try another name." : "Create one to talk to several people at once."} />
        ) : loadingChats && !individualChats.length ? <ListSkeleton /> : filteredIndividuals.length ? (
          <ul className="space-y-0.5">{filteredIndividuals.map((c) => <ChatListItem key={getIndividualChatKey(c)} chat={c} isActive={selectedChat?.user_id === c.user_id} />)}</ul>
        ) : <Empty icon={<FaComments />} title={q ? "No chat found" : "No chats yet"} text={q ? "Try another name, or start a new chat." : "Start a new chat with anyone in the company."} />}
      </div>

      <CreateGroupPanel open={showCreateGroup} onClose={() => setShowCreateGroup(false)} orgId={orgId} onCreated={() => void refreshGroupChats()} />
    </aside>
  );
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ece5ff] text-[18.5px] text-[#5a34cb]" aria-hidden>{icon}</span>
      <p className="mt-3 text-[13.5px] font-bold">{title}</p>
      <p className="mt-0.5 max-w-[250px] text-[12.5px] leading-5 text-[#4a4d78]">{text}</p>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-1" aria-busy="true" aria-label="Loading">
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="flex animate-pulse items-center gap-3 px-2.5 py-2.5"><span className="h-10 w-10 rounded-full bg-[#ece5f5]" /><span className="flex-1 space-y-2"><span className="block h-3.5 w-1/2 rounded bg-[#ece5f5]" /><span className="block h-3 w-4/5 rounded bg-[#f3eef8]" /></span></div>)}
    </div>
  );
}
