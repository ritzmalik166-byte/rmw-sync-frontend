"use client";

import {
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useParams, usePathname } from "next/navigation";
import {
  FaArrowDown, FaArrowLeft, FaCheck, FaCircleInfo, FaPaperPlane, FaPaperclip, FaPenToSquare, FaRegFaceSmile, FaTrashCan, FaXmark,
} from "react-icons/fa6";
import { useColleagueProfile } from "@/components/portal-dashboard/colleague/ColleagueProfile";
import { BTN } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import {
  fetchGroupChatHistory,
  fetchGroupMembers,
  fetchPrivateChatHistory,
  fileToDataUrl,
  formatLastActiveLabel,
  inferChatMessageTypeFromMime,
  jwtUserId,
  mapSocketMessageToChatMessage,
  mapSocketMessageToGroupChatMessage,
  validateChatMediaFile,
  type SeenPrivateMessagePayload,
  type TypingIndicatorPayload,
  type SocketMessageRecord,
} from "@/services/chatApplication";
import { getSyncConnectionBase } from "@/lib/syncConnectionPaths";
import ChatAvatar from "./ChatAvatar";
import GroupManagePanel from "./GroupManagePanel";
import { useChatContext } from "./ChatContext";
import EmojiPicker from "./EmojiPicker";
import MessageBubble from "./MessageBubble";
import type {
  ChatMessage,
  ChatMessageReply,
  ChatTab,
  GroupChat,
} from "./types";

function tabFromPathname(pathname: string | null, base: string): ChatTab {
  if (pathname?.startsWith(`${base}/groups`)) return "groups";
  if (pathname?.startsWith(`${base}/calls`)) return "calls";
  if (pathname?.startsWith(`${base}/status`)) return "status";
  return "individual";
}

function useIsLgScreen() {
  const [isLg, setIsLg] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsLg(mediaQuery.matches);
    update();
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  return isLg;
}

