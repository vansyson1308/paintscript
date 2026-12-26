// The well: the pavilion once more, upside down, as large soft masses that fade toward us.
const { M, U, W, water, blob, sc, kit, drawn, hold, lerp } = helper('studio')();
const H = canvas.height / U;
const { P } = sc;
const LV = M.level,
  Z = M.wellZ,
  Q = M.water;
const down = drawn(kit.inWater(LV));
const xs = Array.from({ length: 21 }, (_, i) => -8 + i * 0.85);
const shore = xs.map((x) => P(x, LV, Z)),
  under = xs.map((x) => down.P(x, 0, Z));
const above = (e) => [
  [-200 * U, -60 * U],
  [1200 * U, -60 * U],
  [1200 * U, e[20][1]],
  ...[...e].reverse(),
  [-200 * U, e[0][1]],
];
const below = (e) => [
  [-60 * U, e[0][1]],
  ...e.filter(([x]) => x > -50 * U && x < 1050 * U),
  [1060 * U, e[20][1]],
  [1060 * U, (H + 40) * U],
  [-60 * U, (H + 40) * U],
];
const pool = below(shore);
const K = helper('khue')(down),
  C = M.mirror,
  R = K.roofs;
const keep = above(under.map(([x, y]) => [x, y - 3 * U]));
// what stands upright wavers in the water, more and more toward the eye
const rip = (list) =>
  (typeof list[0][0] === 'number' ? [list] : list).map((p) => {
    const out = [];
    p.forEach(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length],
        n = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y)) / (3 * U)));
      for (let k = 0; k < n; k++) {
        const a = lerp(x, u, k / n),
          b = lerp(y, v, k / n),
          q = b / U,
          amp = lerp(1, 7, Math.max(0, Math.min(1, (q - 960) / 400)) ** 1.4);
        out.push([
          Math.max(
            -60 * U,
            Math.min(
              1060 * U,
              a +
                amp *
                  U *
                  (1.5 * noise(q / lerp(16, 30, (q - 940) / 480), 5) +
                    0.5 * Math.min(1, Math.max(0, (q - 1040) / 200)) * noise(q / 6, 9) +
                    0.4 * noise(q / 8, a / (60 * U))),
            ),
          ),
          Math.min((H + 60) * U, b),
        ]);
      }
    });
    return out;
  });
// lit stone is lighter than the water: it is left out of it
const pale = rip(K.legs.slice(2).map((l) => l.face('front')));
const Y = M.lady && helper('student')(down);
const her = Y ? rip([Y.dress]) : [];
water([pool]);
wash({
  area: pool,
  color: Q.sky,
  load: { from: [0, shore[10][1], Q.l0], to: [0, H * U, Q.l1] },
  pool: 0,
  rough: 0,
  uneven: 0.08,
  bloom: 420 * U,
  grain: 0.09,
});
for (const w of Q.trees)
  wash({
    area: w.at.map(([x, y, rx, ry]) => blob(x, y, rx, ry, 0.4)),
    keep: [keep, ...pale, ...her],
    color: w.c,
    charge: w.d,
    load: w.l,
    pool: 0,
    rough: 1,
    uneven: 0.12,
    bleed: 44 * U,
    bloom: 260 * U,
    grain: 0.09,
  });
