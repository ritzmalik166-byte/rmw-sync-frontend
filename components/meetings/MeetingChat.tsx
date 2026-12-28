"use client";

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FaArrowLeft, FaVideo } from "react-icons/fa6";
import { SocketContext } from "@/components/sockets/Socket.Provider";
import { useChatContext } from "@/components/sync-connection/ChatContext";
import { fmtClock, fmtWhen, isOpen, type MeetingNotice, meetingPath, meetingRequest, meetingUrl } from "@/lib/meetings";
import { CopyButton } from "./MeetingsPage";

/** Id of the pinned conversation with invitations and reminders. It is kept in MySQL, unlike the chats with people. */
export const MEETINGS_CHAT = "meetings";

export function useMeetingNotices(orgId: string) {
  const [list, setList] = useState<MeetingNotice[] | null>(null);
  const { socket } = useContext(SocketContext);
  const reload = useCallback(() => { if (orgId) meetingRequest<MeetingNotice[]>(orgId, "/notices").then(setList, () => setList((l) => l ?? [])); }, [orgId]);
  useEffect(() => {
    reload();
    const t = setInterval(reload, 60_000);
    socket?.on("meetings_updated", reload);
    return () => { clearInterval(t); socket?.off("meetings_updated", reload); };
  }, [socket, reload]);
  return { list, reload, setList };
}

export const noticeText = (n: MeetingNotice) => ({
  invite: `${n.owner_name} invited you to a meeting`, updated: `${n.owner_name} changed the meeting`, cancelled: `${n.owner_name} cancelled the meeting`, removed: "You are not invited to this meeting any more",
  reminder: `Your meeting starts in ${n.minutes} ${n.minutes === 1 ? "minute" : "minutes"}`,
})[n.kind];

/** The pinned line above the chats. */
export function MeetingsChatRow({ orgId }: { orgId: string }) {
  const { list } = useMeetingNotices(orgId);
  const { selectedChat, selectChat } = useChatContext();
  const last = list?.at(-1), on = selectedChat?.user_id === MEETINGS_CHAT, unread = on ? 0 : list?.filter((n) => !n.is_read).length ?? 0;
  if (!last) return null;
  return (
    <button type="button" aria-current={on || undefined} onClick={() => selectChat({ user_id: MEETINGS_CHAT, user_name: "Meetings", unread_count: 0 })}
      className={`mb-1 flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition ${on ? "bg-gradient-to-r from-[#e6dcff] to-[#f0eaff] shadow-[inset_0_0_0_1px_#cdbff5]" : "hover:bg-[#f3eefe]"}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7145e2] to-[#5a34cb] text-[16px] text-white" aria-hidden><FaVideo /></span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[13px] leading-5 ${unread ? "font-bold" : "font-semibold"}`}>Meetings</span>
        <span className="block truncate text-[12px] leading-[18px] text-[#4a4d78]">{noticeText(last)}: {last.title}</span>
      </span>
      {unread ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#5a34cb] px-1.5 text-[11px] font-bold tabular-nums text-white" aria-label={`${unread} unread`}>{unread}</span> : null}
    </button>
  );
}

/** The conversation itself: read only. */
export default function MeetingChat({ orgId }: { orgId: string }) {
  const { list, setList } = useMeetingNotices(orgId);
  const { selectChat, setMobileShowChat } = useChatContext();
  const end = useRef<HTMLDivElement>(null);
  const count = list?.length, unread = list?.some((n) => !n.is_read);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [count]);
  useEffect(() => { if (unread) meetingRequest(orgId, "/notices/read", { method: "POST" }).then(() => setList((l) => l?.map((n) => ({ ...n, is_read: true })) ?? l), () => undefined); }, [unread, orgId, setList]);
  return (
    <section aria-label="Meetings" className="flex min-w-0 flex-1 flex-col bg-white/60">
      <header className="flex h-[62px] shrink-0 items-center gap-3 border-b border-[#e9e0ee] px-4">
        <button type="button" onClick={() => { setMobileShowChat(false); selectChat(null); }} aria-label="Back to chats" className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[#f1ecff] lg:hidden"><FaArrowLeft aria-hidden /></button>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#7145e2] to-[#5a34cb] text-white" aria-hidden><FaVideo /></span>
        <div><h2 className="text-[14px] font-bold leading-5">Meetings</h2><p className="text-[12px] leading-4 text-[#4a4d78]">Invitations and reminders</p></div>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
        {list?.map((n) => (
          <article key={n.id} className="max-w-[460px] rounded-2xl rounded-tl-md border border-[#e9e0ee] bg-white px-4 py-3 shadow-sm">
            <p className="text-[12.5px] leading-5 text-[#4a4d78]">{noticeText(n)}</p>
            <h3 className="text-[14px] font-bold leading-5 [overflow-wrap:anywhere]">{n.title}</h3>
            <p className="mt-0.5 text-[12.5px] leading-5">{fmtWhen(n.starts_at)}, {n.duration_min} minutes</p>
            {n.password ? <>
              <p className="mt-1 break-all text-[12.5px] leading-5">Link: <Link href={meetingPath(orgId, n.code)} className="font-medium text-[#4f2bb8] underline underline-offset-2">{meetingUrl(orgId, n.code)}</Link></p>
              <p className="text-[12.5px] leading-5">Password: <b className="font-semibold tracking-wide">{n.password}</b></p>
              <p className="mt-2.5 flex flex-wrap gap-2">{isOpen(n) ? <Link href={meetingPath(orgId, n.code)} className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#5a34cb] px-4 text-[12.5px] font-semibold text-white hover:bg-[#4a2ab0]"><FaVideo aria-hidden /> Open meeting</Link> : null}<CopyButton text={`${meetingUrl(orgId, n.code)}\nPassword: ${n.password}`} label="Copy link and password" /></p>
            </> : null}
            <p className="mt-1.5 text-right text-[11px] text-[#5d6086]">{new Date(n.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, {fmtClock(n.created_at)}</p>
          </article>
        ))}
        <div ref={end} />
      </div>
    </section>
  );
}
