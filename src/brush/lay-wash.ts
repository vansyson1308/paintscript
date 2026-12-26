/**
 * @fileoverview The wash kernel: a puddle of thin transparent paint, or of clear water,
 * floated inside outlines the script draws. The puddle's edge wanders and stays crisp on
 * dry ground, runs where the canvas is already wet, and leaves a darker rim where it
 * dries; pigment settles in the hollows of the weave and drifts into uneven pools. What
 * it lays joins the same wet film strokes mix into, so a brush can be drawn through a
 * wash and a wash can be floated over dried body color.
 * @module brush/lay-wash
 */

import { type Canvas, makeNoise2D, type PixelRect, WEAVE_HEIGHT } from '../canvas/canvas.js';
import { NB } from '../color/spectrum.js';
import { type PaintKind, paintOf } from '../paint/kubelka-munk.js';
import type { LayOptions } from './lay-stroke.js';
import { coverAfter, depthOf } from './lay-stroke.js';

/** Paint kinds water can float. Body color is too heavy: it needs a brush or a knife. */
export const WASH_PAINTS = [
  'glaze',
  'transparent',
  'medium',
] as const satisfies readonly PaintKind[];

/** A paint kind water can float. */
export type WashPaint = (typeof WASH_PAINTS)[number];

/** A closed outline, [x, y] canvas px, joined last to first. */
export type Outline = readonly (readonly [number, number])[];

/** A load that shifts evenly from one point to another, as on a tilted board. */
export interface GradedLoad {
  /** [x, y, load 0–1]. */
  from: readonly [number, number, number];
  /** [x, y, load 0–1]. */
  to: readonly [number, number, number];
}

/** One wash, checked and with its colors resolved. */
export interface WashSpec {
  area: readonly Outline[];
  bleed?: number;
  bloom?: number;
  charge?: { color: Float32Array; share: number };
  color?: Float32Array;
  edge?: number;
  grain?: number;
  keep?: readonly Outline[];
  load?: number | GradedLoad;
  paint?: WashPaint;
  pool?: number;
  rough?: number;
  uneven?: number;
}

/** What one wash did. */
export interface WashResult {
  bbox: PixelRect | null;
  /** Pixels that took at least `PAINTED` of the puddle. */
  covered: number;
}

/**
 * Film volume of a full-strength wash. A glaze reaches its own color over white at an
 * optical depth of 0.8, so the paint is carried `STRENGTH` times as concentrated as a
 * brush's: a dried wash stains the ground and builds no relief for the light to catch.
 */
