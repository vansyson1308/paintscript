import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const KIT = readFileSync(new URL('../../kits/toward.js', import.meta.url), 'utf8');
/** Dark on the left, light on the right, with nothing wanted in the bottom strip. */
const WANT = `const want = (x, y) => (y > 120 ? null : x < 80 ? [0.35, 0.02, 0.04] : [0.8, 0.02, 0.04]);`;

async function start() {
  const p = await Painting.create({ width: 160, height: 160, seed: 3, ground: '#808080' });
  expect(p.run(KIT)).toMatchObject({ status: 'completed', stats: { strokes: 0, washes: 0 } });
  return p;
}
const lay = (p: Painting, code: string) => {
  const r = p.run(`${WANT} const lay = helper('toward'); ${code}`, { defaultView: false });
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
};

describe('toward kit', () => {
  it('brings the painting to the picture and leaves the rest alone', async () => {
    const p = await start();
    const [dark, light, left] = lay(
      p,
      `lay(want, { width: 20 }); dry(); lay(want, { width: 10 });
       log([at(40, 60).oklab.l, at(120, 60).oklab.l, at(80, 152).hex])`,
    );
    expect(Math.abs(dark - 0.35)).toBeLessThan(0.06);
    expect(Math.abs(light - 0.8)).toBeLessThan(0.06);
    expect(left).toBe('#808080');
  });

  it('lays strokes only where the painting is still off', async () => {
    const p = await start();
    const [first, again, loose] = lay(
      p,
      `const o = { width: 16, vary: [0, 0] };
       const first = lay(want, o); dry(); lay(want, o); dry();
       log([first, lay(want, o), lay(want, { ...o, tolerance: () => 1 })])`,
    );
    expect(first).toBeGreaterThan(20);
    expect(again).toBeLessThan(first / 3);
    expect(loose).toBe(0);
  });

  it('pulls the brush the way it is told', async () => {
    const p = await start();
    lay(p, `lay(() => [0.5, 0, 0.1], { width: 12, flow: () => 0, length: [4, 6] }); log(1)`);
    const r = p.run(
      `const run = (dx, dy) => { let s = 0; for (let i = 0; i < 600; i++) { const x = rand(20, 140), y = rand(20, 140); s += Math.abs(height(x, y) - height(x + dx, y + dy)); } return s; }; log([run(3, 0), run(0, 3)])`,
      { defaultView: false },
    );
    const [along, across] = JSON.parse((r as { log: string }).log);
    expect(along).toBeLessThan(across);
  });

  it('paints the same strokes from the same seed', async () => {
    const run = async () => {
      const p = await start();
      return lay(
        p,
        `lay(want, { width: 14 }); log([at(30, 30).hex, at(82, 70).hex, at(130, 90).hex])`,
      );
    };
    expect(await run()).toEqual(await run());
  });

  it('refuses a brush with no width', async () => {
    const p = await start();
    expect(p.run(`helper('toward')(() => null, {})`)).toMatchObject({ status: 'script_error' });
  });
});
