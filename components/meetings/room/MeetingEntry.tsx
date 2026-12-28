"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FaMicrophone, FaMicrophoneSlash, FaVideo, FaVideoSlash } from "react-icons/fa6";
import { primaryBtn } from "@/components/portal-dashboard/org-structure/structureUi";
import { fmtLeft, fmtWhen, type JoinAnswer, meetingRequest, type RoomInfo, startOf, useNow } from "@/lib/meetings";
import type { Gone, Start } from "./useRoom";

// the video library is only loaded by people who really join
const MeetingRoom = dynamic(() => import("./MeetingRoom"), { ssr: false });

const GONE: Record<Gone, [string, string]> = {
  left: ["You left the meeting", "You can join again while it is running."], ended: ["The meeting has ended", "Thank you for joining."],
  removed: ["The host removed you", "You can join again with the password."], blocked: ["The host removed you from this meeting", "You cannot join this meeting again."],
  elsewhere: ["You joined on another device", "This meeting is open in another tab or on your phone."], lost: ["The connection was lost", "Check your internet connection and join again."],
};
type Look = RoomInfo & { now: string; early_min: number; blocked: boolean };

export default function MeetingEntry() {
  const params = useSearchParams();
  const orgId = params.get("org") ?? "", code = (params.get("code") ?? "").toLowerCase();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [look, setLook] = useState<Look | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<{ answer: JoinAnswer; start: Start } | null>(null);
  const [gone, setGone] = useState<Gone | null>(null);

  useEffect(() => {
    let off = false;
    const has = Boolean(localStorage.getItem("token"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows
    setSignedIn(has);
    if (has && orgId && code) meetingRequest<Look>(orgId, `/room/${encodeURIComponent(code)}`).then((l) => { if (!off) setLook(l); }, (e: Error) => { if (!off) setError(e.message); });
    return () => { off = true; };
  }, [orgId, code]);

  if (room) return <MeetingRoom orgId={orgId} answer={room.answer} start={room.start} onGone={(why) => { setRoom(null); setGone(why); }} />;
  const home = <Link href="/dashboard" className="text-[13px] font-semibold text-[#4f2bb8] underline-offset-2 hover:underline">Back to the portal</Link>;
  const note = (title: string, text: string, more?: React.ReactNode) => <div className="space-y-4 text-center"><h1 className="text-[20px] font-bold tracking-[-0.02em]">{title}</h1><p className="text-[13.5px] leading-5 text-[#4a4d78]">{text}</p>{more}{home}</div>;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[#ece5ff] via-[#f7f4ff] to-[#fbe9f3] p-4 text-[#0b0b4f] [font-family:var(--font-inter),system-ui,sans-serif]">
      <div className="w-full max-w-[440px] rounded-[24px] bg-white p-5 shadow-[0_20px_60px_rgba(74,47,174,0.18)] sm:p-7">
        {gone ? note(...GONE[gone], gone === "ended" || gone === "blocked" ? null : <button type="button" className={`${primaryBtn} w-full`} onClick={() => setGone(null)}>Join again</button>)
          : !orgId || !code ? note("This link is not complete", "Open the whole link from your invitation.")
          : signedIn === false ? note("Sign in first", "Sign in to the portal, then open the meeting link again.", <Link href="/login" className={`${primaryBtn} w-full`}>Sign in</Link>)
          : error ? note("You cannot open this meeting", error)
          : !look ? <p className="py-10 text-center text-[13px] text-[#4a4d78]" role="status">Loading…</p>
          : look.status === "ended" || look.status === "cancelled" ? note(look.title, look.status === "ended" ? "This meeting has ended." : "This meeting was cancelled.")
          : look.blocked ? note(look.title, "The host removed you from this meeting.")
          : <Ready orgId={orgId} look={look} onJoin={(answer, start) => setRoom({ answer, start })} />}
      </div>
    </main>
  );
}

/** Check picture and sound, enter the password, go in. */
function Ready({ orgId, look, onJoin }: { orgId: string; look: Look; onJoin: (a: JoinAnswer, s: Start) => void }) {
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drift] = useState(() => new Date(look.now).getTime() - Date.now());
  const video = useRef<HTMLVideoElement>(null);
  const now = useNow(drift), left = startOf(look) - now, early = !look.is_owner && look.status !== "live" && left > look.early_min * 60_000;

  useEffect(() => {
    const key = `meeting-password:${look.code}`, given = sessionStorage.getItem(key);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- typed on the Meetings page just before
    if (given) { sessionStorage.removeItem(key); setPassword(given); }
  }, [look.code]);
  useEffect(() => {
    if (!cam) return;
    let stream: MediaStream | null = null, off = false;
    const stop = () => stream?.getTracks().forEach((t) => t.stop());
    (navigator.mediaDevices?.getUserMedia({ video: { width: 1280, height: 720 } }) ?? Promise.reject(new Error("insecure")))
      .then((s) => { stream = s; if (off) stop(); else if (video.current) video.current.srcObject = s; })
      .catch((e: Error) => { if (off) return; setCam(false); setError(e.message === "insecure" ? "Camera and microphone only work on a secure (https) address." : "The camera could not be opened. You can join without it."); });
    return () => { off = true; stop(); };
  }, [cam]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return setError("Enter the room password.");
    setBusy(true); setError(null);
    try { onJoin(await meetingRequest<JoinAnswer>(orgId, `/room/${look.code}/join`, { body: { password: password.trim() } }), { mic, cam }); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  };
  const round = (on: boolean) => `flex h-11 w-11 items-center justify-center rounded-full text-[16px] ${on ? "bg-white/90 text-[#0b0b4f]" : "bg-[#d9213f] text-white"}`;
  return (
    <form onSubmit={join} className="space-y-4" noValidate>
      <div><h1 className="text-[20px] font-bold leading-7 tracking-[-0.02em] [overflow-wrap:anywhere]">{look.title}</h1><p className="text-[13px] leading-5 text-[#4a4d78]">{fmtWhen(look.starts_at)}, {look.duration_min} minutes. Host: {look.is_owner ? "you" : look.owner_name}</p></div>
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-[#26225a] text-[13px] text-white/85">
        {cam ? <video ref={video} autoPlay playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" /> : "Camera is off"}
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3">
          <button type="button" aria-label={mic ? "Join with microphone off" : "Join with microphone on"} aria-pressed={mic} onClick={() => setMic(!mic)} className={round(mic)}>{mic ? <FaMicrophone aria-hidden /> : <FaMicrophoneSlash aria-hidden />}</button>
          <button type="button" aria-label={cam ? "Join with camera off" : "Join with camera on"} aria-pressed={cam} onClick={() => setCam(!cam)} className={round(cam)}>{cam ? <FaVideo aria-hidden /> : <FaVideoSlash aria-hidden />}</button>
        </div>
      </div>
      <label className="block text-[12.5px] font-semibold text-[#23265a]">Room password<input value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="none" maxLength={20} className="mt-1.5 h-11 w-full rounded-xl border border-[#ddd3e8] px-3.5 text-[16px] font-normal text-[#0b0b4f] outline-none focus:border-[#6b42e0] focus:ring-2 focus:ring-[#6b42e0]/20" /></label>
      {error ? <p role="alert" className="rounded-xl bg-[#fdd9de] px-3 py-2.5 text-[12.5px] font-medium text-[#b80f36]">{error}</p> : null}
      <button type="submit" disabled={busy || early} className={`${primaryBtn} w-full`}>{early ? `Opens in ${fmtLeft(left - look.early_min * 60_000)}` : busy ? "Joining…" : "Join meeting"}</button>
    </form>
  );
}
