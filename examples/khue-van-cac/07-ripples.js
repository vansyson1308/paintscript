// Still water is never quite still: level touches carry the reflection sideways.
const { U, sc, LEVEL, WELL_Z, S, lerp } = helper('place')();
const W = canvas.width,
  H = canvas.height;
const edge = (x) => {
  let a = sc.point(-7.6, LEVEL, WELL_Z - 0.15);
  for (let i = 1; i < 28; i++) {
    const b = sc.point(-7.6 + i * 0.5, LEVEL, WELL_Z - 0.15);
    if (b[0] >= x) return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
    a = b;
  }
  return a[1];
};
const clampX = (x) => Math.max(1, Math.min(W - 2, x)),
  clampY = (y) => Math.max(1, Math.min(H - 2, y));
const N = 5200;
const touches = [];
for (let i = 0; i < N; i++) {
  const x = rand(-10, 1010) * U;
  const y0 = edge(x);
  const f = rand() ** 0.8;
  const y = lerp(y0 + 3 * U, H, f);
  const k = 0.35 + f; // nearer water moves in larger folds
  const shift =
    16 * k * noise(y / (7 * k * U), 3.3) * U + 7 * k * noise(x / (60 * U), y / (9 * U)) * U;
  const l = rand(10, 34) * k * U;
  touches.push([x, y, l, k, at(clampX(x + shift), clampY(y + rand(-2, 2) * U))]);
}
for (const [x, y, l, k, c] of touches)
  S(
    [
      [x - l / 2, y],
      [x, y + rand(-0.5, 0.5) * U],
      [x + l / 2, y],
    ],
    rand(1.8, 3.6) * k + 0.6,
    c,
    { type: 'flat', load: rand(0.6, 1), end: 'flick' },
  );
dry();
// the green of the well itself, floated over
const pool = [
  [-9, edge(0)],
  ...Array.from({ length: 11 }, (_, i) => [i * 100 * U, edge(i * 100 * U)]),
  [W + 9, H + 9],
  [-9, H + 9],
];
wash({
  area: pool,
  color: '#6f8a68',
  load: { from: [0, edge(500 * U), 0.4], to: [0, H, 0.35] },
  pool: 0,
  uneven: 0.6,
  bloom: 160 * U,
  rough: 0,
});
dry();
