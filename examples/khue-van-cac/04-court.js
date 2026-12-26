// The long wall dissolving in the mist, the sunlit court, and one shadow that sets the building down.
const { M, U, W, ink, flow, sc, hold } = helper('studio')();
const { P, box } = sc;
const K = helper('khue')(sc),
  Y = helper('student')();
const own = M.lady ? [Y.dress, Y.legs, Y.hat, Y.head] : [];
const keep = hold([...K.all, ...own]);
const G = M.ground;
const walls = [[-9, 11]].map(([x0, x1]) =>
  box({ x: (x0 + x1) / 2, z: 0.2, w: x1 - x0, d: 0.4, y0: 0, y1: 2.35 }),
);
const top = walls[0].front(0.5, 2.35)[1],
  foot = walls[0].front(0.5, 0)[1];
W(
  walls.map((w) => w.face('front')),
  G.wall,
  { from: [0, top, 0.25], to: [0, foot, 0.8] },
  { keep, edge: 2.4, charge: [G.wall2, 0.35], pool: 0.3 },
);
dry();
walls.forEach((w) => {
  ink([w.front(0, 2.36), w.front(0.5, 2.36), w.front(1, 2.36)], 4.5, { lift: 0.5 });
  flow(G.cap, 0.3, { edge: 1.6 * U, keep });
});
dry();
const yard = [P(-9, 0, M.wellZ), P(11, 0, M.wellZ), P(11, 0, 0), P(-9, 0, 0)];
W(yard, G.yard, 0.6, { keep, sink: 0.1, edge: 1.6 });
dry();
// sun from the front right: the shadow gathers under the floor and runs back to the left, up the wall
const s1 = [
  P(2.35, 0, -2.5),
  P(2.5, 0, -0.2),
  P(2.3, 0, 0),
  P(-5.9, 0, 0),
  P(-6.2, 0, -0.5),
  P(-5.6, 0, -1.3),
  P(-4.2, 0, -2.1),
  P(-2.6, 0, -2.75),
];
W(s1, M.shade, 0.62, { keep, charge: [M.shade2, 0.4], edge: 2.2, pool: 0.3 });
W(
  [P(2.3, 0, 0), P(1.6, 0.9, 0), P(-2.4, 1.6, 0), P(-4.6, 1.6, 0), P(-6.1, 0, 0)],
  M.shade,
  { from: [P(-2.4, 0, 0)[0], 0, 0.36], to: [P(-6, 0, 0)[0], 0, 0.1] },
  { keep, edge: 26, pool: 0 },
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
