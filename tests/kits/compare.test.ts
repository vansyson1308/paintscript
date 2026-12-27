import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const KIT = readFileSync(new URL('../../kits/compare.js', import.meta.url), 'utf8');
/** A dark bar on a light field: painted at y 60, wanted `dy` lower. */
const BAR = `const bar = (dy) => (x, y) => [Math.abs(y - 60 - dy) < 8 && Math.abs(x - 80) < 30 ? 0.3 : 0.85, 0, 0.03];
const PART = { bar: { x: 40, y: 30, w: 80, h: 60 } };`;

async function start() {
  const p = await Painting.create({ width: 160, height: 120, seed: 2, ground: '#d6cfc2' });
  expect(p.run(KIT)).toMatchObject({ status: 'completed', stats: { strokes: 0, washes: 0 } });
  p.run(
    `stroke({ path: [[50, 60], [110, 60]], brush: { type: 'flat', width: 16 }, color: { l: 0.3, a: 0, b: 0.03 }, load: 0.8 }); dry();`,
  );
  return p;
}
const ask = (p: Painting, code: string) => {
  const r = p.run(`${BAR} const compare = helper('compare'); log(${code})`, { defaultView: false });
  expect(r).toMatchObject({ status: 'completed', stats: { strokes: 0 } });
  return JSON.parse(r.log);
};

describe('compare kit', () => {
  it('says which way a part has to move', async () => {
    const p = await start();
    const [low] = ask(p, `compare(bar(9), PART)`);
    expect(Math.abs(low.move[1] - 9)).toBeLessThanOrEqual(2);
    expect(Math.abs(low.move[0])).toBeLessThanOrEqual(2);
    const [here] = ask(p, `compare(bar(0), PART)`);
    expect(Math.abs(here.move[1])).toBeLessThanOrEqual(2);
    expect(here.match).toBeGreaterThan(low.match);
    expect(here.off).toBeLessThan(low.off);
  });

  it('puts the worst part first', async () => {
    const p = await start();
    const list = ask(
      p,
      `compare(bar(0), { right: PART.bar, empty: { x: 0, y: 95, w: 160, h: 20 } })
         .concat(compare((x, y) => (y > 90 ? [0.2, 0, 0] : bar(0)(x, y)), { right: PART.bar, empty: { x: 0, y: 95, w: 160, h: 20 } }))
         .map((v) => v.part)`,
    );
    expect(list[2]).toBe('empty');
  });

  it('has nothing to say where nothing is wanted', async () => {
    const p = await start();
    expect(ask(p, `compare(() => null, PART)`)).toEqual([
      { part: 'bar', off: 0, match: 0, move: [0, 0], samples: 0 },
    ]);
  });
});
