/** Passage 7: the brows broken into the skin, and the few wet lights. */
const { h } = helper('sitter')();
const pull = (points, width, color, options) =>
  stroke({
    path: points.map(([x, y, p]) => [...h.point(x, y), p]),
    brush: { type: 'filbert', width, splay: 0.5 },
    color,
    load: 0.3,
    end: 'flick',
    ...options,
  });
for (const side of [-1, 1])
  for (let i = 0; i < 12; i++) {
    const t = ((i + rand()) / 12) * 0.84;
    const x = 1.45 + 4.1 * t;
    const y =
      1.5 +
      0.35 * Math.sin(Math.min(1, t / 0.6) * 1.57) -
      Math.max(0, t - 0.6) * 1.4 +
      rand(-0.15, 0.25) * (1 - t);
    pull(
      [
        [side * x, y - 0.1, 0.25],
        [side * (x + 0.35), y + 0.16 * (1 - t * 1.5), 0.5],
        [side * (x + 0.75), y + 0.12 * (1 - t * 2.6), 0.08],
      ],
      rand(8, 13),
      { l: rand(0.42, 0.62), a: 0.01, b: 0.02 },
      { paint: 'semi_opaque' },
    );
  }
const soft = (width) => ({ brush: { type: 'soft', width } });
pull(
  [
    [0.5, -7.15, 0.3],
    [1, -7.12, 0.6],
    [1.5, -7.08, 0.2],
  ],
  11,
  { l: 0.82, a: 0.045, b: 0.035 },
  soft(11),
);
pull(
  [
    [0.15, -3.1, 0.25],
    [0.3, -3.35, 0.45],
    [0.42, -3.6, 0.2],
  ],
  20,
  { l: 0.94, a: 0.008, b: 0.03 },
  soft(20),
);
pull(
  [
    [0.25, -0.9, 0.2],
    [0.28, -1.6, 0.35],
    [0.28, -2.2, 0.15],
  ],
  16,
  { l: 0.92, a: 0.01, b: 0.034 },
  { ...soft(16), load: 0.2 },
);
