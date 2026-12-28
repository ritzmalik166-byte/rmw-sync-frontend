"use client";

import { memo, useMemo, useState } from "react";
import { FaBan, FaCheck, FaShuffle } from "react-icons/fa6";
import { AVATAR_STYLES, type AvatarRecipe, avatarSvg, BACKGROUNDS, randomAvatar, sampleAvatar, STYLE_IDS, variantsOf } from "@/lib/avatarMaker";
import { svgUrl } from "@/lib/photoImage";
import { ToolTabs } from "./PhotoEditor";

const quiet = "inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[#ddd3e8] bg-white px-3.5 text-[12.5px] font-semibold text-[#23265a] transition hover:bg-[#f1ecff] hover:text-[#5a34cb]";

/** One drawn avatar. Each is its own picture, so names inside the drawings cannot clash. */
const Drawing = memo(function Drawing({ recipe, className = "" }: { recipe: AvatarRecipe; className?: string }) {
  const src = useMemo(() => svgUrl(avatarSvg(recipe)), [recipe]);
  return <img src={src} alt="" draggable={false} className={className} />;
});

function Swatches({ label, colors, value, onPick }: { label: string; colors: readonly string[]; value?: string; onPick: (c: string) => void }) {
  return (
    <div>
      <p className="mb-2 text-[12.5px] font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {colors.map((c, i) => (
          <button key={c} type="button" onClick={() => onPick(c)} aria-pressed={c === value} aria-label={`${label} ${i + 1}`} style={{ backgroundColor: c }}
            className={`flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-[13px] ring-2 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5a34cb] ${c === value ? "ring-[#5a34cb] ring-offset-2" : "ring-transparent"}`}>
            {c === value ? <FaCheck className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" aria-hidden /> : null}
          </button>
        ))}
        <label title="Any colour" className={`relative flex h-9 w-9 cursor-pointer rounded-full border border-black/10 bg-[conic-gradient(#f3184a,#fba806,#22c98d,#1487f5,#a336d0,#f3184a)] ring-2 transition hover:scale-105 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#5a34cb] ${value && !colors.includes(value) ? "ring-[#5a34cb] ring-offset-2" : "ring-transparent"}`}>
          <input type="color" value={value ?? "#5a34cb"} onChange={(e) => onPick(e.target.value)} aria-label={`${label}: any colour`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
      </div>
    </div>
  );
}

