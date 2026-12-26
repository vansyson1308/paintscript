// The old trees of the courtyard: trunks, then leaves in body color, dark to light.
const { U, S, px, onPavilion, pick, lerp } = helper('place')();
const limb = (pts, w0, w1, cs) => {
  const n = pts.length - 1;
  for (let k = 0; k < 5; k++) {
    const o = (k - 2) / 5;
    S(
      px(pts.map(([x, y], i) => [x + o * lerp(w0, w1, i / n), y])),
      lerp(w0, w1, 0.3) * 0.34,
      cs[k],
      { type: 'round', end: 'taper', brush: { streak: 0.8 } },
    );
  }
};
const cool = ['#2b2a38', '#352f3a', '#453a3e', '#5d4c46', '#8a6a50'];
limb(
  [
    [60, 740],
    [66, 600],
    [52, 470],
    [80, 330],
    [70, 200],
  ],
  46,
  20,
  cool,
);
limb(
  [
    [58, 480],
    [120, 400],
    [170, 300],
  ],
  20,
  7,
  cool,
);
limb(
  [
    [66, 540],
    [20, 440],
    [-20, 380],
  ],
  20,
  8,
  cool,
);
limb(
  [
    [232, 730],
    [226, 610],
    [240, 500],
    [214, 400],
  ],
  20,
  8,
  cool,
);
const warm = ['#4a3238', '#5a3d3c', '#7a5444', '#a37350', '#d9a066'];
limb(
  [
    [985, 720],
    [976, 590],
    [992, 460],
    [968, 330],
    [975, 190],
  ],
  40,
  14,
  warm,
);
limb(
  [
    [984, 470],
    [905, 385],
    [850, 300],
  ],
  16,
  5,
  warm,
);
limb(
  [
    [972, 340],
    [930, 240],
    [900, 150],
  ],
  10,
  4,
  warm,
);
dry();
// a crown is a heap of clumps, each a ball of leaves lit from the upper right
const clump = (cx, cy, r, [dark, mid, light]) => {
  const put = (n, w0, w1, spread, choose, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.2832),
        q = Math.sqrt(rand()) * spread;
      const x = cx + r * q * Math.cos(a) * 1.2,
        y = cy + r * q * Math.sin(a) * 0.8;
      if (
        onPavilion(x * U, y * U) ||
        onPavilion((x - 5) * U, (y + 5) * U) ||
        onPavilion((x + 5) * U, (y + 5) * U)
      )
        continue;
      const c = choose(q * (0.62 * Math.cos(a) - 0.78 * Math.sin(a)) + rand(-0.3, 0.3));
      const l = rand(0.6, 1.8) * w1,
        th = rand(-0.5, 2.2);
      S(
        [
          [x * U, y * U],
          [(x + l * Math.cos(th)) * U, (y + l * Math.sin(th)) * U],
        ],
        rand(w0, w1),
        c,
        { type: 'round', load: rand(0.5, 1), end: 'flick', ...o },
      );
    }
  };
  const k = (r * r) / 900;
  put(9 * k, 9, 15, 0.85, () => pick(dark), { paint: 'semi_opaque', load: 0.7 });
  put(26 * k, 4, 8, 1.05, (l) => (l > 0.35 ? pick(mid) : pick(dark)));
  put(24 * k, 3, 6, 1.12, (l) => (l > 0.5 ? pick(light) : l > -0.1 ? pick(mid) : pick(dark)));
  put(12 * k, 1.8, 4, 1.25, (l) => (l > 0.1 ? pick(light) : pick(mid)));
};
const G = [
  ['#22403b', '#2c4a41', '#37453f'],
  ['#466b4d', '#5b7a4a', '#3f6450'],
  ['#a3a852', '#c4b35e', '#86984e'],
];
const A = [
  ['#6a5a38', '#565a40', '#74563a'],
  ['#a9863c', '#93903f', '#c08a38'],
  ['#f0c052', '#f3a93c', '#ffd77a'],
];
const B = [
  ['#4a5a3c', '#5b5a3a', '#40523f'],
  ['#8a8a42', '#7b8a48', '#a58a3c'],
  ['#d9bc58', '#eec25a', '#bfae50'],
];
const crown = (cx, cy, rx, ry, n, p) => {
  const list = Array.from({ length: n }, () => {
    const a = rand(0, 6.28),
      q = Math.sqrt(rand());
    return [cx + rx * q * Math.cos(a), cy + ry * q * Math.sin(a)];
  });
  for (const [x, y] of list.sort((a, b) => a[1] - b[1] + rand(-60, 60)).reverse())
    clump(x, y, rand(22, 38), p);
};
crown(50, 210, 120, 120, 22, G);
crown(170, 300, 80, 60, 9, G);
crown(205, 390, 40, 30, 5, G);
crown(0, 400, 70, 60, 8, G);
dry();
crown(985, 440, 70, 40, 6, B);
crown(960, 200, 120, 150, 24, A);
crown(850, 290, 70, 45, 9, A);
crown(990, 60, 110, 70, 12, B);
dry();