const VOLUME = 0.05;
const STRENGTH = 0.8 / VOLUME;
/** Film volume at which the ground counts as fully wet, so an edge runs. */
const WET = 0.02;
/** Smallest share of a full wash that counts a pixel as covered. */
const PAINTED = 0.02;
/** Rows between `shouldStop` polls. */
const POLL_ROWS = 16;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Lay one wash on the canvas and measure it. */
export function layWash(canvas: Canvas, spec: WashSpec, opts: LayOptions = {}): WashResult {
  const { width: W, K, S, V, cover, weave, weaveAmp } = canvas;
  const seed = canvas.nextStrokeSeed();
  const edge = spec.edge ?? 1;
  const bleed = spec.bleed ?? 24;
  const rough = spec.rough ?? 0.4;
  const pool = spec.pool ?? 0.4;
  const grain = spec.grain ?? 0.3;
  const uneven = spec.uneven ?? 0.3;
  const bloom = spec.bloom ?? 70;
  const rim = 2 + 2 * edge;
  const water = !spec.color;
  const kind = water ? 'medium' : (spec.paint ?? 'glaze');

  const empty: WashResult = { bbox: null, covered: 0 };
  const reach = Math.ceil(3 * edge + 2 * rough * edge + 2);
  const rect = boundsOf(canvas, spec.area, reach + Math.ceil(2 * bleed));
  if (!rect) return empty;
  const w = rect.x1 - rect.x0;
  const h = rect.y1 - rect.y0;

  const body = rasterize(spec.area, rect);
  const kept = spec.keep?.length ? rasterize(spec.keep, rect) : null;
  if (opts.shouldStop?.()) return empty;

  // how wet the ground already is, softened so the edge doesn't snap at a wet mark's own rim
  let wet: Float32Array | null = null;
  if (bleed > 0) {
    let any = false;
    const film = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = V[(y + rect.y0) * W + x + rect.x0]!;
        if (v <= 0) continue;
        film[y * w + x] = Math.min(1, v / WET);
        any = true;
      }
    if (any) {
      blur(film, w, h, bleed / 3);
      wet = film;
    }
  }
  const run = wet ? body.slice() : null;
  if (run) blur(run, w, h, bleed);
  blur(body, w, h, edge);
  if (opts.shouldStop?.()) return empty;

  // the puddle's cover 0–1, its edge wandering with the noise
  const noise = makeNoise2D(seed);
  const wander = Math.max(5, 9 * edge);
  const fingers = Math.max(wander, 2.5 * bleed);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const damp = wet ? wet[i]! : 0;
      let b = body[i]!;
      if (run) b += (run[i]! - b) * damp;
      if (b <= 0.004) {
        body[i] = 0;
        continue;
      }
      if (rough > 0 && b < 0.996) {
        const cx = x + rect.x0;
        const cy = y + rect.y0;
        // a dry edge wanders by the edge's own width; one that runs breaks into broad fingers
        let turn = damp < 1 ? (1 - damp) * drift(noise, cx / wander, cy / wander) : 0;
        if (damp > 0) turn += damp * drift(noise, cx / fingers + 17.3, cy / fingers + 5.9);
        b += 0.5 * rough * turn * Math.min(1, 6 * b * (1 - b));
      }
      const half = 0.34 + 0.16 * damp;
      body[i] = smooth(0.5 - half, 0.5 + half, b);
    }
  const inner = pool > 0 ? body.slice() : null;
  if (inner) blur(inner, w, h, rim);
  if (opts.shouldStop?.()) return empty;

  const paint = new Float32Array(NB);
  const scatter = new Float32Array(NB);
  if (!water) paintOf(spec.color!, kind, paint, scatter);
  const paint2 = new Float32Array(NB);
  const scatter2 = new Float32Array(NB);
  if (spec.charge) paintOf(spec.charge.color, kind, paint2, scatter2);
  const kNew = new Float32Array(NB);
  const sNew = new Float32Array(NB);
  const loadAt = loadField(spec.load ?? 0.7);

  opts.beforeWrite?.(rect);
  let covered = 0;
  let x0 = W;
  let y0 = canvas.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    if (y % POLL_ROWS === 0 && opts.shouldStop?.()) break;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = body[i]!;
      if (a <= 0) continue;
      const cx = x + rect.x0;
      const cy = y + rect.y0;
      const j = cy * W + cx;
      let t = 1;
      if (uneven > 0) t += uneven * drift(noise, cx / bloom + 31.7, cy / bloom + 11.3);
      if (inner) {
        // pigment is carried out to the drying edge; a wet edge never dries, so it gathers none
        const dry = wet ? 1 - wet[i]! : 1;
        const gather = Math.min(0.62, Math.max(0, 1 - inner[i]!));
        t += dry * pool * (2.2 * gather * (0.75 + 0.5 * noise(cx / 30, cy / 30 + 71.9)) - 0.25);
      }
      if (grain > 0 && weaveAmp > 0)
        t *= 1 + 1.2 * grain * (0.5 - weave[j]! / (WEAVE_HEIGHT * weaveAmp));
      let amount = a * Math.max(0, t) * (water ? 1 : loadAt(cx, cy));
      if (kept) amount *= 1 - kept[i]!;
      if (amount <= 1e-4) continue;
      if (spec.charge) {
        const q = clamp01(
          spec.charge.share +
            0.6 * drift(noise, (cx / bloom) * 0.8 + 53.1, (cy / bloom) * 0.8 + 97.3),
        );
        for (let b = 0; b < NB; b++) {
          kNew[b] = STRENGTH * (paint[b]! + (paint2[b]! - paint[b]!) * q);
          sNew[b] = STRENGTH * (scatter[b]! + (scatter2[b]! - scatter[b]!) * q);
        }
      } else
        for (let b = 0; b < NB; b++) {
          kNew[b] = STRENGTH * paint[b]!;
          sNew[b] = STRENGTH * scatter[b]!;
        }
      const dd = VOLUME * amount;
      const o = j * NB;
      const v = V[j]!;
      const total = v + dd;
      cover[j] =
        v > 0
          ? coverAfter(
              cover[j]!,
              depthOf(K, S, o, v),
              Number.POSITIVE_INFINITY,
              depthOf(kNew, sNew, 0, dd),
            )
          : 1;
      for (let b = 0; b < NB; b++) {
        K[o + b] = (K[o + b]! * v + kNew[b]! * dd) / total;
        S[o + b] = (S[o + b]! * v + sNew[b]! * dd) / total;
      }
      V[j] = total;
      if (amount >= PAINTED) covered++;
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
    }
  }
  return { bbox: x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 }, covered };
}

