import { describe, expect, it } from 'vitest';
import { journalOf, Painting, renderTimelapse, replayJournal } from '../../src/index.js';

const make = (limits = {}) =>
  Painting.create({
    width: 96,
    height: 64,
    seed: 11,
    texture: 'paper',
    surface: 'matte',
    ground: '#f7f2e6',
    limits,
  });
const pool = `wash({ area: [[10, 10], [80, 10], [80, 50], [10, 50]], color: '#3f6ea8' });`;

describe('wash()', () => {
  it('reports what it covered and counts in the run', async () => {
    const p = await make();
    const r = p.run(`const w = ${pool} log(w.covered > 2000, w.bbox.w > 60);`);
    expect(r).toMatchObject({ status: 'completed', log: 'true true\n' });
    expect(r.stats).toMatchObject({ strokes: 0, washes: 1 });
    expect(r.views).toHaveLength(1);
  });

  it('comes off again on a script error, a dry run, and a revert', async () => {
    const p = await make();
    const blank = p.image();
    expect(p.run(`${pool} throw new Error('no');`).status).toBe('script_error');
    expect(p.image()).toEqual(blank);
    p.run(pool, { dryRun: true });
    expect(p.image()).toEqual(blank);
    p.run(pool);
    expect(p.image()).not.toEqual(blank);
    p.revert(0);
    expect(p.image()).toEqual(blank);
  });

  it('replays exactly from a journal and films', async () => {
    const p = await make();
    p.run(`wash({ area: [[0, 0], [95, 0], [95, 63], [0, 63]] }); ${pool}`);
    p.run(
      `dry(); stroke({ path: [[5, 30], [90, 34]], brush: { type: 'flat', width: 8 }, color: '#b03020' });`,
    );
    const journal = journalOf(p);
    expect((await replayJournal(journal)).image()).toEqual(p.image());
    expect((await renderTimelapse(journal, { width: 48, frames: 6 })).frames).toBeGreaterThan(2);
  });

  it('counts against the stroke limit', async () => {
    const p = await make({ strokes: 2 });
    expect(p.run(pool.repeat(2)).status).toBe('completed');
    expect(p.run(pool.repeat(3))).toMatchObject({ status: 'budget_exceeded', limit: 'strokes' });
  });

  it('stops when the caller cancels', async () => {
    const p = await make();
    const blank = p.image();
    expect(p.run(pool, { cancelled: () => true }).status).toBe('cancelled');
    expect(p.image()).toEqual(blank);
  });

  it('caps the points one wash may hold', async () => {
    const r = (await make()).run(
      `wash({ area: Array.from({ length: 20001 }, (_, i) => [i % 90, i % 60]), color: '#123456' })`,
    );
    expect(r.status === 'script_error' && r.error.message).toContain('split the wash');
  });

  it.each([
    ['wash()', 'takes one object'],
    ['wash({ color: "#123456" })', 'area must be an outline'],
    ['wash({ area: [[1, 1], [2, 2]] })', 'area must be an outline'],
    [
      'wash({ area: [[[1, 1], [9, 1], [9, 9]], [[1, 1], [2, NaN], [3, 3]]] })',
      'area[1][1] must be',
    ],
    ['wash({ area: [[1, 1], [900, 1], [9, 9]] })', 'off the 96×64 canvas'],
    ['wash({ area: [[1, 1], [9, 1], [9, 9]], paint: "opaque" })', 'paint must be one of glaze'],
    ['wash({ area: [[1, 1], [9, 1], [9, 9]], paint: "glaze" })', 'needs a color'],
    ['wash({ area: [[1, 1], [9, 1], [9, 9]], charge: ["#fff", 1] })', 'charge needs a color'],
    [
      'wash({ area: [[1, 1], [9, 1], [9, 9]], color: "#fff", load: { from: [0, 0] } })',
      'load must',
    ],
    ['wash({ area: [[1, 1], [9, 1], [9, 9]], color: "#fff", pool: 2 })', 'pool must be a number'],
    ['wash({ area: [[1, 1], [9, 1], [9, 9]], width: 4 })', 'unknown option "width"'],
  ])('explains %s', async (code, message) => {
    const r = (await make()).run(code);
    expect(r.status).toBe('script_error');
    if (r.status === 'script_error') expect(r.error.message).toContain(message);
  });
});
