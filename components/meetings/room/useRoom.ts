"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DisconnectReason, Room, RoomEvent, VideoPresets } from "livekit-client";
import { type JoinAnswer, MeetingError, type Member, meetingRequest, type OwnerAction, type RoomMessage, type RoomState } from "@/lib/meetings";

export type Gone = "left" | "ended" | "removed" | "blocked" | "elsewhere" | "lost";
type News = { type: "message"; message: RoomMessage } | { type: "member"; member: Member } | { type: "reload" | "muted" | "cam_off" | "removed" | "blocked" };
export type Start = { mic: boolean; cam: boolean; micId?: string; camId?: string };

const KEEP_TRYING_MS = 3 * 60_000, FIRST_TRY_MS = 40_000;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** Why the connection is over for good, or null when it only broke and is worth connecting again. */
const finalReason = (reason?: DisconnectReason): Gone | null =>
  reason === DisconnectReason.ROOM_DELETED || reason === DisconnectReason.ROOM_CLOSED ? "ended" : reason === DisconnectReason.DUPLICATE_IDENTITY ? "elsewhere" : reason === DisconnectReason.PARTICIPANT_REMOVED ? "removed" : null;

const makeRoom = (start: Start) => new Room({
  disconnectOnPageLeave: false, // it would also hang up when somebody answers "stay" to the browser's question; we hang up on pagehide
  adaptiveStream: true, dynacast: true, // each person gets the size they really see, and nobody sends what no one watches
  audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, deviceId: start.micId },
  videoCaptureDefaults: { resolution: VideoPresets.h720.resolution, deviceId: start.camId },
  publishDefaults: { simulcast: true, videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360], dtx: true, red: true },
});

const deviceProblem = (e: unknown, what: string) => {
  const name = (e as Error)?.name;
  if (name === "NotAllowedError") return `Your browser blocks the ${what}. Allow it with the icon next to the address, then try again.`;
  if (name === "NotFoundError") return `No ${what} was found on this computer.`;
  if (name === "NotReadableError") return `Another program is using the ${what}. Close it and try again.`;
  return `The ${what} could not be switched on.`;
};