/** Four octaves of gradient noise, about -1 to 1. */
function drift(noise: (x: number, y: number) => number, x: number, y: number): number {
  let sum = 0;
  let amp = 1;
  let u = x;
  let v = y;
  for (let k = 0; k < 4; k++) {
    sum += amp * noise(u, v);
    amp *= 0.5;
    u = u * 2.03 + 3.7;
    v = v * 2.03 + 1.9;
  }
  return 1.25 * sum;
}

function loadField(load: number | GradedLoad): (x: number, y: number) => number {
  if (typeof load === 'number') return () => load;
  const [ax, ay, a] = load.from;
  const [bx, by, b] = load.to;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return () => a;
  return (x, y) => a + (b - a) * clamp01(((x - ax) * dx + (y - ay) * dy) / len2);
}

/** Whole pixels holding every outline grown by `pad`, clipped to the canvas; null when none are on it. */
function boundsOf(canvas: Canvas, area: readonly Outline[], pad: number): PixelRect | null {
  let x0 = Number.POSITIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;
  for (const outline of area)
    for (const [x, y] of outline) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  const r = {
    x0: Math.max(0, Math.floor(x0 - pad)),
    y0: Math.max(0, Math.floor(y0 - pad)),
    x1: Math.min(canvas.width, Math.ceil(x1 + pad) + 1),
    y1: Math.min(canvas.height, Math.ceil(y1 + pad) + 1),
  };
  return r.x0 < r.x1 && r.y0 < r.y1 ? r : null;
}

/** Sub-rows per pixel row; along a row the overlap is exact. */
const SUBROWS = 4;

/** Share of each pixel in `rect` inside any outline (even-odd within one). A pixel spans x to x + 1. */
function rasterize(outlines: readonly Outline[], rect: PixelRect): Float32Array {
  const w = rect.x1 - rect.x0;
  const h = rect.y1 - rect.y0;
  const out = new Float32Array(w * h);
  for (const outline of outlines) {
    let top = Number.POSITIVE_INFINITY;
    let bottom = Number.NEGATIVE_INFINITY;
    for (const [, y] of outline) {
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
    const first = Math.max(0, Math.floor((top - rect.y0) * SUBROWS));
    const last = Math.min(h * SUBROWS - 1, Math.ceil((bottom - rect.y0) * SUBROWS));
    const xs: number[] = [];
    for (let sub = first; sub <= last; sub++) {
      const y = rect.y0 + (sub + 0.5) / SUBROWS;
      xs.length = 0;
      for (let k = 0; k < outline.length; k++) {
        const [ax, ay] = outline[k]!;
        const [bx, by] = outline[(k + 1) % outline.length]!;
        if (ay > y !== by > y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax) - rect.x0);
      }
      xs.sort((a, b) => a - b);
      const row = Math.floor(sub / SUBROWS) * w;
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, xs[k]!);
        const b = Math.min(w, xs[k + 1]!);
        for (let x = Math.floor(a); x < b; x++)
          out[row + x]! += (Math.min(b, x + 1) - Math.max(a, x)) / SUBROWS;
      }
    }
  }
  for (let i = 0; i < out.length; i++) if (out[i]! > 1) out[i] = 1;
  return out;
}

/** Three box passes each way, close to a Gaussian of `sigma` px; the border repeats its last pixel. */
function blur(a: Float32Array, w: number, h: number, sigma: number): void {
  if (sigma < 0.3) return;
  const line = new Float32Array(Math.max(w, h));
  const ideal = Math.sqrt(4 * sigma * sigma + 1);
  let low = Math.floor(ideal);
  if (low % 2 === 0) low--;
  low = Math.max(1, low);
  const lows = Math.round((12 * sigma * sigma - 3 * low * low - 12 * low - 9) / (-4 * low - 4));
  for (let pass = 0; pass < 3; pass++) {
    const r = ((pass < lows ? low : low + 2) - 1) / 2;
    if (r < 1) continue;
    for (let y = 0; y < h; y++) box(a, line, y * w, 1, w, r);
    for (let x = 0; x < w; x++) box(a, line, x, w, h, r);
  }
}

/** Running mean over 2r + 1 values of one row or column. */
function box(a: Float32Array, line: Float32Array, o: number, step: number, n: number, r: number) {
  const size = 2 * r + 1;
  let sum = 0;
  for (let k = -r; k <= r; k++) sum += a[o + Math.min(n - 1, Math.max(0, k)) * step]!;
  for (let i = 0; i < n; i++) {
    line[i] = sum / size;
    sum += a[o + Math.min(n - 1, i + r + 1) * step]! - a[o + Math.max(0, i - r) * step]!;
  }
  for (let i = 0; i < n; i++) a[o + i * step] = line[i]!;
}
