// The well. The same pavilion is painted again upside down where still water shows it.
const { U, sc, LEVEL, WELL_Z, px, blob, coat } = helper('place')();
const W = canvas.width,
  H = canvas.height;
const water = sc.inWater(LEVEL);
const shore = Array.from({ length: 14 }, (_, i) => sc.point(-7.6 + i, LEVEL, WELL_Z - 0.15));
const pool = [[-9, shore[0][1]], ...shore, [W + 9, shore[13][1]], [W + 9, H + 9], [-9, H + 9]];
const top = shore[6][1];
// sky and crowns, upside down, run together wet
wash({ area: pool, load: 1, rough: 0 });
const wet = { bleed: 40 * U, bloom: 120 * U, pool: 0, uneven: 0.6, rough: 0.8 };
wash({
  area: pool,
  color: '#b4c4b4',
  load: { from: [0, top, 0.95], to: [0, H, 0.6] },
  pool: 0,
  uneven: 0.4,
  bloom: 200 * U,
  rough: 0,
});
wash({
  area: [blob(90, 1130, 190, 260, 0.35), blob(260, 1000, 180, 110, 0.4)],
  ...wet,
  color: '#4a6b58',
  charge: ['#97834a', 0.35],
  load: 0.9,
});
wash({
  area: [blob(890, 1120, 190, 270, 0.35), blob(740, 980, 200, 110, 0.4)],
  ...wet,
  color: '#8a8450',
  charge: ['#d9a044', 0.55],
  load: 0.9,
});
wash({ area: [blob(500, 950, 520, 70, 0.3)], ...wet, color: '#7a7355', load: 0.7 });
wash({ area: [blob(520, 1360, 300, 90, 0.4)], ...wet, color: '#e9c98c', load: 0.35 });
dry();
const deep = (c) => mix([c, 1], ['#86785a', 0.25]);
// trunks
for (const [x, w, c] of [
  [52, 30, '#2f3434'],
  [980, 30, '#5c4c3c'],
])
  coat(
    px([
      [x - w / 2, 900],
      [x + w / 2, 900],
      [x + w * 0.4, 1240],
      [x - w * 0.2, 1240],
    ]),
    1.57,
    12,
    () => c,
    { length: 80 },
  );
dry();
helper('pavilion')(water, { tone: deep, far: true });
helper('wellside')(water, { tone: deep, far: true });