/** One running meeting: the video connection, and the people, chat and permissions kept by our server. */
export function useRoom(orgId: string, answer: JoinAnswer, start: Start, onGone: (why: Gone) => void) {
  const [room] = useState(() => makeRoom(start));
  const [state, setState] = useState<RoomState>(answer);
  const [, redraw] = useState(0);
  const [connected, setConnected] = useState<"no" | "yes" | "again">("no");
  const [toast, setToast] = useState<string | null>(null);
  const [needsClick, setNeedsClick] = useState(false);
  const leaving = useRef(false); // our server disconnects us when we leave, which must not look like being removed
  const over = useRef(false);
  const want = useRef({ mic: start.mic, cam: start.cam }); // what to switch on again after a broken connection
  const finish = useCallback((why: Gone) => { if (over.current) return; over.current = true; onGone(why); }, [onGone]);
  const code = answer.meeting.code, base = `/room/${code}`;

  const reload = useCallback(() => meetingRequest<RoomState>(orgId, `${base}/state`).then(setState, () => undefined), [orgId, base]);

  useEffect(() => {
    let why: Gone | null = null, stopped = false, joining = true;
    over.current = false;
    const draw = () => redraw((n) => n + 1);
    const addMessage = (message: RoomMessage) => setState((s) => (s.messages.some((x) => x.id === message.id) ? s : { ...s, messages: [...s.messages, message] }));
    const news = (raw: Uint8Array, from: unknown, _kind: unknown, topic?: string) => {
      if (topic !== "meeting" || from) return; // only our server speaks here
      const n = JSON.parse(new TextDecoder().decode(raw)) as News;
      if (n.type === "message") addMessage(n.message);
      else if (n.type === "member") {
        if (n.member.user_id === answer.me) { if (n.member.mic_locked) want.current.mic = false; if (n.member.cam_locked) want.current.cam = false; }
        setState((s) => ({ ...s, members: s.members.some((m) => m.user_id === n.member.user_id) ? s.members.map((m) => (m.user_id === n.member.user_id ? n.member : m)) : [...s.members, n.member] }));
      }
      else if (n.type === "reload") void reload();
      else if (n.type === "muted") { want.current.mic = false; setToast("The host muted you. You can switch your microphone on again."); }
      else if (n.type === "cam_off") { want.current.cam = false; setToast("The host switched your camera off. You can switch it on again."); }
      else why = n.type;
    };
    const redrawOn = [RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.TrackPublished, RoomEvent.TrackUnpublished,
      RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.ActiveSpeakersChanged, RoomEvent.ConnectionQualityChanged, RoomEvent.ParticipantPermissionsChanged, RoomEvent.TrackStreamStateChanged] as const;
    for (const e of redrawOn) room.on(e, draw);
    room.on(RoomEvent.DataReceived, news)
      .on(RoomEvent.Reconnecting, () => setConnected("again"))
      .on(RoomEvent.Reconnected, () => { setConnected("yes"); void reload(); })
      .on(RoomEvent.AudioPlaybackStatusChanged, () => setNeedsClick(!room.canPlaybackAudio))
      .on(RoomEvent.Disconnected, (reason) => {
        if (stopped) return;
        const end = leaving.current ? "left" : why ?? finalReason(reason);
        if (end) return finish(end);
        if (joining) return; // enter() is at work already
        console.warn("[meeting] connection broke, joining again:", reason === undefined ? "no reason given" : DisconnectReason[reason]);
        setConnected("again");
        void enter(null);
      });
    const quit = () => stopped || over.current || leaving.current;
    /** Connects, and when that fails asks our server for a new ticket and tries again for a few minutes. Only our server knows if the meeting still runs and if we may be in it. */
    const enter = async (first: JoinAnswer | null) => {
      joining = true;
      const until = Date.now() + (first ? FIRST_TRY_MS : KEEP_TRYING_MS);
      for (let round = 0, ticket = first; !quit(); round++) {
        try {
          ticket ??= await meetingRequest<JoinAnswer>(orgId, `${base}/rejoin`, { method: "POST" });
          if (quit()) return;
          const now = ticket;
          await room.connect(now.url, now.token);
          joining = false;
          if (stopped || over.current || leaving.current) return void room.disconnect();
          setConnected("yes");
          if (now === first) void reload(); else setState(now);
          const me = now.members.find((m) => m.user_id === now.me);
          if (want.current.mic && !me?.mic_locked) await room.localParticipant.setMicrophoneEnabled(true).catch((e) => setToast(deviceProblem(e, "microphone")));
          if (want.current.cam && !me?.cam_locked && !quit()) await room.localParticipant.setCameraEnabled(true).catch((e) => setToast(deviceProblem(e, "camera")));
          return;
        } catch (e) {
          console.error("[meeting] could not connect:", e);
          const status = e instanceof MeetingError ? e.status : undefined;
          if (quit()) return;
          if (status === 410) return finish("ended");
          if (status === 403) return finish("removed");
          if (status === 401 || Date.now() > until) return finish("lost");
          ticket = null;
          // not everybody at the same moment
          await wait(Math.min(1000 * 2 ** round, 8000) * (0.5 + Math.random()));
        }
      }
    };
    const hangUp = () => void room.disconnect();
    window.addEventListener("pagehide", hangUp);
    // a moment later, so that React's double start in development does not open two connections
    const timer = setTimeout(() => void enter(answer), 50);
    return () => { stopped = true; clearTimeout(timer); window.removeEventListener("pagehide", hangUp); room.removeAllListeners(); void room.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one connection for as long as this room is shown
  }, [room]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }, [toast]);

  const actions = useMemo(() => {
    const post = async (path: string, body?: object | FormData) => { try { await meetingRequest(orgId, base + path, { method: "POST", body }); return true; } catch (e) { setToast((e as Error).message); return false; } };
    const device = async (what: string, work: () => Promise<unknown>) => { try { await work(); } catch (e) { setToast(deviceProblem(e, what)); } };
    return {
      toast: setToast,
      mic: (on: boolean) => { want.current.mic = on; return device("microphone", () => room.localParticipant.setMicrophoneEnabled(on)); },
      cam: (on: boolean) => { want.current.cam = on; return device("camera", () => room.localParticipant.setCameraEnabled(on)); },
      screen: async (on: boolean) => {
        try { await room.localParticipant.setScreenShareEnabled(on, { audio: true, contentHint: "detail" }); }
        catch (e) { if ((e as Error).name !== "NotAllowedError") setToast("The screen could not be shared."); } // NotAllowed: closed the browser's window
      },
      say: (content: string) => post("/messages", { content }),
      file: (file: File) => { const f = new FormData(); f.append("name", file.name); f.append("file", file); return post("/files", f); },
      hand: (up: boolean) => post("/hand", { up }),
      ask: (what: "screen" | "files") => post("/ask", { what }),
      decide: (userId: number, action: OwnerAction) => post(`/people/${userId}`, { action }),
      muteAll: () => post("/mute-all"),
      end: () => post("/end"),
      leave: async () => { leaving.current = true; await post("/leave"); await room.disconnect(); finish("left"); },
      startAudio: () => void room.startAudio(),
    };
  }, [orgId, base, room, finish]);

  return { room, state, connected, toast, needsClick, actions };
}
export type RoomActions = ReturnType<typeof useRoom>["actions"];
