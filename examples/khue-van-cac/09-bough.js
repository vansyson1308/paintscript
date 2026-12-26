// Nearest: one bough reaching in from the upper left, its leaves touch by touch, dark over light.
const { M, U, leaves, pick, lerp, bend } = helper('studio')();
const B = M.bough;
const mass = (w, bleed) =>
  wash({
    area: w.at.flatMap((a) => leaves(...a)),
    color: w.c,
    charge: w.d,
    load: w.l,
    edge: 0.7 * U,
    bleed: bleed * U,
    rough: 0.4,
    pool: 0.4,
    uneven: 0.2,
    bloom: 150 * U,
    grain: 0.16,
  });
for (const w of B.under) {
  mass(w, 16);
  if (w.dry) dry();
}
dry();
// the wood in body colour over the pale leaves, the dark leaves over the wood
for (const [pts, w0, w1] of B.wood) {
  const c = bend(
    pts.map(([x, y]) => [x * U, y * U]),
    6,
  );
  const limb = (shift, k, color, o) =>
    stroke({
      path: c.map(([x, y], i) => {
        const t = i / (c.length - 1),
          p = lerp(1, w1 / w0, t) * (0.9 + 0.22 * noise(i / 2.5, w0));
        return [x, y + shift * p * w0 * U, Math.max(0.05, Math.min(1, p * (t > 0.9 ? 0.6 : 1)))];
      }),
      brush: { type: 'round', width: Math.max(1, w0 * k * U), streak: 0.8, splay: 0.15 },
      color,
      load: 0.9,
      thinner: 0.35,
      relief: 0.1,
      end: 'taper',
      ...o,
    });
  limb(0, 1.2, B.bark);
  limb(0.24, 0.62, B.barkDark, { load: 0.6 });
}
dry();
for (const w of B.over) {
  mass(w, 8);
  dry();
}
// a few yellow ones: on the bough, in the air, on the water
for (const [x, y, n, flat] of M.fall)
  for (let i = 0; i < n; i++) {
    const px = (x + rand(-90, 90)) * U,
      py = (y + rand(-45, 45) * (flat ? 0.5 : 1)) * U,
      th = rand(-1.1, 1.1),
      l = rand(9, 19),
      dx = l * Math.cos(th) * U,
      dy = l * Math.sin(th) * (flat ? 0.12 : 1) * U;
    stroke({
      path: [
        [px, py, 0.08],
        [px + dx * 0.45, py + dy * 0.45 - 0.8 * U, 0.95],
        [px + dx, py + dy, 0.05],
      ],
      brush: { type: 'round', width: rand(5, 9) * U * (flat ? 0.7 : 1), streak: 0.9 },
      color: pick(['#d9ab4a', '#c98a3a', '#e3c069']),
      load: 0.6,
      thinner: 0.35,
      end: 'taper',
    });
  }
dry();
