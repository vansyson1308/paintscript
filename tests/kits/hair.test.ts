import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const KIT = readFileSync(new URL('../../kits/hair.js', import.meta.url), 'utf8');
const LOCK = `[[80, 30, 16], [70, 80, 22], [76, 130, 14], [90, 180, 2]]`;

async function start() {
  const p = await Painting.create({ width: 160, height: 220, seed: 5, ground: '#a0a0a0' });
  expect(p.run(KIT)).toMatchObject({ status: 'completed', stats: { strokes: 0, washes: 0 } });
  return p;
}
const paint = (p: Painting, code: string) => {
  const r = p.run(`const { lock, strand } = helper('hair')(); ${code}`, { defaultView: false });
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
};

describe('hair kit', () => {
  it('lays a lock along its path and leaves the rest alone', async () => {
    const p = await start();
    const [laid, middle, beside] = paint(
      p,
      `const n = lock(${LOCK}, { size: 8 }); log([n, at(72, 80).oklab.l, at(140, 80).hex])`,
    );
    expect(laid).toBeGreaterThan(10);
    expect(middle).toBeLessThan(0.45);
    expect(beside).toBe('#a0a0a0');
  });

  it('thins out toward the tip', async () => {
    const p = await start();
    const [root, tip] = paint(
      p,
      `lock(${LOCK}, { size: 8, ragged: 0.4 });
       const wide = (y) => { let n = 0; for (let x = 0; x < 160; x++) if (at(x, y).oklab.l < 0.5) n++; return n; };
       log([wide(80), wide(168)])`,
    );
    expect(root).toBeGreaterThan(25);
    expect(tip).toBeLessThan(root / 2);
  });

  it('catches light only when asked', async () => {
    const lightest = async (shine: number) =>
      paint(
        await start(),
        `lock(${LOCK}, { size: 8, shine: ${shine}, light: 0.6 });
         let l = 0; for (let y = 60; y < 110; y++) for (let x = 62; x < 82; x++) l = Math.max(l, at(x, y).oklab.l); log(l)`,
      );
    expect(await lightest(1)).toBeGreaterThan((await lightest(0)) + 0.05);
  });

  it('paints the same hair from the same seed', async () => {
    const run = async () =>
      paint(
        await start(),
        `lock(${LOCK}, { size: 8 }); strand([[20, 20], [30, 100], [24, 190]]);
         log([at(70, 70).hex, at(78, 120).hex, at(29, 100).hex])`,
      );
    expect(await run()).toEqual(await run());
  });

  it('refuses a path of one point and a brush with no width', async () => {
    const p = await start();
    for (const code of [`lock([[1, 1, 4]])`, `lock(${LOCK}, { size: 0 })`, `strand([[1, 1]])`])
      expect(p.run(`const { lock, strand } = helper('hair')(); ${code}`)).toMatchObject({
        status: 'script_error',
      });
  });
});
