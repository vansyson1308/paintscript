// The courtyard behind: a far gate through the open ground floor, the long wall with its
// side gate, sunlit brick, and the shadow the pavilion throws.
const { U, sc, S, coat, pick } = helper('place')();
const P = sc.point;
const quad = (x0, x1, z0, z1, y = 0) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];
// far court, seen between the pillars: washes on a pale ground, a red-roofed hall in the haze
const hole = [[P(-2.4, -0.1, 0)], [P(2.4, -0.1, 0)], [P(2.4, 2.8, 0)], [P(-2.4, 2.8, 0)]].map(
  ([p]) => p,
);
coat(hole, 1.57, 14, () => pick(['#f6e6c4', '#f3e0ba', '#f8ebd0']), {
  length: 300,
  brush: { streak: 0.1 },
});
dry();
wash({ area: hole, load: 1, rough: 0 });
const soft = { bleed: 14 * U, bloom: 34 * U, pool: 0, uneven: 0.8, rough: 0.9 };
const band = (y0, y1) => [
  [hole[0][0], y0 * U],
  [hole[1][0], y0 * U],
  [hole[1][0], y1 * U],
  [hole[0][0], y1 * U],
];
wash({ area: band(495, 604), ...soft, color: '#7f9a78', charge: ['#d7a950', 0.45], load: 0.5 });
wash({ area: band(612, 720), ...soft, color: '#ecc488', load: 0.45 });
dry();
const hall = sc.box({ x: 29.6, z: 60, w: 17, d: 5, y0: 0, y1: 2.5 });
wash({ area: hall.face('front'), color: '#d6a276', load: 0.45, uneven: 0.6, bloom: 20 * U });
const hr = sc.roof({
  x: 29.6,
  z: 60,
  w: 20,
  d: 7.5,
  y0: 2.4,
  topW: 16,
  topD: 0.4,
  y1: 4.1,
  lift: 0.6,
});
wash({
  area: hr.front.outline,
  color: '#bf6e52',
  charge: ['#9a7a86', 0.25],
  load: 0.75,
  pool: 0.8,
  bloom: 20 * U,
});
dry();
S(hr.front.top, 3, '#ecd2a6', { type: 'round', end: 'stop' });
for (const [y0, y1] of [
  [618, 630],
  [648, 668],
])
  wash({
    area: band(y0, y1),
    color: '#7d6b92',
    load: 0.45,
    uneven: 0.9,
    bloom: 26 * U,
    edge: 3 * U,
    rough: 0.9,
  });
