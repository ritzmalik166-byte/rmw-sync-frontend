/** Avatars that people put together themselves, drawn on the device. Keep the copies in client/lib and mobile/src/lib the same. */
import { Avatar, Style } from "@dicebear/core/lite";
import adventurer from "@dicebear/styles/adventurer.json";
import avataaars from "@dicebear/styles/avataaars.json";
import lorelei from "@dicebear/styles/lorelei.json";
import toonHead from "@dicebear/styles/toon-head.json";

export type AvatarStyle = "anime" | "cartoon" | "toon" | "comic";
/** `parts` holds the chosen variant of every part, or null when the person does not want it. */
export type AvatarRecipe = { style: AvatarStyle; parts: Record<string, string | null>; colors: Record<string, string>; background: string };
export type ColorChoice = { key: string; label: string; swatches: readonly string[] };
/** One tab in the editor: a part with its variants, its colours, or both. `none` is the label for leaving the part out. */
export type AvatarTab = { id: string; label: string; part?: string; none?: string; colors: ColorChoice[] };

const SKIN = ["#fbe3d0", "#f2c9a5", "#edb98a", "#d9975f", "#b16a3e", "#8d4f2b", "#6b3f24", "#4a2b1a"];
const HAIR = ["#1d1a2b", "#2c1b18", "#4a312c", "#724133", "#a55728", "#c93305", "#d6b370", "#ecdcbf", "#c9c6cf", "#5a34cb", "#ec4899", "#1487f5", "#0b9a55"];
const EYES = ["#2b1d14", "#6b3f24", "#a8702a", "#2f855a", "#2b6cb0", "#5a34cb", "#7a7f95", "#c4123b"];
const FRAMES = ["#1d1a2b", "#724133", "#c4123b", "#5a34cb", "#1487f5", "#d6a02a", "#8a8f9e"];
const CLOTHES = ["#5a34cb", "#1487f5", "#0b3286", "#0b9a55", "#eab308", "#f97316", "#d8123f", "#ec4899", "#262e33", "#929598", "#f4f4f6"];
export const BACKGROUNDS = ["#d9ccff", "#cfe6ff", "#c9f0dc", "#ffe99a", "#ffd9c2", "#ffc9dc", "#eeeaf4", "#5a34cb", "#1487f5", "#0b9a55", "#ff9a3d", "#1b1352"];

const skin: ColorChoice = { key: "skin", label: "Skin colour", swatches: SKIN };
const hair: ColorChoice = { key: "hair", label: "Hair colour", swatches: HAIR };
const eyes: ColorChoice = { key: "eyes", label: "Eye colour", swatches: EYES };
const clothes: ColorChoice = { key: "clothes", label: "Clothes colour", swatches: CLOTHES };
const glasses: ColorChoice = { key: "glasses", label: "Frame colour", swatches: FRAMES };
const earrings: ColorChoice = { key: "earrings", label: "Earring colour", swatches: ["#d6a02a", "#a9adba", "#1d1a2b", "#c4123b", "#5a34cb"] };

type StyleInfo = {
  label: string; note: string; credit: string; drawing: Style; tabs: AvatarTab[];
  /** Parts that are not in the editor. */
  fixed: Record<string, string | null>;
  /** Smaller than the frame, so that wide hair fits in. */
  scale?: number;
  /** Left out of the editor. */
  drop?: Record<string, string[]>;
  /** Can be chosen, but never comes up by itself: crying eyes, angry brows. */
  rare: Record<string, RegExp>;
};

