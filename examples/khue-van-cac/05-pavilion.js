// Khuê Văn Các itself: light left as paper, one red wash, one roof wash, one shadow, few lines.
const { M, U, W, T, G, spare, ink, flow, lerp, cut, hand, hold, bend, sc } = helper('studio')();
const K = helper('khue')(sc);
const { P } = sc;
const C = M.khue,
  R = K.roofs,
  room = K.room,
  f = room.front;
const line = (tile, s, a = -1, b = 1) =>
  Array.from({ length: 17 }, (_, i) => tile(lerp(a, b, i / 16), s));
const rake = (t, e) => Array.from({ length: 9 }, (_, i) => t(e, i / 8));
const off = (pts, d) => pts.map(([x, y]) => [x, y + d * U]);
const r = (x, h) => P(x, K.G.y1 + h, 0);
const [lowF, lowS, topF, topS] = [K.low.front.tile, K.low.side.tile, K.front, K.flank].map(
  (tile) => (t, s) => hand(tile(t, s)),
);
// the lower roof stands before the upper one
const before = hold([R.lowF, R.lowS], 0.3);
// where the sun runs along an edge the paper stays
const lights = [
  ...spare(off(line(lowF, 0), 0), 7.5, { lift: 0.22 }),
  ...spare(off(line(topF, 0), 0), 6.5, { lift: 0.25 }),
  ...spare(rake(lowF, 1), 6, { lift: 0.3 }),
  ...spare(rake(topF, 1), 6, { lift: 0.3 }),
  ...spare(rake(lowF, -1), 7, { lift: 0.25 }),
  ...spare(rake(topF, -1), 7, { lift: 0.25 }),
  ...spare([r(-1.6, 0.0), r(1.58, 0.0)], 12, { lift: 0.1 }),
];
// gilt band on the floor beam, spared from the red and tinted after
const gilt = [cut(K.floor.rect('front', 0.004, 0.996, 0.325, 0.42), 6)];
// window: spokes spared from the dark
const wheel = (face) => {
  const c = 0.98,
    q = 0.7,
    at = (k, a) => room[face](0.5 + (k * q * Math.cos(a)) / 3.5, c + k * q * Math.sin(a));
  return at;
};
// --- red
const redArea = [
  room.face('front'),
  room.face('side'),
  K.floor.face('front'),
  K.floor.face('side'),
];
W(redArea, C.red2, 0.75, { keep: gilt, sink: 0.05 });
dry();
W(redArea, C.red, 0.72, { keep: gilt, sink: 0.35, pool: 0.8, charge: [C.red2, 0.2] });
dry();
W(K.floor.rect('front', 0, 1, 0.315, 0.43), C.gold, 0.8, { step: 6, edge: 0.5 });
dry();
// --- pillars: barely tinted paper, the far pair already in shade
const near = K.legs.slice(2),
  farther = K.legs.slice(0, 2);
