"use client";

import type { ReactNode, RefObject } from "react";
import { FaArrowDown, FaCheck, FaCheckDouble, FaEllipsisVertical, FaFileLines, FaPen, FaRegClock, FaReply, FaTrashCan } from "react-icons/fa6";
import ChatAvatar from "./ChatAvatar";
import type { ChatMessage } from "./types";

const fileSize = (b?: number) => (!b ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

/** Plain text with web links made clickable. */
function RichText({ text, out }: { text: string; out: boolean }) {
  return text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i): ReactNode =>
    i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={`break-all underline underline-offset-2 ${out ? "text-white" : "text-[#5a34cb]"}`}>{part}</a> : part);
}

function Media({ message, out }: { message: ChatMessage; out: boolean }) {
  const file = message.attachments?.[0];
  if (!file?.url) return null;
  const name = file.file_name || message.text || "File";
  if (message.type === "image") {
    return <a href={file.url} target="_blank" rel="noopener noreferrer" className="-mx-1.5 -mt-0.5 mb-1 block overflow-hidden rounded-xl"><img src={file.url} alt={name} className="max-h-72 min-h-24 w-full max-w-[340px] bg-black/5 object-cover" /></a>;
  }
  if (message.type === "video") return <video src={file.url} controls className="-mx-1.5 mb-1 max-h-72 max-w-full rounded-xl"><track kind="captions" /></video>;
  if (message.type === "audio") return <audio src={file.url} controls className="mb-1 w-[250px] max-w-full"><track kind="captions" /></audio>;
  return (
    <a href={file.url} target="_blank" rel="noopener noreferrer" className={`mb-1 flex min-w-[210px] items-center gap-3 rounded-xl px-2.5 py-2 transition ${out ? "bg-white/15 hover:bg-white/25" : "bg-[#f1ecff] hover:bg-[#e6dcff]"}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[17px] ${out ? "bg-white/20" : "bg-white text-[#5a34cb]"}`} aria-hidden><FaFileLines /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold leading-5">{name}</span><span className={`block text-[12px] leading-4 ${out ? "text-[#e0d8ff]" : "text-[#4a4d78]"}`}>{fileSize(file.size) || "Document"}</span></span>
      <FaArrowDown className="shrink-0 text-[12px]" aria-hidden />
    </a>
  );
}

const MENU_ROW = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] font-medium transition";

