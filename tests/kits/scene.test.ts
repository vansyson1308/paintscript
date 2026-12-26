import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const KIT = readFileSync(new URL('../../kits/scene.js', import.meta.url), 'utf8');
const CAMERA = '{ x: 100, y: 80, scale: 12, distance: 20, eye: 2, turn: 0.5 }';

/** Run a script after the kit and read back the JSON it logs. */
async function read(code: string) {
  const p = await Painting.create({ width: 200, height: 160, seed: 1, texture: 'smooth' });
  expect(p.run(KIT)).toMatchObject({ status: 'completed', stats: { strokes: 0, washes: 0 } });
  const r = p.run(`const sc = helper('scene')(${CAMERA}); ${code}`, { defaultView: false });
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
}

describe('scene kit', () => {
  it('puts eye level on the horizon, keeps verticals upright, and shrinks with distance', async () => {
    const [eye, foot, head, near, far] = await read(
      `log([sc.point(3, 2, 1), sc.point(3, 0, 1), sc.point(3, 5, 1), sc.pxPerMeter(0, -5), sc.pxPerMeter(0, 5)])`,
    );
    expect(eye[1]).toBe(80);
    expect(foot[0]).toBe(head[0]);
    expect(near).toBeGreaterThan(far);
  });

  it('joins a front and a side along one corner', async () => {
    const [front, side] = await read(
      `const b = sc.box({ w: 6, d: 4, y1: 3 }); log([b.face('front'), b.face('side')])`,
    );
    expect(side[1]).toEqual(front[0]);
    expect(side[2]).toEqual(front[3]);
    expect(side[0][0]).toBeLessThan(front[0][0]);
  });

  it('joins the slopes of a roof along the hip and turns up its corners', async () => {
    const [frontHip, sideHip, corner, middle] = await read(
      `const r = sc.roof({ w: 8, d: 6, y0: 3, topW: 4, topD: 2, y1: 5, lift: 0.6 });
       log([r.front.rake(-1), r.side.rake(1), r.front.eave[0], r.front.eave[8]])`,
    );
    expect(sideHip).toEqual(frontHip);
    expect(corner[1]).toBeLessThan(middle[1] + 12);
  });

  it('hatches inside an outline', async () => {
    const [outline, rows] = await read(
      `const o = sc.box({ w: 6, d: 4, y1: 3 }).arch('front', 0.5, 3, 0, 1.2, 0.8);
       log([o, sc.rows(o, Math.PI / 2, 4, { inset: 2, length: 9 })])`,
    );
    const xs = outline.map((p: number[]) => p[0]!);
    const ys = outline.map((p: number[]) => p[1]!);
    expect(rows.length).toBeGreaterThan(8);
    for (const [x, y] of rows.flat()) {
      expect(x).toBeGreaterThanOrEqual(Math.min(...xs));
      expect(x).toBeLessThanOrEqual(Math.max(...xs));
      expect(y).toBeGreaterThanOrEqual(Math.min(...ys) - 0.1);
      expect(y).toBeLessThanOrEqual(Math.max(...ys) + 0.1);
    }
  });

  it('mirrors a point in still water', async () => {
    const [seen, level] = await read(`log([sc.inWater(-1).point(1, 3, 0), sc.point(1, -5, 0)])`);
    expect(seen).toEqual(level);
  });

  it('refuses a camera that is missing a number', async () => {
    const p = await Painting.create({ width: 64, height: 64, seed: 1 });
    p.run(KIT);
    const r = p.run(`helper('scene')({ x: 1 })`);
    expect(r.status === 'script_error' && r.error.message).toContain('must be a finite number');
  });
});