W(
  [
    ...near.map((l) => l.face('front')),
    ...K.feet.slice(2).flatMap((l) => [l.face('front'), l.face('top')]),
  ],
  C.pillar,
  { from: [0, near[0].front(0, 2.7)[1], 0.5], to: [0, near[0].front(0, 0)[1], 0.16] },
  { pool: 0.5 },
);
W(
  [
    ...farther.map((l) => l.face('front')),
    ...K.feet.slice(0, 2).flatMap((l) => [l.face('front'), l.face('top'), l.face('side')]),
    ...farther.map((l) => l.face('side')),
  ],
  C.pillarBack,
  0.7,
);
dry();
// the court throws its ochre back up the lit faces, the sky cools them higher
W(
  near.map((l) => l.rect('front', 0, 1, 0, 1.5)),
  C.gold,
  { from: [0, near[0].front(0, 1.5)[1], 0], to: [0, near[0].front(0, 0)[1], 0.2] },
  { pool: 0, edge: 1 },
);
W(
  near.map((l) => l.rect('front', 0, 1, 1.3, 2.58)),
  M.shade,
  { from: [0, near[0].front(0, 2.58)[1], 0.13], to: [0, near[0].front(0, 1.3)[1], 0] },
  { pool: 0, edge: 1 },
);
dry();
// --- roofs
W(R.topF, C.tile, 0.78, {
  keep: [...lights, ...before],
  sink: -0.2,
  charge: [C.tile2, 0.35],
  pool: 0.4,
});
W(R.lowF, C.tile, 0.78, { keep: lights, sink: -0.2, charge: [C.tile2, 0.35], pool: 0.4 });
W([R.topS, R.gable], C.tile, 0.85, { keep: before, charge: [C.tile2, 0.5] });
W(R.lowS, C.tile, 0.85, { charge: [C.tile2, 0.5] });
dry();
// --- one shadow through everything turned from the sun
const cast = [
  f(0, 1.3),
  f(0.1, 1.42),
  f(0.28, 1.46),
  f(0.5, 1.6),
  f(0.78, 1.66),
  f(1, 1.86),
  f(1, 2.3),
  f(0, 2.3),
];
const shadeKeep = lights;
W([R.topS, R.gable], M.shade, C.shadeL, {
  keep: [...shadeKeep, ...before],
  charge: [M.shade2, 0.4],
  sink: 0.12,
  pool: 0.45,
});
// the wall stands behind the floor and its frieze, and so does its shade
W(room.face('side'), M.shade, C.shadeL, {
  keep: [...before, ...hold([K.floor.face('front'), K.floor.face('side')], 0.3)],
  charge: [M.shade2, 0.4],
  sink: 0.12,
  pool: 0.45,
});
W(
  [R.lowS, K.floor.face('side'), ...[...near, ...K.feet.slice(2)].map((l) => l.face('side')), cast],
  M.shade,
  C.shadeL,
  { keep: shadeKeep, charge: [M.shade2, 0.4], sink: 0.12, pool: 0.45 },
);
W(
  [
    ...farther.flatMap((l) => [l.face('front'), l.face('side')]),
    ...K.feet.slice(0, 2).flatMap((l) => [l.face('front'), l.face('side'), l.face('top')]),
  ],
  M.shade,
  0.4,
  { sink: -0.3 },
);
W(
  [...farther, ...K.feet.slice(0, 2)].map((l) => l.face('side')),
  M.shade,
  0.35,
  { sink: 0 },
);
dry();
// the underside of the floor: one solid dark plane
const infront = hold(
  near.flatMap((l) => [l.face('front'), l.face('side')]),
  0.4,
);
W(K.under, '#5c4c4a', 0.98, { keep: infront, pool: 0.2 });
dry();
W(K.under, M.shade, 0.8, { keep: infront, pool: 0.2 });
dry();
// reflected warmth low on the shaded pillars, dark gathered under the eaves
W(
  [...near].map((l) => l.rect('side', 0, 1, 0, 1.0)),
  C.pillar,
  { from: [0, near[0].side(0, 1)[1], 0], to: [0, near[0].side(0, 0)[1], 0.35] },
  { pool: 0, edge: 2 },
);
const solid = hold([R.lowF, R.lowS, R.topF, R.topS, room.face('front'), room.face('side')], 0.4);
W([K.soffit, K.soffitTop], C.tile, 0.95, { keep: solid, pool: 0.2 });
dry();
W([K.soffit, K.soffitTop], C.ink, 0.85, { keep: solid, pool: 0.2 });
W(
  [
    [f(0, 1.95), f(0.5, 2.02), f(1, 2.12), f(1, 2.3), f(0, 2.3)],
    room.rect('side', 0, 1, 1.85, 2.3),
  ],
  M.shade,
  0.75,
  { edge: 2.5, pool: 0.2 },
);
dry();
// --- tile: channels run down the slope and break; courses only near the eave
for (const [tile, side, n, l] of [
  [lowF, 0, 46, 0.62],
  [topF, 0, 36, 0.62],
  [lowS, 1, 20, 0.5],
  [topS, 1, 13, 0.5],
]) {
  for (let i = 1; i < n; i++) {
    const t = -1 + (2 * i) / n,
      g = noise(i / 6, 11 + n);
    if (g < -0.42) continue;
    const a = Math.max(0.06, 0.12 - 0.3 * g + rand(-0.05, 0.05)),
      b = Math.min(0.97, 0.75 + 0.5 * g + rand(-0.08, 0.08));
    if (b - a > 0.2)
      ink(
        Array.from({ length: 6 }, (_, k) => tile(t, lerp(a, b, k / 5))),
        side ? 1.5 : 1.7 + 0.8 * g,
        { lift: 0.12 },
      );
    // the round tile that ends each channel
    if (g > -0.25 && !side)
      ink([tile(t - 0.006, 0.045), tile(t, 0.03), tile(t + 0.006, 0.045)], 3, {
        lift: 0,
        step: 2,
      });
  }
  flow(C.ink, l, { bloom: 90 * U, ...(tile === topS || tile === topF ? { keep: before } : {}) });
}
dry();
for (const [area, o] of [
  [[lowF(-0.95, 0.02), lowF(-0.2, 0.02), lowF(-0.3, 0.95), lowF(-0.98, 0.95)], 0.35],
  [[topF(-0.95, 0.02), topF(-0.3, 0.02), topF(-0.35, 0.95), topF(-0.95, 0.95)], 0.35],
])
  W(area, M.shade, o, { edge: 9, pool: 0, keep: lights });
