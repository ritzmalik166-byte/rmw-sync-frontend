"use client";

import { useEffect, useRef } from "react";
import { ConnectionQuality, type Participant, Track } from "livekit-client";
import { FaDesktop, FaHand, FaMicrophoneSlash, FaSignal } from "react-icons/fa6";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import type { Member } from "@/lib/meetings";

function Video({ track, mirror, contain }: { track: Track; mirror?: boolean; contain?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; track.attach(el); return () => void track.detach(el); }, [track]);
  return <video ref={ref} autoPlay playsInline muted className={`absolute inset-0 h-full w-full ${contain ? "object-contain" : "object-cover"} ${mirror ? "-scale-x-100" : ""}`} />;
}
/** The sound of somebody else. Has no picture. */
export function Sound({ track }: { track: Track }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; track.attach(el); return () => void track.detach(el); }, [track]);
  return <audio ref={ref} autoPlay />;
}

export default function Tile({ person, member, screen = false, me = false, className = "" }: { person: Participant; member?: Member; screen?: boolean; me?: boolean; className?: string }) {
  const pub = person.getTrackPublication(screen ? Track.Source.ScreenShare : Track.Source.Camera);
  const track = pub && !pub.isMuted ? pub.track : undefined;
  const name = member?.name ?? person.name ?? "Guest", speaking = person.isSpeaking && !screen;
  const weak = person.connectionQuality === ConnectionQuality.Poor || person.connectionQuality === ConnectionQuality.Lost;
  return (
    <figure data-tile={person.identity} className={`relative m-0 flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-2xl bg-[#26225a] transition-shadow ${speaking ? "shadow-[0_0_0_3px_#8f6bff]" : ""} ${className}`}>
      {track ? <Video track={track} mirror={me && !screen} contain={screen} /> : <UserAvatar view={false} name={name} image={member?.image ?? null} className="h-[clamp(44px,22%,96px)] w-auto aspect-square rounded-full text-[24px]" />}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-2 rounded-lg bg-[#0d0a33]/75 px-2.5 py-1 text-[12px] font-medium leading-5 text-white">
        {screen ? <FaDesktop aria-hidden /> : person.isMicrophoneEnabled ? null : <FaMicrophoneSlash className="shrink-0 text-[#ff9aa8]" aria-label="Microphone off" />}
        <span className="truncate">{screen ? `${me ? "Your" : `${name}'s`} screen` : me ? `${name} (you)` : name}</span>
        {weak && !screen ? <FaSignal className="shrink-0 text-[#ffc46b]" aria-label="Weak connection" /> : null}
      </figcaption>
      {member?.hand_at && !screen ? <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#ffc46b] text-[14px] text-[#4a2a00]" aria-label="Hand raised"><FaHand /></span> : null}
    </figure>
  );
}
