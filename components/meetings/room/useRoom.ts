"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DisconnectReason, Room, RoomEvent, VideoPresets } from "livekit-client";
import { type JoinAnswer, type Member, meetingRequest, type OwnerAction, type RoomMessage, type RoomState } from "@/lib/meetings";

export type Gone = "left" | "ended" | "removed" | "blocked" | "elsewhere" | "lost";
type News = { type: "message"; message: RoomMessage } | { type: "member"; member: Member } | { type: "reload" | "muted" | "cam_off" | "removed" | "blocked" };
export type Start = { mic: boolean; cam: boolean; micId?: string; camId?: string };

const makeRoom = (start: Start) => new Room({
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
  const code = answer.meeting.code, base = `/room/${code}`;

  const reload = useCallback(() => meetingRequest<RoomState>(orgId, `${base}/state`).then(setState, () => undefined), [orgId, base]);

  useEffect(() => {
    let why: Gone | null = null, stopped = false;
    const draw = () => redraw((n) => n + 1);
    const addMessage = (message: RoomMessage) => setState((s) => (s.messages.some((x) => x.id === message.id) ? s : { ...s, messages: [...s.messages, message] }));
    const news = (raw: Uint8Array, from: unknown, _kind: unknown, topic?: string) => {
      if (topic !== "meeting" || from) return; // only our server speaks here
      const n = JSON.parse(new TextDecoder().decode(raw)) as News;
      if (n.type === "message") addMessage(n.message);
      else if (n.type === "member") setState((s) => ({ ...s, members: s.members.some((m) => m.user_id === n.member.user_id) ? s.members.map((m) => (m.user_id === n.member.user_id ? n.member : m)) : [...s.members, n.member] }));
      else if (n.type === "reload") void reload();
      else if (n.type === "muted") setToast("The host muted you. You can switch your microphone on again.");
      else if (n.type === "cam_off") setToast("The host switched your camera off. You can switch it on again.");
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
        onGone(leaving.current ? "left" : why ?? (reason === DisconnectReason.ROOM_DELETED || reason === DisconnectReason.ROOM_CLOSED ? "ended" : reason === DisconnectReason.DUPLICATE_IDENTITY ? "elsewhere" : reason === DisconnectReason.PARTICIPANT_REMOVED ? "removed" : reason === DisconnectReason.CLIENT_INITIATED ? "left" : "lost"));
      });
    // a moment later, so that React's double start in development does not open two connections
    const timer = setTimeout(async () => {
      try {
        await room.connect(answer.url, answer.token);
        if (stopped) return;
        setConnected("yes");
        void reload();
        const me = answer.members.find((m) => m.user_id === answer.me);
        if (start.mic && !me?.mic_locked) await room.localParticipant.setMicrophoneEnabled(true).catch((e) => setToast(deviceProblem(e, "microphone")));
        if (start.cam && !me?.cam_locked) await room.localParticipant.setCameraEnabled(true).catch((e) => setToast(deviceProblem(e, "camera")));
      } catch (e) { console.error("[meeting] could not connect:", e); if (!stopped) onGone("lost"); }
    }, 50);
    return () => { stopped = true; clearTimeout(timer); room.removeAllListeners(); void room.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one connection for as long as this room is shown
  }, [room]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t); }, [toast]);

  const actions = useMemo(() => {
    const post = async (path: string, body?: object | FormData) => { try { await meetingRequest(orgId, base + path, { method: "POST", body }); return true; } catch (e) { setToast((e as Error).message); return false; } };
    const device = async (what: string, work: () => Promise<unknown>) => { try { await work(); } catch (e) { setToast(deviceProblem(e, what)); } };
    return {
      toast: setToast,
      mic: (on: boolean) => device("microphone", () => room.localParticipant.setMicrophoneEnabled(on)),
      cam: (on: boolean) => device("camera", () => room.localParticipant.setCameraEnabled(on)),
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
      leave: async () => { leaving.current = true; await post("/leave"); await room.disconnect(); },
      startAudio: () => void room.startAudio(),
    };
  }, [orgId, base, room]);

  return { room, state, connected, toast, needsClick, actions };
}
export type RoomActions = ReturnType<typeof useRoom>["actions"];
