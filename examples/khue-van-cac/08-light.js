// Last: the well's edge, two students in white, falling leaves, and light on the water.
const { U, sc, LEVEL, WELL_Z, S, pick, lerp, px } = helper('place')();
const W = canvas.width,
  H = canvas.height;
// two graduates in white áo dài
const lady = (x, z, turn, hat) => {
  const [fx, fy] = sc.point(x, 0, z),
    m = sc.pxPerMeter(x, z) / U;
  const q = (a, h) => [fx + turn * a * m * U, fy - h * m * U];
  const lit = ['#fffaf0', '#fdf3df', '#fbf0dc'],
    dim = ['#c3b6c4', '#d3c6cd'];
  const R = { type: 'round', end: 'stop' };
  S([q(-0.03, 0.95), q(-0.07, 0.5), q(-0.1, 0.1)], 13, pick(lit), R);
  S([q(0.05, 0.95), q(0.07, 0.5), q(0.08, 0.1)], 12, pick(lit), R);
  S([q(0, 1.27), q(0, 1.1)], 15, pick(lit), R);
  S([q(0, 1.1), q(0, 0.92)], 12, pick(lit), R);
  S([q(-0.1, 1.24), q(-0.08, 1.0), q(-0.13, 0.4)], 4, pick(dim), R);
  S([q(0.0, 0.9), q(0.0, 0.2)], 1.8, pick(dim), R);
  S([q(0.09, 1.25), q(0.15, 1.03), q(0.06, 0.92)], 4.6, pick(lit), R);
  S([q(0.09, 0.98), q(0.07, 0.92)], 1.4, pick(dim), R);
  S([q(0.01, 1.3), q(0.015, 1.4)], 5, '#d8a583', R);
  S([q(0.035, 1.47)], 11, '#e6b592', R);
  S([q(-0.0, 1.55), q(-0.05, 1.42), q(-0.08, 1.15), q(-0.07, 0.92)], 7, '#2b2129', {
    type: 'round',
    end: 'taper',
  });
  S([q(0.06, 1.55), q(0, 1.56), q(-0.05, 1.48)], 5, '#34272d', R);
  if (hat) {
    dry();
    const [a, b, c] = [q(-0.2, 1.47), q(0.02, 1.72), q(0.22, 1.51)];
    for (let i = 0; i <= 12; i++)
      S(
        [[lerp(a[0], c[0], i / 12), lerp(a[1], c[1], i / 12)], b],
        3,
        pick(i < 4 ? ['#d9bd88', '#cdb07e'] : ['#f0dcae', '#e6cd98', '#f8e9c4']),
        { type: 'round', end: 'taper' },
      );
    S([a, c], 2, '#a98a5c', R);
    S([b, c], 1.6, '#fff4d6', R);
  }
};
lady(1.6, -5.0, -1, false);
lady(0.98, -5.25, 1, true);
dry();
helper('wellside')(sc);
// where wall meets water
const shore = Array.from({ length: 27 }, (_, i) => sc.point(-7.6 + i * 0.5, LEVEL, WELL_Z - 0.15));
S(shore, 4, '#2c3a33', { end: 'stop', type: 'round' });
S(
  shore.map(([x, y]) => [x, y + 3 * U]),
  1.4,
  '#b7c3a0',
  { end: 'stop', type: 'round', contact: 0.4 },
);
// yellow leaves, falling and afloat
for (let i = 0; i < 18; i++) {
  const x = rand(420, 1000),
    y = rand(120, 800),
    a = rand(0, 6.28),
    l = rand(3, 7);
  S(
    px([
      [x, y],
      [x + l * Math.cos(a), y + l * Math.sin(a)],
    ]),
    rand(2.4, 4.6),
    pick(['#f6c14a', '#f0a53a', '#ffdc82', '#d98434']),
    { type: 'round', end: 'flick' },
  );
}
for (let i = 0; i < 90; i++) {
  const f = rand() ** 1.3,
    x = lerp(1000, 100, rand() ** 1.6) + 40 * noise(i, 2),
    y = lerp(915, 1400, f),
    k = 0.5 + f * 1.1;
  const l = rand(4, 8) * k;
  S(
    px([
      [x, y + 1.6 * k],
      [x + l, y + 1.8 * k],
    ]),
    1.8 * k,
    '#4a5440',
    { type: 'round', load: 0.4 },
  );
  S(
    px([
      [x, y],
      [x + l, y + rand(-1, 1) * k],
    ]),
    2.3 * k,
    pick(['#e9a93a', '#f6c65a', '#c97f34', '#dcb85a']),
    { type: 'round', end: 'flick' },
  );
}
// light on the water, along one path
for (let i = 0; i < 60; i++) {
  const f = rand(),
    y = lerp(930, 1405, f),
    x = lerp(800, 760, f) + (90 + 60 * f) * (rand() + rand() - 1);
  const l = rand(6, 22) * (0.5 + f);
  S(
    px([
      [x - l / 2, y],
      [x + l / 2, y],
    ]),
    rand(0.8, 1.7) * (0.6 + 0.6 * f),
    pick(['#f3e2b4', '#ecd08e', '#d9c58c']),
    { type: 'round', end: 'flick', load: rand(0.5, 1) },
  );
}
