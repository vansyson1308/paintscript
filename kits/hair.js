/**
 * Hair kit: a passage that saves one helper, `hair`, which paints hair by the lock instead
 * of by the outline. Run it before the passages that use it:
 *
 *   paintscript run kits/hair.js study.js --out study.png
 *
 * A lock is a path with a half width at each point: [x, y, half]. It is laid as strands side
 * by side that share a shade and a length in small tufts, so it ends in points and not in a
 * cut; a few places catch the light; and single hairs run on past the brush. Lay the dark
 * masses first, then narrower locks over them from the parting outward, then a few strands.
 *
 *   const { lock, strand } = helper('hair')();
 *   lock([[400, 200, 20], [300, 260, 50], [240, 420, 30], [230, 560, 2]], { tone: [0.2, 0.28, 0.22] });
 *   strand([[410, 200], [360, 260], [340, 380]], { width: 3 });
 *
 * Where a whole head of hair falls one way, `sheet` fills the ground between guide lines
 * instead: two or more paths, each from root to tip, side by side. Strands run between them in
 * tufts that share a tone, spread at the root and gather at the tip, so locks part by
 * themselves and skin shows between them. Lay a wide, dark sheet and then a thin, lighter one.
 *
 *   const { sheet } = helper('hair')();
 *   sheet([[[300, 200], [240, 320], [250, 480]], [[380, 190], [360, 330], [340, 500]]], { count: 200 });
 *
 * Even a parted sheet reads as one smooth cap when nothing in it differs. `clumps` lays whole
 * locks between the same guides, each with its own width, length, wave, and light, the ones
 * nearest the first guide at the bottom. Over a dark sheet, wide ones first and then a few narrow.
 *
 *   clumps(guides, { count: 20, half: [8, 22] });
 *   clumps(guides, { count: 6, half: [2, 6], to: [0.5, 0.95], wave: 14, shine: 0 });
 */
