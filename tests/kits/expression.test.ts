import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const kit = (name: string) =>
  readFileSync(new URL(`../../kits/${name}.js`, import.meta.url), 'utf8');

/** Run a script with a resting head `rest` and a look on it, `h`, and read back what it logs. */
async function read(code: string, look: string, spec = '') {
  const p = await Painting.create({ width: 240, height: 320, seed: 1, texture: 'smooth' });
  for (const name of ['head', 'expression'])
    expect(p.run(kit(name))).toMatchObject({
      status: 'completed',
      stats: { strokes: 0, washes: 0 },
    });
  const r = p.run(
    `const rest = helper('head')({ x: 120, y: 120, scale: 9, detail: 2, ${spec} });
     const h = helper('expression')(rest, ${look}); ${code}`,
    { defaultView: false },
  );
  if (r.status === 'script_error') return { error: r.error.message };
  return JSON.parse(r.log);
}

const MARKS = `const m = rest.marks(); const d = (n) => { const a = rest.place(m[n]), b = h.place(m[n]); return [b[0] - a[0], b[1] - a[1]]; };`;

describe('expression kit', () => {
  it('leaves a resting head as it was', async () => {
    const seen = await read(
      `log([[120, 130], [90, 160], [150, 60]].map(([x, y]) => [h.at(x, y)?.part, rest.at(x, y)?.part, ...h.from([x, y]), x, y]))`,
      '{}',
    );
    for (const [a, b, x, y, x0, y0] of seen) {
      expect(a).toBe(b);
      expect(x).toBeCloseTo(x0, 6);
      expect(y).toBeCloseTo(y0, 6);
    }
  });

  it('carries a smile from the corners of the mouth to the lids', async () => {
    const [left, right, lid, brow, chin] = await read(
      `${MARKS} log(['mouthEnd.l', 'mouthEnd.r', 'lidLow.l', 'browTop.l', 'chin'].map(d))`,
      '{ smile: 1 }',
    );
    expect(left[0]).toBeLessThan(-1);
    expect(right[0]).toBeGreaterThan(1);
    expect(left[1]).toBeLessThan(-3);
    expect(right[1]).toBeCloseTo(left[1], 0);
    expect(lid[1]).toBeLessThan(-1);
    expect(Math.abs(brow[1])).toBeLessThan(0.3);
    expect(Math.abs(chin[1])).toBeLessThan(0.3);
  });

  it('closes the lids on the eye from above', async () => {
    const [top, low] = await read(`${MARKS} log(['lidTop.r', 'lidLow.r'].map(d))`, '{ lids: 1 }');
    expect(top[1]).toBeGreaterThan(2);
    expect(low[1]).toBeLessThan(top[1]);
  });

  it('leans the neck with the head and leaves the collar', async () => {
    const [crown, chin, neck, shoulder] = await read(
      `log([[0, 11, 0], [0, -11, 8], [0, -14, 3], [0, -22, 0]].map((p) => h.place(p)[0] - rest.place(p)[0]))`,
      '{ tilt: 0.15 }',
    );
    expect(crown).toBeGreaterThan(chin);
    expect(chin).toBeGreaterThan(neck);
    expect(neck).toBeGreaterThan(0);
    expect(Math.abs(shoulder)).toBeLessThan(0.5);
  });

  it('finds its way back, on a turned head too', async () => {
    const seen = await read(
      `log([[-2.3, -6.9], [3.2, -0.5], [0, -9], [-4, -4]].map(([x, y]) => { const c = h.point(x, y), q = h.rest(c), r = rest.point(x, y); return [q[0] - r[0], q[1] - r[1]]; }))`,
      '{ smile: 1, lids: 0.5, tilt: 0.12, pulls: [{ at: [0, -10], by: [0, 0.3], reach: [2, 1] }] }',
      'turn: -0.4, nod: 0.05',
    );
    for (const v of seen.flat()) expect(Math.abs(v)).toBeLessThan(0.3);
  });

  it('says what is wrong with a look', async () => {
    expect((await read('log(1)', '{ smile: 3 }')).error).toContain('smile');
    expect((await read('log(1)', '{ pulls: [{ at: [0, 0] }] }')).error).toContain('pulls[0]');
  });
});
