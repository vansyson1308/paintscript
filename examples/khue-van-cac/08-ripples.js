// The surface: touches lie flat, close and thin far off, wide and slow near the eye.
const { M, U, ink, flow, sc, lerp, clamp, kit, drawn } = helper('studio')();
const H = canvas.height / U,
  LV = M.level,
  Z = M.wellZ;
const { P } = sc;
const at0 = P(0, LV, Z)[1] / U;
// long flat touches, thin at both ends, no body to catch the light
const pull = (x, y, l, h, color, o = {}) => {
  const s1 = rand(0, 99),
    n = 10;
  const path = Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    return [
      (x + (t - 0.5) * l) * U,
      (y + 1.4 * noise(t * 2, s1)) * U,
      Math.max(0.04, clamp(Math.sin(Math.PI * t) ** 1.05 * (0.8 + 0.4 * noise(t * 3, s1 + 9)))),
    ];
  });
  stroke({
    path,
    brush: { type: 'round', width: Math.max(1, h * U), streak: 0.5, splay: 0.3 },
    color,
    load: 0.7,
    thinner: 0.55,
    relief: 0,
    end: 'taper',
    ...o,
  });
};
const light = (c) =>
  0.3 * parseInt(c.slice(1, 3), 16) +
  0.59 * parseInt(c.slice(3, 5), 16) +
  0.11 * parseInt(c.slice(5, 7), 16);
const look = (x, y, as = at) =>
  as(
    Math.max(2, Math.min(canvas.width - 3, x * U)),
    Math.max(2, Math.min(canvas.height - 3, y * U)),
  );
// a wrinkle or two across her
if (M.lady) {
  const Y = helper('student')(drawn(kit.inWater(LV)));
  for (const h of [0.72, 1.0, 1.4]) {
    const [x, y] = Y.at(rand(-0.15, 0.15), h);
    pull(x / U, y / U, rand(26, 44), rand(1.6, 3), look(x / U + (rand() < 0.5 ? -32 : 32), y / U), {
      load: 0.45,
    });
  }
  dry();
}
// wherever an upright edge stands in the mirror, a wrinkle carries one side across the other
const pulls = [];
for (let y = at0 + 52, gap = 7; y < H - 6; y += gap) {
  const f = clamp((y - at0) / (H - at0));
  gap = lerp(8, 13, f) * rand(0.7, 1.4);
  let last = -99;
  for (let x = 225; x < 830; x += 4) {
    const a = look(x - 5, y, lit),
      b = look(x + 5, y, lit);
    if (Math.abs(light(a) - light(b)) < 26 || x - last < 26) continue;
    last = x;
    if (rand() > 0.14 + 0.5 * f || noise(x / 90, y / 40) < -0.35) continue;
    const inward = rand() < 0.5,
      l = lerp(18, 96, f * f) * rand(0.4, 1.7);
    pulls.push([
      x + (inward ? 0.22 : -0.22) * l,
      y,
      l,
      lerp(1.8, 7.5, f) * rand(0.45, 1.5),
      inward ? look(x - 9, y) : look(x + 9, y),
    ]);
  }
}
for (const p of pulls) pull(...p, { load: rand(0.35, 0.75) });
dry();
// open water: sparse, wide apart, mostly toward the viewer
for (const [x, y, l, c] of M.water.open)
  for (let k = 0; k < 3; k++)
    pull(x + rand(-0.3, 0.3) * l, y + k * rand(8, 20), l * rand(0.35, 1.1), rand(2, 5), c, {
      load: 0.4,
    });
dry();
// stone: a few dry courses, a drawn edge that comes and goes
const xs = (a, b, n) => Array.from({ length: n }, (_, i) => lerp(a, b, i / (n - 1)));
for (const [a, b, h] of [
  [-4, -1.4, -0.24],
  [0.6, 2.2, -0.36],
  [3, 5.2, -0.2],
  [-1, 1.4, -0.12],
])
  ink(
    xs(a, b, 8).map((x) => P(x, h, Z)),
    2,
    { lift: 0.3 },
  );
for (const x of [-4.1, -2.9, -1.6, -0.2, 0.9, 2.2, 3.4, 4.6])
  ink([P(x, -0.02, Z), P(x + 0.02, -0.2, Z), P(x, -0.42, Z)], 1.8, { lift: 0.2 });
flow(M.khue.ink, 0.35);
ink(
  xs(-8, 9, 34).map((x) => P(x, LV, Z)),
  4.5,
  { lift: 0.3 },
);
ink(
  xs(-8, 9, 34).map((x) => P(x, 0, Z)),
  2.2,
  { lift: 0.6 },
);
flow(M.khue.ink, 0.6);
dry();
