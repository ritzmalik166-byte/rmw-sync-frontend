"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ScanFace, ZoomIn, type LucideIcon } from "lucide-react";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import type { Pose } from "@/services/punch";

/** The picture on screen is like a mirror, so "left" is left on the screen too. */
const POSES: Record<Pose, { say: string; icon: LucideIcon }> = {
  straight: { say: "Look straight at the camera", icon: ScanFace }, left: { say: "Turn your head to the left", icon: ArrowLeft },
  right: { say: "Turn your head to the right", icon: ArrowRight }, closer: { say: "Bring your face closer", icon: ZoomIn },
};
const SECONDS = 3, SIDE = 720;

function snap(video: HTMLVideoElement): Promise<Blob> {
  const scale = Math.min(1, SIDE / Math.max(video.videoWidth, video.videoHeight)), canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((done, stop) => canvas.toBlob((b) => (b ? done(b) : stop(new Error("The camera gave no picture."))), "image/jpeg", 0.9));
}

/** Takes one picture for each pose, by itself after a short countdown. What the pictures show is only judged on the server. */
export default function FaceCamera({ title, poses, busy, error, onDone, onRetry, onClose }: {
  title: string; poses: Pose[]; busy: boolean; error: string | null; onDone: (frames: Blob[]) => void; onRetry: () => void; onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null), frames = useRef<Blob[]>([]);
  const [ready, setReady] = useState(false), [started, setStarted] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const [step, setStep] = useState(0), [left, setLeft] = useState(SECONDS);

  useEffect(() => {
    let stream: MediaStream | null = null, gone = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then((s) => {
      if (gone) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      if (video.current) { video.current.srcObject = s; void video.current.play().catch(() => undefined); }
    }, (e: Error) => setProblem(e.name === "NotAllowedError" ? "Allow the camera for this website in your browser, then try again." : "No camera was found, or another program is using it."));
    return () => { gone = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const running = started && step < poses.length && !problem;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(async () => {
      if (left > 1) return setLeft(left - 1);
      try {
        frames.current = [...frames.current.slice(0, step), await snap(video.current!)];
        setStep(step + 1); setLeft(SECONDS);
        if (step + 1 === poses.length) onDone(frames.current);
      } catch (e) { setProblem((e as Error).message); }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [running, left, step, poses.length, onDone]);

  const now = POSES[poses[Math.min(step, poses.length - 1)]], Icon = now.icon, message = problem ?? error;
  return (
    <LeaveSheet icon={<ScanFace size={18} />} title={title} subtitle="Good light, no cap or sunglasses, and only you in the picture" onClose={onClose} busy={busy}
      footer={<><button type="button" className={BTN.plain} onClick={onClose} disabled={busy}>Cancel</button>
        {error ? <button type="button" className={BTN.primary} onClick={onRetry}>Try again</button> : <button type="button" className={BTN.primary} disabled={!ready || started || Boolean(problem)} onClick={() => setStarted(true)}>{busy ? "Checking…" : started ? "Hold still…" : ready ? "Start" : "Opening camera…"}</button>}</>}>
      <div className="relative mx-auto aspect-[4/3] w-full max-w-[420px] overflow-hidden rounded-xl bg-hr-nav">
        <video ref={video} muted playsInline onLoadedData={() => setReady(true)} className="h-full w-full -scale-x-100 object-cover" aria-label="Your camera" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-[82%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-[3px] border-white/80" aria-hidden />
        {running ? <span className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-hr-primary text-[18px] font-semibold tabular-nums text-white" aria-hidden>{left}</span> : null}
      </div>
      <p aria-live="assertive" className={`mt-3 flex min-h-11 items-center justify-center gap-2 text-center text-[14px] font-semibold ${message ? "text-hr-absent-ink" : ""}`}>
        {message ?? (busy ? "Checking your face…" : started ? <><Icon size={22} className="shrink-0 text-hr-primary" aria-hidden />{now.say}</> : "Put your face in the oval and press Start. Then follow what you read here.")}
      </p>
      <div className="mt-1 flex justify-center gap-2" aria-hidden>{poses.map((p, i) => <span key={p} className={`h-1.5 w-10 rounded-full ${i < step ? "bg-hr-success" : i === step && started ? "bg-hr-primary" : "bg-hr-track"}`} />)}</div>
    </LeaveSheet>
  );
}
