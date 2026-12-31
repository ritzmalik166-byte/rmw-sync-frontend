"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ExternalLink, LocateFixed, MapPin } from "lucide-react";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import { ErrorNote } from "@/components/portal-dashboard/employee-portal/assets/assetUi";
import { Button, Field, Input } from "@/components/portal-dashboard/kit";
import { findPosition } from "@/lib/punch/device";
import { punchApi, type Place, type PunchMethod, type PunchOverview } from "@/services/punch";

const PlaceMap = dynamic(() => import("./PlaceMap"), { ssr: false, loading: () => <div className="h-[300px] rounded-lg border border-hr-line bg-hr-line/40" /> });

export const METHOD_NAME: Record<PunchMethod, string> = { button: "Button", fingerprint: "Fingerprint", face: "Face" };
const METHOD_NOTE: Record<PunchMethod, string> = { button: "One tap on an approved device", fingerprint: "Fingerprint or face lock of the person's own device", face: "Live face check by our server" };
export const mapLink = (lat: number | string, lng: number | string) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
/** "28.6139, 77.2090", as Google Maps copies it. */
const POINT = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

export default function PlaceForm({ orgId, place, data, onClose, onSaved }: { orgId: string; place: Place | null; data: PunchOverview; onClose: () => void; onSaved: (text: string) => void }) {
  const [name, setName] = useState(place?.name ?? ""), [point, setPoint] = useState(place ? `${place.lat}, ${place.lng}` : ""), [radius, setRadius] = useState(String(place?.radius_m ?? 100));
  const [methods, setMethods] = useState<PunchMethod[]>(place?.methods ?? ["button", "fingerprint", "face"]);
  const [network, setNetwork] = useState<Place["network"]>(place?.network ?? "always"), [active, setActive] = useState(place?.is_active ?? true);
  const [everyone, setEveryone] = useState(place?.everyone ?? true), [picked, setPicked] = useState(() => new Set(place?.user_ids ?? [])), [find, setFind] = useState("");
  const [busy, setBusy] = useState<string | null>(null), [error, setError] = useState<string | null>(null), [near, setNear] = useState<string | null>(null);
  const at = point.match(POINT), q = find.trim().toLowerCase();
  const lat = at ? Number(at[1]) : NaN, lng = at ? Number(at[2]) : NaN, metres = Number(radius), { min, max } = data.radius;
  const onMap = Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? { lat, lng } : null, circle = Math.min(max, Math.max(min, metres || 100));
  const people = data.people.filter((p) => !q || `${p.name} ${p.emp_code ?? ""}`.toLowerCase().includes(q));

  const run = async (text: string, work: () => Promise<void>) => { setBusy(text); setError(null); try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(null); } };
  const here = () => run("Finding…", async () => { const p = await findPosition(); setPoint(`${p.lat}, ${p.lng}`); setNear(`Exact to about ${p.accuracy} m. ${Number(p.accuracy) > 50 ? "Check it on the map." : ""}`); });
  const save = () => run("Saving…", async () => {
    if (!at) throw new Error("Enter the point as latitude, longitude. For example 28.6139, 77.2090.");
    await punchApi(orgId, place ? `/manage/places/${place.id}` : "/manage/places", { method: place ? "PUT" : "POST", body: { name, lat: at[1], lng: at[2], radius_m: Number(radius), methods, network, everyone, is_active: active, user_ids: [...picked] } });
    onSaved(place ? `${name.trim()} saved.` : `${name.trim()} added.`);
  });
  const tick = "mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-hr-primary)]", option = "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-hr-line px-3 py-2.5";
  return (
    <LeaveSheet icon={<MapPin size={17} />} title={place ? "Change place" : "Add a place"} subtitle="People can punch inside the circle around this point" onClose={onClose} busy={Boolean(busy)}
      footer={<><button type="button" className={BTN.plain} onClick={onClose} disabled={Boolean(busy)}>Cancel</button><button type="button" className={BTN.primary} onClick={save} disabled={Boolean(busy) || !name.trim() || !methods.length}>{busy === "Saving…" ? busy : "Save"}</button></>}>
      <div className="space-y-4 text-[13px]">
        <Field label="Name" htmlFor="place-name"><Input id="place-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Head office" /></Field>
        <div>
          <Field label="Point on the map (latitude, longitude)" htmlFor="place-point"><Input id="place-point" value={point} onChange={(e) => { setPoint(e.target.value); setNear(null); }} placeholder="28.6139, 77.2090" /></Field>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button onClick={here} disabled={Boolean(busy)}><LocateFixed size={15} aria-hidden /> {busy === "Finding…" ? busy : "Use where I am now"}</Button>
            {at ? <a href={mapLink(at[1], at[2])} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-[12.5px] font-semibold text-hr-primary hover:underline"><ExternalLink size={14} aria-hidden /> Check on the map</a> : null}
          </div>
          <p className="mt-1 text-[12px] leading-[18px] text-hr-muted">{near ?? "In Google Maps, press the right mouse button on the building and choose the numbers to copy them."}</p>
        </div>
        <div>
          <PlaceMap point={onMap} radius={circle} min={min} max={max} onPoint={(p) => { setPoint(`${p.lat}, ${p.lng}`); setNear(null); }} onRadius={(m) => setRadius(String(m))} />
          <p className="mt-1.5 text-[12px] leading-[18px] text-hr-muted">{onMap ? "Drag the pin, or press on the map, to move the point. Drag the round handle on the circle to change the distance." : "Zoom in and press on the building to set the point."}</p>
        </div>
        <Field label="Distance from the point, in metres" htmlFor="place-radius"><Input id="place-radius" type="number" inputMode="numeric" min={min} max={max} value={radius} onChange={(e) => setRadius(e.target.value)} /><p className="mt-1 text-[12px] leading-[18px] text-hr-muted">Indoors a phone is often 20 to 50 m off, so 100 m works well for one building.</p></Field>
        <fieldset><legend className="mb-1.5 text-[12px] font-semibold text-hr-text">Ways to punch here</legend>
          <div className="space-y-2">{(Object.keys(METHOD_NAME) as PunchMethod[]).map((m) => <label key={m} className={option}><input type="checkbox" className={tick} checked={methods.includes(m)} onChange={() => setMethods(methods.includes(m) ? methods.filter((x) => x !== m) : [...methods, m])} /><span><b className="font-semibold">{METHOD_NAME[m]}</b><span className="block text-[12px] leading-[18px] text-hr-muted">{METHOD_NOTE[m]}</span></span></label>)}</div>
        </fieldset>
        <fieldset><legend className="mb-1.5 text-[12px] font-semibold text-hr-text">Office network</legend>
          <div className="space-y-2">
            <label className={option}><input type="radio" name="network" className={tick} checked={network === "always"} onChange={() => setNetwork("always")} /><span><b className="font-semibold">Always needed (safest)</b><span className="block text-[12px] leading-[18px] text-hr-muted">Everyone has to be on the office internet. Nobody can punch from home, even with a faked location.</span></span></label>
            <label className={option}><input type="radio" name="network" className={tick} checked={network === "web_only"} onChange={() => setNetwork("web_only")} /><span><b className="font-semibold">Only on the website</b><span className="block text-[12px] leading-[18px] text-hr-muted">The app may use mobile data. For sites without office internet. A changed phone could fake its location.</span></span></label>
          </div>
        </fieldset>
        <fieldset><legend className="mb-1.5 text-[12px] font-semibold text-hr-text">Who may punch here</legend>
          <div className="space-y-2">
            <label className={option}><input type="radio" name="who" className={tick} checked={everyone} onChange={() => setEveryone(true)} /><b className="font-semibold">Everyone</b></label>
            <label className={option}><input type="radio" name="who" className={tick} checked={!everyone} onChange={() => setEveryone(false)} /><b className="font-semibold">Chosen people{everyone ? "" : ` (${picked.size})`}</b></label>
          </div>
          {everyone ? null : <div className="mt-2 rounded-lg border border-hr-line p-2.5">
            <Input aria-label="Search people" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name or code" />
            <ul className="mt-2 max-h-[240px] overflow-y-auto">{people.map((p) => <li key={p.user_id}><label className="flex min-h-11 cursor-pointer items-center gap-3 px-1"><input type="checkbox" className={tick} checked={picked.has(p.user_id)} onChange={() => { const next = new Set(picked); if (!next.delete(p.user_id)) next.add(p.user_id); setPicked(next); }} /><span className="min-w-0 flex-1 truncate font-medium">{p.name}</span><span className="text-[12px] text-hr-muted">{p.emp_code}</span></label></li>)}</ul>
            {people.length ? null : <p className="py-4 text-center text-hr-muted">No one matches your search.</p>}
          </div>}
        </fieldset>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" className={tick} checked={active} onChange={(e) => setActive(e.target.checked)} /> Punching here is switched on</label>
        {error ? <ErrorNote>{error}</ErrorNote> : null}
      </div>
    </LeaveSheet>
  );
}
