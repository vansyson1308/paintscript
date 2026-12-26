// Watercolor first: the whole sheet wetted, sky and far trees run in while it is wet,
// the pavilion held back as bare paper.
const { U, blob, silhouette } = helper('place')();
const W = canvas.width;
const sheet = [
  [-9, -9],
  [W + 9, -9],
  [W + 9, 820 * U],
  [-9, 820 * U],
];
wash({ area: sheet, load: 1, rough: 0 });
const wet = { keep: silhouette, bleed: 46 * U, bloom: 110 * U, pool: 0, uneven: 0.6, rough: 0.9 };
// light comes in low from the right
wash({
  area: sheet,
  keep: silhouette,
  color: '#f4c987',
  load: { from: [620 * U, 640 * U, 0.6], to: [420 * U, 150 * U, 0.04] },
  pool: 0,
  uneven: 0.4,
  bloom: 200 * U,
});
wash({
  area: [blob(330, 60, 420, 120, 0.4), blob(760, 130, 260, 90, 0.5)],
  ...wet,
  color: '#a9c6d6',
  charge: ['#d6c3cf', 0.15],
  load: 0.55,
});
wash({ area: [blob(560, 250, 200, 90, 0.5)], ...wet, color: '#f6c988', load: 0.3 });
// the far crowns, warm where the sun is in them
wash({
  area: [blob(120, 420, 230, 210, 0.45), blob(330, 330, 150, 120, 0.5)],
  ...wet,
  color: '#5f8068',
  charge: ['#c79a45', 0.4],
  load: 0.85,
});
wash({
  area: [blob(800, 400, 260, 190, 0.45), blob(650, 480, 170, 130, 0.5)],
  ...wet,
  color: '#7d8f5a',
  charge: ['#dfa03f', 0.55],
  load: 0.8,
});
wash({
  area: [blob(60, 560, 200, 130, 0.4), blob(930, 560, 180, 120, 0.4)],
  ...wet,
  color: '#35524f',
  charge: ['#5b4a6a', 0.35],
  load: 0.8,
});
wash({
  area: [blob(450, 640, 420, 60, 0.4)],
  ...wet,
  color: '#55705a',
  charge: ['#b98a48', 0.4],
  load: 0.6,
});
dry();
// crisp second washes: crowns with dried edges over the soft ones
const crisp = {
  keep: silhouette,
  edge: 1.2 * U,
  rough: 0.9,
  pool: 0.9,
  uneven: 0.8,
  bloom: 50 * U,
};
for (const [x, y, rx, ry, c, d] of [
  [70, 330, 130, 100, '#4f7464', '#b9964a'],
  [190, 470, 120, 80, '#3f6157', '#8a8a4a'],
  [905, 330, 150, 110, '#8a8a45', '#e0a03c'],
  [760, 470, 120, 70, '#6d7a48', '#d28f3a'],
  [330, 500, 90, 90, '#5c7a5c', '#c99a4a'],
])
  wash({
    area: Array.from({ length: 5 }, () =>
      blob(
        x + rand(-0.6, 0.6) * rx,
        y + rand(-0.6, 0.6) * ry,
        rx * rand(0.4, 0.75),
        ry * rand(0.4, 0.75),
        0.5,
      ),
    ),
    ...crisp,
    color: c,
    charge: [d, 0.45],
    load: 0.5,
  });
dry();