/** Choose a ready avatar, then change its parts and colours. */
export default function AvatarMaker({ recipe, onRecipe }: { recipe: AvatarRecipe; onRecipe: (r: AvatarRecipe) => void }) {
  const { style, parts, colors, background } = recipe;
  const { tabs, credit } = AVATAR_STYLES[style];
  const [tabId, setTabId] = useState("ready");
  const [round, setRound] = useState(0);
  const tab = tabs.find((t) => t.id === tabId);
  const ready = useMemo(() => Array.from({ length: 15 }, (_, i) => randomAvatar(style, round * 15 + i + 1)), [style, round]);
  const options = useMemo(() => {
    if (!tab?.part) return [];
    const part = tab.part;
    return variantsOf(style, part).map((v) => ({ v, recipe: { style, parts: { ...parts, [part]: v }, colors, background } }));
  }, [tab, style, parts, colors, background]);
  const cell = (on: boolean) => `relative aspect-square overflow-hidden rounded-2xl border-2 bg-white transition hover:border-[#a78bea] focus-visible:outline-2 focus-visible:outline-[#5a34cb] ${on ? "border-[#5a34cb]" : "border-transparent"}`;

  return (
    <div className="grid gap-5 md:grid-cols-[250px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col items-center gap-3 max-md:sticky max-md:-top-5 max-md:z-10 max-md:-mx-5 max-md:-mt-5 max-md:bg-[#fdf9fb] max-md:px-5 max-md:pb-2 max-md:pt-4">
        <Drawing recipe={recipe} className="aspect-square w-[min(150px,38vw)] rounded-full shadow-[0_10px_26px_rgba(60,40,140,0.25)] md:w-full" />
        <button type="button" className={quiet} onClick={() => onRecipe(randomAvatar(style, Math.floor(Math.random() * 1e6) + 100))}><FaShuffle aria-hidden /> Surprise me</button>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Avatar style">
          {STYLE_IDS.map((s) => {
            const info = AVATAR_STYLES[s], on = s === style;
            return (
              <button key={s} type="button" role="radio" aria-checked={on} title={info.note} onClick={() => { if (!on) { onRecipe(sampleAvatar(s)); setTabId("ready"); setRound(0); } }}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl border-2 p-2 transition focus-visible:outline-2 focus-visible:outline-[#5a34cb] ${on ? "border-[#5a34cb] bg-[#f1ecff]" : "border-[#e9e0ee] bg-white/70 hover:border-[#cdbff5]"}`}>
                <Drawing recipe={SAMPLES[s]} className="h-12 w-12 rounded-xl" />
                <span className="max-w-full truncate text-[12px] font-semibold">{info.label}</span>
              </button>
            );
          })}
        </div>

        <ToolTabs key={style} label="Avatar parts" value={tabId} onChange={setTabId} options={[{ id: "ready", label: "Ready made" }, ...tabs, { id: "back", label: "Background" }]} />

        <div className="space-y-4 md:h-[330px] md:overflow-y-auto md:overscroll-contain md:p-1 md:pr-2 md:[scrollbar-color:#cdbff5_transparent] md:[scrollbar-width:thin]">
          {tabId === "ready" ? (
            <>
              <p className="text-[12px] leading-[18px] text-[#4a4d78]">Choose one to start with. Then change the hair, eyes, glasses and more in the other tabs.</p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-5">{ready.map((r, i) => <button key={i} type="button" onClick={() => onRecipe(r)} aria-label={`Ready avatar ${i + 1}`} aria-pressed={r === recipe} className={cell(r === recipe)}><Drawing recipe={r} className="h-full w-full" /></button>)}</div>
              <button type="button" className={quiet} onClick={() => setRound((n) => n + 1)}><FaShuffle aria-hidden /> Show others</button>
            </>
          ) : tabId === "back" ? (
            <Swatches label="Background colour" colors={BACKGROUNDS} value={background} onPick={(c) => onRecipe({ ...recipe, background: c })} />
          ) : tab ? (
            <>
              {tab.colors.map((c) => <Swatches key={c.key} label={c.label} colors={c.swatches} value={colors[c.key]} onPick={(v) => onRecipe({ ...recipe, colors: { ...colors, [c.key]: v } })} />)}
              {tab.part ? (
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-5" role="group" aria-label={tab.label}>
                  {tab.none ? (
                    <button type="button" onClick={() => onRecipe({ ...recipe, parts: { ...parts, [tab.part!]: null } })} aria-pressed={!parts[tab.part]} className={`${cell(!parts[tab.part])} flex flex-col items-center justify-center gap-1.5 bg-[#f6f2ff]! px-1 text-[11px] font-semibold text-[#4a4d78]`}><FaBan className="text-[16px] text-[#8f86ad]" aria-hidden />{tab.none}</button>
                  ) : null}
                  {options.map((o, i) => <button key={o.v} type="button" onClick={() => onRecipe(o.recipe)} aria-pressed={parts[tab.part!] === o.v} aria-label={`${tab.label} ${i + 1}`} className={cell(parts[tab.part!] === o.v)}><Drawing recipe={o.recipe} className="h-full w-full" /></button>)}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
        <p className="text-[11px] leading-4 text-[#5c5f82]">Drawings: {credit}</p>
      </div>
    </div>
  );
}
const SAMPLES = Object.fromEntries(STYLE_IDS.map((s) => [s, sampleAvatar(s)])) as Record<(typeof STYLE_IDS)[number], AvatarRecipe>;