dry();
// the rail stands before the windows: it is left out of their darks, then given its own red
const bars = (face, n) => [
  K.rail.rect(face, 0, 1, 0.44, 0.53),
  K.rail.rect(face, 0, 1, -0.02, 0.05),
  ...Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n,
      h = (i % 5 ? 0.0035 : 0.0065) * (face === 'side' ? 1.5 : 1);
    return K.rail.rect(face, Math.max(0, u - h), Math.min(1, u + h), 0, 0.46);
  }),
];
const rails = { side: bars('side', 20), front: bars('front', 25) };
const railCut = [...rails.side, ...rails.front].map((p) => cut(p));
// --- windows
for (const face of ['side', 'front']) {
  const lit = face === 'front',
    at = wheel(face);
  const turn = (k, a0, a1) => Array.from({ length: 33 }, (_, i) => at(k, lerp(a0, a1, i / 32)));
  const n = 14;
  const spokes = Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * 6.2832 + rand(-0.03, 0.03);
    return spare([at(0.16, a), at(1.02, a + rand(-0.02, 0.02))], lit ? 5 : 3.2, {
      lift: 0,
      step: 5,
      wander: 0.4,
    });
  }).flat();
  W(room.disc(face, 0.5, 0.98, 0.665), lit ? C.hole : C.ink, lit ? 0.96 : 0.75, {
    keep: [...spokes, room.disc(face, 0.5, 0.98, 0.15), ...railCut],
    pool: 0.3,
    step: 5,
  });
  dry();
  ink(turn(0.97, 0.3, 6.6), lit ? 3 : 2, { lift: 0 });
  ink(turn(1.07, 0.9, 7.1), lit ? 3.4 : 2, { lift: 0.1 });
  ink(turn(0.2, 0, 6.3), 1.8, { lift: 0, step: 3 });
  ink([at(0.03, 0), at(0.05, 2), at(0.03, 4)], 5, { lift: 0, step: 2 });
  for (const u of lit ? [0.02, 0.2, 0.8, 0.985] : [0.03, 0.97])
    ink([room[face](u, 0.45), room[face](u, 2.1)], lit ? 4 : 3, { lift: 0.22 });
  if (lit) {
    ink([f(0.02, 1.76), f(0.98, 1.76)], 3, { lift: 0.3 });
    ink([f(0.21, 0.62), f(0.79, 0.62)], 2, { lift: 0.5 });
  }
  flow(lit ? C.redDeep : C.ink, lit ? 0.9 : 0.7, { keep: railCut });
  dry();
}
G(
  Array.from({ length: 17 }, (_, i) => wheel('front')(1.02, -0.5 + i / 9)),
  2.6,
  C.spark,
  { lift: 0.2 },
);
// --- the name, 奎文閣, right to left
W(room.rect('front', 0.325, 0.675, 1.84, 2.13), C.sign, 0.95, { step: 6, sink: 0 });
dry();
const WORDS = [
  [
    [
      [0.08, 0.02],
      [0.08, 1],
    ],
    [
      [0.08, 0.04],
      [0.42, 0.04],
      [0.42, 0.34],
    ],
    [
      [0.08, 0.18],
      [0.42, 0.18],
    ],
    [
      [0.08, 0.33],
      [0.42, 0.33],
    ],
    [
      [0.58, 0.04],
      [0.92, 0.04],
      [0.92, 1],
    ],
    [
      [0.58, 0.04],
      [0.58, 0.34],
    ],
    [
      [0.58, 0.18],
      [0.92, 0.18],
    ],
    [
      [0.58, 0.33],
      [0.92, 0.33],
    ],
    [
      [0.46, 0.42],
      [0.28, 0.62],
    ],
    [
      [0.42, 0.48],
      [0.62, 0.48],
      [0.3, 0.74],
    ],
    [
      [0.4, 0.54],
      [0.74, 0.74],
    ],
    [
      [0.36, 0.76],
      [0.36, 0.96],
      [0.64, 0.96],
    ],
    [
      [0.36, 0.77],
      [0.64, 0.77],
      [0.64, 0.95],
    ],
  ],
  [
    [
      [0.48, 0.0],
      [0.55, 0.15],
    ],
    [
      [0.06, 0.26],
      [0.94, 0.26],
    ],
    [
      [0.72, 0.28],
      [0.5, 0.62],
      [0.08, 0.96],
    ],
    [
      [0.28, 0.28],
      [0.5, 0.62],
      [0.94, 0.96],
    ],
  ],
  [
    [
      [0.12, 0.16],
      [0.88, 0.16],
    ],
    [
      [0.5, 0.0],
      [0.45, 0.2],
      [0.08, 0.46],
    ],
    [
      [0.52, 0.18],
      [0.92, 0.46],
    ],
    [
      [0.28, 0.52],
      [0.72, 0.52],
    ],
    [
      [0.5, 0.4],
      [0.5, 0.66],
    ],
    [
      [0.18, 0.67],
      [0.82, 0.67],
    ],
    [
      [0.26, 0.82],
      [0.74, 0.82],
    ],
    [
      [0.5, 0.69],
      [0.5, 0.97],
    ],
    [
      [0.08, 0.98],
      [0.92, 0.98],
    ],
  ],
];
WORDS.forEach((strokes, k) => {
  for (const q of strokes)
    T(
      q.map(([a, b]) => f(0.362 + k * 0.108 + (a * 0.22) / 3.5, 2.09 - b * 0.22)),
      1.6,
      C.gold,
      { type: 'round', load: 0.75 },
    );
});
dry();
// --- balustrade: every post stands between rail and floor, some fade
for (const [face, n] of [
  ['side', 20],
  ['front', 25],
]) {
  const lit = face === 'front',
    q = K.rail[face];
  W(rails[face], C.red, 0.85, { edge: 0.5, sink: 0.1, pool: 0.3 });
  dry();
  W(rails[face], lit ? C.red2 : M.shade, lit ? 0.5 : 0.75, { edge: 0.5, sink: 0.1, pool: 0.3 });
  dry();
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      main = i % 5 === 0;
    if (!main && noise(i / 2.5, lit ? 60 : 70) < -0.45) continue;
    ink([q(u - 0.002, 0), q(u - 0.002, 0.25), q(u - 0.002, 0.44)], main ? 2.8 : 1.5, {
      lift: 0,
      step: 5,
      wander: 0.5,
    });
  }
  ink([q(0, 0.45), q(0.5, 0.45), q(1, 0.45)], 2.6, { lift: 0.1, wander: 0.6 });
  ink([q(0, 0.02), q(1, 0.02)], 3.4, { lift: 0.3 });
  if (lit)
    for (let i = 0; i < 40; i++) {
      const u = (i + 0.5) / 40;
      ink(
        bend([
          K.floor.front(u - 0.009, 0.325),
          K.floor.front(u, 0.41),
          K.floor.front(u + 0.009, 0.325),
        ]),
        1.7,
        { lift: 0, step: 3 },
      );
    }
  if (lit) ink([K.floor.front(0, 0.27), K.floor.front(1, 0.27)], 2.2, { lift: 0.35 });
  flow(lit ? C.redDeep : C.ink, lit ? 0.85 : 0.62);
  dry();
}
// --- darks under the eaves, hips, scrolls
for (const [t, w, d] of [
  [topF, 7, 5],
  [topS, 5, 1.5],
])
  ink(off(line(t, 0), d), w, { lift: 0.1 });
