"use client";

import { useCallback, useEffect, useState } from "react";
import { Fingerprint, Hourglass, LogIn, LogOut, MapPin, ScanFace, ShieldCheck, Trash2, TriangleAlert, Wifi, type LucideIcon } from "lucide-react";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { Button, IconTile, StatusChip } from "@/components/portal-dashboard/kit";
import { fmtTime } from "@/lib/employeePortal";
import { ask, findPosition, loadMine, punchNow, punchSupported, registerBrowser, setUpFace, setUpFingerprint } from "@/lib/punch/device";
import { punchApi, type MyPunch, type PunchMethod, type Question } from "@/services/punch";
import FaceCamera from "./FaceCamera";

const METHOD: Record<PunchMethod, { label: string; icon: LucideIcon | null }> = { button: { label: "", icon: null }, fingerprint: { label: " with fingerprint", icon: Fingerprint }, face: { label: " with face", icon: ScanFace } };
const LOCATING = "Finding your location…";

/** Punch in and out from the website. Nothing is shown until management has set a punch location for this person. */
export default function PunchCard({ orgId, onPunched }: { orgId: string; onPunched?: () => void }) {
  const [mine, setMine] = useState<MyPunch | null>(null);
  const [busy, setBusy] = useState<string | null>(null), [error, setError] = useState<string | null>(null), [done, setDone] = useState<string | null>(null);
  const [consent, setConsent] = useState(false), [agreed, setAgreed] = useState(false), [removing, setRemoving] = useState(false);
  const [camera, setCamera] = useState<{ use: "setup" | "punch"; q: Question } | null>(null), [faceError, setFaceError] = useState<string | null>(null);

  const reload = useCallback(() => loadMine(orgId).then(setMine, () => undefined), [orgId]);
  useEffect(() => {
    void Promise.resolve().then(reload);
    const back = () => { if (document.visibilityState === "visible") void reload(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [reload]);

  const run = async (text: string, work: () => Promise<void>) => {
    if (busy) return;
    setBusy(text); setError(null); setDone(null);
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong. Please try again."); void reload(); } finally { setBusy(null); }
  };
  const finished = async (r: { action: "in" | "out"; at: string; place: string }) => {
    setDone(`Punched ${r.action} at ${fmtTime(r.at)} · ${r.place}`);
    await reload(); onPunched?.();
  };
  const punch = (method: PunchMethod) => run(LOCATING, async () => {
    if (method === "face") { setFaceError(null); setCamera({ use: "punch", q: await ask(orgId, "punch", "face") }); return; }
    const position = await findPosition();
    setBusy(method === "fingerprint" ? "Use your fingerprint…" : "Punching…");
    await finished(await punchNow(orgId, mine!.device!, method, position));
  });
  const openSetup = () => run("Opening camera…", async () => { setConsent(false); setFaceError(null); setCamera({ use: "setup", q: await ask(orgId, "face") }); });
  const withFrames = useCallback(async (frames: Blob[]) => {
    if (!camera || !mine?.device) return;
    setBusy("Checking your face…");
    try {
      if (camera.use === "setup") { setMine(await setUpFace(orgId, mine.device.id, camera.q, frames)); setCamera(null); setDone("Your face was sent to HR for approval."); return; }
      const r = await punchNow(orgId, mine.device, "face", await findPosition(), { q: camera.q, frames });
      setCamera(null); setDone(`Punched ${r.action} at ${fmtTime(r.at)} · ${r.place}`);
      await reload(); onPunched?.();
    } catch (e) { setFaceError((e as Error).message); } finally { setBusy(null); }
  }, [camera, mine, orgId, reload, onPunched]);
  /** Every try needs a new question from the server, with new poses. */
  const again = () => { const use = camera!.use; setCamera(null); void run("Opening camera…", async () => { setFaceError(null); setCamera({ use, q: use === "setup" ? await ask(orgId, "face") : await ask(orgId, "punch", "face") }); }); };

  if (!mine?.places.length) return null;
  const { day, next, device, face } = mine, out = next === "out", approved = device?.status === "approved";
  const offNetwork = !mine.on_office_network && mine.places.every((p) => p.needs_network);
  const time = day.check_in ? `In ${fmtTime(day.check_in)}${day.check_out ? ` · Out ${fmtTime(day.check_out)}` : ""}` : "Not punched in yet";
  const small = "!min-h-9 !px-3 text-[12px]";
  return (
    <section aria-label="Punch in and out" className="hrms-card px-5 py-4 text-hr-ink">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <IconTile icon={out ? LogOut : LogIn} tone={out ? "amber" : "green"} size="lg" />
        <div className="min-w-0 flex-1 basis-[200px]">
          <h2 className="text-[15px] font-semibold leading-5">{out ? "Punch out" : "Punch in"}</h2>
          <p className="text-[12px] leading-5 text-hr-muted">{time}</p>
          <p className="flex items-start gap-1.5 text-[12px] leading-5 text-hr-muted"><MapPin size={13} className="mt-[3px] shrink-0" aria-hidden />{mine.places.map((p) => `${p.name} (within ${p.radius_m} m)`).join(", ")}</p>
        </div>
        {!punchSupported() ? <p className="text-[12.5px] text-hr-absent-ink">This browser cannot be used to punch. Open the portal with https in a current browser.</p>
          : !device ? <Button variant="primary" disabled={Boolean(busy)} onClick={() => run("Registering…", async () => setMine(await registerBrowser(orgId)))}><ShieldCheck size={16} aria-hidden /> Register this browser</Button>
          : !approved ? <StatusChip tone="amber">Waiting for HR to approve this browser</StatusChip>
          : (
            <div className="flex flex-wrap gap-2 max-sm:w-full">
              {mine.methods.map((m) => {
                const Icon = METHOD[m].icon ?? (out ? LogOut : LogIn);
                const ready = m === "button" || (m === "face" ? face.approved : device.fingerprint);
                return ready ? <Button key={m} variant={m === mine.methods.find((x) => x === "button" || (x === "face" ? face.approved : device.fingerprint)) ? "primary" : "secondary"} className="max-sm:flex-1" disabled={Boolean(busy)} onClick={() => punch(m)}><Icon size={16} aria-hidden /> Punch {next}{METHOD[m].label}</Button> : null;
              })}
            </div>
          )}
      </div>

      {!device ? <p className="mt-3 rounded-lg bg-hr-fill px-3 py-2 text-[12px] leading-[18px]">You can punch only from a device that HR has approved, so nobody else can punch for you.{mine.other_device ? ` This will take the place of “${mine.other_device.name ?? "your other browser"}”.` : ""}</p> : null}
      {approved && offNetwork ? <p className="mt-3 flex items-center gap-2 rounded-lg bg-hr-late-soft px-3 py-2 text-[12px] leading-[18px] text-hr-late-ink"><Wifi size={15} className="shrink-0" aria-hidden /> Connect to the office Wi-Fi or network to punch.</p> : null}
      {approved && (mine.methods.includes("fingerprint") || mine.methods.includes("face")) ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-hr-hairline pt-3">
          {mine.methods.includes("fingerprint") ? device.fingerprint ? <StatusChip tone="green">Fingerprint ready</StatusChip>
            : <Button className={small} disabled={Boolean(busy)} onClick={() => run("Use your fingerprint…", async () => { setMine(await setUpFingerprint(orgId, device.id, { id: String(device.id), name: "Attendance" })); setDone("Fingerprint added."); })}><Fingerprint size={15} aria-hidden /> Add fingerprint</Button> : null}
          {mine.methods.includes("face") ? <>
            {face.approved ? <StatusChip tone="green">Face ready</StatusChip> : null}
            {face.pending ? <span className="inline-flex items-center gap-1.5"><Hourglass size={13} className="text-hr-late-ink" aria-hidden /><StatusChip tone="amber">Face is waiting for HR</StatusChip></span> : null}
            {!face.pending ? <Button className={small} disabled={Boolean(busy)} onClick={() => { setAgreed(false); setConsent(true); }}><ScanFace size={15} aria-hidden /> {face.approved ? "Change face" : "Add face"}</Button> : null}
            {face.approved || face.pending ? <Button className={small} disabled={Boolean(busy)} onClick={() => setRemoving(true)}><Trash2 size={14} aria-hidden /> Delete my face</Button> : null}
          </> : null}
        </div>
      ) : null}
      <div aria-live="polite">
        {busy && !camera ? <p className="mt-3 text-[12.5px] font-medium text-hr-muted">{busy}</p> : null}
        {error ? <p className="mt-3 flex items-start gap-2 rounded-lg bg-hr-absent-soft px-3 py-2 text-[12.5px] font-medium leading-5 text-hr-absent-ink"><TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />{error}</p> : null}
        {done ? <p className="mt-3 rounded-lg bg-hr-success-soft px-3 py-2 text-[12.5px] font-medium text-hr-success-ink">{done}</p> : null}
      </div>

      {consent ? (
        <LeaveSheet icon={<ScanFace size={18} />} title="Add your face" onClose={() => setConsent(false)} footer={<><button type="button" className={BTN.plain} onClick={() => setConsent(false)}>Cancel</button><button type="button" className={BTN.primary} disabled={!agreed} onClick={openSetup}>Continue</button></>}>
          <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-5">
            <li>Three pictures are taken. From them the server works out 128 numbers that describe your face, and keeps them encrypted.</li>
            <li>HR sees one picture to check that it is you. It is deleted once HR approves.</li>
            <li>It is used only for punching in and out, on our own server. You can delete it at any time.</li>
          </ul>
          <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[13px] font-semibold"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="h-5 w-5 accent-[var(--color-hr-primary)]" /> I agree to the use of my face for my attendance</label>
        </LeaveSheet>
      ) : null}
      {removing ? (
        <LeaveSheet icon={<Trash2 size={16} />} title="Delete your face?" onClose={() => setRemoving(false)} footer={<><button type="button" className={BTN.plain} onClick={() => setRemoving(false)}>Keep it</button><button type="button" className={BTN.danger} onClick={() => { setRemoving(false); void run("Deleting…", async () => { await punchApi(orgId, "/face", { method: "DELETE" }); await reload(); setDone("Your face was deleted."); }); }}>Delete</button></>}>
          <p className="text-[13px] leading-5">You cannot punch with your face until you add it again and HR approves it.</p>
        </LeaveSheet>
      ) : null}
      {camera ? <FaceCamera key={camera.q.id} title={camera.use === "setup" ? "Add your face" : `Punch ${next} with your face`} poses={camera.q.poses ?? []} busy={Boolean(busy)} error={faceError} onDone={withFrames} onRetry={again} onClose={() => { setCamera(null); setFaceError(null); }} /> : null}
    </section>
  );
}
