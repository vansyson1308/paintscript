/**
 * Features kit: a passage that saves one helper, `features`, for drawing the eyes, brows,
 * nose, and mouth one part at a time over a head. Run it after kits/head.js:
 *
 *   paintscript run kits/head.js kits/features.js kits/toward.js sitter.js --out portrait.png
 *
 * Every part is written in one frame that a picture and a painting share: centimeters from
 * the point between the pupils, with the pupils level and `apart` from each other. Turn and
 * scale a picture the same way and a part traced on it lands on the painted head, so each part
 * can be measured, redrawn, and judged alone. The nose and mouth hang from their own middles,
 * which move with the turn of the head.
 *
 *   const f = helper('features')(h);          // h from helper('head')
 *   const spot = f.on(700, 900);              // { x, y, nose, mouth }: where a canvas point lies
 *   const eye = f.eye({ iris: 0.55 });        // the shape of a part; every number has a default
 *   const { ball, iris, lash } = eye(spot);   // how much of each piece lies there, 0 to 1
 *   for (const path of f.brow().hairs(200)) stroke({ path, brush: 'rigger', color: '#2a1d18' });
 *
 * It lays no paint and holds no color. Lines are lists of [x, y] knots from the nose outward for
 * eyes and brows, and from corner to corner for the mouth; both eyes and both brows share
 * one drawing, mirrored.
 */
