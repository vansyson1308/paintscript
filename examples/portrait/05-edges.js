/**
 * Passage 5: the contour. Air is laid up to the flesh in long strokes and the flesh back
 * over it while wet, then a clean soft brush loses some of the edge.
 */
const { h, want } = helper('sitter')();
const trace = (names, keep, out, into, lose) => {
  for (const path of h.outline(names).slice(0, 2)) {
    const n = path.length;
    const normal = (i) => {
      const a = path[(i + n - 2) % n];
      const b = path[(i + 2) % n];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const m = Math.sqrt(dx * dx + dy * dy) || 1;
      return [-dy / m, dx / m];
    };
    let i = 0;
    while (i < n) {
      const length = Math.floor(rand(9, 20));
      const middle = (i + (length >> 1)) % n;
      const [x, y] = path[middle];
      const [nx, ny] = normal(middle);
      const pull = (off, width, color, options) => {
        const points = [];
        for (let j = 0; j <= length; j += 2) {
          const [ax, ay] = path[(i + j) % n];
          const [bx, by] = normal((i + j) % n);
          points.push([
            ax + bx * off,
            ay + by * off,
            0.35 + 0.45 * Math.sin((Math.PI * (j + 1)) / (length + 2)),
          ]);
        }
        const paint = color
          ? { color: { l: color[0] + rand(-0.012, 0.012), a: color[1], b: color[2] } }
          : {};
        stroke({
          path: points,
          brush: { type: 'filbert', width, stiffness: 0.4 },
          load: 0.4,
          ...paint,
          ...options,
        });
      };
      if (keep(x, y)) {
        const air = want(x + nx * out, y + ny * out);
        const flesh = want(x - nx * into * 0.8, y - ny * into * 0.8);
        pull(out * 0.5 + 1, out, air);
        pull(1 - into * 0.5, into, flesh);
        if (rand() < lose) pull(0, 18, null, { brush: { type: 'soft', width: 18 }, pressure: 0.5 });
      }
      i += Math.max(4, length - 4);
    }
  }
};
// what the cloth pass scattered past the shoulder goes back under the air
helper('toward')((x, y) => (h.at(x, y) ? null : want(x, y)), {
  width: 24,
  tolerance: 0.035,
  load: 0.5,
  hold: 0.2,
  region: { x: 0, y: 1250, w: 1500, h: 500 },
});
const nearHair = (x, y) =>
  [
    [26, 0],
    [-26, 0],
    [0, 26],
    [0, -26],
  ].some(([dx, dy]) => h.at(x + dx, y + dy)?.part === 'hair');
trace(
  ['collar', 'cloth'],
  (x, y) => y < 1900 && (x < 240 || x > 1130 ? y > 1500 : y > 1625) && x > 20 && x < 1480,
  18,
  22,
  0.4,
);
trace(['face', 'ear', 'neck'], (x, y) => y < 1400 && !nearHair(x, y), 22, 14, 0.4);
dry();