export const AVATAR_STYLES: Record<AvatarStyle, StyleInfo> = {
  anime: {
    label: "Anime", note: "Manga drawing", credit: "Lorelei by Lisa Wischofsky, CC0 1.0", drawing: new Style(lorelei as unknown), fixed: { hairAccessories: null }, rare: { mouth: /^sad/ },
    tabs: [
      { id: "face", label: "Face", part: "head", colors: [skin] }, { id: "hair", label: "Hair", part: "hair", none: "Bald", colors: [hair] }, { id: "eyes", label: "Eyes", part: "eyes", colors: [eyes] },
      { id: "brows", label: "Eyebrows", part: "eyebrows", colors: [{ key: "eyebrows", label: "Eyebrow colour", swatches: HAIR }] }, { id: "nose", label: "Nose", part: "nose", colors: [] }, { id: "mouth", label: "Mouth", part: "mouth", colors: [] },
      { id: "beard", label: "Beard", part: "beard", none: "No beard", colors: [] }, { id: "glasses", label: "Glasses", part: "glasses", none: "No glasses", colors: [glasses] },
      { id: "earrings", label: "Earrings", part: "earrings", none: "No earrings", colors: [earrings] }, { id: "freckles", label: "Freckles", part: "freckles", none: "No freckles", colors: [] },
    ],
  },
  cartoon: {
    label: "Cartoon", note: "Like Snapchat", credit: "Avataaars by Pablo Stanley", drawing: new Style(avataaars as unknown), fixed: { nose: "default", clothesGraphic: "bear" }, drop: { mouth: ["vomit"] },
    rare: { eyes: /cry|xDizzy|hearts|eyeRoll|closed/, mouth: /concerned|disbelief|grimace|sad|screamOpen|eating/, eyebrows: /angry|sad|frown|unibrow/, accessories: /eyepatch|kurt/, top: /turban|hijab|hat/i },
    tabs: [
      { id: "face", label: "Skin", colors: [skin] }, { id: "hair", label: "Hair and hats", part: "top", none: "Bald", colors: [hair, { key: "hat", label: "Hat colour", swatches: CLOTHES }] }, { id: "eyes", label: "Eyes", part: "eyes", colors: [] },
      { id: "brows", label: "Eyebrows", part: "eyebrows", colors: [] }, { id: "mouth", label: "Mouth", part: "mouth", colors: [] },
      { id: "beard", label: "Beard", part: "facialHair", none: "No beard", colors: [{ key: "facialHair", label: "Beard colour", swatches: HAIR }] },
      { id: "glasses", label: "Glasses", part: "accessories", none: "No glasses", colors: [{ ...glasses, key: "accessories" }] }, { id: "clothes", label: "Clothes", part: "clothes", colors: [clothes] },
    ],
  },
  toon: {
    label: "Toon", note: "Soft and simple", credit: "ToonHead by Johan Melin, CC BY 4.0", drawing: new Style(toonHead as unknown), fixed: { head: "head", body: "body" }, rare: { eyebrows: /angry|sad/, mouth: /angry|sad|agape/ },
    tabs: [
      { id: "face", label: "Skin", colors: [skin] }, { id: "hair", label: "Hair", part: "hair", none: "Bald", colors: [hair] }, { id: "long", label: "Long hair", part: "rearHair", none: "Short", colors: [hair] },
      { id: "eyes", label: "Eyes", part: "eyes", colors: [] }, { id: "brows", label: "Eyebrows", part: "eyebrows", colors: [] }, { id: "mouth", label: "Mouth", part: "mouth", colors: [] },
      { id: "beard", label: "Beard", part: "beard", none: "No beard", colors: [] }, { id: "clothes", label: "Clothes", part: "clothes", colors: [clothes] },
    ],
  },
  comic: {
    label: "Comic", note: "Bold and funny", credit: "Adventurer by Lisa Wischofsky, CC BY 4.0", drawing: new Style(adventurer as unknown), fixed: { head: "default" }, scale: 0.82, rare: { details: /mustache|birthmark/ },
    tabs: [
      { id: "face", label: "Skin", colors: [skin] }, { id: "hair", label: "Hair", part: "hair", none: "Bald", colors: [hair] }, { id: "eyes", label: "Eyes", part: "eyes", colors: [eyes] }, { id: "brows", label: "Eyebrows", part: "eyebrows", colors: [] },
      { id: "mouth", label: "Mouth", part: "mouth", colors: [] }, { id: "extras", label: "Moustache and more", part: "details", none: "Nothing", colors: [] },
      { id: "glasses", label: "Glasses", part: "glasses", none: "No glasses", colors: [glasses] }, { id: "earrings", label: "Earrings", part: "earrings", none: "No earrings", colors: [earrings] },
    ],
  },
};
export const STYLE_IDS = Object.keys(AVATAR_STYLES) as AvatarStyle[];

