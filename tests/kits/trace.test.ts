import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const kit = (name: string) =>
  readFileSync(new URL(`../../kits/${name}.js`, import.meta.url), 'utf8');

/** Run a script after the kits and read back the JSON it logs. */
async function read(code: string) {
  const p = await Painting.create({ width: 120, height: 160, seed: 1, texture: 'smooth' });
  for (const name of ['head', 'trace'])
    expect(p.run(kit(name))).toMatchObject({ status: 'completed', stats: { strokes: 0 } });
  const r = p.run(code, { defaultView: false });
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
}

/** A drawing, and a picture of the same thing: turned, half as large, its jaw 6 px lower. */
const PAIR = `
  const { over, gaps, bend } = helper('trace')();
  const drawing = {
    marks: { l: [40, 50], r: [80, 50], mouth: [60, 95] },
    lines: { jaw: [[25, 90], [40, 120], [60, 130], [80, 120], [95, 90]], brow: [[30, 40], [60, 36], [90, 40]] },
  };
  const taken = (turn, scale, low = 0) => {
    const c = Math.cos(turn) * scale, s = Math.sin(turn) * scale;
    const put = ([x, y]) => [300 + x * c - y * s, 200 + x * s + y * c];
    return {
      marks: Object.fromEntries(Object.entries(drawing.marks).map(([n, p]) => [n, put(p)])),
      lines: { jaw: drawing.lines.jaw.map(([x, y]) => put([x, y + low])), brow: drawing.lines.brow.map(put) },
    };
  };
`;

describe('trace kit', () => {
  it('lays a picture on the drawing by the marks they share', async () => {
    const [scale, turn, fit, back] = await read(`${PAIR}
      const o = over(taken(0.3, 0.5), drawing);
      log([o.scale, o.turn, o.fit, o.put(taken(0.3, 0.5).lines.jaw[2])]);`);
    expect(scale).toBeCloseTo(2, 6);
    expect(turn).toBeCloseTo(-0.3, 6);
    expect(fit).toBeLessThan(1e-6);
    expect(back[0]).toBeCloseTo(60, 6);
    expect(back[1]).toBeCloseTo(130, 6);
  });

  it('puts the line that slid first and says which way to go', async () => {
    const list = await read(`${PAIR} log(gaps(drawing, [taken(0.3, 0.5, 6)], { unit: 2 }))`);
    expect(list.map((g: { line: string }) => g.line)).toEqual(['jaw', 'brow']);
    expect(list[0].move[1]).toBeGreaterThan(1);
    expect(list[0].off).toBeLessThan(3.01);
    expect(list[1].off).toBeLessThan(1e-6);
  });

  it('aims at the mean of several pictures and says how far they disagree', async () => {
    const [jaw] = await read(
      `${PAIR} log(gaps(drawing, [taken(0, 1, 6), taken(0.2, 2, -6)]).filter((g) => g.line === 'jaw'))`,
    );
    expect(Math.abs(jaw.move[1])).toBeLessThan(0.7);
    expect(jaw.apart).toBeGreaterThan(4);
  });

  it('bends the drawing through the moves and leaves the rest', async () => {
    const [moved, kept, there, far] = await read(`${PAIR}
      const fix = bend([[[60, 130], [60, 136]], [[40, 120], [42, 125]]], { stay: [[40, 50], [80, 50], [60, 95], [95, 90]] });
      log([fix.put(60, 130), fix.put(40, 50), fix.back(...fix.put(52, 118)), fix.put(900, 900)]);`);
    expect(Math.hypot(moved[0] - 60, moved[1] - 136)).toBeLessThan(0.2);
    expect(Math.hypot(kept[0] - 40, kept[1] - 50)).toBeLessThan(0.2);
    expect(Math.hypot(there[0] - 52, there[1] - 118)).toBeLessThan(0.01);
    expect(far).toEqual([900, 900]);
  });

  it('wraps a head so that every lookup sees the corrected drawing', async () => {
    const [before, after, part] = await read(`
      const h = helper('head')({ x: 60, y: 70, scale: 5 });
      const chin = h.place(h.marks().chin);
      const eyes = [h.point(-3, 0), h.point(3, 0), h.point(0, -4)].map((p) => [p[0], p[1]]);
      const fix = helper('trace')().bend([[[chin[0], chin[1]], [chin[0], chin[1] + 8]]], { stay: eyes });
      const g = fix.view(h);
      const low = (q) => Math.max(...q.outline(['face'])[0].map((p) => p[1]));
      const y = low(h) + 4;
      log([low(h), low(g), [h.at(chin[0], y)?.part, g.at(chin[0], y)?.part]]);`);
    expect(after - before).toBeGreaterThan(5);
    expect(part[0]).not.toBe('face');
    expect(part[1]).toBe('face');
  });

  it('refuses a drawing folded over itself, and too few points', async () => {
    const said = await read(`${PAIR}
      const why = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
      log([
        why(() => bend([[[20, 50], [80, 50]], [[80, 50], [20, 50]]], { stay: [[50, 0], [50, 100]] })),
        why(() => bend([[[0, 0], [1, 1]]])),
        why(() => over({ marks: { l: [0, 0] } }, drawing)),
      ]);`);
    expect(said[0]).toContain('folds over itself');
    expect(said[1]).toContain('at least 3 points');
    expect(said[2]).toContain('at least 2 marks');
  });
});
