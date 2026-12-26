// The long wall dissolving in the mist, the sunlit court, and one shadow that sets the building down.
const { M, U, W, ink, flow, sc, hold } = helper('studio')();
const { P, box } = sc;
const K = helper('khue')(sc),
  Y = helper('student')();
const own = M.lady ? [Y.dress, ...Y.arms, Y.legs, Y.hat, Y.head] : [];
const keep = hold([...K.all, ...own]);
const G = M.ground;
const B = M.wall; // how far behind the pavilion the wall stands
const wall = box({ x: 1, z: B + 0.2, w: 24, d: 0.4, y0: 0, y1: 2.5 });
const along = (h) => [0, 0.25, 0.5, 0.75, 1].map((u) => wall.front(u, h));
W(
  wall.face('front'),
  G.wall,
  { from: [0, wall.front(0.5, 2.5)[1], 0.3], to: [0, wall.front(0.5, 0)[1], 0.8] },
  { keep, edge: 1.8, charge: [G.wall2, 0.35], pool: 0.3 },
);
dry();
ink(along(2.51), 4.5, { lift: 0.35 });
ink(along(2.32), 2, { lift: 0.6 });
flow(G.cap, 0.36, { edge: 1.1 * U, keep });
// brick shows where the plaster has gone, and nowhere else
const bricks = [];
const [u0, h0, rows, n] = [0.3, 0.45, 8, 7];
for (let row = 0; row < rows; row++)
  for (let i = 0; i < n; i++) {
    const off = Math.abs(i - n / 2 + 0.5) / n + Math.abs(row - rows / 2 + 0.5) / rows;
    if (off + 0.9 * noise(i * 0.9 + u0 * 90, row * 0.9) > 0.42) continue;
    const u = u0 + (i + (row % 2) / 2 - n / 2) * 0.0112,
      h = h0 + row * 0.135;
    bricks.push(wall.rect('front', u, u + 0.0098 + rand(-0.0008, 0.0004), h, h + 0.1));
  }
W(bricks, G.brick, 0.17, { keep, step: 5, edge: 1.5, pool: 0.2, uneven: 0.8, bloom: 40 });
dry();
const yard = [P(-11, 0, M.wellZ), P(13, 0, M.wellZ), P(13, 0, B), P(-11, 0, B)];
W(yard, G.yard, 0.6, { keep, sink: 0.1, edge: 1.4 });
dry();
// sun from the front right: the shadow gathers under the floor, runs back to the left, and climbs the wall
W(
  [
    P(2.4, 0, -2.5),
    P(2.6, 0, 1.6),
    P(1.6, 0, B),
    P(-7.6, 0, B),
    P(-6.6, 0, 0.6),
    P(-2.6, 0, -2.75),
  ],
  M.shade,
  0.6,
  { keep, charge: [M.shade2, 0.4], edge: 2.2, pool: 0.3 },
);
W(
  [P(1.6, 0, B), P(0.8, 1.2, B), P(-6.4, 1.5, B), P(-7.6, 0, B)],
  M.shade,
  { from: [P(0, 0, B)[0], 0, 0.42], to: [P(-7.6, 0, B)[0], 0, 0.16] },
  { keep, edge: 14, pool: 0 },
);
dry();
for (const l of K.feet)
  ink([l.side(-0.3, 0.0), l.front(0, -0.02), l.front(1.1, -0.02)], 8, { lift: 0 });
flow(M.shade, 0.6, { edge: 2 * U, keep });
if (M.lady) {
  const q = Y.at;
  W(
    [
      q(0.2, 0.03),
      q(-0.1, 0.0),
      q(-0.7, 0.1),
      q(-1.5, 0.2),
      q(-1.45, 0.27),
      q(-0.6, 0.18),
      q(0.05, 0.1),
    ],
    M.shade,
    0.5,
    { keep: hold(own), edge: 1.6, step: 5 },
  );
}
dry();
