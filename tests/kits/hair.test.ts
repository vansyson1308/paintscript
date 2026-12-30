import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const KIT = readFileSync(new URL('../../kits/hair.js', import.meta.url), 'utf8');
const GUIDES = `[[[40, 30], [30, 100], [40, 190]], [[90, 26], [96, 100], [80, 190]]]`;
const LOCK = `[[80, 30, 16], [70, 80, 22], [76, 130, 14], [90, 180, 2]]`;

async function start() {
  const p = await Painting.create({ width: 160, height: 220, seed: 5, ground: '#a0a0a0' });
  expect(p.run(KIT)).toMatchObject({ status: 'completed', stats: { strokes: 0, washes: 0 } });
  return p;
}
const paint = (p: Painting, code: string) => {
  const r = p.run(`const { lock, strand, sheet, clumps } = helper('hair')(); ${code}`, {
    defaultView: false,
  });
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

  it('fills the ground between guide lines and no further', async () => {
    const [laid, inside, outside] = paint(
      await start(),
      `const n = sheet(${GUIDES}, { count: 90, width: 5 });
       const dark = (x0, x1) => { let n = 0; for (let x = x0; x < x1; x++) if (at(x, 80).oklab.l < 0.5) n++; return n; };
       log([n, dark(38, 86), dark(108, 160)])`,
    );
    expect(laid).toBe(90);
    expect(inside).toBeGreaterThan(36);
    expect(outside).toBe(0);
  });

  it('parts into locks toward the tips', async () => {
    const [root, tip] = paint(
      await start(),
      `sheet(${GUIDES}, { count: 72, width: 3, gather: 0.05, to: [0.7, 1] });
       const bare = (y) => { let n = 0; for (let x = 44; x < 80; x++) if (at(x, y).oklab.l > 0.55) n++; return n; };
       log([bare(60), bare(176)])`,
    );
    expect(tip).toBeGreaterThan(root + 5);
  });

  it('lays the same sheet from the same seed', async () => {
    const run = async () =>
      paint(
        await start(),
        `sheet(${GUIDES}, { count: 40 }); log([at(50, 70).hex, at(64, 120).hex, at(80, 150).hex])`,
      );
    expect(await run()).toEqual(await run());
  });

  it('refuses a sheet with one guide, no strands or no width', async () => {
    const p = await start();
    for (const code of [
      `sheet([[[1, 1], [2, 9]]])`,
      `sheet(${GUIDES}, { count: 0 })`,
      `sheet(${GUIDES}, { width: 0 })`,
    ])
      expect(p.run(`const { sheet } = helper('hair')(); ${code}`)).toMatchObject({
        status: 'script_error',
      });
  });

  it('lays clumps between the guides, each to its own length', async () => {
    const [laid, inside, outside, ends] = paint(
      await start(),
      `const n = clumps(${GUIDES}, { count: 7, half: [4, 7], to: [0.5, 1], wave: 3, shine: 0 });
       const dark = (x, y) => at(x, y).oklab.l < 0.5;
       let inside = 0, outside = 0;
       for (let x = 0; x < 160; x++) if (dark(x, 70)) { if (x > 24 && x < 104) inside++; else outside++; }
       // the lowest painted row in each of four strips
       const ends = [0, 1, 2, 3].map((k) => {
         let low = 0;
         for (let y = 60; y < 210; y++) for (let x = 38 + k * 12; x < 50 + k * 12; x++) if (dark(x, y)) low = y;
         return low;
       });
       log([n, inside, outside, ends])`,
    );
    expect(laid).toBeGreaterThan(30);
    expect(inside).toBeGreaterThan(30);
    expect(outside).toBe(0);
    expect(Math.max(...ends) - Math.min(...ends)).toBeGreaterThan(8);
  });

  it('lays the same clumps from the same seed', async () => {
    const run = async () =>
      paint(
        await start(),
        `clumps(${GUIDES}, { count: 5, half: [3, 8] }); log([at(50, 70).hex, at(64, 120).hex, at(80, 150).hex])`,
      );
    expect(await run()).toEqual(await run());
  });

  it('refuses clumps with one guide, none to lay or no width', async () => {
    const p = await start();
    for (const code of [
      `clumps([[[1, 1], [2, 9]]])`,
      `clumps(${GUIDES}, { count: 0 })`,
      `clumps(${GUIDES}, { half: [0, 4] })`,
    ])
      expect(p.run(`const { clumps } = helper('hair')(); ${code}`)).toMatchObject({
        status: 'script_error',
      });
  });

  it('refuses a path of one point and a brush with no width', async () => {
    const p = await start();
    for (const code of [`lock([[1, 1, 4]])`, `lock(${LOCK}, { size: 0 })`, `strand([[1, 1]])`])
      expect(p.run(`const { lock, strand } = helper('hair')(); ${code}`)).toMatchObject({
        status: 'script_error',
      });
  });
});
