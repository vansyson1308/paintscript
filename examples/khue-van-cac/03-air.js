// The air: one graded sky, a bloom or two where a drop fell back in, far crowns lost in haze.
const { M, U, water, blob, leaves, sc, hold } = helper('studio')();
const K = helper('khue')(sc),
  Y = helper('student')();
const keep = hold(M.lady ? [...K.all, Y.dress, ...Y.arms, Y.legs, Y.hat, Y.head] : K.all);
// the air stops at the lip of the well
const lip = Array.from({ length: 21 }, (_, i) => sc.P(-8 + i * 0.85, 0, M.wellZ));
const sheet = [
  [-60 * U, -60 * U],
  [1060 * U, -60 * U],
  ...lip.map(([x, y]) => [Math.max(-60 * U, Math.min(1060 * U, x)), y + 3 * U]).reverse(),
];
const calm = { pool: 0, uneven: 0.06, bloom: 420 * U, grain: 0.09, rough: 0.6 };
water([sheet]);
for (const s of M.sky)
  wash({
    area: sheet,
    keep,
    color: s.c,
    load: {
      from: [s.from[0] * U, s.from[1] * U, s.from[2]],
      to: [s.to[0] * U, s.to[1] * U, s.to[2]],
    },
    ...calm,
  });
for (const w of M.far)
  wash({
    area: w.at.map(([x, y, rx, ry]) => blob(x, y, rx, ry, 0.5)),
    keep,
    color: w.c,
    charge: w.d,
    load: w.l,
    bleed: w.b * U,
    ...calm,
    rough: 1,
    bloom: 260 * U,
  });
dry();
for (const w of M.crowns) {
  water(w.wet.map((b) => blob(...b, 0.4)));
  wash({
    area: w.at.flatMap((a) => leaves(...a)),
    keep,
    color: w.c,
    charge: w.d,
    load: { from: [0, w.y0 * U, w.l], to: [0, w.y1 * U, 0.05] },
    edge: 2.6 * U,
    bleed: 40 * U,
    rough: 0.6,
    pool: 0.35,
    uneven: 0.2,
    bloom: 200 * U,
    grain: 0.15,
  });
  dry();
}
// stems, joined to their crowns above and gone in the mist below
for (const [x, y, y1, c] of M.stems) {
  const w = 3.2 * U;
  wash({
    area: [
      [x * U - w * 0.7, y * U],
      [x * U + w * 0.7, y * U],
      [(x + 3) * U + w * 0.8, ((y + y1) / 2) * U],
      [x * U + w * 1.3, y1 * U],
      [x * U - w * 1.3, y1 * U],
      [(x + 3) * U - w * 0.8, ((y + y1) / 2) * U],
    ],
    keep,
    color: c,
    load: { from: [0, y * U, 0.42], to: [0, y1 * U, 0.04] },
    edge: 2.4 * U,
    pool: 0,
    grain: 0.1,
  });
}
dry();
