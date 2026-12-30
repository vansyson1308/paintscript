import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const KIT = readFileSync(new URL('../../kits/head.js', import.meta.url), 'utf8');

/** Run a script after the kit with a head built to `spec` and read back the JSON it logs. */
async function read(code: string, spec = '') {
  const p = await Painting.create({ width: 240, height: 320, seed: 1, texture: 'smooth' });
  expect(p.run(KIT)).toMatchObject({ status: 'completed', stats: { strokes: 0, washes: 0 } });
  const r = p.run(
    `const h = helper('head')({ x: 120, y: 140, scale: 8, detail: 2, ${spec} }); ${code}`,
    { defaultView: false },
  );
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
}

describe('head kit', () => {
  it('finds each part where it belongs, and nothing beside the head', async () => {
    const parts = await read(
      `log([h.point(0, -3), h.point(0, -14), [120, 40], [120, 300], [6, 60]].map(([x, y]) => h.at(x, y)?.part ?? null))`,
    );
    expect(parts).toEqual(['face', 'neck', 'hair', 'cloth', null]);
  });

  it('gives a canvas point back its place on the face, turned or not', async () => {
    for (const turn of ['', 'turn: -0.4, nod: 0.05, cant: 0.05']) {
      const seen = await read(
        `log([[-3, 0], [1.5, -7], [0.5, 4]].map(([x, y]) => { const p = h.at(...h.point(x, y)); return [p.x - x, p.y - y]; }))`,
        turn,
      );
      for (const d of seen.flat()) expect(Math.abs(d)).toBeLessThan(0.4);
    }
  });

  it('turns the nose toward the side the face looks', async () => {
    const [left, front, right] = [
      await read('log(h.point(0, -3.5)[0])', 'turn: 0.4'),
      await read('log(h.point(0, -3.5)[0])'),
      await read('log(h.point(0, -3.5)[0])', 'turn: -0.4'),
    ];
    expect(left).toBeLessThan(front - 10);
    expect(right).toBeGreaterThan(front + 10);
  });

  it('leans the ears so the lobe comes in to the jaw and the top stays out', async () => {
    const wide = `const edge = (y) => { let x = 239; while (x > 120 && h.at(x, y)?.part !== 'ear') x--; return x; };
      log([edge(h.point(0, 1)[1]), edge(h.point(0, -3.4)[1])]);`;
    const straight = await read(wide, 'hair: null');
    const leaning = await read(wide, 'hair: null, face: { earLean: 0.2 }');
    expect(Math.abs(leaning[0] - straight[0])).toBeLessThan(4);
    expect(leaning[1]).toBeLessThan(straight[1] - 5);
  });

  it('names the features where they are drawn', async () => {
    const [eye, brow, lip, cheek] = await read(
      `log([[3.2, -0.1], [3, 1.85], [0, -7.5], [4.5, -4.5]].map(([x, y]) => h.features(h.at(...h.point(x, y)))))`,
    );
    expect(eye.iris).toBeGreaterThan(0.8);
    expect(brow.brow).toBeGreaterThan(0.6);
    expect(lip.lowerLip).toBeGreaterThan(0.6);
    for (const v of Object.values(cheek)) expect(v).toBeLessThan(0.05);
  });

  it('lights the side the light comes from and drops a shadow under the chin', async () => {
    const [near, away, throat] = await read(
      `log([h.point(5, -3), h.point(-5, -3), h.point(-1, -12)].map(([x, y]) => h.at(x, y).key))`,
      'light: [0.8, 0.5, 0.5]',
    );
    expect(near).toBeGreaterThan(away + 0.4);
    expect(throat).toBeLessThan(0.1);
  });

  it('traces a part as closed smooth paths', async () => {
    const [path] = await read(`log(h.outline('face'))`);
    expect(path.length).toBeGreaterThan(20);
    const [a, b] = [path[0], path.at(-1)];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(20);
  });

  it('drops locks of hair from the parting to their tips, and leaves the hair off when asked', async () => {
    const [lock, bald] = await read(
      `const q = helper('head')({ x: 120, y: 140, scale: 8, detail: 2, hair: null });
       log([h.lock(1, 0.1), q.at(...q.point(0, 9)).part])`,
    );
    expect(lock[0]).not.toBeNull();
    const seen = lock.filter(Boolean);
    expect(seen.at(-1)[1]).toBeGreaterThan(seen[0][1]);
    expect(bald).toBe('face');
  });

  it('marks the landmarks on the surface, bare or drawn', async () => {
    const [drawn, bare, wide] = await read(
      `const o = { x: 120, y: 140, scale: 8 };
       log([h.marks(), helper('head')({ ...o, bare: true }).marks(),
         helper('head')({ ...o, bare: true, eyes: { x: 3.6 } }).marks()])`,
    );
    expect(bare).toEqual(drawn);
    expect(bare['eyeIn.r'][0]).toBeCloseTo(-bare['eyeIn.l'][0], 6);
    expect(bare['eyeOut.r'][0]).toBeGreaterThan(bare['eyeIn.r'][0]);
    expect(bare.noseTip[2]).toBeGreaterThan(bare.lipPart[2]);
    expect(bare.chin[1]).toBeLessThan(bare.lipLow[1]);
    expect(wide['eyeOut.r'][0]).toBeGreaterThan(bare['eyeOut.r'][0] + 0.2);
  });

  it('refuses a camera it cannot use', async () => {
    const p = await Painting.create({ width: 64, height: 64, seed: 1 });
    p.run(KIT);
    for (const bad of ['{ x: 1, y: 2 }', '{ x: 1, y: 2, scale: 0 }'])
      expect(p.run(`helper('head')(${bad})`)).toMatchObject({ status: 'script_error' });
  });
});