dry();
// the wall that runs off to both sides
const spans = [
  [-13, -2.35],
  [2.35, 6.3],
  [9.1, 13.5],
];
for (const [x0, x1] of spans) {
  const w = sc.box({ x: (x0 + x1) / 2, z: 0.2, w: x1 - x0, d: 0.4, y0: 0, y1: 2.35 });
  coat(
    w.face('front'),
    null,
    13,
    () => pick(['#c99a6d', '#b98a66', '#d3a878', '#a87f66', '#bf9068']),
    { length: 46, load: 0.85 },
  );
  dry();
  for (let i = 0; i < (x1 - x0) * 34; i++) {
    const u = rand(0.01, 0.97),
      h = Math.round(rand(0.1, 2.2) / 0.12) * 0.12;
    S(
      [w.front(u, h), w.front(Math.min(1, u + 0.3 / (x1 - x0)), h)],
      5.5,
      pick(['#b5744f', '#c98a5e', '#8f6a5c', '#dcb184', '#7e7f62', '#a9604a']),
      { end: 'stop', load: rand(0.3, 0.8), contact: 0.5 },
    );
  }
  dry();
  wash({
    area: w.face('front'),
    color: '#56604a',
    load: { from: [...w.front(0.5, 2.3), 0.5], to: [...w.front(0.5, 0.8), 0.04] },
    uneven: 1,
    bloom: 42 * U,
    pool: 0.3,
  });
  wash({
    area: w.rect('front', 0, 1, 0, 0.8),
    color: '#4d5a46',
    load: { from: [...w.front(0.5, 0), 0.5], to: [...w.front(0.5, 0.8), 0] },
    uneven: 1,
    bloom: 30 * U,
    pool: 0,
  });
  dry();
  const cap = sc.box({ x: (x0 + x1) / 2, z: 0.2, w: x1 - x0, d: 0.8, y0: 2.35, y1: 2.55 });
  coat(cap.face('front'), null, 8, () => pick(['#8a5547', '#9c6350', '#77504c']), { length: 200 });
  for (let x = x0 + 0.1; x < x1; x += 0.2)
    S(
      [P(x, 2.36, -0.2), P(x, 2.52, -0.18), P(x, 2.72, 0.2)],
      5,
      pick(['#b87052', '#a5644d', '#c98662', '#8d7a66']),
      { type: 'round', end: 'stop' },
    );
  dry();
}
// the small side gate
const g = sc.box({ x: 7.7, z: 0.1, w: 2.8, d: 0.9, y0: 0, y1: 3.1 });
coat(g.face('front'), 1.57, 11, () => pick(['#e9cfa0', '#e0c294', '#f0dcb4']), {
  length: 400,
  brush: { streak: 0.15 },
});
coat(g.face('side'), 1.57, 8, () => pick(['#9b8a9d', '#8d7f98']));
dry();
coat(g.arch('front', 0.5, 1.15, 0, 1.75), 1.57, 8, (_, y) =>
  y > 640 ? pick(['#cfae7a', '#dcbf8c']) : pick(['#7f8a5e', '#96985f', '#697757']),
);
S([...g.arch('front', 0.5, 1.2, 0, 1.75)], 3, '#8f6d58', { type: 'round', end: 'stop' });
wash({
  area: g.arch('front', 0.5, 1.15, 0, 1.75),
  color: '#4c4668',
  load: { from: [...g.front(0.3, 1), 0.7], to: [...g.front(0.68, 1), 0.05] },
  pool: 0.2,
});
for (const h of [2.35, 2.5])
  S([g.front(0, h), g.front(1, h)], 2.2, pick(['#b39672', '#fff0d2']), { end: 'stop' });
wash({
  area: g.face('front'),
  color: '#8a7a58',
  load: { from: [...g.front(0.5, 3.1), 0.4], to: [...g.front(0.5, 1), 0.03] },
  uneven: 1,
  bloom: 24 * U,
});
dry();
const gt = sc.roof({
  x: 7.7,
  z: 0.1,
  w: 3.6,
  d: 1.8,
  y0: 3.05,
  topW: 2.6,
  topD: 0.1,
  y1: 3.75,
  lift: 0.28,
  sag: 0.03,
});
for (const [side, cs] of [
  ['side', ['#5b4150', '#66484f']],
  ['front', ['#a4593c', '#94503a', '#b46a45']],
]) {
  coat(gt[side].outline, 0, 7, () => pick(cs));
  dry();
  for (let i = 0; i <= 18; i++)
    S(
      gt[side].rake(-1 + i / 9),
      2,
      pick(side === 'front' ? ['#cf8a60', '#6d3a32'] : ['#75586a', '#3b2c42']),
      { end: 'stop' },
    );
  S(gt[side].eave, 3.4, side === 'front' ? '#e6c79a' : '#8a7080', { type: 'round', end: 'stop' });
}
S(gt.front.top, 5, '#e6d0a8', { type: 'round', end: 'stop' });
dry();
// brick ground, washed; long shadows running left from the light
const yard = quad(-13, 13, -7, -0.05);
coat(yard, null, 10, () => pick(['#d9a876', '#cf9c6c', '#e3b684', '#c79068']), { length: 60 });
dry();
wash({ area: yard, color: '#a9674a', load: 0.35, uneven: 1, bloom: 50 * U });
const sh = (x0, x1, z0, z1, k) => [P(x0, 0, z0), P(x1, 0, z0), P(x1 - k, 0, z1), P(x0 - k, 0, z1)];
wash({
  area: [
    quad(-2.6, 2.3, -2.4, 2.2),
    sh(-8, -1.5, -2.6, 2, 2.2),
    sh(-13, -5.5, -5.5, -3, 1),
    sh(5, 9, -4.4, -3.4, 1),
  ],
  color: '#5a4a78',
  load: 0.75,
  uneven: 0.6,
  bloom: 40 * U,
  edge: 2.4 * U,
});
dry();