function useClickOutside(
  ref: React.RefObject<HTMLElement | null>,
  onClose: () => void,
  enabled: boolean,
) {
  useEffect(() => {
    if (!enabled) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node;
      if (ref.current && !ref.current.contains(target)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [ref, onClose, enabled]);
}

const HISTORY_PAGE = 50;

export default function RightChatInterface() {
  const params = useParams();
  const pathname = usePathname();
  const orgId = String(params?.org_id ?? "");
  const syncConnectionBase = useMemo(
    () => getSyncConnectionBase(pathname, orgId),
    [pathname, orgId],
  );
  const activeTab = useMemo(
    () => tabFromPathname(pathname, syncConnectionBase),
    [pathname, syncConnectionBase],
  );
  const isLgScreen = useIsLgScreen();
  const { selectedChat, mobileShowChat, setMobileShowChat, refreshGroupChats, selectChat, openAvatarPreview } =
    useChatContext();
  const { socket, isConnected, getUserActiveStatus } = useContext(SocketContext);
  const openProfile = useColleagueProfile();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [historyTry, setHistoryTry] = useState(0);
  const [hasEarlier, setHasEarlier] = useState(false);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const [newBelow, setNewBelow] = useState(false);
  const [groupManageOpen, setGroupManageOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [openMessageMenuId, setOpenMessageMenuId] = useState<string | null>(
    null,
  );
  const [deleteMode, setDeleteMode] = useState(false);
  const [selectedDeleteIds, setSelectedDeleteIds] = useState<string[]>([]);
  const [deletingMessages, setDeletingMessages] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessageReply | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const isGroupChat = activeTab === "groups";
  const [groupTyperName, setGroupTyperName] = useState<string | null>(null);
  const [contactIsTyping, setContactIsTyping] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const atEndRef = useRef(true);
  const lastTopRef = useRef(0);
  const lastMessageIdRef = useRef<string | null>(null);
  const pageRef = useRef(1);
  /** distance from the bottom to keep while older messages are added on top */
  const keepFromEndRef = useRef<number | null>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const groupMemberNamesRef = useRef<Map<number, string>>(new Map());
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const joinedChatIdRef = useRef<string | null>(null);
  const openChatIdRef = useRef<string | null>(null);
  const joinedRoomIsGroupRef = useRef(false);
  const messageMenuRef = useRef<HTMLDivElement>(null);
  const pendingEditRef = useRef<{ messageId: string; originalText: string } | null>(
    null,
  );
  const pendingDeleteRef = useRef<{
    snapshot: ChatMessage[];
    pendingIds: Set<string>;
  } | null>(null);
  const pendingReplyRef = useRef<{
    optimisticMessage: ChatMessage;
  } | null>(null);
  const pendingMediaRef = useRef<{
    optimisticMessage: ChatMessage;
    localPreviewUrl?: string;
  } | null>(null);
  const isTypingActiveRef = useRef(false);
  const typingStopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const contactTypingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useClickOutside(emojiRef, () => setEmojiPickerOpen(false), emojiPickerOpen);
  useClickOutside(
    messageMenuRef,
    () => setOpenMessageMenuId(null),
    openMessageMenuId != null,
  );

  const currentUserId = useMemo(() => {
    if (typeof window === "undefined") return null;
    return jwtUserId(localStorage.getItem("token"));
  }, []);

  const contactUserId = selectedChat ? Number(selectedChat.user_id) : null;

  const contactActiveStatus = useMemo(() => {
    if (!selectedChat) {
      return { isOnline: false, lastActiveTime: null };
    }
    return getUserActiveStatus(selectedChat.user_id);
  }, [selectedChat, getUserActiveStatus]);

  const deletableMessages = useMemo(
    () =>
      messages.filter(
        (msg) => msg.is_outgoing && !msg.message_id.startsWith("temp-"),
      ),
    [messages],
  );

  const allDeletableSelected =
    deletableMessages.length > 0 &&
    deletableMessages.every((msg) =>
      selectedDeleteIds.includes(msg.message_id),
    );

  const handleGroupUpdated = useCallback(
    (patch?: { group_name?: string; member_count?: number }) => {
      void refreshGroupChats();
      if (!selectedChat) return;
      if (!patch) {
        selectChat(null);
        setMobileShowChat(false);
        return;
      }
      selectChat({
        ...selectedChat,
        ...(patch.group_name ? { user_name: patch.group_name } : {}),
        ...(patch.member_count != null
          ? { member_count: patch.member_count }
          : {}),
      } as GroupChat);
    },
    [refreshGroupChats, selectedChat, selectChat, setMobileShowChat],
  );

  const exitDeleteMode = useCallback(() => {
    setDeleteMode(false);
    setSelectedDeleteIds([]);
    setDeleteError(null);
    setOpenMessageMenuId(null);
  }, []);

  const cancelEditing = useCallback(() => {
    setEditingMessageId(null);
    setMessage("");
    setEditError(null);
    pendingEditRef.current = null;
  }, []);

  const clearPendingDelete = useCallback(() => {
    pendingDeleteRef.current = null;
    setDeletingMessages(false);
  }, []);

  const cancelReply = useCallback(() => {
    setReplyingTo(null);
    setReplyError(null);
    pendingReplyRef.current = null;
  }, []);

  const clearPendingMedia = useCallback(() => {
    if (pendingMediaRef.current?.localPreviewUrl) {
      URL.revokeObjectURL(pendingMediaRef.current.localPreviewUrl);
    }
    pendingMediaRef.current = null;
    setUploadingMedia(false);
    setMediaError(null);
  }, []);

  const startReplyMessage = useCallback(
    (msg: ChatMessage) => {
      if (msg.message_id.startsWith("temp-")) return;
      setOpenMessageMenuId(null);
      cancelEditing();
      setReplyError(null);
      const senderId = msg.is_outgoing
        ? Number(currentUserId)
        : isGroupChat
          ? 0
          : Number(contactUserId);
      setReplyingTo({
        message_id: msg.message_id,
        text: msg.text,
        sender_id: senderId,
        sender_name: msg.is_outgoing
          ? "You"
          : isGroupChat
            ? (msg.sender_name ?? "Member")
            : (selectedChat?.user_name ?? "Contact"),
        is_outgoing: msg.is_outgoing,
      });
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    },
    [currentUserId, contactUserId, selectedChat?.user_name, cancelEditing, isGroupChat],
  );

  const startEditingMessage = useCallback((msg: ChatMessage) => {
    setOpenMessageMenuId(null);
    setDeleteMode(false);
    cancelReply();
    setEditError(null);
    setEditingMessageId(msg.message_id);
    setMessage(msg.text);
    pendingEditRef.current = null;
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [cancelReply]);

  const enterDeleteMode = useCallback((messageId?: string) => {
    setDeleteMode(true);
    setDeleteError(null);
    cancelReply();
    setOpenMessageMenuId(null);
    setSelectedDeleteIds(messageId ? [messageId] : []);
  }, [cancelReply]);

  const toggleDeleteSelection = useCallback((messageId: string) => {
    setSelectedDeleteIds((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId],
    );
  }, []);

  const toggleSelectAllDeletable = useCallback(() => {
    setSelectedDeleteIds((prev) => {
      if (allDeletableSelected) return [];
      return deletableMessages.map((msg) => msg.message_id);
    });
  }, [allDeletableSelected, deletableMessages]);

  const handleConfirmDelete = useCallback(() => {
    if (
      !chatId ||
      selectedDeleteIds.length === 0 ||
      !socket ||
      currentUserId == null
    ) {
      return;
    }

    setDeletingMessages(true);
    setDeleteError(null);

    const deleteSet = new Set(selectedDeleteIds.map(String));

    setMessages((prev) => {
      pendingDeleteRef.current = {
        snapshot: prev,
        pendingIds: new Set(deleteSet),
      };
      return prev.filter((msg) => !deleteSet.has(msg.message_id));
    });
    exitDeleteMode();

    socket.emit(isGroupChat ? "delete_group_message" : "delete_message", {
      chat_id: chatId,
      user_id: currentUserId,
      message_ids: selectedDeleteIds,
    });
  }, [
    chatId,
    selectedDeleteIds,
    socket,
    currentUserId,
    isGroupChat,
    exitDeleteMode,
  ]);

  const leaveChatRoom = useCallback(
    (roomId?: string | null) => {
      if (!socket) return;
      const id = roomId ?? joinedChatIdRef.current;
      if (!id) return;
      if (joinedRoomIsGroupRef.current) {
        socket.emit("leave_group_chat", id);
      } else {
        socket.emit("leave_chat_room", id);
      }
      if (joinedChatIdRef.current === id) {
        joinedChatIdRef.current = null;
        joinedRoomIsGroupRef.current = false;
      }
    },
    [socket],
  );

  const isViewingChat = Boolean(
    selectedChat &&
      chatId &&
      (activeTab === "individual" || activeTab === "groups") &&
      (isLgScreen || mobileShowChat),
  );

  const emitTypingStop = useCallback(() => {
    if (!socket || !chatId || currentUserId == null || !isTypingActiveRef.current) {
      return;
    }

    isTypingActiveRef.current = false;
    if (isGroupChat) {
      socket.emit("group_typing_stop", {
        chat_id: chatId,
        user_id: currentUserId,
      });
      return;
    }

    if (contactUserId == null) return;
    socket.emit("typing_stop", {
      chat_id: chatId,
      user_id: currentUserId,
      receiver_id: contactUserId,
    });
  }, [socket, chatId, currentUserId, contactUserId, isGroupChat]);

  const handleMessageChange = useCallback(
    (value: string) => {
      setMessage(value);

      if (
        deleteMode ||
        !socket ||
        !chatId ||
        currentUserId == null ||
        !isViewingChat
      ) {
        return;
      }

      if (!isGroupChat && contactUserId == null) {
        return;
      }

      const trimmed = value.trim();
      if (!trimmed) {
        if (typingStopTimeoutRef.current) {
          clearTimeout(typingStopTimeoutRef.current);
          typingStopTimeoutRef.current = null;
        }
        emitTypingStop();
        return;
      }

      if (!isTypingActiveRef.current) {
        isTypingActiveRef.current = true;
        if (isGroupChat) {
          socket.emit("group_typing_indicator", {
            chat_id: chatId,
            user_id: currentUserId,
            user_name: "You",
          });
        } else {
          socket.emit("typing_indicator", {
            chat_id: chatId,
            user_id: currentUserId,
            receiver_id: contactUserId,
          });
        }
      }

      if (typingStopTimeoutRef.current) {
        clearTimeout(typingStopTimeoutRef.current);
      }
      typingStopTimeoutRef.current = setTimeout(() => {
        emitTypingStop();
        typingStopTimeoutRef.current = null;
      }, 2000);
    },
    [
      socket,
      chatId,
      currentUserId,
      contactUserId,
      isViewingChat,
      isGroupChat,
      deleteMode,
      emitTypingStop,
    ],
  );

  const handleMessageBlur = useCallback(() => {
    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
      typingStopTimeoutRef.current = null;
    }
    emitTypingStop();
  }, [emitTypingStop]);

  const handleEmojiSelect = useCallback(
    (emoji: string) => {
      handleMessageChange(message + emoji);
      if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    },
    [handleMessageChange, message],
  );

  useEffect(() => {
    setContactIsTyping(false);
    setGroupTyperName(null);
    isTypingActiveRef.current = false;
    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
      typingStopTimeoutRef.current = null;
    }
  }, [selectedChat?.user_id, chatId]);

  useEffect(() => {
    return () => {
      if (typingStopTimeoutRef.current) {
        clearTimeout(typingStopTimeoutRef.current);
      }
      if (contactTypingTimeoutRef.current) {
        clearTimeout(contactTypingTimeoutRef.current);
      }
      emitTypingStop();
    };
  }, [emitTypingStop]);

  useEffect(() => {
    if (!socket || !isConnected || currentUserId == null) return;
    socket.emit("join_user_room", currentUserId);
  }, [socket, isConnected, currentUserId]);

  useEffect(() => {
    if (!socket || currentUserId == null) return;

    const clearContactTypingLater = () => {
      if (contactTypingTimeoutRef.current) {
        clearTimeout(contactTypingTimeoutRef.current);
      }
      contactTypingTimeoutRef.current = setTimeout(() => {
        setContactIsTyping(false);
        setGroupTyperName(null);
        contactTypingTimeoutRef.current = null;
      }, 3000);
    };

    const resolveTyperName = (userId: number, fallback?: string) => {
      const fromMembers = groupMemberNamesRef.current.get(userId);
      if (fromMembers) return fromMembers;
      if (fallback && fallback !== "You") return fallback;
      return "Someone";
    };

    const handlePrivateTyping = (payload: TypingIndicatorPayload) => {
      if (isGroupChat) return;
      if (Number(payload.user_id) === currentUserId) return;

      const typerUserId = String(payload.user_id);
      const activeChatId = chatId ?? selectedChat?.chat_id ?? null;

      if (
        !selectedChat ||
        !isViewingChat ||
        !activeChatId ||
        String(payload.chat_id) !== String(activeChatId) ||
        typerUserId !== String(selectedChat.user_id)
      ) {
        return;
      }

      setContactIsTyping(true);
      clearContactTypingLater();
    };

    const handlePrivateTypingStop = (payload: TypingIndicatorPayload) => {
      if (isGroupChat) return;
      if (Number(payload.user_id) === currentUserId) return;
      if (String(payload.user_id) !== String(selectedChat?.user_id ?? "")) {
        return;
      }

      if (contactTypingTimeoutRef.current) {
        clearTimeout(contactTypingTimeoutRef.current);
        contactTypingTimeoutRef.current = null;
      }
      setContactIsTyping(false);
    };

    const handleGroupTyping = (payload: TypingIndicatorPayload) => {
      if (!isGroupChat) return;
      if (Number(payload.user_id) === currentUserId) return;

      const activeChatId = chatId ?? selectedChat?.chat_id ?? selectedChat?.user_id ?? null;
      if (
        !selectedChat ||
        !isViewingChat ||
        !activeChatId ||
        String(payload.chat_id) !== String(activeChatId)
      ) {
        return;
      }

      setGroupTyperName(
        resolveTyperName(Number(payload.user_id), payload.user_name),
      );
      clearContactTypingLater();
    };

    const handleGroupTypingStop = (payload: TypingIndicatorPayload) => {
      if (!isGroupChat) return;
      if (Number(payload.user_id) === currentUserId) return;

      if (contactTypingTimeoutRef.current) {
        clearTimeout(contactTypingTimeoutRef.current);
        contactTypingTimeoutRef.current = null;
      }
      setGroupTyperName(null);
    };

    socket.on("typing_indicator", handlePrivateTyping);
    socket.on("typing_stop", handlePrivateTypingStop);
    socket.on("group_typing_indicator", handleGroupTyping);
    socket.on("group_typing_stop", handleGroupTypingStop);

    return () => {
      socket.off("typing_indicator", handlePrivateTyping);
      socket.off("typing_stop", handlePrivateTypingStop);
      socket.off("group_typing_indicator", handleGroupTyping);
      socket.off("group_typing_stop", handleGroupTypingStop);
      if (contactTypingTimeoutRef.current) {
        clearTimeout(contactTypingTimeoutRef.current);
      }
    };
  }, [socket, currentUserId, selectedChat, chatId, isViewingChat, isGroupChat]);

  useEffect(() => {
    if (!isGroupChat || !chatId || !orgId) {
      groupMemberNamesRef.current = new Map();
      return;
    }

    let cancelled = false;
    const activeGroupId = chatId;

    async function loadMemberNames() {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const data = await fetchGroupMembers(token, orgId, activeGroupId);
        if (cancelled) return;
        const map = new Map<number, string>();
        for (const member of data.members) {
          map.set(member.id, member.name);
        }
        groupMemberNamesRef.current = map;
      } catch {
        /* member names are optional for typing display */
      }
    }

    void loadMemberNames();
    return () => {
      cancelled = true;
    };
  }, [
    isGroupChat,
    chatId,
    orgId,
    isGroupChat ? (selectedChat as GroupChat | null)?.member_count : null,
  ]);

  useEffect(() => {
    if (!socket || currentUserId == null) {
      leaveChatRoom();
      return;
    }

    if (!isViewingChat || !chatId) {
      leaveChatRoom();
      return;
    }

    if (joinedChatIdRef.current && joinedChatIdRef.current !== chatId) {
      leaveChatRoom(joinedChatIdRef.current);
    }

    if (isGroupChat) {
      socket.emit("join_group_chat", chatId, currentUserId);
      joinedRoomIsGroupRef.current = true;
    } else {
      socket.emit("join_chat_room", chatId, currentUserId);
      joinedRoomIsGroupRef.current = false;
    }
    joinedChatIdRef.current = chatId;

    if (isGroupChat) {
      socket.emit("seen_group_message", {
        chat_id: chatId,
        user_id: currentUserId,
      });
    } else {
      socket.emit("seen_private_message", {
        chat_id: chatId,
        user_id: currentUserId,
      });
    }

    return () => {
      leaveChatRoom(chatId);
    };
  }, [socket, currentUserId, chatId, isViewingChat, isGroupChat, leaveChatRoom]);

  useEffect(() => {
    return () => {
      leaveChatRoom();
    };
  }, [leaveChatRoom]);

  const handleBackToList = useCallback(() => {
    leaveChatRoom();
    setMobileShowChat(false);
  }, [leaveChatRoom, setMobileShowChat]);

  useEffect(() => {
    if (!selectedChat) {
      setMessages([]);
      setChatId(null);
      setGroupManageOpen(false);
      setEmojiPickerOpen(false);
      exitDeleteMode();
      cancelEditing();
      clearPendingDelete();
      cancelReply();
      clearPendingMedia();
      return;
    }

    const nextChatId = isGroupChat
      ? (selectedChat.chat_id ?? selectedChat.user_id ?? null)
      : (selectedChat.chat_id ?? null);
    setChatId(nextChatId);
    openChatIdRef.current = nextChatId;
    exitDeleteMode();
    cancelEditing();
    clearPendingDelete();
    cancelReply();
    clearPendingMedia();

    setHistoryError(false);
    setHasEarlier(false);
    setShowJump(false);
    setNewBelow(false);
    pageRef.current = 1;
    atEndRef.current = true;
    lastMessageIdRef.current = null;

    if (!nextChatId) {
      setMessages([]);
      return;
    }

    if (
      !socket ||
      !isConnected ||
      currentUserId == null ||
      (!isGroupChat && contactUserId == null)
    ) {
      return;
    }

    const chatIdToLoad = nextChatId;
    let cancelled = false;

    setLoadingHistory(true);
    const historyPromise = isGroupChat
      ? fetchGroupChatHistory(socket, chatIdToLoad, currentUserId)
      : fetchPrivateChatHistory(
          socket,
          chatIdToLoad,
          currentUserId,
          contactUserId!,
          selectedChat.user_profile,
          { contactName: selectedChat.user_name },
        );

    historyPromise
      .then((history) => {
        if (cancelled) return;
        setMessages(history);
        setHasEarlier(history.length >= HISTORY_PAGE);
      })
      .catch(() => {
        if (cancelled) return;
        setMessages([]);
        setHistoryError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedChat, socket, isConnected, currentUserId, contactUserId, isGroupChat, exitDeleteMode, cancelEditing, clearPendingDelete, cancelReply, clearPendingMedia, historyTry]);

  const loadEarlier = async () => {
    if (!socket || !chatId || currentUserId == null || !selectedChat || loadingEarlier) return;
    const forChat = chatId;
    const page = pageRef.current + 1;
    setLoadingEarlier(true);
    try {
      const older = isGroupChat
        ? await fetchGroupChatHistory(socket, forChat, currentUserId, { page })
        : await fetchPrivateChatHistory(socket, forChat, currentUserId, Number(selectedChat.user_id), selectedChat.user_profile, { contactName: selectedChat.user_name, page });
      if (openChatIdRef.current !== forChat) return;
      pageRef.current = page;
      const box = scrollRef.current;
      if (box) keepFromEndRef.current = box.scrollHeight - box.scrollTop;
      setMessages((prev) => {
        const known = new Set(prev.map((m) => m.message_id));
        return [...older.filter((m) => !known.has(m.message_id)), ...prev];
      });
      setHasEarlier(older.length >= HISTORY_PAGE);
    } catch {
      /* the button stays, so it can be pressed again */
    } finally {
      setLoadingEarlier(false);
    }
  };

  const scrollToEnd = (behavior: ScrollBehavior) => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior });

  const onScroll = () => {
    const box = scrollRef.current;
    if (!box) return;
    const fromEnd = box.scrollHeight - box.scrollTop - box.clientHeight;
    // only scrolling up leaves the end: content that grows (a photo loading) does not
    if (fromEnd < 80) atEndRef.current = true;
    else if (box.scrollTop < lastTopRef.current) atEndRef.current = false;
    lastTopRef.current = box.scrollTop;
    setShowJump(!atEndRef.current && fromEnd > 240);
    if (atEndRef.current) setNewBelow(false);
  };

  // Open at the newest message, follow new ones while at the end, and never pull someone away who is reading older ones.
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    if (keepFromEndRef.current != null) {
      box.scrollTop = box.scrollHeight - keepFromEndRef.current;
      keepFromEndRef.current = null;
      return;
    }
    const newest = messages.at(-1);
    const before = lastMessageIdRef.current;
    lastMessageIdRef.current = newest?.message_id ?? null;
    if (!newest || newest.message_id === before) return;
    if (before === null) box.scrollTop = box.scrollHeight;
    else if (atEndRef.current || newest.is_outgoing) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
    else if (!messages.slice(0, -1).some((m) => m.message_id === before)) return;
    else setNewBelow(true);
  }, [messages, loadingHistory]);

  // the message box shrinking (reply bar, several lines, keyboard) must not hide the newest message
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const watcher = new ResizeObserver(() => { if (atEndRef.current) box.scrollTop = box.scrollHeight; });
    watcher.observe(box);
    if (box.firstElementChild) watcher.observe(box.firstElementChild); // photos load after the text
    return () => watcher.disconnect();
  }, [selectedChat?.user_id]);

  useEffect(() => {
    if (!socket || !selectedChat || currentUserId == null) return;
    if (!isGroupChat && contactUserId == null) return;

    const contactName = selectedChat.user_name;

    const mapIncoming = (raw: SocketMessageRecord) => {
      if (isGroupChat) {
        return mapSocketMessageToGroupChatMessage(raw, currentUserId);
      }
      return mapSocketMessageToChatMessage(
        raw,
        currentUserId,
        contactUserId!,
        selectedChat.user_profile,
        contactName,
      );
    };

    const mergeIncomingMessage = (raw: SocketMessageRecord) => {
      const incomingChatId = raw.chat_id ? String(raw.chat_id) : null;
      const activeChatId =
        chatId ?? selectedChat.chat_id ?? selectedChat.user_id ?? null;

      if (
        activeChatId &&
        incomingChatId &&
        incomingChatId !== activeChatId
      ) {
        return;
      }

      const mapped = mapIncoming(raw);
      if (!mapped) return;

      if (!activeChatId && incomingChatId) {
        setChatId(incomingChatId);
      }

      if (pendingReplyRef.current?.optimisticMessage.message_id.startsWith("temp-")) {
        const pending = pendingReplyRef.current.optimisticMessage;
        const sameReplyTarget =
          (pending.reply_to?.message_id ?? null) ===
          (mapped.reply_to?.message_id ?? null);
        if (
          mapped.is_outgoing &&
          mapped.text === pending.text &&
          sameReplyTarget
        ) {
          pendingReplyRef.current = null;
          setReplyError(null);
        }
      }

      if (pendingMediaRef.current?.optimisticMessage.message_id.startsWith("temp-media-")) {
        const pending = pendingMediaRef.current.optimisticMessage;
        if (
          mapped.is_outgoing &&
          mapped.text === pending.text &&
          (mapped.type ?? "text") === (pending.type ?? "text")
        ) {
          if (pendingMediaRef.current.localPreviewUrl) {
            URL.revokeObjectURL(pendingMediaRef.current.localPreviewUrl);
          }
          pendingMediaRef.current = null;
          setMediaError(null);
          setUploadingMedia(false);
        }
      }

      setMessages((prev) => {
        const withoutMatchingOptimistic =
          mapped.is_outgoing
            ? prev.filter((m) => {
                if (!m.message_id.startsWith("temp-") || !m.is_outgoing) {
                  return true;
                }
                if (m.message_id.startsWith("temp-media-")) {
                  const sameMedia =
                    m.text === mapped.text &&
                    (m.type ?? "text") === (mapped.type ?? "text");
                  return !sameMedia;
                }
                if (m.text !== mapped.text) return true;
                const sameReply =
                  (m.reply_to?.message_id ?? null) ===
                  (mapped.reply_to?.message_id ?? null);
                return !sameReply;
              })
            : prev;

        if (
          withoutMatchingOptimistic.some(
            (m) => m.message_id === mapped.message_id,
          )
        ) {
          return withoutMatchingOptimistic.map((m) =>
            m.message_id === mapped.message_id ? mapped : m,
          );
        }
        return [...withoutMatchingOptimistic, mapped];
      });
    };

    const handleReceive = (raw: SocketMessageRecord) => {
      mergeIncomingMessage(raw);
    };

    const handleReply = (raw: SocketMessageRecord) => {
      mergeIncomingMessage(raw);
    };

    const handleMedia = (raw: SocketMessageRecord) => {
      mergeIncomingMessage(raw);
    };

    const handleSeen = (payload: SeenPrivateMessagePayload) => {
      const activeChatId =
        chatId ?? selectedChat.chat_id ?? selectedChat.user_id ?? null;
      if (!activeChatId || String(payload.chat_id) !== String(activeChatId)) {
        return;
      }

      if (isGroupChat) {
        if (Number(payload.seen_by) === currentUserId) return;
        setMessages((prev) =>
          prev.map((msg) => {
            if (!msg.is_outgoing) return msg;
            if (
              payload.message_ids.length > 0 &&
              !payload.message_ids.includes(msg.message_id)
            ) {
              return msg;
            }
            return { ...msg, status: "read" as const };
          }),
        );
        return;
      }

      if (Number(payload.seen_by) !== contactUserId) {
        return;
      }

      setMessages((prev) =>
        prev.map((msg) => {
          if (!msg.is_outgoing) return msg;
          if (
            payload.message_ids.length > 0 &&
            !payload.message_ids.includes(msg.message_id)
          ) {
            return msg;
          }
          return { ...msg, status: "read" as const };
        }),
      );
    };

    const handleEdited = (raw: SocketMessageRecord) => {
      const incomingChatId = raw.chat_id ? String(raw.chat_id) : null;
      const activeChatId =
        chatId ?? selectedChat.chat_id ?? selectedChat.user_id ?? null;

      if (
        activeChatId &&
        incomingChatId &&
        incomingChatId !== activeChatId
      ) {
        return;
      }

      const mapped = mapIncoming(raw);
      if (!mapped) return;

      if (pendingEditRef.current?.messageId === mapped.message_id) {
        pendingEditRef.current = null;
        setEditError(null);
      }

      setMessages((prev) => {
        const exists = prev.some((m) => m.message_id === mapped.message_id);
        if (!exists) return prev;
        return prev.map((m) =>
          m.message_id === mapped.message_id ? mapped : m,
        );
      });

      if (editingMessageId === mapped.message_id) {
        setEditingMessageId(null);
        setMessage("");
      }
    };

    const handleDeleted = (raw: SocketMessageRecord) => {
      const messageId = String(raw._id);
      const incomingChatId = raw.chat_id ? String(raw.chat_id) : null;
      const activeChatId =
        chatId ?? selectedChat.chat_id ?? selectedChat.user_id ?? null;

      if (
        activeChatId &&
        incomingChatId &&
        incomingChatId !== activeChatId
      ) {
        return;
      }

      const pendingDelete = pendingDeleteRef.current;
      if (pendingDelete) {
        pendingDelete.pendingIds.delete(messageId);
        if (pendingDelete.pendingIds.size === 0) {
          pendingDeleteRef.current = null;
          setDeletingMessages(false);
          setDeleteError(null);
        }
      }

      setMessages((prev) =>
        prev.filter((msg) => msg.message_id !== messageId),
      );
    };

    const handleSocketError = (err: { message?: string }) => {
      const pendingEdit = pendingEditRef.current;
      if (pendingEdit) {
        setMessages((prev) =>
          prev.map((m) =>
            m.message_id === pendingEdit.messageId
              ? { ...m, text: pendingEdit.originalText }
              : m,
          ),
        );
        pendingEditRef.current = null;
        setEditingMessageId(pendingEdit.messageId);
        setEditError(err.message || "Could not edit message.");
        return;
      }

      const pendingDelete = pendingDeleteRef.current;
      if (pendingDelete) {
        setMessages(pendingDelete.snapshot);
        pendingDeleteRef.current = null;
        setDeletingMessages(false);
        setDeleteError(err.message || "Could not delete messages.");
        return;
      }

      const pendingReply = pendingReplyRef.current;
      if (pendingReply) {
        setMessages((prev) =>
          prev.filter(
            (m) => m.message_id !== pendingReply.optimisticMessage.message_id,
          ),
        );
        pendingReplyRef.current = null;
        setReplyError(err.message || "Could not send reply.");
        return;
      }

      const pendingMedia = pendingMediaRef.current;
      if (pendingMedia) {
        setMessages((prev) =>
          prev.filter(
            (m) => m.message_id !== pendingMedia.optimisticMessage.message_id,
          ),
        );
        if (pendingMedia.localPreviewUrl) {
          URL.revokeObjectURL(pendingMedia.localPreviewUrl);
        }
        pendingMediaRef.current = null;
        setUploadingMedia(false);
        setMediaError(err.message || "Could not send media.");
      }
    };

    if (isGroupChat) {
      socket.on("receive_group_message", handleReceive);
      socket.on("receive_group_reply_message", handleReply);
      socket.on("receive_group_media_message", handleMedia);
      socket.on("seen_group_message", handleSeen);
      socket.on("receive_group_edited_message", handleEdited);
      socket.on("receive_group_deleted_message", handleDeleted);
    } else {
      socket.on("receive_private_message", handleReceive);
      socket.on("receive_reply_message", handleReply);
      socket.on("receive_media_message", handleMedia);
      socket.on("seen_private_message", handleSeen);
      socket.on("receive_edited_message", handleEdited);
      socket.on("receive_deleted_message", handleDeleted);
    }
    socket.on("error", handleSocketError);
    return () => {
      if (isGroupChat) {
        socket.off("receive_group_message", handleReceive);
        socket.off("receive_group_reply_message", handleReply);
        socket.off("receive_group_media_message", handleMedia);
        socket.off("seen_group_message", handleSeen);
        socket.off("receive_group_edited_message", handleEdited);
        socket.off("receive_group_deleted_message", handleDeleted);
      } else {
        socket.off("receive_private_message", handleReceive);
        socket.off("receive_reply_message", handleReply);
        socket.off("receive_media_message", handleMedia);
        socket.off("seen_private_message", handleSeen);
        socket.off("receive_edited_message", handleEdited);
        socket.off("receive_deleted_message", handleDeleted);
      }
      socket.off("error", handleSocketError);
    };
  }, [socket, selectedChat, currentUserId, contactUserId, chatId, editingMessageId, isGroupChat]);

  const handleSaveEdit = useCallback(() => {
    const text = message.trim();
    if (
      !text ||
      !socket ||
      !selectedChat ||
      currentUserId == null ||
      !chatId ||
      !editingMessageId
    ) {
      return;
    }

    const original = messages.find((m) => m.message_id === editingMessageId);
    if (!original) return;

    if (text === original.text) {
      cancelEditing();
      return;
    }

    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
      typingStopTimeoutRef.current = null;
    }
    emitTypingStop();

    pendingEditRef.current = {
      messageId: editingMessageId,
      originalText: original.text,
    };
    setEditError(null);

    setMessages((prev) =>
      prev.map((m) =>
        m.message_id === editingMessageId
          ? { ...m, text, is_edited: true, status: "sent" as const }
          : m,
      ),
    );
    setEditingMessageId(null);
    setMessage("");

    socket.emit(isGroupChat ? "edit_group_message" : "edit_chat", {
      chat_id: chatId,
      user_id: currentUserId,
      message_id: pendingEditRef.current.messageId,
      new_content: text,
    });
  }, [
    message,
    socket,
    selectedChat,
    currentUserId,
    chatId,
    editingMessageId,
    messages,
    cancelEditing,
    emitTypingStop,
    isGroupChat,
  ]);

  const handleSendMedia = useCallback(
    async (file: File) => {
      if (!socket || !selectedChat || currentUserId == null || uploadingMedia) {
        return;
      }

      const validationError = validateChatMediaFile(file);
      if (validationError) {
        setMediaError(validationError);
        return;
      }

      setMediaError(null);
      setUploadingMedia(true);

      if (typingStopTimeoutRef.current) {
        clearTimeout(typingStopTimeoutRef.current);
        typingStopTimeoutRef.current = null;
      }
      emitTypingStop();

      const localPreviewUrl = URL.createObjectURL(file);
      const messageType = inferChatMessageTypeFromMime(file.type);
      const optimisticId = `temp-media-${Date.now()}`;
      const optimisticMessage: ChatMessage = {
        message_id: optimisticId,
        text: file.name,
        timestamp: new Date().toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        }),
        sent_at: new Date().toISOString(),
        is_outgoing: true,
        status: "sent",
        type: messageType,
        attachments: [
          {
            url: localPreviewUrl,
            file_name: file.name,
            mime_type: file.type,
            size: file.size,
          },
        ],
        media_uploading: true,
        reply_to: replyingTo,
      };

      pendingMediaRef.current = { optimisticMessage, localPreviewUrl };
      setMessages((prev) => [...prev, optimisticMessage]);

      try {
        const dataUrl = await fileToDataUrl(file);
        if (isGroupChat) {
          socket.emit("send_group_media", {
            sender: currentUserId,
            company_id: Number(orgId),
            chat_id: chatId,
            type: messageType,
            content: file.name,
            ...(replyingTo ? { reply_to: replyingTo.message_id } : {}),
            attachments: [
              {
                data: dataUrl,
                file_name: file.name,
                mime_type: file.type,
                size: file.size,
              },
            ],
          });
        } else {
          socket.emit("send_media", {
            sender: currentUserId,
            delivered_to: Number(selectedChat.user_id),
            company_id: Number(orgId),
            type: messageType,
            content: file.name,
            chat_type: "private",
            ...(chatId ? { chat_id: chatId } : {}),
            ...(replyingTo ? { reply_to: replyingTo.message_id } : {}),
            attachments: [
              {
                data: dataUrl,
                file_name: file.name,
                mime_type: file.type,
                size: file.size,
              },
            ],
          });
        }
        setReplyingTo(null);
      } catch {
        setMessages((prev) =>
          prev.filter((msg) => msg.message_id !== optimisticId),
        );
        URL.revokeObjectURL(localPreviewUrl);
        pendingMediaRef.current = null;
        setMediaError("Could not prepare file for upload.");
      } finally {
        setUploadingMedia(false);
      }
    },
    [
      socket,
      selectedChat,
      currentUserId,
      uploadingMedia,
      orgId,
      chatId,
      replyingTo,
      emitTypingStop,
      isGroupChat,
    ],
  );

  const handleAttachClick = useCallback(() => {
    if (deleteMode || editingMessageId || uploadingMedia) return;
    fileInputRef.current?.click();
  }, [deleteMode, editingMessageId, uploadingMedia]);

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) void handleSendMedia(file);
    },
    [handleSendMedia],
  );

  const handleSendMessage = useCallback(() => {
    if (editingMessageId) {
      handleSaveEdit();
      return;
    }

    const text = message.trim();
    if (!text || !socket || !selectedChat || currentUserId == null) return;

    if (typingStopTimeoutRef.current) {
      clearTimeout(typingStopTimeoutRef.current);
      typingStopTimeoutRef.current = null;
    }
    emitTypingStop();

    const optimisticId = `temp-${Date.now()}`;
    const optimisticMessage: ChatMessage = {
      message_id: optimisticId,
      text,
      timestamp: new Date().toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      }),
      sent_at: new Date().toISOString(),
      is_outgoing: true,
      status: "sent",
      reply_to: replyingTo,
    };

    setMessage("");
    setMessages((prev) => [...prev, optimisticMessage]);

    if (replyingTo) {
      pendingReplyRef.current = { optimisticMessage };
      setReplyError(null);

      if (isGroupChat) {
        socket.emit("reply_to_group_message", {
          chat_id: chatId,
          user_id: currentUserId,
          message_id: replyingTo.message_id,
          content: text,
          company_id: Number(orgId),
          type: "text",
        });
      } else {
        socket.emit("reply_to_message", {
          chat_id: chatId,
          user_id: currentUserId,
          message_id: replyingTo.message_id,
          content: text,
          delivered_to: Number(selectedChat.user_id),
          company_id: Number(orgId),
          chat_type: "private",
          type: "text",
        });
      }

      setReplyingTo(null);
      return;
    }

    if (isGroupChat) {
      socket.emit("send_group_message", {
        sender: currentUserId,
        company_id: Number(orgId),
        chat_id: chatId,
        type: "text",
        content: text,
      });
      return;
    }

    socket.emit("send_private_message", {
      sender: currentUserId,
      delivered_to: Number(selectedChat.user_id),
      type: "text",
      content: text,
      company_id: Number(orgId),
      chat_type: "private",
      ...(chatId ? { chat_id: chatId } : {}),
    });
  }, [message, socket, selectedChat, currentUserId, orgId, chatId, emitTypingStop, editingMessageId, handleSaveEdit, replyingTo, isGroupChat]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // phones have no Shift+Enter, so Enter adds a line there and the button sends
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      handleSendMessage();
    }
    if (e.key === "Escape") {
      if (emojiPickerOpen) setEmojiPickerOpen(false);
      else if (editingMessageId) cancelEditing();
      else if (replyingTo) cancelReply();
    }
  };

  if (!selectedChat) return <Welcome />;

  const members = (selectedChat as GroupChat).member_count;
  const typing = isGroupChat ? (groupTyperName ? `${groupTyperName} is typing…` : null) : contactIsTyping ? "typing…" : null;
  const online = !isGroupChat && contactActiveStatus.isOnline;
  const problem = editError ?? replyError ?? mediaError ?? deleteError;
  const openDetails = () => {
    if (isGroupChat) setGroupManageOpen(true);
    else if (pathname?.startsWith("/user-dashboard/")) openProfile({ user_id: Number(selectedChat.user_id), user_name: selectedChat.user_name, user_image: selectedChat.user_profile });
    else openAvatarPreview({ name: selectedChat.user_name, imageUrl: selectedChat.user_profile });
  };

  return (
    <section aria-label={`Chat with ${selectedChat.user_name}`} className={`relative h-full min-w-0 flex-1 flex-col bg-[#f5f0fb] ${mobileShowChat ? "flex" : "hidden lg:flex"}`}>
      <header className="flex shrink-0 items-center gap-2 border-b border-[#e9e0ee] bg-white/90 px-2 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] sm:px-4 lg:pt-2.5">
        <button type="button" onClick={handleBackToList} aria-label="Back to chats" className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl text-[17px] transition hover:bg-[#f1ecff] lg:hidden"><FaArrowLeft aria-hidden /></button>
        <button type="button" onClick={openDetails} title={isGroupChat ? "Group info" : "View profile"} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left transition hover:bg-[#f6f2ff]">
          <ChatAvatar name={selectedChat.user_name} imageUrl={selectedChat.user_profile} size="sm" isGroup={isGroupChat} showOnline={!isGroupChat} isOnline={online} interactive={false} />
          <span className="min-w-0">
            <span className="block truncate text-[16px] font-bold leading-5 tracking-[-0.02em]">{selectedChat.user_name}</span>
            <span className={`block truncate text-[13px] leading-[18px] ${typing || (online && isConnected) ? "font-medium text-[#0a8a4a]" : "text-[#4a4d78]"}`}>
              {!isConnected ? "Connecting…" : typing ?? (isGroupChat ? (members ? `${members} members` : "Group") : online ? "Online" : contactActiveStatus.lastActiveTime ? formatLastActiveLabel(contactActiveStatus.lastActiveTime, false).replace(/^l/, "L") : "Offline")}
            </span>
          </span>
        </button>
        <button type="button" onClick={openDetails} aria-label={isGroupChat ? "Group info" : "View profile"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1ecff] text-[17px] text-[#5a34cb] transition hover:bg-[#e2d8ff]"><FaCircleInfo aria-hidden /></button>
      </header>

      {isGroupChat && chatId ? <GroupManagePanel open={groupManageOpen} onClose={() => setGroupManageOpen(false)} orgId={orgId} groupId={chatId} onGroupUpdated={handleGroupUpdated} /> : null}

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={onScroll} role="log" aria-label="Messages"
          className="h-full overflow-y-auto overflow-x-hidden overscroll-contain bg-[radial-gradient(#ddd0f3_1px,transparent_1px)] [background-size:22px_22px] px-2.5 pb-4 pt-2 [scrollbar-color:#cdbff5_transparent] [scrollbar-width:thin] sm:px-5">
          <div className="mx-auto flex min-h-full max-w-[1080px] flex-col justify-end">
            {loadingHistory ? (
              <div className="flex flex-1 flex-col justify-end gap-3 py-4" aria-busy="true" aria-label="Loading messages">{["w-52", "ml-auto w-64", "w-72", "ml-auto w-40"].map((c) => <span key={c} className={`h-11 max-w-[70%] animate-pulse rounded-2xl bg-white ${c}`} />)}</div>
            ) : historyError ? (
              <div className="m-auto rounded-2xl bg-white p-5 text-center shadow-sm"><p className="text-[14px]">Messages could not be loaded.</p><button type="button" onClick={() => setHistoryTry((n) => n + 1)} className="mt-2 text-[14px] font-semibold text-[#5a34cb] underline">Try again</button></div>
            ) : messages.length === 0 ? (
              <div className="m-auto flex max-w-[320px] flex-col items-center py-8 text-center">
                <ChatAvatar name={selectedChat.user_name} imageUrl={selectedChat.user_profile} size="lg" isGroup={isGroupChat} interactive={false} />
                <h2 className="mt-3 text-[17px] font-bold">{selectedChat.user_name}</h2>
                <p className="mt-1 text-[14px] leading-[21px] text-[#4a4d78]">No messages yet. Start the conversation.</p>
                <button type="button" disabled={!isConnected} onClick={() => { handleMessageChange("Hello 👋"); inputRef.current?.focus(); }} className="mt-3.5 h-10 rounded-xl border border-[#cdbff5] bg-white px-4 text-[14px] font-semibold text-[#5a34cb] transition hover:bg-[#f1ecff]">Say hello 👋</button>
              </div>
            ) : (
              <>
                {hasEarlier ? <button type="button" onClick={() => void loadEarlier()} disabled={loadingEarlier} className="mx-auto mt-2 h-9 rounded-xl border border-[#ddd3e8] bg-white px-4 text-[13px] font-semibold text-[#5a34cb] transition hover:bg-[#f1ecff]">{loadingEarlier ? "Loading…" : "Load earlier messages"}</button> : null}
                {messages.map((m, i) => {
                  const day = dayLabel(m.sent_at), newDay = i === 0 || day !== dayLabel(messages[i - 1].sent_at);
                  return (
                    <Fragment key={m.message_id}>
                      {newDay ? <p className="my-3 flex justify-center"><span className="rounded-full border border-[#e4daf0] bg-white px-3 text-[12px] font-semibold leading-[26px] text-[#4a4d78]">{day}</span></p> : null}
                      <MessageBubble message={m} contactName={selectedChat.user_name} contactProfile={selectedChat.user_profile} isGroupChat={isGroupChat}
                        first={newDay || !sameRun(messages[i - 1], m)} last={!messages[i + 1] || day !== dayLabel(messages[i + 1].sent_at) || !sameRun(m, messages[i + 1])}
                        deleteMode={deleteMode} selected={selectedDeleteIds.includes(m.message_id)} menuOpen={openMessageMenuId === m.message_id} menuRef={messageMenuRef}
                        onSelect={() => toggleDeleteSelection(m.message_id)} onMenu={(open) => setOpenMessageMenuId(open ? m.message_id : null)}
                        onEdit={() => startEditingMessage(m)} onReply={() => startReplyMessage(m)} onDelete={() => enterDeleteMode(m.message_id)} />
                    </Fragment>
                  );
                })}
              </>
            )}
          </div>
        </div>
        {showJump ? <button type="button" onClick={() => scrollToEnd("smooth")} className="absolute bottom-3 right-4 flex h-10 items-center gap-2 rounded-full border border-[#ddd3e8] bg-white px-3.5 text-[13px] font-semibold text-[#5a34cb] shadow-[0_6px_16px_rgba(40,24,110,0.2)] transition hover:bg-[#f1ecff]"><FaArrowDown aria-hidden />{newBelow ? "New messages" : "Latest"}</button> : null}
      </div>

      <footer className="shrink-0 border-t border-[#e9e0ee] bg-white/90 px-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-4 lg:pb-3">
        <div className="relative mx-auto max-w-[1080px]">
          {problem ? <p role="alert" className="mb-2 rounded-xl bg-[#fdd9de] px-3 py-2 text-[13px] font-medium text-[#9c0d2e]">{problem}</p> : null}
          {deleteMode ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-[14px] font-semibold"><input type="checkbox" checked={allDeletableSelected} onChange={toggleSelectAllDeletable} className="h-[18px] w-[18px] accent-[#5a34cb]" />{selectedDeleteIds.length ? `${selectedDeleteIds.length} selected` : "Select all of mine"}</label>
              <div className="flex gap-2"><button type="button" onClick={exitDeleteMode} className={BTN.plain}>Cancel</button><button type="button" onClick={handleConfirmDelete} disabled={!selectedDeleteIds.length || deletingMessages} className={BTN.danger}><FaTrashCan aria-hidden /> Delete</button></div>
            </div>
          ) : (
            <>
              {editingMessageId || replyingTo ? (
                <div className="mb-2 flex items-center gap-3 rounded-xl border-l-4 border-[#6b42e0] bg-[#f1ecff] py-2 pl-3 pr-1.5">
                  <div className="min-w-0 flex-1"><p className="text-[12.5px] font-bold leading-[18px] text-[#5a34cb]">{editingMessageId ? "Edit message" : `Reply to ${replyingTo?.sender_name}`}</p><p className="truncate text-[13px] leading-[18px] text-[#4a4d78]">{editingMessageId ? "Change the text, then save it" : replyingTo?.text}</p></div>
                  <button type="button" onClick={editingMessageId ? cancelEditing : cancelReply} aria-label="Cancel" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition hover:bg-white"><FaXmark aria-hidden /></button>
                </div>
              ) : null}
              <div ref={emojiRef}>
                {emojiPickerOpen ? <EmojiPicker onSelect={handleEmojiSelect} onClose={() => setEmojiPickerOpen(false)} /> : null}
                <div className="flex items-end gap-2">
                  <div className="flex min-w-0 flex-1 items-end rounded-[22px] border border-[#ddd3e8] bg-[#faf7ff] p-1 transition focus-within:border-[#6b42e0] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#6b42e0]/20">
                    <button type="button" onClick={() => setEmojiPickerOpen((o) => !o)} disabled={!isConnected} aria-label="Emoji" aria-expanded={emojiPickerOpen} className={`${TOOL} ${emojiPickerOpen ? "bg-[#ece5ff] text-[#5a34cb]" : ""}`}><FaRegFaceSmile aria-hidden /></button>
                    <textarea ref={inputRef} rows={1} value={message} onChange={(e) => handleMessageChange(e.target.value)} onBlur={handleMessageBlur} onKeyDown={onKeyDown} disabled={!isConnected}
                      placeholder={!isConnected ? "Connecting…" : editingMessageId ? "Edit message" : "Type a message"} aria-label={editingMessageId ? "Edit message" : "Message"}
                      className="max-h-[132px] min-w-0 flex-1 resize-none bg-transparent px-1.5 py-2 text-[16px] leading-6 outline-none [field-sizing:content] [scrollbar-width:thin] placeholder:text-[#6a6d8f] sm:text-[14.5px]" />
                    <button type="button" onClick={handleAttachClick} disabled={!isConnected || uploadingMedia || !!editingMessageId} aria-label="Attach a file" title="Attach a file (up to 15 MB)" className={TOOL}><FaPaperclip aria-hidden /></button>
                  </div>
                  <button type="button" onClick={handleSendMessage} disabled={!isConnected || !message.trim()} aria-label={editingMessageId ? "Save message" : "Send message"} className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6b42e0] to-[#5230bd] text-[18px] text-white shadow-[0_4px_12px_rgba(90,52,203,0.35)] transition hover:brightness-110 disabled:opacity-45 disabled:shadow-none">{editingMessageId ? <FaCheck aria-hidden /> : <FaPaperPlane aria-hidden />}</button>
                </div>
              </div>
              <input ref={fileInputRef} type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip" className="hidden" onChange={handleFileInputChange} aria-hidden tabIndex={-1} />
            </>
          )}
        </div>
      </footer>
    </section>
  );
}

const TOOL = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[18px] text-[#4a4d78] transition hover:bg-[#ece5ff] hover:text-[#5a34cb] disabled:opacity-45";

function dayLabel(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString("en-IN", days < 7 ? { weekday: "long" } : { day: "numeric", month: "long", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
}

/** Same person, within five minutes: shown as one block. */
function sameRun(a: ChatMessage | undefined, b: ChatMessage) {
  if (!a || a.is_outgoing !== b.is_outgoing || (a.sender_name ?? "") !== (b.sender_name ?? "")) return false;
  return !a.sent_at || !b.sent_at || Math.abs(new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime()) < 5 * 60_000;
}

function Welcome() {
  const { setNewChatOpen } = useChatContext();
  return (
    <section aria-label="No chat open" className="relative hidden h-full min-w-0 flex-1 items-center justify-center overflow-hidden bg-[#f5f0fb] bg-[radial-gradient(#ddd0f3_1px,transparent_1px)] p-6 [background-size:22px_22px] lg:flex">
      <div className="flex max-w-[400px] flex-col items-center text-center">
        <svg viewBox="0 0 260 170" className="h-auto w-[250px]" aria-hidden>
          <defs><linearGradient id="cw-a" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7d53f0" /><stop offset="1" stopColor="#4a2fae" /></linearGradient><linearGradient id="cw-b" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffc46b" /><stop offset="1" stopColor="#ff8c6e" /></linearGradient></defs>
          <ellipse cx="130" cy="158" rx="96" ry="9" fill="#5a34cb" opacity=".12" />
          <path d="M42 18h112a20 20 0 0 1 20 20v44a20 20 0 0 1-20 20H76l-26 22v-22h-8a20 20 0 0 1-20-20V38a20 20 0 0 1 20-20z" fill="url(#cw-a)" />
          <rect x="44" y="42" width="92" height="9" rx="4.5" fill="#fff" opacity=".95" /><rect x="44" y="60" width="66" height="9" rx="4.5" fill="#fff" opacity=".55" />
          <path d="M136 72h76a18 18 0 0 1 18 18v32a18 18 0 0 1-18 18h-4v18l-22-18h-50a18 18 0 0 1-18-18V90a18 18 0 0 1 18-18z" fill="#fff" stroke="#e2d8f3" strokeWidth="2" />
          <circle cx="152" cy="106" r="7" fill="url(#cw-b)" /><circle cx="174" cy="106" r="7" fill="url(#cw-b)" opacity=".75" /><circle cx="196" cy="106" r="7" fill="url(#cw-b)" opacity=".5" />
          <circle cx="206" cy="36" r="8" fill="#2fe39b" /><circle cx="14" cy="112" r="5" fill="#ffb14d" /><circle cx="230" cy="58" r="4" fill="#b9a5ff" />
        </svg>
        <h2 className="mt-4 text-[22px] font-bold leading-7 tracking-[-0.03em]">Talk to your team</h2>
        <p className="mt-1.5 text-[14.5px] leading-[22px] text-[#4a4d78]">Choose a conversation on the left, or start a new one with anyone in the company.</p>
        <button type="button" onClick={() => setNewChatOpen(true)} className={`${BTN.primary} mt-4 h-11!`}><FaPenToSquare aria-hidden /> New chat</button>
      </div>
    </section>
  );
}