dry();
// the masses of the building, fading as they come nearer
const fade = (l) => ({ from: [0, Q.fade[0] * U, l], to: [0, Q.fade[1] * U, 0.02] });
const m = { keep, step: 200, edge: 2.6, pool: 0, rough: 0.6 };
W(pale, C.pillar, 0.55, { ...m, sink: -0.1 });
if (Y) {
  W(her, C.pillar, 0.22, { ...m, edge: 4 });
  W(rip([Y.shade]), M.shade, 0.4, { ...m, edge: 3 });
  W(rip([Y.hat]), C.tile, 0.42, { ...m, edge: 3 });
  W(
    rip([
      [
        [-0.04, 1.5],
        [0.05, 1.5],
        [0.05, 1.1],
        [0.02, 0.93],
        [-0.02, 1.1],
      ].map(([a, h]) => Y.at(a, h)),
    ]),
    C.hole,
    0.6,
    { ...m, edge: 2.4 },
  );
}
W(rip(K.legs.slice(0, 2).map((l) => l.face('front'))), C.pillar, fade(0.45), m);
W(
  rip([K.room.face('front'), K.floor.face('front'), K.room.face('side'), K.floor.face('side')]),
  C.red,
  fade(0.85),
  { ...m, keep: [keep, ...hold([...pale, ...rip([K.under])], 1.2)] },
);
dry();
W(rip([R.lowF, R.lowS, R.topF, R.topS, R.gable]), C.tile, fade(0.95), m);
W(rip([K.room.face('side'), K.floor.face('side')]), M.shade, fade(0.6), {
  ...m,
  keep: [keep, ...hold(rip([K.under]), 1.2)],
});
W(rip(K.legs.map((l) => l.face('side'))), M.shade, fade(0.45), m);
W(rip([K.under]), M.shade, fade(0.75), { ...m, keep: [keep, ...hold(pale, 1.2)] });
W(rip([K.under]), '#6a5a58', fade(0.5), { ...m, keep: [keep, ...hold(pale, 1.2)] });
W(rip(K.legs.slice(0, 2).map((l) => l.face('front'))), M.shade, fade(0.4), m);
dry();
// the eaves from below, dark across the head of the wall: the widest shape in the water
const walls = {
  ...m,
  keep: [
    keep,
    ...hold(rip([K.room.face('front'), K.room.face('side')]), 1.6),
    ...rip([K.room.rect('front', 0, 0.04, 0, 2.24), K.room.rect('side', 0.96, 1, 0, 2.24)]),
  ],
};
W(rip(K.soffit), C.tile, fade(0.95), walls);
dry();
W(rip(K.soffit), M.shade, fade(0.6), walls);
const spoke = (a) => {
  const at = (k, b) =>
    K.room.front(0.5 + (k * 0.7 * Math.cos(b)) / 3.5, 0.98 + k * 0.7 * Math.sin(b));
  return [at(0.2, a - 0.2), at(1.1, a - 0.045), at(1.1, a + 0.045), at(0.2, a + 0.2)];
};
W(rip(K.room.disc('front', 0.5, 0.98, 0.68)), C.hole, fade(0.62), {
  ...m,
  keep: [
    keep,
    ...rip([
      ...Array.from({ length: 10 }, (_, i) => spoke((i + 0.5) * 0.6283)),
      K.room.disc('front', 0.5, 0.98, 0.17),
    ]),
  ],
});
W(rip([K.room.rect('front', 0.325, 0.675, 1.84, 2.13)]), C.hole, fade(0.75), m);
W(rip([K.room.rect('front', 0, 1, 1.6, 2.3)]), M.shade, fade(0.6), { ...m, edge: 5 });
// the rail, a post here and there
const posts = ['front', 'side'].flatMap((f) => [
  K.rail.rect(f, 0, 1, 0.45, 0.52),
  ...Array.from({ length: 17 }, (_, i) => (i + 0.5) / 17)
    .filter((u) => noise(u * 9, f === 'side' ? 3 : 14) > -0.35)
    .map((u) => K.rail.rect(f, u - 0.006, u + 0.006, 0, 0.5)),
]);
W(rip(posts), C.hole, fade(0.6), { ...m, edge: 1.4 });
dry();
// the quay and its own reflection hide what stands behind them
const G = M.ground;
const face = [...shore, ...xs.map((x) => P(x, 0, Z)).reverse()].map(([x, y]) => [
  Math.max(-60 * U, Math.min(1060 * U, x)),
  y,
]);
const mirrorFace = [...shore, ...[...under].reverse()].map(([x, y]) => [
  Math.max(-60 * U, Math.min(1060 * U, x)),
  y,
]);
W(mirrorFace, Q.bank, 0.85, { edge: 2.4, pool: 0.1, sink: -0.35 });
W(face, G.bank, 0.8, { sink: 0.3, pool: 0.5 });
dry();
W(face, M.shade, { from: [0, 0, 0.35], to: [900 * U, 0, 0.05] }, { pool: 0.2 });
dry();
// the near water deepens a little and closes the sheet
wash({
  area: [
    [-60, 1200],
    [1060, 1230],
    [1060, H + 40],
    [-60, H + 40],
  ].map(([x, y]) => [x * U, y * U]),
  color: Q.deep,
  load: { from: [0, 1240 * U, 0], to: [0, H * U, 0.5] },
  edge: 30 * U,
  pool: 0,
  rough: 0.5,
  uneven: 0.06,
  bloom: 400 * U,
  grain: 0.08,
});
dry();
