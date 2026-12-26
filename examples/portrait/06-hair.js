/**
 * Passage 6: hair in clumps, back to front. A clump is one curve through four or five
 * points in the space around the head; its strokes start apart and gather at the tip.
 */
const { h } = helper('sitter')();
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const bend = (points, t) => {
  let q = points;
  while (q.length > 1) q = q.slice(1).map((b, i) => lerp(q[i], b, t));
  return q[0];
};
const swell = (t) => Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
const clump = (points, { n = 6, size = 30, wide = 1.1, tip = 0.1, dark = 0.4, shine = 1 } = {}) => {
  const gather = (t) => wide * (Math.max(0, 1 - t) ** 0.8 * (1 - tip) + tip);
  for (let i = 0; i < n; i++) {
    const across = (i / (n - 1)) * 2 - 1 + rand(-0.12, 0.12);
    const long = rand(0.86, 1.02);
    const path = [];
    for (let j = 0; j <= 13; j++) {
      const t = Math.min(1, (j / 13) * long);
      const [x, y, z] = bend(points, t);
      path.push([
        ...h.place([x, y + across * 0.75 * gather(t), z + across * 0.45 * gather(t)]),
        0.22 + 0.62 * swell(0.12 + 0.86 * t),
      ]);
    }
    const lit = Math.max(0, across + 0.25) ** 1.3 * 0.2;
    stroke({
      path,
      brush: { type: 'filbert', width: rand(size * 0.6, size * 1.4), stiffness: 0.45, splay: 0.35 },
      color: { l: dark + lit + rand(-0.03, 0.03), a: rand(0, 0.006), b: rand(0.004, 0.02) },
      load: 0.45,
      end: 'flick',
    });
  }
  for (let i = 0; i < shine; i++) {
    const from = rand(0.22, 0.4);
    const across = rand(0.1, 0.9);
    const path = [];
    for (let j = 0; j <= 5; j++) {
      const t = from + (j / 5) * rand(0.14, 0.18);
      const [x, y, z] = bend(points, t);
      path.push([
        ...h.place([x, y + across * 0.75 * gather(t), z]),
        0.2 + 0.5 * swell((j + 0.5) / 6),
      ]);
    }
    stroke({
      path,
      brush: { type: 'filbert', width: rand(8, 18), splay: 0.4 },
      color: { l: rand(0.74, 0.86), a: 0, b: 0.012 },
      load: 0.3,
      contact: 0.7,
      end: 'flick',
    });
  }
};
const loose = (points, d = 0.35) => points.map((q) => q.map((v) => v + rand(-d, d)));
const row = (n, points, options) => {
  for (let i = 0; i < n; i++) clump(loose(points(i / (n - 1))), options);
};
// crown and far side, then the near side combed back over the ear
row(
  9,
  (a) => [
    [-1 + a * 2, 11.2, -3],
    [-4.6 - a, 12.6 - a, -4],
    [-8.2, 9 - a * 2, -4.2],
    [-7.8, 3.4 - a * 3, -3.6],
  ],
  { dark: 0.32, shine: 0 },
);
row(
  8,
  (a) => [
    [1, 11.4, -1 + a * 3],
    [5 + a, 13 - a * 0.6, a * 3],
    [8.8, 9.5 - a, 1 + a * 2.5],
    [8, 3.6, 1.5 + a * 2],
  ],
  { dark: 0.38 },
);
row(
  9,
  (a) => [
    [-2.6 - a * 0.5, 8.6 + a * 2.4, 6.6 - a * 4],
    [-5.6, 10 + a * 2, 5.6 - a * 4],
    [-8.2, 7.6 + a * 1.4, 2.6 - a * 3.5],
    [-7.9, 3.4 + a * 0.6, -1.2 - a * 2],
  ],
  { dark: 0.36 },
);
// the top, thrown over from the parting and higher toward the front
row(
  12,
  (a) => [
    [-1.8 - a * 0.6, 11.2 - a * 3, 1 + a * 6],
    [-1.2, 13 - a * 0.8, 2 + a * 6.5],
    [4.6, 12.6 - a * 0.4, 2.5 + a * 5.8],
    [7.6, 9 - a * 0.6, 2.5 + a * 3.8],
    [7.6, 5 - a * 0.4, 2.2 + a * 2.8],
  ],
  { dark: 0.42, shine: 2 },
);
dry();
row(
  5,
  (a) => [
    [-2.4, 7.9 + a * 0.5, 7.4],
    [-0.8, 10.6, 9 - a],
    [3.4, 10.8 - a * 0.6, 9.2 - a],
    [6.2, 8.4, 7.4],
    [6.8, 5.2, 5.6],
  ],
  { size: 22, dark: 0.46, shine: 2, tip: 0.05 },
);
clump(
  [
    [-2.2, 7.4, 7.7],
    [0.2, 9.2, 9.4],
    [3.4, 9, 9.4],
    [5.6, 7.2, 8],
    [6.4, 4.6, 6.6],
  ],
  { size: 20, wide: 0.9, dark: 0.42, tip: 0.05 },
);
clump(
  [
    [-2.8, 7.4, 7.4],
    [-3.6, 8.4, 7.9],
    [-5.4, 7.6, 6.8],
    [-6.8, 5, 4.6],
    [-7.1, 3.2, 2.8],
  ],
  { size: 20, wide: 0.8, dark: 0.38 },
);
// the sideburn, thin over the skin
for (const x of [-7, -6.9])
  clump(
    [
      [x + 0.3, 5.2, 4.4],
      [x, 3.6, 4],
      [x - 0.05, 2, 3.2],
      [x, 0.6, 2.7],
    ],
    { n: 4, size: 10, wide: 0.3, shine: 0, dark: 0.44 },
  );
dry();