export default function MessageBubble({ message: m, contactName, contactProfile, isGroupChat, first, last, deleteMode, selected, menuOpen, menuRef, onSelect, onMenu, onEdit, onReply, onDelete }: {
  message: ChatMessage; contactName: string; contactProfile?: string | null; isGroupChat: boolean;
  /** first / last message of a run by the same person */
  first: boolean; last: boolean; deleteMode: boolean; selected: boolean; menuOpen: boolean; menuRef: RefObject<HTMLDivElement | null>;
  onSelect: () => void; onMenu: (open: boolean) => void; onEdit: () => void; onReply: () => void; onDelete: () => void;
}) {
  const out = m.is_outgoing;
  const hasMedia = Boolean(m.attachments?.[0]?.url);
  const isText = (m.type ?? "text") === "text";
  const saved = !m.message_id.startsWith("temp-") && !m.media_uploading;
  const canDelete = out && saved;
  const selectable = deleteMode && canDelete;
  const name = isGroupChat ? m.sender_name ?? contactName : contactName;
  const corner = out ? `${first ? "" : "rounded-tr-md"} ${last ? "rounded-br-md" : "rounded-br-md"}` : `${first ? "" : "rounded-tl-md"} rounded-bl-md`;

  return (
    <div className={`group flex items-end gap-2 ${out ? "justify-end" : "justify-start"} ${first ? "mt-3" : "mt-[3px]"}`}>
      {selectable ? <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select message: ${m.text}`} className="mb-3 h-[18px] w-[18px] shrink-0 accent-[#5a34cb]" /> : null}
      {out ? null : last ? <ChatAvatar name={name} imageUrl={m.user_profile ?? contactProfile} size="xs" /> : <span className="w-8 shrink-0" />}
      <div className={`relative flex min-w-0 max-w-[82%] items-center gap-1 sm:max-w-[68%] ${out ? "flex-row-reverse" : ""}`}>
        <div onClick={selectable ? onSelect : undefined}
          className={`min-w-0 rounded-[18px] px-3.5 py-2 ${corner} ${selectable ? "cursor-pointer" : ""} ${selected ? "ring-2 ring-[#fb7a0a]" : ""} ${out ? "bg-gradient-to-br from-[#6b42e0] to-[#5230bd] text-white shadow-[0_3px_10px_rgba(90,52,203,0.25)]" : "border border-[#ebe3f1] bg-white shadow-[0_2px_6px_rgba(88,70,140,0.08)]"}`}>
          {isGroupChat && !out && first && m.sender_name ? <p className="mb-0.5 text-[12.5px] font-bold leading-[18px] text-[#5a34cb]">{m.sender_name}</p> : null}
          {m.reply_to ? (
            <div className={`mb-1.5 rounded-lg border-l-[3px] px-2.5 py-1.5 ${out ? "border-[#ffc46b] bg-white/15" : "border-[#6b42e0] bg-[#f1ecff]"}`}>
              <p className={`text-[12px] font-semibold leading-4 ${out ? "text-[#ffd79a]" : "text-[#5a34cb]"}`}>{m.reply_to.sender_name}</p>
              <p className={`line-clamp-2 break-words text-[12.5px] leading-[18px] ${out ? "text-[#ece6ff]" : "text-[#4a4d78]"}`}>{m.reply_to.text}</p>
            </div>
          ) : null}
          {hasMedia ? <Media message={m} out={out} /> : null}
          {isText || (!hasMedia && m.text) ? <p className="whitespace-pre-wrap break-words text-[14.5px] leading-[21px]"><RichText text={m.text} out={out} /></p> : null}
          <p className={`mt-0.5 flex items-center justify-end gap-1.5 text-[11.5px] leading-4 ${out ? "text-[#ddd3ff]" : "text-[#5d6086]"}`}>
            {m.media_uploading ? <span>Uploading…</span> : null}
            {m.is_edited ? <span>Edited</span> : null}
            <span className="tabular-nums">{m.timestamp}</span>
            {out ? (
              <span role="img" aria-label={!saved ? "Sending" : m.status === "read" ? "Read" : m.status === "delivered" ? "Delivered" : "Sent"} className={m.status === "read" ? "text-[#5ff0b4]" : ""}>
                {!saved ? <FaRegClock className="text-[10px]" /> : m.status === "read" || m.status === "delivered" ? <FaCheckDouble /> : <FaCheck />}
              </span>
            ) : null}
          </p>
        </div>
        {saved && !deleteMode ? (
          <div ref={menuOpen ? menuRef : undefined} className="relative shrink-0">
            <button type="button" onClick={() => onMenu(!menuOpen)} aria-label="Message options" aria-expanded={menuOpen}
              className={`flex h-8 w-8 items-center justify-center rounded-full text-[13px] text-[#4a4d78] transition hover:bg-white focus-visible:opacity-100 ${menuOpen ? "bg-white" : "lg:opacity-0 lg:group-hover:opacity-100"}`}><FaEllipsisVertical aria-hidden /></button>
            {menuOpen ? (
              <div className={`absolute bottom-full z-30 mb-1 w-36 rounded-xl border border-[#e2d8ee] bg-white p-1 shadow-[0_12px_30px_rgba(40,24,110,0.22)] ${out ? "right-0" : "left-0 max-sm:-left-24"}`}>
                <button type="button" onClick={onReply} className={`${MENU_ROW} hover:bg-[#f1ecff]`}><FaReply className="text-[#5a34cb]" aria-hidden /> Reply</button>
                {canDelete && isText ? <button type="button" onClick={onEdit} className={`${MENU_ROW} hover:bg-[#f1ecff]`}><FaPen className="text-[#5a34cb]" aria-hidden /> Edit</button> : null}
                {canDelete ? <button type="button" onClick={onDelete} className={`${MENU_ROW} text-[#b80f36] hover:bg-[#fdeaed]`}><FaTrashCan aria-hidden /> Delete</button> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