for (const e of [1, -1]) ink(off(rake(topF, e), 4), 3, { lift: 0.35 });
ink(rake(topS, -1), 5, { lift: 0.2 });
flow(C.ink, 0.85, { charge: [M.shade2, 0.2], keep: before });
for (const [t, w, d] of [
  [lowF, 8, 5],
  [lowS, 6, 1.5],
])
  ink(off(line(t, 0), d), w, { lift: 0.1 });
for (const [t, e] of [
  [lowF, 1],
  [lowF, -1],
])
  ink(off(rake(t, e), 4), 3, { lift: 0.35 });
for (const [t, e] of [[lowS, -1]]) ink(rake(t, e), 5, { lift: 0.2 });
const tip = (p, dir, s) => {
  const o = (a, b) => [p[0] + dir * a * s * U, p[1] - b * s * U];
  return bend([o(-30, -8), o(-15, -4), o(-3, 0), o(8, 5), o(14, 14), o(11, 23), o(4, 21)]);
};
for (const t of [
  [lowF(1, 0), 1, 1],
  [lowS(-1, 0), -1, 0.75],
  [topF(1, 0), 1, 0.9],
  [topS(-1, 0), -1, 0.7],
])
  ink(tip(...t), 5.5, { lift: 0, step: 4 });
ink(off([r(-1.6, 0), r(1.58, 0)], 7), 5, { lift: 0.1 });
flow(C.ink, 0.85, { charge: [M.shade2, 0.2] });
dry();
// --- ridge: two dragons rest on it and look up at the sun between them
const body = (k) =>
  [
    [1.5, 0.94],
    [1.64, 0.86],
    [1.72, 0.62],
    [1.62, 0.3],
    [1.42, 0.06],
    [1.2, 0.04],
    [1.02, 0.2],
    [0.86, 0.12],
    [0.7, 0.03],
    [0.56, 0.12],
    [0.47, 0.34],
  ].map(([a, h]) => r(k * a, h));
