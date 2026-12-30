import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const kit = (name: string) =>
  readFileSync(new URL(`../../kits/${name}.js`, import.meta.url), 'utf8');

/** Run a script over a head built to `spec` and read back the JSON it logs. */
async function read(code: string, spec = '') {
  const p = await Painting.create({ width: 240, height: 320, seed: 1, texture: 'smooth' });
  for (const name of ['head', 'features'])
    expect(p.run(kit(name))).toMatchObject({
      status: 'completed',
      stats: { strokes: 0, washes: 0 },
    });
  const r = p.run(
    `const h = helper('head')({ x: 120, y: 140, scale: 12, detail: 2, ${spec} });
     const f = helper('features')(h); ${code}`,
    { defaultView: false },
  );
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
}

const TURNED = 'turn: -0.3, nod: 0.05, cant: 0.2';

describe('features kit', () => {
  it('keeps the pupils level and apart however the head is held', async () => {
    for (const spec of ['', TURNED]) {
      const [left, right] = await read(
        'log([-3.1, 3.1].map((x) => { const s = f.on(...h.point(x, 0)); return [s.x, s.y]; }))',
        spec,
      );
      expect(left[0]).toBeCloseTo(-3, 1);
      expect(right[0]).toBeCloseTo(3, 1);
      expect(left[1]).toBeCloseTo(0, 1);
      expect(right[1]).toBeCloseTo(0, 1);
    }
  });

  it('gives a place back its canvas point', async () => {
    const [x, y] = await read('const s = f.on(...f.point(1.5, -2)); log([s.x, s.y])', TURNED);
    expect(x).toBeCloseTo(1.5, 1);
    expect(y).toBeCloseTo(-2, 1);
  });

  it('hangs the nose and the mouth from their own middles', async () => {
    const [nose, mouth, turned] = await read(
      `const a = f.on(...h.point(0, -4)), b = f.on(...h.point(0, -6.9)); log([a.nose, b.mouth, a.x])`,
      TURNED,
    );
    expect(nose).toBeCloseTo(0, 5);
    expect(mouth).toBeCloseTo(0, 5);
    expect(Math.abs(turned)).toBeGreaterThan(0.2);
  });

  it('draws an eye that holds its iris and stays off the cheek', async () => {
    const [pupil, white, lid, cheek] = await read(
      `const eye = f.eye(); log([[3, 0], [3.9, 0], [3, 0.52], [3, -2]].map(([x, y]) => eye({ x, y })))`,
    );
    expect(pupil).toMatchObject({ ball: 1, iris: 1, pupil: 1 });
    expect(white.ball).toBeGreaterThan(0.9);
    expect(white.iris).toBe(0);
    expect(lid.lash).toBeGreaterThan(0.8);
    expect(lid.ball).toBeLessThan(0.3);
    for (const v of Object.values(cheek)) expect(v).toBeLessThan(0.01);
  });

  it('mirrors an eye and moves both irises with the gaze', async () => {
    const [near, far, away] = await read(
      `const eye = f.eye({ gaze: [0.3, 0] });
       log([eye({ x: -3.75, y: 0 }).ball, eye({ x: 3.75, y: 0 }).ball, [-3, 3].map((x) => eye({ x: x - 0.4, y: 0 }).iris)])`,
    );
    expect(near).toBeCloseTo(far, 6);
    expect(away).toEqual([0, 0]);
  });

  it('mirrors one lamp on the same side of both eyes, inside the iris', async () => {
    const [left, right, over, outside] = await read(
      `const eye = f.eye({ window: [-0.4, 0.3, 0.3, 0.2] }), r = 0.56;
       const at = (cx, dx, dy) => eye({ x: cx + dx * r, y: 0.02 + dy * r });
       log([[-3, 3].map((c) => at(c, -0.4, 0.3).window), [-3, 3].map((c) => at(c, 0.4, 0.3).window),
         at(3, -0.4, 0.1).spark, [at(3, -1.2, 0.3), eye({ x: 2.8, y: 0.7 })].map((v) => v.window + v.spark)])`,
    );
    for (const v of left) expect(v).toBeGreaterThan(0.95);
    expect(right).toEqual([0, 0]);
    expect(over).toBeGreaterThan(0.95);
    for (const v of outside) expect(v).toBeLessThan(0.01);
  });

  it('lays brow hairs inside the brow, rising by the nose and flat at the tail', async () => {
    const [count, inside, inner, tail] = await read(
      `const brow = f.brow(), paths = brow.hairs(80);
       log([paths.length, paths.filter(([[x, y]]) => brow(f.on(x, y)) > 0).length,
         brow.way({ x: 1.3, y: 1.75 }), brow.way({ x: 5.3, y: 1.5 })])`,
    );
    expect(count).toBe(80);
    expect(inside).toBeGreaterThan(76);
    expect(inner).toBeGreaterThan(0.8);
    expect(tail).toBeLessThan(0.2);
  });

  it('parts the lips and leaves the nostrils dark on both sides', async () => {
    const [upper, lower, between, left, right, tip] = await read(
      `const mouth = f.mouth(), nose = f.nose();
       log([mouth({ mouth: 0.5, y: -6.45 }), mouth({ mouth: 0, y: -7.2 }), mouth({ mouth: 0, y: -6.8 }),
         ...[-0.85, 0.85, 0].map((x) => nose({ nose: x, y: -4.08 }).nostril)])`,
    );
    expect(upper.upperLip).toBeGreaterThan(0.9);
    expect(upper.lowerLip).toBeLessThan(0.01);
    expect(lower.lowerLip).toBeGreaterThan(0.9);
    expect(between.parting).toBeGreaterThan(0.9);
    expect(left).toBeGreaterThan(0.5);
    expect(right).toBeCloseTo(left, 6);
    expect(tip).toBe(0);
  });

  it('refuses knots out of order and anything but a head', async () => {
    const [knots, head] = await read(
      `const why = (g) => { try { g(); } catch (e) { return e.message; } };
       log([why(() => f.eye({ upper: [[2, 0], [1, 0]] })), why(() => helper('features')({}))])`,
    );
    expect(knots).toMatch(/left to right/);
    expect(head).toMatch(/head/);
  });
});
