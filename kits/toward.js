/**
 * Toward kit: a passage that saves one helper, `toward`, which paints the canvas toward
 * a picture the script has in mind. Run it before the passages that use it:
 *
 *   paintscript run kits/head.js kits/toward.js sitter.js --out portrait.png
 *
 * The picture is a function: `want(x, y)` gives the color to reach at a canvas point as
 * OKLab [l, a, b], or null to leave that point alone. One call is one brush size. It reads
 * the painting back with at(), and where it is still off, lays one stroke: along the form,
 * as far as the color holds, in the color wanted there. Go from a big brush to a small
 * one with a tighter tolerance each time, and the small strokes land only where they earn
 * their place: big planes stay big, and detail gathers at the eyes.
 *
 *   const lay = helper('toward');
 *   lay(want, { width: 90, tolerance: 0.05 });
 *   dry();
 *   lay(want, { width: 24, tolerance: 0.035, region: { x: 400, y: 500, w: 600, h: 800 } });
 */
helper('toward', (want, options) => {
  const {
    width,
    region = { x: 0, y: 0, w: canvas.width, h: canvas.height },
    /** OKLab distance the painting may be off before a stroke is worth laying: a number, or (x, y) => number. */
    tolerance = 0.045,
    /** Shortest and longest stroke, in brush widths. */
    length = [1.2, 5],
    /** How far the wanted color may drift along one stroke. */
    drift = 0.05,
    /** How far it may differ under the side of the brush: lower keeps edges cleaner. */
    hold = 0.11,
    /** Direction of the brush at a point, radians; undefined where the color decides. */
    flow = () => undefined,
    /** How much a stroke's color strays, in lightness and in hue: broken color. */
    vary = [0.012, 0.006],
    brush = { type: 'filbert', stiffness: 0.5 },
    /** Distance between tries, in brush widths. */
    spacing = 0.55,
    pressure = 0.75,
    ...paint
  } = options;
  if (!(width > 0)) throw new RangeError('toward(): width must be above 0');

  const far = (p, q) => Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
  const painted = (x, y) => {
    const { l, a, b } = at(x, y).oklab;
    return [l, a, b];
  };
  /** Which way to pull the brush: the way asked, or along the band where the color changes least. */
  const heading = (x, y, w) => {
    const asked = flow(x, y);
    if (asked !== undefined) return asked;
    const here = want(x, y);
    if (!here) return undefined;
    const off = (dx, dy) => want(x + dx * w, y + dy * w) ?? here;
    const [e, f, n, o] = [off(0.6, 0), off(-0.6, 0), off(0, 0.6), off(0, -0.6)];
    let [xx, xy, yy] = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const gx = e[i] - f[i];
      const gy = n[i] - o[i];
      xx += gx * gx;
      xy += gx * gy;
      yy += gy * gy;
    }
    // too even to say: the caller picks
    if (xx + yy < 1e-5) return undefined;
    return 0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2;
  };
  /** Points from (x, y) one way while the color holds. */
  const walk = (x, y, w, color, angle, reach) => {
    const points = [];
    let dir = angle;
    let [px, py] = [x, y];
    for (let gone = w * 0.5; gone <= reach; gone += w * 0.5) {
      px += Math.cos(dir) * w * 0.5;
      py += Math.sin(dir) * w * 0.5;
      const c = want(px, py);
      if (!c || far(c, color) > drift) break;
      points.push([px, py]);
      let next = heading(px, py, w);
      if (next === undefined) continue;
      if (Math.cos(next - dir) < 0) next += Math.PI;
      const bend = Math.atan2(Math.sin(next - dir), Math.cos(next - dir));
      if (Math.abs(bend) > 1) break;
      dir += bend * 0.6;
    }
    return points;
  };

  const gap = width * spacing;
  const spots = [];
  for (let y = region.y + gap / 2; y < region.y + region.h; y += gap)
    for (let x = region.x + gap / 2; x < region.x + region.w; x += gap)
      spots.push([x + rand(-0.5, 0.5) * gap, y + rand(-0.5, 0.5) * gap]);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rand(i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }

  let laid = 0;
  for (const [x, y] of spots) {
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) continue;
    const color = want(x, y);
    if (!color) continue;
    const off = typeof tolerance === 'function' ? tolerance(x, y) : tolerance;
    if (far(painted(x, y), color) < off) continue;
    const angle = heading(x, y, width) ?? noise(x / (width * 6), y / (width * 6)) * 2.4;
    // a brush that would run over an edge, or could only dab, is swapped for a narrower one, or waits
    let w = 0;
    let path;
    for (const share of [1, 0.62, 0.4]) {
      const v = width * share;
      const nx = -Math.sin(angle) * v * 0.42;
      const ny = Math.cos(angle) * v * 0.42;
      if (![want(x + nx, y + ny), want(x - nx, y - ny)].every((c) => c && far(c, color) < hold))
        continue;
      const reach = v * rand(length[0], length[1]) * 0.5;
      path = [
        ...walk(x, y, v, color, angle + Math.PI, reach).reverse(),
        [x, y],
        ...walk(x, y, v, color, angle, reach),
      ];
      if (path.length < 3) continue;
      w = v;
      break;
    }
    if (w === 0) continue;
    const warm = rand(-1, 1) * vary[1];
    const n = path.length - 1;
    stroke({
      path: path.map(([px, py], i) => [
        px,
        py,
        Math.min(1, pressure * (0.75 + 0.5 * Math.sin((Math.PI * (i + 0.6)) / (n + 1.2)))),
      ]),
      brush: { ...brush, width: w },
      color: { l: color[0] + rand(-1, 1) * vary[0], a: color[1] + warm * 0.6, b: color[2] + warm },
      ...paint,
    });
    laid++;
  }
  return laid;
});