helper('features', (h, options = {}) => {
  const {
    /** Centimeters between the pupils in the frame. */
    apart = 6,
    /** The pupils, the nose, and the mouth on the head, in its own front coordinates. */
    pupil = [3.1, 0],
    nose: noseAt = [0, -4],
    mouth: mouthAt = [0, -6.9],
  } = options;
  if (!(typeof h?.point === 'function'))
    throw new TypeError("features(): pass helper('head')'s head");
  if (!(apart > 0)) throw new RangeError('features(): apart must be positive');

  const unit = (v) => Math.max(0, Math.min(1, v));
  /** 0 at a, 1 at b, smooth between; a may be the larger. */
  const step = (a, b, v) => {
    const t = unit((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const bell = (v, width) => Math.exp(-((v / width) ** 2));
  /** A smooth line through knots sorted by x, straight on past the ends. */
  const line = (knots) => {
    const n = knots.length;
    if (!(n > 1)) throw new RangeError('features(): a line needs two knots or more');
    for (let i = 1; i < n; i++)
      if (!(knots[i][0] > knots[i - 1][0]))
        throw new RangeError('features(): knots must run from left to right');
    const rise = (i, j) => (knots[j][1] - knots[i][1]) / (knots[j][0] - knots[i][0]);
    const slope = (i) => rise(Math.max(0, i - 1), Math.min(n - 1, i + 1));
    return (x) => {
      if (x <= knots[0][0]) return knots[0][1] + rise(0, 1) * (x - knots[0][0]);
      if (x >= knots[n - 1][0]) return knots[n - 1][1] + rise(n - 2, n - 1) * (x - knots[n - 1][0]);
      let i = 1;
      while (x > knots[i][0]) i++;
      const w = knots[i][0] - knots[i - 1][0];
      const t = (x - knots[i - 1][0]) / w;
      return (
        knots[i - 1][1] * (1 + 2 * t) * (1 - t) ** 2 +
        slope(i - 1) * w * t * (1 - t) ** 2 +
        knots[i][1] * t * t * (3 - 2 * t) +
        slope(i) * w * t * t * (t - 1)
      );
    };
  };

  // the frame: x along the line of the pupils, y up from it
  const [lx, ly] = h.point(-pupil[0], pupil[1]);
  const [rx, ry] = h.point(pupil[0], pupil[1]);
  const [ux, uy] = [(rx - lx) / apart, (ry - ly) / apart];
  const [mx, my] = [(lx + rx) / 2, (ly + ry) / 2];
  const size = ux * ux + uy * uy;
  if (!(size > 0)) throw new RangeError('features(): the pupils fall on one spot');
  const place = (X, Y) => {
    const [a, b] = [X - mx, Y - my];
    return [(a * ux + b * uy) / size, (a * uy - b * ux) / size];
  };
  const [noseX] = place(...h.point(...noseAt));
  const [mouthX] = place(...h.point(...mouthAt));
  /** Where a canvas point lies in the frame; `nose` and `mouth` are x from their own middles. */
  const on = (X, Y) => {
    const [x, y] = place(X, Y);
    return { x, y, nose: x - noseX, mouth: x - mouthX };
  };
  // 1/64 px steps, so the last bit of a sine never decides which pixel a point falls in
  const snap = (v) => Math.round(v * 64) / 64;
  const back = (x, y) => [snap(mx + x * ux + y * uy), snap(my + x * uy - y * ux)];
  /** The canvas point of a place in the frame; `from` hangs it from the 'nose' or the 'mouth'. */
  const point = (x, y, from) =>
    back(x + (from === 'nose' ? noseX : from === 'mouth' ? mouthX : 0), y);
  const trace = (path, from) => path.map(([x, y]) => point(x, y, from));

  /** One drawing for both eyes: lids, ball, lashes, and the fold of the upper lid. */
  const eye = (shape = {}) => {
    const {
      upper = [
        [1.6, -0.2],
        [2.1, 0.2],
        [2.6, 0.42],
        [3.1, 0.48],
        [3.6, 0.38],
        [4.1, 0.12],
        [4.4, -0.05],
      ],
      lower = [
        [1.6, -0.2],
        [2.2, -0.36],
        [3, -0.45],
        [3.7, -0.34],
        [4.4, -0.05],
      ],
      /** Radius of the iris, and where the gaze puts it. */
      iris: r = 0.56,
      gaze = [0, 0.02],
      /** Middle of the reflected window and its half width and height, in iris radii. One lamp
       * lights both eyes, so it is never mirrored. */
      window: [wx, wy, ww, wh] = [-0.1, 0.42, 0.42, 0.24],
      /** Lash line at its fullest, and the gap from it up to the fold. */
      lash: thick = 0.09,
      fold: gap = 0.22,
      /** How far a border runs from nothing to all. */
      soft = 0.05,
    } = shape;
    const [up, lo] = [line(upper), line(lower)];
    const [from, to] = [upper[0][0], upper[upper.length - 1][0]];
    return ({ x, y }) => {
      const out = Math.abs(x);
      const u = (out - from) / (to - from);
      const top = up(Math.max(from, Math.min(to + 0.4, out)));
      const bottom = lo(Math.max(from, Math.min(to, out)));
      const along = step(0, 0.05, u) * step(1.02, 0.97, u);
      const open = along * step(-soft, soft, top - y) * step(-soft, soft, y - bottom);
      const cx = Math.sign(x) * (apart / 2) + gaze[0];
      const away = Math.sqrt((x - cx) ** 2 + (y - gaze[1]) ** 2);
      const disc = step(r + soft * 0.8, r - soft * 0.8, away);
      const [dx, dy] = [(x - cx) / r - wx, (y - gaze[1]) / r - wy];
      const full = thick * (0.35 + 0.65 * step(0.15, 0.8, u));
      const crease = y - top - gap * (0.35 + 0.65 * step(0, 0.42, u));
      return {
        /** The opening, and the iris and pupil within it. */
        ball: open,
        iris: open * disc,
        pupil: open * step(r * 0.45, r * 0.33, away),
        /** The dark rim of the iris, and the light that gathers low in it. */
        rim: open * disc * step(r * 0.68, r * 0.98, away),
        glow: open * disc * step(0.2, 0.75, unit((gaze[1] - y) / r)),
        /** What the wet ball mirrors: a dim window high in the iris, and the lamp itself, small
         * and bright on its lower edge. */
        window:
          open *
          disc *
          step(ww * 1.25, ww * 0.75, Math.abs(dx)) *
          step(wh * 1.4, wh * 0.6, Math.abs(dy)),
        spark: open * disc * step(0.24, 0.14, Math.sqrt(dx ** 2 + (dy + wh) ** 2)),
        /** Shade the upper lid drops on the ball, and the pink corner by the nose. */
        shade: open * step(0.3, 0.02, top - y),
        corner: open * step(0.16, 0.04, u),
        lash:
          step(full, full * 0.45, Math.abs(y - top - full * 0.3)) *
          step(-0.02, 0.1, u) *
          step(1.12, 0.96, u),
        fold:
          (crease > 0 ? bell(crease, 0.09) : bell(crease, 0.045)) *
          step(0.02, 0.24, u) *
          step(1.1, 0.8, u),
        lowerRim: bell(y - bottom, 0.045) * step(0.1, 0.35, u) * step(1.04, 0.92, u),
      };
    };
  };

  /** One drawing for both brows: a density, the way the hairs lie, and the hairs. */
  const brow = (shape = {}) => {
    const {
      top = [
        [1, 1.9],
        [2.2, 2.25],
        [3.6, 2.45],
        [4.6, 2.2],
        [5.5, 1.5],
      ],
      bottom = [
        [1, 1.55],
        [2.2, 1.55],
        [3.6, 1.7],
        [4.6, 1.65],
        [5.5, 1.35],
      ],
      /** Angle of the hairs off the outward line, in radians, by the nose and at the tail. */
      rise = [1.1, -0.45],
      /** Share of the thickness over which each border fades. */
      soft = 0.25,
    } = shape;
    const [hi, low] = [line(top), line(bottom)];
    const [from, to] = [top[0][0], top[top.length - 1][0]];
    const density = ({ x, y }) => {
      const out = Math.abs(x);
      const u = (out - from) / (to - from);
      if (u < -0.05 || u > 1.05) return 0;
      const v = (y - low(out)) / Math.max(0.05, hi(out) - low(out));
      // thin by the nose, full in the middle, pointed at the tail
      return (
        step(-soft * 0.7, soft, v) *
        step(1 + soft, 1 - soft * 1.3, v) *
        step(-0.05, 0.3, u) *
        step(1.05, 0.95, u)
      );
    };
    const way = ({ x, y }) => {
      const out = Math.abs(x);
      const u = unit((out - from) / (to - from));
      const v = unit((y - low(out)) / Math.max(0.05, hi(out) - low(out)));
      // the upper hairs come down and the lower ones go up, so they meet in a ridge
      return rise[0] * (1 - u) ** 1.5 + rise[1] * step(0.5, 0.95, u) + 0.25 - (v - 0.5) * 0.5;
    };
    /** `count` hairs over both brows as [x, y, pressure] paths, root to tip. */
    const hairs = (count, { length = 0.4 } = {}) => {
      const paths = [];
      for (let i = 0; paths.length < count && i < count * 60; i++) {
        const side = paths.length % 2 ? 1 : -1;
        const x = side * rand(from, to);
        const y = rand(low(Math.abs(x)) - 0.15, hi(Math.abs(x)) + 0.15);
        if (rand() > density({ x, y })) continue;
        const a = way({ x, y }) + rand(-0.15, 0.15);
        const long = length * rand(0.6, 1.1);
        paths.push(
          [0, 1, 2, 3, 4].map((j) => {
            const t = (j / 4) * long;
            const b = a - 0.4 * t;
            const [X, Y] = point(x + side * Math.cos(b) * t, y + Math.sin(b) * t);
            return [X, Y, [0.45, 0.6, 0.5, 0.3, 0.1][j]];
          }),
        );
      }
      return paths;
    };
    return Object.assign(density, { way, hairs });
  };

  /** The lips between three lines, each from the left corner to the right one. */
  const mouth = (shape = {}) => {
    const {
      top = [
        [-2.3, -6.9],
        [-1.3, -6.4],
        [-0.45, -6.15],
        [0, -6.25],
        [0.45, -6.15],
        [1.3, -6.4],
        [2.3, -6.9],
      ],
      parting = [
        [-2.3, -6.9],
        [-1.2, -6.75],
        [0, -6.8],
        [1.2, -6.75],
        [2.3, -6.9],
      ],
      bottom = [
        [-2.3, -6.9],
        [-1.2, -7.45],
        [0, -7.65],
        [1.2, -7.45],
        [2.3, -6.9],
      ],
      soft = 0.09,
    } = shape;
    const [hi, mid, low] = [line(top), line(parting), line(bottom)];
    const [from, to] = [parting[0][0], parting[parting.length - 1][0]];
    const at = ({ mouth: x, y }) => {
      const ends = step(from - 0.05, from + 0.15, x) * step(to + 0.05, to - 0.15, x);
      const [t, m, b] = [hi(x), mid(x), low(x)];
      const corner = Math.min(Math.abs(x - from), Math.abs(x - to));
      return {
        upperLip: ends * step(-soft, soft, t - y) * step(-0.03, 0.03, y - m),
        lowerLip: ends * step(-0.03, 0.03, m - y) * step(-soft, soft, y - b),
        /** The dark between the lips, heavier at the corners. */
        parting: ends * bell(y - m, 0.04 + 0.04 * bell(corner, 0.3)),
        corner: bell(corner, 0.25) * bell(y - mid(x < 0 ? from : to), 0.2),
        /** The shadow the lower lip throws on the chin. */
        under: bell(y - low(0) + 0.3, 0.2) * bell(x, (to - from) * 0.24),
      };
    };
    /** The parting as one path, for a last long stroke. */
    const path = (count = 24) =>
      trace(
        Array.from({ length: count + 1 }, (_, i) => {
          const x = from + ((to - from) * i) / count;
          return [x, mid(x)];
        }),
        'mouth',
      );
    return Object.assign(at, { path });
  };

  /** The ball of the nose, its wings, and the nostrils. */
  const nose = (shape = {}) => {
    const {
      /** The fold round the back of a wing, from above it down and under. */
      wing = [
        [1.25, -3.3],
        [1.65, -3.6],
        [1.75, -4],
        [1.6, -4.35],
        [1.2, -4.5],
      ],
      ball = [0, -3.2, 0.55],
      nostril = [0.85, -4.05, 0.45],
      floor = -4.5,
    } = shape;
    if (!(wing.length > 1)) throw new RangeError('features(): a wing needs two knots or more');
    /** Distance to the fold, and how far along it, 0 to 1. */
    const toWing = (x, y) => {
      let [best, along] = [Infinity, 0];
      for (let i = 1; i < wing.length; i++) {
        const [[ax, ay], [bx, by]] = [wing[i - 1], wing[i]];
        const [dx, dy] = [bx - ax, by - ay];
        const t = unit(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
        const d = Math.sqrt((x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
        if (d < best) [best, along] = [d, (i - 1 + t) / (wing.length - 1)];
      }
      return [best, along];
    };
    return ({ nose: x, y }) => {
      const out = Math.abs(x);
      const [d, s] = toWing(out, y);
      const t = (out - nostril[0]) / nostril[2];
      const roof = nostril[1] + 0.1 - 0.2 * t * t;
      return {
        ball: bell(x - ball[0], ball[2]) * bell(y - ball[1], ball[2]),
        /** Lost at the top of the wing, clear behind it. */
        wing: bell(d, 0.13) * step(-0.05, 0.45, s),
        nostril:
          step(-0.05, 0.07, roof - y) *
          step(-0.08, 0.08, y - nostril[1] + 0.2) *
          step(1.05, 0.75, Math.abs(t)),
        under: bell(y - floor, 0.15) * bell(out, 0.65),
      };
    };
  };

  return { on, point, trace, eye, brow, mouth, nose };
});
