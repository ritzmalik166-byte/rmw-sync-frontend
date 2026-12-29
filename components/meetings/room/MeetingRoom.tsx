"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type Participant, type Room, Track } from "livekit-client";
import {
  FaChevronLeft, FaChevronRight, FaDesktop, FaDownload, FaEllipsisVertical, FaFile, FaGear, FaHand, FaMessage, FaMicrophone, FaMicrophoneSlash, FaPaperclip, FaPaperPlane, FaPhoneSlash, FaUsers, FaVideo, FaVideoSlash, FaXmark,
} from "react-icons/fa6";
import { Dialog, dangerBtn, plainBtn, primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { titleCase } from "@/lib/teamMap";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { fmtClock, fmtLeft, type JoinAnswer, type Member, type OwnerAction, type RoomMessage, startOf, useNow } from "@/lib/meetings";
import Tile, { Sound } from "./Tile";
import { type Gone, type RoomActions, type Start, useRoom } from "./useRoom";

const PER_PAGE = 12;
const FILE_TYPES = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mp3,.wav,.m4a,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.zip";
type Ask = { member: Member; what: "screen" | "files" };

export default function MeetingRoom({ orgId, answer, start, onGone }: { orgId: string; answer: JoinAnswer; start: Start; onGone: (why: Gone) => void }) {
  const { room, state, connected, toast, needsClick, actions } = useRoom(orgId, answer, start, onGone);
  const [panel, setPanel] = useState<"chat" | "people" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [settings, setSettings] = useState(false);
  const [page, setPage] = useState(0);
  const [seen, setSeen] = useState(answer.messages.length);
  const now = useNow();

  const members = useMemo(() => new Map(state.members.map((m) => [m.user_id, m])), [state.members]);
  const me = members.get(state.me), owner = state.meeting.is_owner, local = room.localParticipant;
  const people: Participant[] = [local, ...room.remoteParticipants.values()];
  const screens = people.filter((p) => p.isScreenShareEnabled);
  const pages = Math.max(1, Math.ceil(people.length / PER_PAGE)), at = Math.min(page, pages - 1);
  const shown = people.slice(at * PER_PAGE, (at + 1) * PER_PAGE);
  const cols = shown.length <= 1 ? 1 : shown.length <= 4 ? 2 : shown.length <= 9 ? 3 : 4;
  const asks: Ask[] = owner ? state.members.flatMap((m) => (["screen", "files"] as const).filter((w) => m[w] === "asked").map((what) => ({ member: m, what }))) : [];
  const unread = panel === "chat" ? 0 : Math.max(0, state.messages.length - seen);
  const show = (p: "chat" | "people") => { setSeen(state.messages.length); setPanel((x) => (x === p ? null : p)); };
  const memberOf = (p: Participant) => members.get(Number(p.identity));

  // closing the tab by accident asks first, like the exit button
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const screenLabel = local.isScreenShareEnabled ? "Stop sharing" : me?.screen === "yes" ? "Share screen" : me?.screen === "asked" ? "Waiting for host" : "Ask to share screen";
  return (
    <div className="fixed inset-0 flex flex-col bg-hr-nav text-white [font-family:var(--font-inter),system-ui,sans-serif]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 px-4">
        <div className="min-w-0"><h1 className="truncate text-[15px] font-semibold leading-5">{state.meeting.title}</h1><p className="text-[12px] leading-4 text-white/75">Host: {owner ? "you" : state.meeting.owner_name}</p></div>
        <p className="flex shrink-0 items-center gap-4 text-[12.5px] text-white/85"><span className="inline-flex items-center gap-2" aria-label={`${people.length} in the meeting`}><FaUsers aria-hidden /> {people.length}</span><span className="tabular-nums">{fmtLeft(Math.max(0, now - startOf(state.meeting)))}</span></p>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3">
        <main className="relative flex min-w-0 flex-1 flex-col gap-3">
          {screens.length ? (
            <>
              <div className="flex min-h-0 flex-1 gap-3">{screens.slice(0, 2).map((p) => <Tile key={p.identity} person={p} member={memberOf(p)} screen me={p === local} className="flex-1" />)}</div>
              <div className="flex h-[104px] shrink-0 gap-2 overflow-x-auto pb-1 sm:h-[124px]">{shown.map((p) => <Tile key={p.identity} person={p} member={memberOf(p)} me={p === local} className="aspect-video h-full shrink-0" />)}</div>
            </>
          ) : (
            <div className="grid min-h-0 flex-1 auto-rows-fr gap-3 max-sm:grid-cols-[repeat(var(--m),minmax(0,1fr))] sm:grid-cols-[repeat(var(--c),minmax(0,1fr))]" style={{ "--c": cols, "--m": shown.length <= 3 ? 1 : 2 } as React.CSSProperties}>
              {shown.map((p) => <Tile key={p.identity} person={p} member={memberOf(p)} me={p === local} />)}
            </div>
          )}
          {pages > 1 ? <nav aria-label="More people" className="flex items-center justify-center gap-3 text-[12.5px]"><button type="button" aria-label="Previous" disabled={!at} onClick={() => setPage(at - 1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 disabled:opacity-40"><FaChevronLeft aria-hidden /></button><span className="tabular-nums">{at + 1} of {pages}</span><button type="button" aria-label="Next" disabled={at === pages - 1} onClick={() => setPage(at + 1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 disabled:opacity-40"><FaChevronRight aria-hidden /></button></nav> : null}
          <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex flex-col items-center gap-2 px-2 [&>*]:pointer-events-auto">
            {connected !== "yes" ? <p role="status" className="rounded-xl bg-hr-late-soft px-4 py-2 text-[12.5px] font-semibold text-hr-late-ink">{connected === "no" ? "Connecting…" : "Connection lost. Connecting again…"}</p> : null}
            {needsClick ? <button type="button" onClick={actions.startAudio} className="rounded-xl bg-white px-4 py-2 text-[12.5px] font-semibold text-hr-primary">Click to hear the others</button> : null}
            {toast ? <p role="status" className="rounded-xl bg-white px-4 py-2 text-[12.5px] font-medium text-hr-ink shadow-lg">{toast}</p> : null}
            {asks.slice(0, 3).map(({ member, what }) => (
              <div key={`${member.user_id}${what}`} role="alertdialog" aria-label="Permission" className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 text-[13px] text-hr-ink shadow-xl">
                <span><b className="font-semibold">{member.name}</b> wants to share {what === "screen" ? "their screen" : "files"}</span>
                <span className="flex gap-2"><button type="button" className={`${plainBtn} h-9!`} onClick={() => void actions.decide(member.user_id, `${what}_stop`)}>Refuse</button><button type="button" className={`${primaryBtn} h-9!`} onClick={() => void actions.decide(member.user_id, `${what}_allow`)}>Allow</button></span>
              </div>
            ))}
          </div>
        </main>
        {panel ? (
          <aside aria-label={panel === "chat" ? "Messages" : "People"} className="flex w-[340px] shrink-0 flex-col overflow-hidden rounded-xl bg-white text-hr-ink max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-14 max-lg:z-30 max-lg:w-auto max-lg:rounded-b-none">
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-hr-line pl-4 pr-2"><h2 className="text-[14px] font-semibold">{panel === "chat" ? "Messages" : `People (${people.length})`}</h2><button type="button" aria-label="Close" onClick={() => show(panel)} className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-hr-fill"><FaXmark aria-hidden /></button></header>
            {panel === "chat" ? <Chat messages={state.messages} me={me} meId={state.me} actions={actions} /> : <People members={state.members} here={new Map(people.map((p) => [Number(p.identity), p]))} meId={state.me} owner={owner} actions={actions} />}
          </aside>
        ) : null}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-center gap-2 px-3 py-3 sm:gap-3">
        <Ctl label={me?.mic_locked ? "Muted by host" : local.isMicrophoneEnabled ? "Mute" : "Unmute"} off={!local.isMicrophoneEnabled} disabled={me?.mic_locked} onClick={() => void actions.mic(!local.isMicrophoneEnabled)}>{local.isMicrophoneEnabled ? <FaMicrophone /> : <FaMicrophoneSlash />}</Ctl>
        <Ctl label={me?.cam_locked ? "Camera off by host" : local.isCameraEnabled ? "Stop camera" : "Start camera"} off={!local.isCameraEnabled} disabled={me?.cam_locked} onClick={() => void actions.cam(!local.isCameraEnabled)}>{local.isCameraEnabled ? <FaVideo /> : <FaVideoSlash />}</Ctl>
        <span className="max-sm:hidden"><Ctl label={screenLabel} on={local.isScreenShareEnabled} disabled={me?.screen === "asked"} onClick={() => void (me?.screen === "yes" ? actions.screen(!local.isScreenShareEnabled) : actions.ask("screen"))}><FaDesktop /></Ctl></span>
        <Ctl label={me?.hand_at ? "Lower hand" : "Raise hand"} on={Boolean(me?.hand_at)} onClick={() => void actions.hand(!me?.hand_at)}><FaHand /></Ctl>
        <Ctl label="People" on={panel === "people"} onClick={() => show("people")}><FaUsers /></Ctl>
        <Ctl label="Messages" on={panel === "chat"} badge={unread} onClick={() => show("chat")}><FaMessage /></Ctl>
        <Ctl label="Devices" onClick={() => setSettings(true)}><FaGear /></Ctl>
        <button type="button" onClick={() => setLeaving(true)} className="flex h-11 items-center gap-2 rounded-full bg-hr-absent px-5 text-[13px] font-semibold text-white hover:bg-hr-absent"><FaPhoneSlash aria-hidden /> Exit</button>
      </footer>

      {[...room.remoteParticipants.values()].flatMap((p) => [Track.Source.Microphone, Track.Source.ScreenShareAudio].map((s) => p.getTrackPublication(s)?.track).filter((t) => t !== undefined)).map((t) => <Sound key={t.sid} track={t} />)}
      {settings ? <Devices room={room} onClose={() => setSettings(false)} /> : null}
      {leaving ? (
        <Dialog title="Leave this meeting?" onClose={() => setLeaving(false)}
          footer={<><button type="button" className={plainBtn} onClick={() => setLeaving(false)}>Stay</button>{owner ? <button type="button" className={plainBtn} onClick={() => void actions.end()}>End for everyone</button> : null}<button type="button" className={dangerBtn} onClick={() => void actions.leave()}>Leave</button></>}>
          <p className="text-[13px] leading-5 text-hr-ink">{owner ? "If you leave, the meeting goes on without a host: nobody can allow sharing or mute people until you are back." : "You can come back with the link and password while the meeting is running."}</p>
        </Dialog>
      ) : null}
    </div>
  );
}

function Ctl({ label, off, on, badge, disabled, onClick, children }: { label: string; off?: boolean; on?: boolean; badge?: number; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className={`relative flex h-11 w-11 items-center justify-center rounded-full text-[16px] transition disabled:cursor-not-allowed disabled:opacity-50 ${off ? "bg-hr-absent-soft text-hr-absent-ink" : on ? "bg-hr-primary text-white" : "bg-white/12 text-white hover:bg-white/20"}`}>
      {children}{badge ? <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-hr-absent px-1 text-[11px] font-semibold text-white" aria-label={`${badge} new`}>{badge > 99 ? "99+" : badge}</span> : null}
    </button>
  );
}

function Chat({ messages, me, meId, actions }: { messages: RoomMessage[]; me?: Member; meId: number; actions: RoomActions }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null), pick = useRef<HTMLInputElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages.length]);
  const send = async (e: React.FormEvent) => { e.preventDefault(); if (!text.trim() || busy) return; setBusy(true); if (await actions.say(text)) setText(""); setBusy(false); };
  const share = async (f?: File) => {
    if (!f) return;
    if (f.size > 15 * 1024 * 1024) return actions.toast("The file must be 15 MB or smaller.");
    setBusy(true); await actions.file(f); setBusy(false);
  };
  return (
    <>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3" aria-live="polite">
        {messages.length ? null : <p className="px-4 py-8 text-center text-[12.5px] text-hr-muted">No messages yet.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.user_id === meId ? "items-end" : "items-start"}`}>
            <p className="mb-0.5 px-1 text-[11.5px] text-hr-muted">{m.user_id === meId ? "You" : m.name}, {fmtClock(m.created_at)}</p>
            <div className={`max-w-[88%] rounded-xl px-3 py-2 text-[13px] leading-5 [overflow-wrap:anywhere] ${m.user_id === meId ? "bg-hr-primary text-white" : "bg-hr-fill"}`}>
              {m.file_url ? <a href={m.file_url} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 font-medium underline-offset-2 hover:underline"><FaFile className="shrink-0" aria-hidden /><span>{m.file_name}<span className="block text-[11.5px] font-normal opacity-85">{Math.max(1, Math.round((m.file_size ?? 0) / 1024)).toLocaleString("en-IN")} KB</span></span><FaDownload className="shrink-0" aria-hidden /></a> : <span className="whitespace-pre-wrap">{m.content}</span>}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="shrink-0 border-t border-hr-line p-3">
        {me?.files === "yes" ? null : <button type="button" disabled={me?.files === "asked"} onClick={() => void actions.ask("files")} className="mb-2 text-[12px] font-semibold text-hr-primary underline-offset-2 hover:underline disabled:text-hr-muted">{me?.files === "asked" ? "Waiting for the host to allow files" : "Ask the host to let you share files"}</button>}
        <div className="flex items-center gap-2">
          {me?.files === "yes" ? <><input ref={pick} type="file" hidden accept={FILE_TYPES} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void share(f); }} /><button type="button" aria-label="Share a file" disabled={busy} onClick={() => pick.current?.click()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-hr-fill disabled:opacity-50"><FaPaperclip aria-hidden /></button></> : null}
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label="Message" placeholder="Message everyone" className="h-10 min-w-0 flex-1 rounded-xl border border-hr-field px-3 text-[16px] outline-none placeholder:text-hr-muted focus:border-hr-primary sm:text-[13px]" />
          <button type="submit" aria-label="Send" disabled={busy || !text.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-hr-primary text-white disabled:opacity-50"><FaPaperPlane aria-hidden /></button>
        </div>
      </form>
    </>
  );
}

function People({ members, here, meId, owner, actions }: { members: Member[]; here: Map<number, Participant>; meId: number; owner: boolean; actions: RoomActions }) {
  const [open, setOpen] = useState<number | null>(null);
  const hand = (m: Member) => (m.hand_at ? new Date(m.hand_at).getTime() : Infinity);
  const inside = members.filter((m) => here.has(m.user_id)).sort((a, b) => hand(a) - hand(b) || Number(b.is_owner) - Number(a.is_owner) || a.name.localeCompare(b.name));
  const away = members.filter((m) => !here.has(m.user_id));
  const row = (m: Member) => {
    const p = here.get(m.user_id), role = [m.is_owner ? "Host" : null, m.designation && titleCase(m.designation), m.department].filter(Boolean).join(", ");
    return (
      <li key={m.user_id} data-person={m.user_id} className="rounded-xl px-2 py-1.5 hover:bg-hr-subtle">
        <div className="flex items-center gap-3">
          <UserAvatar view={false} name={m.name} image={m.image} className="h-9 w-9 shrink-0 rounded-full text-[14px]" />
          <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold leading-[18px]">{m.name}{m.user_id === meId ? " (you)" : ""}</span><span className="block text-[11.5px] leading-4 text-hr-muted">{m.blocked ? "Removed from this meeting" : p ? `${role || "Team member"}${m.joined_at ? `, joined ${fmtClock(m.joined_at)}` : ""}` : role || "Team member"}</span></span>
          {m.hand_at ? <FaHand className="text-hr-late-ink" aria-label="Hand raised" /> : null}
          {p ? <>{p.isMicrophoneEnabled ? <FaMicrophone className="text-hr-success-ink" aria-label="Microphone on" /> : <FaMicrophoneSlash className="text-hr-absent-ink" aria-label={m.mic_locked ? "Muted by the host" : "Microphone off"} />}{p.isCameraEnabled ? <FaVideo className="text-hr-success-ink" aria-label="Camera on" /> : <FaVideoSlash className="text-hr-absent-ink" aria-label={m.cam_locked ? "Camera off by the host" : "Camera off"} />}</> : null}
          {owner && !m.is_owner && (p || m.blocked) ? <button type="button" aria-label={`Options for ${m.name}`} aria-expanded={open === m.user_id} onClick={() => setOpen(open === m.user_id ? null : m.user_id)} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-hr-half-soft"><FaEllipsisVertical aria-hidden /></button> : null}
        </div>
        {open === m.user_id ? <Options m={m} here={Boolean(p)} act={(a) => { setOpen(null); void actions.decide(m.user_id, a); }} /> : null}
      </li>
    );
  };
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
      {owner && inside.length > 1 ? <button type="button" onClick={() => void actions.muteAll()} className={`${plainBtn} mb-2 w-full`}><FaMicrophoneSlash aria-hidden /> Mute everyone</button> : null}
      <ul>{inside.map(row)}</ul>
      {away.length ? <><h3 className="mb-1 mt-4 px-2 text-[12.5px] font-semibold">Invited, not here ({away.length})</h3><ul>{away.map(row)}</ul></> : null}
    </div>
  );
}

function Options({ m, here, act }: { m: Member; here: boolean; act: (a: OwnerAction) => void }) {
  const items: [OwnerAction, string, boolean?][] = here ? [
    ...(m.hand_at ? [["lower_hand", "Lower hand"] as [OwnerAction, string]] : []),
    ...(m.mic_locked ? [["mic_unlock", "Allow microphone again"] as [OwnerAction, string]] : [["mute", "Mute now"], ["mic_lock", "Mute for the whole meeting"]] as [OwnerAction, string][]),
    ...(m.cam_locked ? [["cam_unlock", "Allow camera again"] as [OwnerAction, string]] : [["cam_off", "Camera off now"], ["cam_lock", "Camera off for the whole meeting"]] as [OwnerAction, string][]),
    m.screen === "yes" ? ["screen_stop", "Stop screen sharing"] : ["screen_allow", "Allow screen sharing"], m.files === "yes" ? ["files_stop", "Stop file sharing"] : ["files_allow", "Allow file sharing"],
    ["remove", "Remove (can come back)", true], ["block", "Remove for the whole meeting", true],
  ] : [["unblock", "Let back in"]];
  return <div className="my-1.5 grid gap-0.5 rounded-xl border border-hr-line bg-white p-1.5">{items.map(([a, label, red]) => <button key={a} type="button" onClick={() => act(a)} className={`rounded-lg px-3 py-2 text-left text-[12.5px] font-medium hover:bg-hr-fill ${red ? "text-hr-absent-ink" : ""}`}>{label}</button>)}</div>;
}

const KINDS: [MediaDeviceKind, string][] = [["audioinput", "Microphone"], ["videoinput", "Camera"], ["audiooutput", "Speaker"]];
function Devices({ room, onClose }: { room: Room; onClose: () => void }) {
  const [list, setList] = useState<MediaDeviceInfo[]>([]);
  const [chosen, setChosen] = useState<Record<string, string | undefined>>(() => Object.fromEntries(KINDS.map(([k]) => [k, room.getActiveDevice(k)])));
  useEffect(() => { void navigator.mediaDevices?.enumerateDevices().then(setList); }, []);
  return (
    <Dialog title="Devices" onClose={onClose} footer={<button type="button" className={primaryBtn} onClick={onClose}>Done</button>}>
      <div className="space-y-4">{KINDS.map(([kind, label]) => { const of = list.filter((d) => d.kind === kind); return of.length ? (
        <label key={kind} className="block text-[12.5px] font-semibold text-hr-ink">{label}<select value={chosen[kind] ?? "default"} onChange={(e) => { const id = e.target.value; setChosen((c) => ({ ...c, [kind]: id })); void room.switchActiveDevice(kind, id); }} className="mt-1.5 h-11 w-full rounded-xl border border-hr-field bg-white px-3 text-[13px] font-normal text-hr-ink">{of.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `${label} ${i + 1}`}</option>)}</select></label>
      ) : null; })}</div>
    </Dialog>
  );
}
