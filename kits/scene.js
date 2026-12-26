/**
 * Scene kit: a passage that saves one helper, `scene`, for painting buildings in true
 * perspective. Run it before the passages that use it:
 *
 *   paintscript run kits/scene.js wall.js roof.js --out painting.png
 *
 * It lays no paint. It turns blocks measured in meters into outlines and rows of path
 * points on the canvas; which brush, color, and wash go on them stays with the script.
 *
 *   const sc = helper('scene')({ x: 600, y: 800, scale: 78, distance: 26, eye: 3, turn: 0.5 });
 *   const hall = sc.box({ w: 6, d: 4, y0: 0, y1: 3 });
 *   wash({ area: hall.face('front'), color: '#d8b98a' });
 *   for (const row of sc.rows(hall.face('side'), Math.PI / 2, 8))
 *     stroke({ path: row, brush: { type: 'flat', width: 10 }, color: '#7d7690', end: 'stop' });
 *
 * World axes: x runs right along the front of a building, y up from the ground, z away
 * from the viewer. `turn` (radians, 0 to π/2) swings the building so its left side comes
 * into view next to its front. Verticals stay vertical, as with a shift lens.
 */
helper('scene', (camera) => {
  const { x: cx, y: horizon, scale, distance, eye, turn } = camera;
  for (const [key, v] of Object.entries({ x: cx, y: horizon, scale, distance, eye, turn }))
    if (typeof v !== 'number' || !Number.isFinite(v))
      throw new TypeError(`scene(): ${key} must be a finite number`);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const focal = scale * distance;
  // 1/64 px steps, so the last bit of a sine never decides which pixel a point falls in
  const snap = (v) => Math.round(v * 64) / 64;
  const lerp = (a, b, t) => a + (b - a) * t;

  /** Distance from the eye to a world point along the line of sight, in meters. */
  const depth = (x, z) => distance + x * sin + z * cos;
  /** Everything below, for heights as `seen` reports them: as they are, or upside down in water. */
  const world = (seen) => {
    /** A world point on the canvas. */
    const point = (x, y, z) => {
      const d = depth(x, z);
      if (!(d > 0.1)) throw new RangeError(`scene: (${x}, ${y}, ${z}) is behind the viewer`);
      return [
        snap(cx + (focal * (x * cos - z * sin)) / d),
        snap(horizon + (focal * (eye - seen(y))) / d),
      ];
    };
    /** Canvas px per meter at a world point: how wide a brush a meter of wall there takes. */
    const pxPerMeter = (x, z) => focal / depth(x, z);

    /**
     * An upright block centered on (x, z). `front` is the face toward the viewer and `side`
     * the one on the left; on either, u runs 0 to 1 from left to right as seen and v is
     * meters up from the block's foot.
     */
    const box = ({ x = 0, z = 0, w, d, y0 = 0, y1 }) => {
      const on = {
        front: (u, v) => point(x + (u - 0.5) * w, y0 + v, z - d / 2),
        side: (u, v) => point(x - w / 2, y0 + v, z + (0.5 - u) * d),
        top: (u, v) => point(x + (u - 0.5) * w, y1, z + (v - 0.5) * d),
      };
      const wide = { front: w, side: d };
      const rect = (face, u0, u1, v0, v1) => {
        const at = on[face];
        return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
      };
      return {
        ...on,
        height: y1 - y0,
        rect,
        face: (face) => (face === 'top' ? rect('top', 0, 1, 0, 1) : rect(face, 0, 1, 0, y1 - y0)),
        /** A disc of radius r meters centered at (u, v). */
        disc: (face, u, v, r, n = 40) =>
          Array.from({ length: n }, (_, i) => {
            const a = (2 * Math.PI * i) / n;
            return on[face](u + (r * Math.cos(a)) / wide[face], v + r * Math.sin(a));
          }),
        /**
         * An arched opening `width` meters wide centered at u, from v up to `spring` and then
         * into the arch. `bow` is the arc radius over the width: 0.5 is round, more is pointed.
         */
        arch: (face, u, width, v, spring, bow = 0.5, n = 10) => {
          const R = Math.max(0.5, bow) * width;
          const rise = Math.sqrt(Math.max(0, R * R - (R - width / 2) ** 2));
          const left = [];
          const right = [];
          for (let i = 0; i <= n; i++) {
            const y = (rise * i) / n;
            const half = Math.max(0, Math.sqrt(Math.max(0, R * R - y * y)) - (R - width / 2));
            left.push(on[face](u - half / wide[face], spring + y));
            right.push(on[face](u + half / wide[face], spring + y));
          }
          const foot = width / 2 / wide[face];
          return [on[face](u - foot, v), ...left, ...right.reverse(), on[face](u + foot, v)];
        },
      };
    };

    /**
     * A hipped tile roof centered on (x, z): eaves w × d at height y0, rising to a flat or a
     * ridge topW × topD at y1. `lift` meters turns the corners up, the curve of a Vietnamese
     * temple roof. Each slope gives `tile(t, s)`, t from -1 to 1 along the eave and s from 0
     * at the eave to 1 at the top, plus its outline and its eave as a path.
     */
    const roof = ({ x = 0, z = 0, w, d, y0, topW, topD, y1, lift = 0, sag = 0 }) => {
      const curl = (t) => lift * Math.abs(t) ** 3.2;
      const slope = (at) => {
        const tile = (t, s) => at(t, s, curl(t) * (1 - s) ** 2 - sag * 4 * s * (1 - s));
        const line = (s, n = 16) =>
          Array.from({ length: n + 1 }, (_, i) => tile(-1 + (2 * i) / n, s));
        const rake = (t, n = 6) => Array.from({ length: n + 1 }, (_, i) => tile(t, i / n));
        return {
          tile,
          eave: line(0),
          top: line(1),
          rake,
          outline: [
            ...line(0),
            ...rake(1).slice(1),
            ...line(1).reverse().slice(1),
            ...rake(-1).reverse().slice(1, -1),
          ],
        };
      };
      return {
        front: slope((t, s, up) =>
          point(x + (t * lerp(w, topW, s)) / 2, lerp(y0, y1, s) + up, z - lerp(d, topD, s) / 2),
        ),
        side: slope((t, s, up) =>
          point(x - lerp(w, topW, s) / 2, lerp(y0, y1, s) + up, z - (t * lerp(d, topD, s)) / 2),
        ),
      };
    };

    /**
     * Rows that hatch an outline: straight segments at `angle`, `gap` px apart, cut to stay
     * inside it. `inset` holds them back from the edge by half a brush, `length` breaks them.
     */
    const rows = (outline, angle, gap, { inset = 0, length = Number.POSITIVE_INFINITY } = {}) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const turned = outline.map(([x, y]) => [x * c + y * s, y * c - x * s]);
      const ys = turned.map((p) => p[1]);
      const top = Math.min(...ys);
      const bottom = Math.max(...ys);
      const span = Math.max(0, bottom - top - 2 * inset);
      const n = Math.max(1, Math.round(span / gap));
      const out = [];
      for (let i = 0; i <= n; i++) {
        const y = span > 0 ? top + inset + (span * i) / n : (top + bottom) / 2;
        const xs = [];
        for (let k = 0; k < turned.length; k++) {
          const a = turned[k];
          const b = turned[(k + 1) % turned.length];
          if (a[1] > y !== b[1] > y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const from = xs[k];
          const to = xs[k + 1];
          const pieces = Math.max(1, Math.round((to - from) / length));
          for (let q = 0; q < pieces; q++) {
            const at = (x) => [snap(x * c - y * s), snap(x * s + y * c)];
            out.push([at(lerp(from, to, q / pieces)), at(lerp(from, to, (q + 1) / pieces))]);
          }
        }
        if (span <= 0) break;
      }
      return out;
    };

    return { point, depth, pxPerMeter, box, roof, rows };
  };

  return {
    ...world((y) => y),
    /** The same scene as still water at height `level` shows it: draw a building with it for its reflection. */
    inWater: (level = 0) => world((y) => 2 * level - y),
  };
});
