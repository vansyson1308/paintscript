import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Painting } from '../../src/index.js';

const kit = (name: string) =>
  readFileSync(new URL(`../../kits/${name}.js`, import.meta.url), 'utf8');

/** Run a script after both kits and read back the JSON it logs. */
async function read(code: string) {
  const p = await Painting.create({ width: 120, height: 160, seed: 1, texture: 'smooth' });
  for (const name of ['head', 'likeness'])
    expect(p.run(kit(name))).toMatchObject({ status: 'completed', stats: { strokes: 0 } });
  const r = p.run(code, { defaultView: false });
  expect(r).toMatchObject({ status: 'completed' });
  return JSON.parse(r.log);
}

/** An invented person, and what three cameras would see of them. */
const SITTER = `
  const L = helper('likeness')();
  const sitter = {
    eyes: { x: 3.45, half: 1.35, upper: 0.4, lower: 0.34, tilt: 0.16 },
    lips: { y: -7.3, half: 2.75, upper: 0.42, lower: 0.7 },
    brows: { line: [[0, 1.9], [0.5, 2.2], [1, 1.5]] },
  };
  const model = helper('head')({ x: 0, y: 0, scale: 1, ...sitter, bare: true });
  const cameras = [
    { name: 'front', turn: 0.05, nod: 0, cant: 0, x: 400, y: 380, scale: 40 },
    { name: 'left', turn: -0.5, nod: -0.1, cant: 0.08, x: 380, y: 400, scale: 55 },
    { name: 'right', turn: 0.75, nod: 0.05, cant: -0.05, x: 420, y: 400, scale: 48 },
  ];
  const views = cameras.map((c) => {
    const marks = {};
    for (const [n, p] of Object.entries(model.marks())) {
      // the far side of a turned head is out of sight
      if ((c.turn < -0.3 && n.endsWith('.r')) || (c.turn > 0.3 && n.endsWith('.l'))) continue;
      marks[n] = L.see(p, c);
    }
    return { name: c.name, marks };
  });
`;

describe('likeness kit', () => {
  it('finds the pose of each picture', async () => {
    const poses = await read(`${SITTER} log(L.measure(views).poses.map((p) => [p.turn, p.nod]))`);
    const taken = [
      { turn: 0.05, nod: 0 },
      { turn: -0.5, nod: -0.1 },
      { turn: 0.75, nod: 0.05 },
    ];
    taken.forEach(({ turn, nod }, i) => {
      expect(Math.abs(poses[i][0] - turn)).toBeLessThan(0.12);
      expect(Math.abs(poses[i][1] - nod)).toBeLessThan(0.12);
    });
  });

  it('brings an average head much nearer to the sitter', async () => {
    const [average, found] = await read(
      `${SITTER} log([L.check({}, views).marks, L.check(L.measure(views).head, views).marks])`,
    );
    expect(found).toBeLessThan(average * 0.6);
  });

  it('gives the frame of a face the same numbers however the picture was taken', async () => {
    const [plain, leaning] = await read(
      `const L = helper('likeness')();
       const marks = { 'eyeOut.l': [30, 100], 'eyeIn.l': [50, 100], 'eyeIn.r': [90, 100], 'eyeOut.r': [110, 100],
         noseBase: [70, 145], lipPart: [70, 170], chin: [70, 210] };
       const edge = [[20, 100], [22, 140], [26, 170], [40, 190], [70, 210], [100, 190], [114, 170], [118, 140], [120, 100]];
       const lean = ([x, y]) => [400 + 2.5 * (x * Math.cos(0.2) - y * Math.sin(0.2)), 90 + 2.5 * (x * Math.sin(0.2) + y * Math.cos(0.2))];
       const all = Object.fromEntries(Object.entries(marks).map(([n, p]) => [n, lean(p)]));
       log([L.frame({ marks, edge }), L.frame({ marks: all, edge: edge.map(lean) })])`,
    );
    expect(plain.down.mouth).toBeCloseTo(70 / 60, 6);
    expect(plain.wide.mouth).toBeCloseTo(88 / 60, 6);
    expect(plain.wide.jaw).toBeCloseTo(1, 6);
    for (const part of ['down', 'wide'])
      for (const [k, v] of Object.entries<number>(plain[part]))
        expect(leaning[part][k]).toBeCloseTo(v, 6);
  });

  it('sees a jaw that was narrowed by eye while the features stayed', async () => {
    const [measured, tuned, open] = await read(
      `const L = helper('likeness')();
       const at = { x: 60, y: 70, scale: 5 };
       const h = helper('head')(at);
       const side = [[-10.8, 2.2], [-9.2, 3.6], [-8, 4.3], [-6.6, 5.1], [-5, 5.9], [-1.8, 6.5], [3, 6.6], [8, 6.4], [12, 0.6]];
       const thin = helper('head')({ ...at, face: { side } });
       const marks = Object.fromEntries(Object.entries(h.marks()).map(([n, p]) => [n, h.place(p)]));
       log([L.frame(h), L.frame(thin), L.frame({ marks })])`,
    );
    expect(tuned.down.mouth).toBeCloseTo(measured.down.mouth, 1);
    expect(tuned.wide.jaw).toBeLessThan(measured.wide.jaw - 0.05);
    expect(open.wide).toEqual({ nose: null, mouth: null, jaw: null });
  });

  it('names the feature that is off, and which way', async () => {
    const off = await read(
      `${SITTER} const all = L.check({ ...sitter, lips: { ...sitter.lips, y: -6.3 } }, views).features;
       log(Object.fromEntries(all.map((f) => [f.name, [f.x, f.y]])))`,
    );
    // the pose takes up part of the shift, so the mouth is judged against the rest of the face
    const mouth = ['lipPart', 'mouthEnd.l', 'lipLow'].map((name) => off[name][1]);
    const rest = ['eyeIn.l', 'browTop.l', 'wing.l'].map((name) => off[name][1]);
    expect(Math.min(...mouth)).toBeGreaterThan(3.5);
    expect(Math.min(...mouth) - Math.max(...rest)).toBeGreaterThan(2);
  });

  it('fits the jaw to an outline', async () => {
    const [before, after] = await read(`${SITTER}
      const wide = helper('head')({ x: 0, y: 0, scale: 1, ...sitter, bare: true,
        face: { side: model.face.side.map(([y, w]) => [y, y < -4 ? w * 1.14 : w]) } });
      const edge = [];
      for (let i = -9; i <= 9; i++) {
        const angle = i * 0.16;
        edge.push(L.see(wide.skin(angle, wide.jaw(Math.cos(angle))), cameras[0]));
      }
      const all = [{ ...views[0], edge }, views[1], views[2]];
      const { edge: a } = L.check(sitter, all);
      log([a, L.check(L.measure(all).head, all).edge]);`);
    expect(after).toBeLessThan(before);
  });

  it('refuses pictures it cannot place', async () => {
    const p = await Painting.create({ width: 60, height: 80, seed: 1, texture: 'smooth' });
    for (const name of ['head', 'likeness']) p.run(kit(name));
    expect(p.run(`helper('likeness')().measure([])`)).toMatchObject({ status: 'script_error' });
    expect(
      p.run(`helper('likeness')().measure([{ name: 'a', marks: { chin: [1, 2] } }])`),
    ).toMatchObject({ status: 'script_error' });
  });
});
