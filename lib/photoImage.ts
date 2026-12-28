/** Prepares profile photos in the browser. Drawing on a canvas also removes the location data that phones save in photos. */
import { isPlain, type Matrix } from "./photoFilters";

export type Pic = { canvas: HTMLCanvasElement; url: string; width: number; height: number };
export type Place = { zoom: number; x: number; y: number };
export const MAX_ZOOM = 5;
const PHOTO_SIZE = 800;

function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot prepare the photo.");
  ctx.fillStyle = "#fff"; // see-through pictures get a white background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}
const toJpeg = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob>((done, fail) =>
  canvas.toBlob((b) => (b ? done(b) : fail(new Error("This photo could not be prepared. Try another one."))), "image/jpeg", quality));
const toPic = async (canvas: HTMLCanvasElement): Promise<Pic> => ({ canvas, url: URL.createObjectURL(await toJpeg(canvas, 0.92)), width: canvas.width, height: canvas.height });
export const forget = (pic: Pic | null) => { if (pic) URL.revokeObjectURL(pic.url); };

/** Opens a chosen file, the right way up and not larger than needed for editing. */
export async function openPicture(file: Blob): Promise<Pic> {
  const picture = await createImageBitmap(file).catch(() => { throw new Error("This file could not be opened. Choose a JPG, PNG or WebP photo."); });
  const by = Math.min(1, 2000 / Math.max(picture.width, picture.height));
  const { canvas, ctx } = sheet(picture.width * by, picture.height * by);
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return toPic(canvas);
}
/** Opens a photo that was saved earlier, to edit it again. */
export async function openSaved(url: string): Promise<Pic> {
  const res = await fetch(url).catch(() => null);
  if (!res?.ok) throw new Error("Your current photo could not be opened. Choose a new one.");
  return openPicture(await res.blob());
}
/** A quarter turn to the right, or a mirror image. */
export function changePicture(pic: Pic, what: "turn" | "mirror"): Promise<Pic> {
  const { canvas, ctx } = what === "turn" ? sheet(pic.height, pic.width) : sheet(pic.width, pic.height);
  if (what === "turn") { ctx.translate(canvas.width, 0); ctx.rotate(Math.PI / 2); } else { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(pic.canvas, 0, 0);
  return toPic(canvas);
}

/** Keeps the frame filled: a side of this length may move only this far from the middle. */
export const keepIn = (move: number, side: number, frame: number) => { const most = Math.max(0, (side - frame) / 2); return Math.min(most, Math.max(-most, move)); };

/** The part inside the square frame, with the filter, ready to send. `place` is measured in frames, so it does not depend on the screen size. */
export async function finishPhoto(pic: Pic, place: Place, matrix: Matrix): Promise<Blob> {
  const side = Math.min(pic.width, pic.height) / place.zoom;
  const left = Math.min(pic.width - side, Math.max(0, pic.width / 2 - place.x * side - side / 2)), top = Math.min(pic.height - side, Math.max(0, pic.height / 2 - place.y * side - side / 2));
  const size = Math.max(200, Math.min(PHOTO_SIZE, Math.round(side)));
  const { canvas, ctx } = sheet(size, size);
  ctx.drawImage(pic.canvas, left, top, side, side, 0, 0, size, size);
  if (!isPlain(matrix)) {
    const image = ctx.getImageData(0, 0, size, size), d = image.data, m = matrix;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      d[i] = m[0] * r + m[1] * g + m[2] * b + (m[3] + m[4]) * 255;
      d[i + 1] = m[5] * r + m[6] * g + m[7] * b + (m[8] + m[9]) * 255;
      d[i + 2] = m[10] * r + m[11] * g + m[12] * b + (m[13] + m[14]) * 255;
    }
    ctx.putImageData(image, 0, 0);
  }
  return toJpeg(canvas, 0.9);
}

export const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
export async function finishAvatar(svg: string): Promise<Blob> {
  const image = new Image();
  image.src = svgUrl(svg.replace("<svg ", `<svg width="${PHOTO_SIZE}" height="${PHOTO_SIZE}" `));
  await image.decode().catch(() => { throw new Error("This avatar could not be prepared. Try again."); });
  const { canvas, ctx } = sheet(PHOTO_SIZE, PHOTO_SIZE);
  ctx.drawImage(image, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  return toJpeg(canvas, 0.92);
}