const width = (i, n) => 1.2 + 17 * Math.sin(Math.PI * (0.02 + 0.74 * (i / n))) ** 1.3;
const beasts = [-1, 1]
  .map((k) => {
    const c = bend(body(k)),
      L1 = [],
      R1 = [];
    c.forEach(([x, y], i) => {
      const a = c[Math.max(0, i - 1)],
        b = c[Math.min(c.length - 1, i + 1)],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.sqrt(dx * dx + dy * dy) || 1,
        h = (width(i, c.length - 1) * U) / 2;
      L1.push([x - (dy / d) * h, y + (dx / d) * h]);
      R1.push([x + (dy / d) * h, y - (dx / d) * h]);
    });
    const head = bend(
      [
        [0.42, 0.24],
        [0.56, 0.28],
        [0.56, 0.44],
        [0.48, 0.57],
        [0.38, 0.58],
        [0.27, 0.63],
        [0.22, 0.56],
        [0.32, 0.5],
        [0.37, 0.46],
        [0.28, 0.42],
        [0.31, 0.35],
        [0.42, 0.24],
      ].map(([a, h]) => r(k * a, h)),
      4,
    ).slice(0, -1);
    return [[...L1, ...R1.reverse()], head];
  })
  .flat();
const flames = [0.75, 1.15, 1.57, 1.99, 2.39].map((a) => {
  const l = 0.27 + 0.2 * Math.sin(a) ** 6,
    q = (d, e) => r(d * Math.cos(e), 0.32 + d * Math.sin(e));
  return [
    q(0.17, a - 0.2),
    q(0.7 * l + 0.05, a - 0.02),
    q(l, a + 0.16),
    q(0.7 * l + 0.05, a + 0.24),
    q(0.17, a + 0.2),
  ];
});
const disc = Array.from({ length: 20 }, (_, i) =>
  r(0.17 * Math.cos((i / 20) * 6.2832), 0.32 + 0.17 * Math.sin((i / 20) * 6.2832)),
);
const base = [r(-0.24, -0.06), r(-0.1, 0.2), r(0.1, 0.2), r(0.24, -0.06)];
W([...beasts, ...flames, base], C.stone, 1, { step: 4, sink: 0 });
dry();
W([...beasts, ...flames, base], C.stone, 0.35, { step: 4, sink: 0 });
dry();
W(disc, C.gold, 0.95, { step: 4 });
dry();
for (const k of [-1, 1]) {
  const c = bend(body(k)),
    n = c.length - 1;
  // fins along the back, a horn swept back, a mane
  for (let i = 10; i < n - 4; i += 3)
    ink([c[i], [c[i][0] + k * 3.5 * U, c[i][1] - width(i, n) * 0.85 * U]], 3.2, {
      lift: 0,
      step: 3,
    });
  for (const m of [
    [
      [0.44, 0.56],
      [0.54, 0.7],
      [0.68, 0.76],
    ],
    [
      [0.53, 0.46],
      [0.63, 0.55],
      [0.74, 0.54],
    ],
    [
      [0.53, 0.36],
      [0.62, 0.42],
      [0.7, 0.39],
    ],
  ])
    ink(bend(m.map(([a, h]) => r(k * a, h))), 4, { lift: 0, step: 3 });
}
flow(C.ink, 0.85);
dry();
// a few scales catch the light
for (const k of [-1, 1]) {
  const c = bend(body(k)),
    n = c.length - 1;
  for (let i = 14; i < n - 6; i += 2) {
    const w = width(i, n) * U;
    G(
      [
        [c[i][0], c[i][1] - w * 0.25],
        [c[i][0] + k * 1.5 * U, c[i][1]],
        [c[i][0], c[i][1] + w * 0.2],
      ],
      1.3,
      '#9b8d80',
      { lift: 0 },
    );
  }
  T([r(k * 0.41, 0.52), r(k * 0.4, 0.525)], 2.2, C.gold, { type: 'round' });
}
dry();
// --- pillars: a trace of the carved panel, half lost
const [right, left] = near;
ink([left.front(0.17, 1.1), left.front(0.17, 2.36), left.front(0.5, 2.38)], 1.7, { lift: 0.3 });
ink([left.front(0.84, 0.5), left.front(0.84, 1.3)], 1.5, { lift: 0.45 });
ink([right.front(0.83, 0.7), right.front(0.83, 2.36), right.front(0.5, 2.38)], 1.7, {
  lift: 0.35,
});
ink([right.front(1, 0.2), right.front(1, 2.7)], 2.2, { lift: 0.35 });
for (const l of K.feet.slice(2)) ink([l.front(0, 0.2), l.front(1, 0.2)], 2, { lift: 0.3 });
flow(C.pillarLine, 0.5);
dry();