const VARIANTS = Object.fromEntries(STYLE_IDS.map((id) => {
  const data = { anime: lorelei, cartoon: avataaars, toon: toonHead, comic: adventurer }[id] as unknown as { components: Record<string, { variants: object }> };
  return [id, Object.fromEntries(Object.entries(data.components).map(([part, c]) => [part, Object.keys(c.variants).filter((v) => !AVATAR_STYLES[id].drop?.[part]?.includes(v))]))];
})) as Record<AvatarStyle, Record<string, string[]>>;
export const variantsOf = (style: AvatarStyle, part: string) => VARIANTS[style][part] ?? [];

/** The same number always gives the same list of numbers. */
function dice(seed: number) {
  let n = seed >>> 0;
  return () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const CHANCE: Record<string, number> = { hair: 0.96, long: 0.4, beard: 0.25, glasses: 0.35, earrings: 0.2, freckles: 0.1, extras: 0.2 };

/** Only for avatars that are put together by chance; people can choose any beard with any hair. */
const WITHOUT_BEARD = /bigHair|bob|bun|curly|curvy|frida|froBand|longBut|miaWallace|straight/;

export function randomAvatar(style: AvatarStyle, seed: number): AvatarRecipe {
  const next = dice(seed * 7919 + STYLE_IDS.indexOf(style) * 104729);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)];
  const { tabs, rare } = AVATAR_STYLES[style];
  const parts: AvatarRecipe["parts"] = {}, colors: AvatarRecipe["colors"] = {};
  for (const t of tabs) {
    const usual = t.part ? variantsOf(style, t.part).filter((v) => !rare[t.part!]?.test(v)) : [];
    if (t.part) parts[t.part] = t.none && next() > (CHANCE[t.id] ?? 0.5) ? null : pick(usual);
    for (const c of t.colors) colors[c.key] ??= pick(c.swatches);
  }
  if (WITHOUT_BEARD.test(parts.top ?? "") || parts.rearHair || parts.hair === "bun") for (const k of ["facialHair", "beard"]) if (k in parts) parts[k] = null;
  if (colors.eyes) colors.eyes = pick(EYES.slice(0, 5));
  // hair and beard belong together, and the first colours are the natural ones
  colors.hair = pick(next() < 0.8 ? HAIR.slice(0, 7) : HAIR);
  if (colors.eyebrows) colors.eyebrows = HAIR[0];
  if (colors.facialHair) colors.facialHair = colors.hair;
  if (colors.earrings) colors.earrings = "#d6a02a";
  if (next() < 0.7) for (const k of ["glasses", "accessories"]) if (colors[k]) colors[k] = FRAMES[0];
  return { style, parts, colors, background: pick(BACKGROUNDS.slice(0, 7)) };
}

/** The avatar that stands for a style, and the one to start with. */
export const sampleAvatar = (style: AvatarStyle) => randomAvatar(style, { anime: 12, cartoon: 7, toon: 14, comic: 9 }[style]);

const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
/** Reads a saved avatar. Anything unknown, for example after an update, is replaced. */
export function readAvatar(saved: string | null): AvatarRecipe | null {
  try {
    const r = JSON.parse(saved ?? "null") as AvatarRecipe | null;
    if (!r || !STYLE_IDS.includes(r.style)) return null;
    const base = randomAvatar(r.style, 1);
    for (const t of AVATAR_STYLES[r.style].tabs) {
      const v = t.part ? r.parts?.[t.part] : undefined;
      if (t.part && ((v === null && t.none) || (v && variantsOf(r.style, t.part).includes(v)))) base.parts[t.part] = v;
      for (const c of t.colors) base.colors[c.key] = hex(r.colors?.[c.key]) ?? base.colors[c.key];
    }
    return { ...base, background: hex(r.background) ?? base.background };
  } catch { return null; }
}

/** The finished picture as SVG text. */
export function avatarSvg({ style, parts, colors, background }: AvatarRecipe): string {
  const options: Record<string, unknown> = { seed: "hrms", idRandomization: true, backgroundColor: background };
  const { scale } = AVATAR_STYLES[style];
  if (scale) options.scale = scale;
  for (const [part, v] of Object.entries({ ...parts, ...AVATAR_STYLES[style].fixed })) {
    options[`${part}Probability`] = v ? 100 : 0;
    if (v) options[`${part}Variant`] = v;
  }
  for (const [key, c] of Object.entries(colors)) options[`${key}Color`] = c;
  return new Avatar(AVATAR_STYLES[style].drawing, options as never).toString();
}
