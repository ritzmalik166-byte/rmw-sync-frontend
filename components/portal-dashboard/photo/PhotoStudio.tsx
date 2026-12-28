"use client";

import { type DragEvent, useEffect, useRef, useState } from "react";
import { FaArrowLeft, FaCamera, FaCheck, FaCloudArrowUp, FaFaceSmile, FaPen } from "react-icons/fa6";
import { BTN, LeaveSheet } from "@/components/portal-dashboard/employee-portal/leaves/leaveUi";
import UserAvatar from "@/components/portal-dashboard/user-layout/UserAvatar";
import { type AvatarRecipe, avatarSvg, readAvatar, sampleAvatar } from "@/lib/avatarMaker";
import { uploadMyPhoto } from "@/lib/myProfile";
import { photoMatrix } from "@/lib/photoFilters";
import { changePicture, finishAvatar, finishPhoto, forget, openPicture, openSaved, type Pic } from "@/lib/photoImage";
import AvatarMaker from "./AvatarMaker";
import PhotoEditor, { type Edit, NO_EDIT } from "./PhotoEditor";
import { isPhoto } from "./PhotoViewer";

/** Change the signed-in person's own picture: a photo with crop, zoom and filters, or an avatar. */
export default function PhotoStudio({ orgId, userId, name, image, onSaved, onClose }: {
  orgId: string; userId: number; name: string; image: string | null; onSaved: (url: string) => void; onClose: () => void;
}) {
  const [view, setView] = useState<"start" | "photo" | "avatar">("start");
  const [pic, setPic] = useState<Pic | null>(null);
  const [edit, setEdit] = useState<Edit>(NO_EDIT);
  const [recipe, setRecipe] = useState<AvatarRecipe | null>(null);
  const [opening, setOpening] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const saving = sent !== null, busy = opening || saving;
  // the avatar is kept in this browser, so it can be changed again later
  const store = `hrms.avatar.${userId}`;
  const current = isPhoto(image) ? image : null;

  useEffect(() => () => forget(pic), [pic]);

  async function open(work: () => Promise<Pic>) {
    setOpening(true); setError(null);
    try { setPic(await work()); setEdit(NO_EDIT); setView("photo"); } catch (e) { setError((e as Error).message); } finally { setOpening(false); }
  }
  async function change(what: "turn" | "mirror") {
    if (!pic) return;
    setOpening(true); setError(null);
    try {
      setPic(await changePicture(pic, what));
      // the part in the frame stays the same part
      setEdit((e) => ({ ...e, place: what === "turn" ? { zoom: e.place.zoom, x: -e.place.y, y: e.place.x } : { ...e.place, x: -e.place.x } }));
    } catch (e) { setError((e as Error).message); } finally { setOpening(false); }
  }
  async function save() {
    setSent(0); setError(null);
    try {
      const blob = view === "avatar" ? await finishAvatar(avatarSvg(recipe!)) : await finishPhoto(pic!, edit.place, photoMatrix(edit.filter, edit.adjust));
      const { user_image } = await uploadMyPhoto(orgId, blob, setSent);
      if (view === "avatar") try { localStorage.setItem(store, JSON.stringify(recipe)); } catch { /* only the later editing is lost */ }
      onSaved(user_image);
    } catch (e) { setError((e as Error).message); setSent(null); }
  }
  const makeAvatar = () => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(store); } catch { /* start with a new one */ }
    setRecipe((r) => r ?? readAvatar(saved) ?? sampleAvatar("anime"));
    setError(null); setView("avatar");
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); const file = e.dataTransfer.files[0]; if (file && !busy) void open(() => openPicture(file)); };

  // sending is most of the bar; storing the photo is the rest, and the server cannot tell how far that is
  const percent = saving ? Math.round(sent * 90) : 0;
  const choice = "flex w-full items-center gap-3.5 rounded-2xl border border-[#e9e0ee] bg-white/75 p-3.5 text-left transition hover:border-[#5a34cb]/60 hover:bg-white active:scale-[0.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#5a34cb]";

  return (
    <LeaveSheet wide={view !== "start"} busy={busy} onClose={onClose} icon={view === "avatar" ? <FaFaceSmile /> : <FaCamera />}
      title={view === "start" ? "Profile picture" : view === "photo" ? "Edit photo" : "Make your avatar"}
      subtitle={view === "start" ? "Your colleagues can see it" : view === "photo" ? "Crop, zoom and add a filter" : "Change the skin, hair, eyes, beard, glasses and more"}
      footer={view === "start" ? null : saving ? (
        <div className="w-full! py-1" role="status">
          <div className="flex justify-between text-[12.5px] font-semibold"><span>{sent < 1 ? "Uploading your picture" : "Almost done, saving it"}</span><span className="tabular-nums text-[#5a34cb]">{percent}%</span></div>
          <div role="progressbar" aria-label="Upload" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e9e4f2]">
            <div className={`h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#5a34cb] transition-[width] duration-300 ${sent >= 1 ? "animate-pulse" : ""}`} style={{ width: `${Math.max(3, percent)}%` }} />
          </div>
        </div>
      ) : (
        <>
          <button type="button" onClick={() => { setView("start"); setError(null); }} disabled={busy} className={`${BTN.plain} sm:mr-auto`}><FaArrowLeft aria-hidden /> Back</button>
          {view === "photo" ? <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={`${BTN.plain} whitespace-nowrap px-3!`}>Other photo</button> : null}
          <button type="button" onClick={save} disabled={busy} className={`${BTN.primary} whitespace-nowrap px-3.5!`}><FaCheck aria-hidden /> Save {view === "photo" ? "photo" : "avatar"}</button>
        </>
      )}>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Choose a photo" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void open(() => openPicture(file)); }} />
      {error ? <p role="alert" className="mb-4 rounded-xl bg-[#fdd9de] px-3.5 py-2.5 text-[12.5px] text-[#a50e30]">{error}</p> : null}

      {view === "start" ? (
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }} onDrop={onDrop} className="space-y-3">
          <div className="flex flex-col items-center gap-2 pb-2">
            <UserAvatar name={name} image={image} className="h-36 w-36 rounded-full text-[58px] shadow-[0_10px_26px_rgba(60,40,140,0.25)]" />
            {current ? <p className="text-[12px] text-[#4a4d78]">Click it to see it large</p> : null}
          </div>
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={`${choice} ${over ? "border-[#5a34cb]! bg-[#f1ecff]!" : ""}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ece5ff] text-[17px] text-[#5a34cb]" aria-hidden><FaCloudArrowUp /></span>
            <span><span className="block text-[13.5px] font-semibold">{opening ? "Opening the photo…" : "Choose a photo"}</span><span className="block text-[12px] text-[#4a4d78]">JPG, PNG or WebP. You can also drop it here</span></span>
          </button>
          <button type="button" disabled={busy} onClick={makeAvatar} className={choice}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#fee0c0] text-[17px] text-[#a84a00]" aria-hidden><FaFaceSmile /></span>
            <span><span className="block text-[13.5px] font-semibold">Make an avatar</span><span className="block text-[12px] text-[#4a4d78]">Anime, cartoon and more, with your own look</span></span>
          </button>
          {current ? (
            <button type="button" disabled={busy} onClick={() => open(() => openSaved(current))} className={choice}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#d9f3e0] text-[16px] text-[#0a7f45]" aria-hidden><FaPen /></span>
              <span><span className="block text-[13.5px] font-semibold">Edit this picture</span><span className="block text-[12px] text-[#4a4d78]">Crop it again or add a filter</span></span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className={saving ? "pointer-events-none opacity-60" : ""} inert={saving}>
          {view === "photo" && pic ? <PhotoEditor pic={pic} edit={edit} onEdit={setEdit} onChangePicture={change} busy={busy} /> : view === "avatar" && recipe ? <AvatarMaker recipe={recipe} onRecipe={setRecipe} /> : null}
        </div>
      )}
    </LeaveSheet>
  );
}
