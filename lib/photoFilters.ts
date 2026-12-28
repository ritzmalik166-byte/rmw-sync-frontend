/** Photo filters as colour matrices (4 rows of 5, as in SVG feColorMatrix), so the website and the app give the same colours. Keep the copies in client/lib and mobile/src/lib the same. */
export type Matrix = readonly number[];
export type Adjust = { brightness: number; contrast: number; saturation: number; warmth: number };

export const NO_ADJUST: Adjust = { brightness: 0, contrast: 0, saturation: 0, warmth: 0 };
export const ADJUSTS: { id: keyof Adjust; label: string }[] = [
  { id: "brightness", label: "Brightness" }, { id: "contrast", label: "Contrast" }, { id: "saturation", label: "Colour" }, { id: "warmth", label: "Warmth" },
];

const SAME: Matrix = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

/** One matrix that does `first` and then `next`. */
export function combine(first: Matrix, next: Matrix): Matrix {
  return Array.from({ length: 20 }, (_, i) => {
    const row = Math.floor(i / 5) * 5, col = i % 5;
    let sum = col === 4 ? next[row + 4] : 0;
    for (let k = 0; k < 4; k++) sum += next[row + k] * first[k * 5 + col];
    return sum;
  });
}

const scale = (r: number, g: number, b: number, add = 0): Matrix => [r, 0, 0, 0, add, 0, g, 0, 0, add, 0, 0, b, 0, add, 0, 0, 0, 1, 0];
const contrast = (c: number): Matrix => scale(c, c, c, (1 - c) / 2);
function saturate(s: number): Matrix {
  const r = 0.213 * (1 - s), g = 0.715 * (1 - s), b = 0.072 * (1 - s);
  return [r + s, g, b, 0, 0, r, g + s, b, 0, 0, r, g, b + s, 0, 0, 0, 0, 0, 1, 0];
}
const chain = (...all: Matrix[]) => all.reduce(combine, SAME);
const SEPIA: Matrix = [0.393, 0.769, 0.189, 0, 0, 0.349, 0.686, 0.168, 0, 0, 0.272, 0.534, 0.131, 0, 0, 0, 0, 0, 1, 0];

export const FILTERS = [
  { id: "none", label: "Original", matrix: SAME },
  { id: "vivid", label: "Vivid", matrix: chain(saturate(1.45), contrast(1.1)) },
  { id: "bright", label: "Bright", matrix: chain(scale(1.1, 1.1, 1.1, 0.03), saturate(1.1)) },
  { id: "warm", label: "Warm", matrix: chain(scale(1.12, 1.02, 0.86), saturate(1.1)) },
  { id: "cool", label: "Cool", matrix: chain(scale(0.9, 1, 1.15), saturate(1.05)) },
  { id: "rose", label: "Rose", matrix: chain(scale(1.08, 0.94, 1.02, 0.03), saturate(1.05)) },
  { id: "fade", label: "Fade", matrix: chain(saturate(0.75), contrast(0.82), scale(1, 1, 1, 0.05)) },
  { id: "film", label: "Film", matrix: chain(saturate(0.85), contrast(1.12), scale(1.06, 1, 0.9, 0.01)) },
  { id: "sepia", label: "Sepia", matrix: chain(SEPIA, scale(0.92, 0.92, 0.92)) },
  { id: "mono", label: "Mono", matrix: saturate(0) },
  { id: "noir", label: "Noir", matrix: chain(saturate(0), contrast(1.45)) },
] as const satisfies readonly { id: string; label: string; matrix: Matrix }[];
export type FilterId = (typeof FILTERS)[number]["id"];

/** The chosen filter together with the sliders, which go from -100 to 100. */
export function photoMatrix(filter: FilterId, a: Adjust): Matrix {
  const warm = a.warmth / 500;
  return chain(
    FILTERS.find((f) => f.id === filter)?.matrix ?? SAME,
    scale(1 + warm, 1, 1 - warm),
    saturate(1 + a.saturation / 100),
    contrast(1 + a.contrast / 200),
    scale(1, 1, 1, a.brightness / 300),
  );
}
export const isPlain = (m: Matrix) => m.every((v, i) => Math.abs(v - SAME[i]) < 0.001);