helper('hair', () => {
  const clamp = (v) => Math.max(0, Math.min(1, v));
  /** A smooth curve through the points, t from 0 to 1. */
  const curve = (points, t) => {
    const n = points.length - 1;
    const s = Math.min(n - 1e-6, clamp(t) * n);
    const i = Math.floor(s);
    const u = s - i;
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => points[Math.max(0, Math.min(n, k))]);
    return b.map(
      (_, k) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * u +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u),
    );
  };
  /** The point t of the way along, e from -1 (one side of the lock) to 1 (the other). */
  const across = (points, t, e) => {
    const [x, y, half = 0] = curve(points, t);
    const [ax, ay] = curve(points, t - 0.02);
    const [bx, by] = curve(points, t + 0.02);
    const long = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2) || 1;
    const w = Math.max(0, half) * e;
    return [x - ((by - ay) / long) * w, y + ((bx - ax) / long) * w];
  };
  const checked = (points) => {
    if (!(points?.length > 1)) throw new RangeError('hair(): a path needs two points or more');
    return points;
  };

  /** One lock, from root to tip. Returns how many strokes it took. */
  const lock = (path, options = {}) => {
    const {
      /** Lightness on the left of the path, in the middle, and on the right, as you go along it. */
      tone = [0.2, 0.26, 0.21],
      /** OKLab a and b of the hair. */
      tint = [0.005, 0.01],
      /** Width of one strand's brush. */
      size = 14,
      /** Share of the length by which some tufts stop short. */
      ragged = 0.18,
      /** How much light it catches, 0 for none, and between which parts of its length. */
      shine = 0.5,
      band = [0.25, 0.55],
      light = 0.4,
    } = options;
    if (!(size > 0)) throw new RangeError('hair(): size must be above 0');
    const p = checked(path);
    const wide = Math.max(...p.map((v) => v[2] ?? 0));
    const n = Math.max(3, Math.round((2 * wide) / (size * 0.42)));
    const tufts = [];
    for (let i = 0; i <= n / 4; i++)
      tufts.push({ l: rand(-0.03, 0.03), b: rand(-0.012, 0.01), short: rand(0, ragged) });
    // a seven-step order, so neighbours are not laid one after the other
    const order = [...Array(n).keys()].sort((a, b) => ((a * 7) % n) - ((b * 7) % n) || a - b);
    let laid = 0;
    for (const i of order) {
      const e = (i / (n - 1)) * 2 - 1;
      const tuft = tufts[Math.floor(i / 4)];
      const from = rand(0, 0.05);
      const to = 1 - tuft.short - rand(0, ragged * 0.35);
      const wave = rand(-0.07, 0.07);
      const points = [];
      for (let j = 0; j <= 16; j++) {
        const [x, y] = across(p, from + ((to - from) * j) / 16, e + wave * Math.sin(j * 0.6 + i));
        const press = 0.3 + 0.4 * Math.sin(Math.PI * clamp(0.08 + (0.8 * j) / 16));
        points.push([x, y, press * clamp(0.25 + j / 2.5) * clamp((16 - j) / 6)]);
      }
      const l = tone[1] + ((e < 0 ? tone[0] : tone[2]) - tone[1]) * Math.abs(e);
      stroke({
        path: points,
        brush: { type: 'filbert', width: size * rand(0.6, 1.25), stiffness: 0.45, splay: 0.2 },
        color: { l: l + tuft.l, a: tint[0] + rand(-0.003, 0.003), b: tint[1] + tuft.b },
        load: 0.5,
        end: 'flick',
      });
      laid++;
    }
    const glints = shine > 0 ? 1 + Math.round(shine * 1.6) : 0;
    for (let g = 0; g < glints; g++) {
      const side = rand(-0.8, 0.5);
      const middle = band[0] + (band[1] - band[0]) * rand(0.2, 0.8);
      const spread = rand(0.12, 0.26);
      for (let i = 0; i < Math.round((shine * wide) / size) + 2; i++) {
        const e = side + rand(-spread, spread);
        const reach = (band[1] - band[0]) * rand(0.35, 0.9);
        const points = [];
        for (let j = 0; j <= 8; j++) {
          const [x, y] = across(p, middle + (j / 8 - 0.5) * reach, e);
          points.push([x, y, 0.04 + 0.5 * Math.sin((Math.PI * j) / 8)]);
        }
        stroke({
          path: points,
          brush: { type: 'filbert', width: size * rand(0.25, 0.8), splay: 0.35 },
          color: { l: light + rand(-0.07, 0.07), a: tint[0], b: tint[1] + rand(-0.008, 0.012) },
          load: 0.26,
          contact: 0.8,
          end: 'flick',
        });
        laid++;
      }
    }
    for (let i = 0; i < Math.round((wide * 4) / size); i++) {
      const e = rand(-0.95, 0.95);
      const from = rand(0.5, 0.72);
      const to = rand(0.9, 1);
      const on = rand(0, 1.5);
      const points = [];
      for (let j = 0; j <= 10; j++) {
        const [x, y] = across(p, from + ((to - from) * j) / 10, e * (1 + (0.25 * j) / 10));
        points.push([x, y, 0.08 + 0.6 * Math.sin(Math.PI * clamp(0.15 + (0.85 * j) / 10))]);
      }
      const [a, b] = points.slice(-2);
      points.push([b[0] + (b[0] - a[0]) * on, b[1] + (b[1] - a[1]) * on, 0.03]);
      stroke({
        path: points,
        brush: { type: 'round', width: Math.max(1.5, size * rand(0.15, 0.32)) },
        color: { l: tone[1] + rand(-0.05, 0.05), a: tint[0], b: tint[1] },
        load: 0.5,
        end: 'flick',
      });
      laid++;
    }
    return laid;
  };

  /** One hair on its own: thin at both ends. */
  const strand = (path, options = {}) => {
    const { width = 3, l = 0.27, tint = [0.006, 0.01] } = options;
    if (!(width > 0)) throw new RangeError('hair(): width must be above 0');
    const p = checked(path);
    const points = [];
    for (let j = 0; j <= 16; j++) {
      const [x, y] = across(p, j / 16, 0);
      points.push([x, y, 0.1 + 0.55 * Math.sin(Math.PI * clamp(0.12 + (0.88 * j) / 16))]);
    }
    stroke({
      path: points,
      brush: { type: 'round', width },
      color: { l: l + rand(-0.03, 0.03), a: tint[0], b: tint[1] },
      load: 0.5,
      end: 'flick',
    });
  };

  /** Strands over the ground between guide lines, each from root to tip. Returns how many. */
  const sheet = (guides, options = {}) => {
    const {
      count = 120,
      width = 5,
      l = 0.2,
      tint = [0.006, 0.01],
      /** Strands to a tuft, and how far tufts differ in lightness. */
      tuft = 9,
      vary = 0.04,
      /** Width of a tuft as a share of the sheet: wide at the root, drawn together at the tip. */
      gather = 0.06,
      /** How far a tuft swings to the side on its way down, as a share of the sheet. */
      wave = 0.04,
      /** Where strands may start, and where tufts may end, as shares of the length. */
      from = [0, 0.05],
      to = [0.8, 1],
      ragged = 0.25,
    } = options;
    if (!(guides?.length > 1)) throw new RangeError('hair(): a sheet needs two guides or more');
    if (!(count >= 1 && tuft >= 1))
      throw new RangeError('hair(): count and tuft must be 1 or more');
    if (!(width > 0)) throw new RangeError('hair(): width must be above 0');
    const lines = guides.map(checked);
    /** The point t of the way down and s of the way from the first guide to the last. */
    const on = (s, t) =>
      curve(
        lines.map((g) => curve(g, t).slice(0, 2)),
        s,
      );
    const total = Math.round(count);
    const tufts = [];
    const many = Math.ceil(total / tuft);
    for (let i = 0; i < many; i++)
      tufts.push({
        s: (i + rand(0.1, 0.9)) / many,
        l: rand(-vary, vary),
        b: rand(-0.004, 0.008),
        end: rand(to[0], to[1]),
        swing: rand(-wave, wave),
        phase: rand(0, 6.28),
        wide: gather * rand(0.6, 1.5),
      });
    // laid in no order, so tufts lie over and under each other
    for (let i = many - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(rand(0, i + 1)));
      [tufts[i], tufts[j]] = [tufts[j], tufts[i]];
    }
    for (let i = 0; i < total; i++) {
      const f = tufts[Math.floor(i / tuft)];
      const e = (rand(-1, 1) + rand(-1, 1)) / 2;
      const start = rand(from[0], from[1]);
      const end = Math.max(start + 0.05, f.end - rand(0, 1) ** 2 * ragged);
      const points = [];
      for (let j = 0; j <= 16; j++) {
        const t = start + ((end - start) * j) / 16;
        const s =
          f.s + e * f.wide * (1.5 - 1.1 * t ** 1.3) + f.swing * Math.sin(f.phase + t * 5) * t;
        const [x, y] = on(clamp(s), t);
        points.push([x, y, 0.8 * clamp(0.15 + j / 4) * clamp(0.1 + (16 - j) / 5)]);
      }
      stroke({
        path: points,
        brush: { type: width > 4 ? 'filbert' : 'round', width, stiffness: 0.45, splay: 0.15 },
        color: { l: l + f.l + rand(-0.015, 0.015), a: tint[0], b: tint[1] + f.b },
        load: 0.5,
        end: 'flick',
      });
    }
    return total;
  };

  /** Locks side by side between guide lines, no two alike. Returns how many strokes they took. */
  const clumps = (guides, options = {}) => {
    const {
      count = 16,
      /** Half width of a lock at its widest, from and to, in px. */
      half = [8, 20],
      /** Which share of the ground to fill, from the first guide to the last. */
      across: ground = [0, 1],
      /** Where locks start and end, as shares of the length. */
      from = [0, 0.05],
      to = [0.7, 1],
      /** How far a lock swings to the side on its way down, in px. */
      wave = 6,
      /** How far a lock drifts over its neighbours, as a share of the sheet. */
      drift = 0.08,
      l = 0.2,
      vary = 0.035,
      tint = [0.006, 0.01],
      shine = 0.4,
      size = 6,
      ...more
    } = options;
    if (!(guides?.length > 1)) throw new RangeError('hair(): clumps need two guides or more');
    if (!(count >= 1)) throw new RangeError('hair(): count must be 1 or more');
    if (!(half[0] > 0 && half[1] >= half[0]))
      throw new RangeError('hair(): half must be [from, to], both above 0');
    const lines = guides.map(checked);
    const on = (s, t) =>
      curve(
        lines.map((g) => curve(g, t).slice(0, 2)),
        clamp(s),
      );
    const total = Math.round(count);
    let laid = 0;
    for (let i = 0; i < total; i++) {
      const s = ground[0] + ((ground[1] - ground[0]) * (i + rand(0.1, 0.9))) / total;
      const start = rand(from[0], from[1]);
      const end = Math.max(start + 0.1, rand(to[0], to[1]));
      const wide = rand(half[0], half[1]);
      const [lean, swing, phase, turns] = [
        rand(-drift, drift),
        wave * rand(0.3, 1),
        rand(0, 6.28),
        rand(3, 6),
      ];
      const path = [];
      for (let j = 0; j <= 9; j++) {
        const t = start + ((end - start) * j) / 9;
        const [x, y] = on(s + lean * t * t, t);
        const [a, b] = [on(s + lean * t * t, t - 0.02), on(s + lean * t * t, t + 0.02)];
        const long = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) || 1;
        // still at the root, loose at the tip
        const off = swing * t * t * Math.sin(phase + turns * t);
        // narrow where it leaves the skin, fullest a third of the way, drawn to a point
        const full = Math.min(1, 0.45 + 2 * (j / 9)) * (1 - (j / 9) ** 2.2);
        path.push([
          x - ((b[1] - a[1]) / long) * off,
          y + ((b[0] - a[0]) / long) * off,
          Math.max(0.5, wide * full),
        ]);
      }
      const own = l + rand(-vary, vary);
      const lit = shine * rand(0.2, 1.4);
      const middle = rand(0.3, 0.5);
      laid += lock(path, {
        tone: [own - 0.02, own + 0.03, own - 0.01],
        tint,
        size: Math.min(size, wide),
        ragged: 0.3,
        band: [middle - 0.12, middle + 0.14],
        ...more,
        shine: lit < 0.12 ? 0 : lit,
      });
    }
    return laid;
  };

  return { lock, strand, sheet, clumps };
});
