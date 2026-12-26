import { describe, expect, it } from 'vitest';
import { layStroke } from '../../src/brush/lay-stroke.js';
import { layWash, type WashSpec } from '../../src/brush/lay-wash.js';
import { Canvas, type Texture } from '../../src/canvas/canvas.js';
import { describeSpectrum, toSpectrum } from '../../src/color/color.js';
import { NB } from '../../src/color/spectrum.js';

const W = 200;
const H = 120;
const fresh = (seed = 5, texture: Texture = 'smooth', ground = '#ffffff') =>
  new Canvas(W, H, toSpectrum(ground), seed, texture);
const blue = toSpectrum('#3f6ea8');
const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** A wash with nothing left to chance, for measuring one effect at a time. */
const even: Omit<WashSpec, 'area'> = { rough: 0, pool: 0, grain: 0, uneven: 0, bleed: 0 };
const lightness = (c: Canvas, x: number, y: number) =>
  describeSpectrum(c.reflectanceAt(y * W + x, new Float32Array(NB))).oklab.l;
const depthAt = (c: Canvas, x: number, y: number) => c.V[y * W + x]!;

describe('layWash', () => {
  it('stains white to its own color at full load, and only inside its outline', () => {
    const c = fresh();
    const r = layWash(c, { ...even, area: [rect(40, 30, 160, 90)], color: blue, load: 1 });
    const got = describeSpectrum(c.reflectanceAt(60 * W + 100, new Float32Array(NB))).oklab;
    const want = describeSpectrum(blue).oklab;
    expect(Math.hypot(got.l - want.l, got.a - want.a, got.b - want.b)).toBeLessThan(0.02);
    expect(depthAt(c, 30, 60)).toBe(0);
    expect(depthAt(c, 100, 100)).toBe(0);
    expect(r.covered).toBeGreaterThan(0.95 * 120 * 60);
    expect(r.covered).toBeLessThan(1.05 * 122 * 62);
  });

  it('filters what is under it and never covers it', () => {
    const c = fresh(5, 'smooth', '#202020');
    const before = lightness(c, 100, 60);
    layWash(c, { ...even, area: [rect(40, 30, 160, 90)], color: toSpectrum('#ffe9a0'), load: 1 });
    expect(lightness(c, 100, 60)).toBeLessThanOrEqual(before + 1e-6);
  });

  it('leaves the ground bare under keep', () => {
    const c = fresh();
    layWash(c, {
      ...even,
      area: [rect(20, 20, 180, 100)],
      keep: [rect(80, 40, 120, 80)],
      color: blue,
    });
    expect(depthAt(c, 100, 60)).toBe(0);
    expect(depthAt(c, 50, 60)).toBeGreaterThan(0);
  });

  it('merges overlapping outlines into one puddle', () => {
    const one = fresh();
    const two = fresh();
    layWash(one, { ...even, area: [rect(40, 30, 160, 90)], color: blue });
    layWash(two, {
      ...even,
      area: [rect(40, 30, 120, 90), rect(80, 30, 160, 90)],
      color: blue,
    });
    expect(depthAt(two, 100, 60)).toBeCloseTo(depthAt(one, 100, 60), 6);
  });

  it('grades its load from one point to the other', () => {
    const c = fresh();
    layWash(c, {
      ...even,
      area: [rect(0, 0, W, H)],
      color: blue,
      load: { from: [0, 0, 1], to: [W, 0, 0] },
    });
    expect(depthAt(c, 20, 60)).toBeGreaterThan(depthAt(c, 100, 60));
    expect(depthAt(c, 100, 60)).toBeGreaterThan(depthAt(c, 180, 60));
  });

  it('gathers pigment in a rim as a dry edge dries', () => {
    const c = fresh();
    layWash(c, { ...even, pool: 1, area: [rect(40, 20, 160, 100)], color: blue });
    expect(depthAt(c, 100, 22)).toBeGreaterThan(1.2 * depthAt(c, 100, 60));
  });

  it('keeps a crisp edge on dry ground and runs into wet ground', () => {
    const past = (wetFirst: boolean) => {
      const c = fresh();
      if (wetFirst) layWash(c, { ...even, area: [rect(0, 0, W, H)] });
      const water = depthAt(c, 118, 60);
      layWash(c, { ...even, bleed: 20, area: [rect(20, 20, 100, 100)], color: blue });
      return depthAt(c, 118, 60) - water;
    };
    expect(past(false)).toBe(0);
    expect(past(true)).toBeGreaterThan(0);
  });

  it('settles in the hollows of the weave', () => {
    const c = fresh(5, 'coarse_weave');
    layWash(c, { ...even, grain: 1, area: [rect(0, 0, W, H)], color: blue });
    let high = 0;
    let low = 0;
    let nHigh = 0;
    let nLow = 0;
    for (let i = 0; i < W * H; i++) {
      if (c.weave[i]! > 0.11) {
        high += c.V[i]!;
        nHigh++;
      } else if (c.weave[i]! < 0.05) {
        low += c.V[i]!;
        nLow++;
      }
    }
    expect(low / nLow).toBeGreaterThan(1.3 * (high / nHigh));
  });

  it('is wet paint: a brush drags it, and dried it builds almost no relief', () => {
    const c = fresh();
    layWash(c, { ...even, area: [rect(0, 0, W, H)], color: blue, load: 1 });
    const r = layStroke(c, {
      path: [
        [20, 60],
        [180, 60],
      ],
      brush: { type: 'flat', width: 14 },
    });
    expect(r.pickedUp).toBeGreaterThan(0);
    const d = fresh();
    layWash(d, { ...even, area: [rect(0, 0, W, H)], color: blue, load: 1 });
    d.dry();
    expect(d.baseH[60 * W + 100]!).toBeLessThan(0.05);
  });

  it('lands the same pixels for the same seed and others for another', () => {
    const film = (seed: number) => {
      const c = fresh(seed, 'paper');
      layWash(c, {
        area: [rect(30, 30, 170, 90)],
        color: blue,
        charge: { color: blue, share: 0.5 },
      });
      return c.V;
    };
    expect(film(5)).toEqual(film(5));
    expect(film(5)).not.toEqual(film(6));
  });

  it('announces every pixel it can change before it writes', () => {
    const c = fresh(9, 'fine_weave');
    layWash(c, { area: [rect(60, 0, 140, H)] });
    const before = c.V.slice();
    let saved = { x0: 0, y0: 0, x1: 0, y1: 0 };
    layWash(
      c,
      { area: [rect(80, 40, 120, 80)], color: blue, edge: 6, rough: 1, bleed: 12 },
      {
        beforeWrite: (r) => {
          expect(c.V).toEqual(before);
          saved = r;
        },
      },
    );
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (c.V[y * W + x] !== before[y * W + x])
          expect(x >= saved.x0 && x < saved.x1 && y >= saved.y0 && y < saved.y1).toBe(true);
  });

  it('does nothing off the canvas', () => {
    const c = fresh();
    expect(layWash(c, { area: [rect(400, 400, 500, 500)], color: blue })).toEqual({
      bbox: null,
      covered: 0,
    });
  });
});
