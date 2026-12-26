// The studio: camera, a hand that is never ruler-straight, and the few ways of touching
// the paper this painting allows itself. Lengths are in thousandths of the canvas width.
helper('studio', () => {
  const U = canvas.width / 1000;
  const M = helper('mood')();
  const kit = helper('scene')({
    x: M.cam.x * U,
    y: M.cam.y * U,
    scale: M.cam.scale * U,
    distance: M.cam.distance,
    eye: M.cam.eye,
    turn: M.cam.turn,
  });
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const pick = (l) => l[Math.floor(rand() * l.length) % l.length];
  // slow drift of a drawing arm: long lines bow, verticals lean a hair
  const hand = ([x, y]) => [
    x +
      3.2 * U * noise(x / (150 * U) + 7.1, y / (150 * U)) +
      0.9 * U * noise(x / (24 * U), y / (24 * U) + 9.4),
    y +
      3.2 * U * noise(x / (150 * U) + 31.7, y / (150 * U) + 4.4) +
      0.9 * U * noise(x / (24 * U) + 77, y / (24 * U)),
  ];
  const drawn = (sc) => {
    const P = (x, y, z) => hand(sc.point(x, y, z));
    const box = (spec) => {
      const b = sc.box(spec);
      const at = (face) => (u, v) => hand(b[face](u, v));
      const out = { front: at('front'), side: at('side'), top: at('top'), height: b.height };
      out.rect = (face, u0, u1, v0, v1) => [
        b[face](u0, v0),
        b[face](u1, v0),
        b[face](u1, v1),
        b[face](u0, v1),
      ];
      out.face = (face) => b.face(face);
      out.disc = (...a) => b.disc(...a);
      out.arch = (...a) => b.arch(...a);
      return out;
    };
    return { P, box, raw: sc };
  };
  // an outline as a brush would cut it: many small steps, each a little off
  const cut = (poly, step = 9) => {
    const out = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const n = Math.max(
        1,
        Math.round(Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) / (step * U)),
      );
      for (let k = 0; k < n; k++)
        out.push(
          hand([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]).map((v, j) =>
            Math.max(-60 * U, Math.min((j ? canvas.height : canvas.width) + 60 * U, v)),
          ),
        );
    });
    return out;
  };
  // the same outline a hair smaller: a ground painted round it tucks under, and no white shows
  const hold = (list, d = 0.9) =>
    list.map((poly) => {
      const p = cut(poly);
      const n = p.length,
        a2 = p.reduce((s, [x, y], i) => s + x * p[(i + 1) % n][1] - p[(i + 1) % n][0] * y, 0);
      const k = a2 > 0 ? d * U : -d * U;
      return p.map(([x, y], i) => {
        const a = p[(i + n - 1) % n],
          b = p[(i + 1) % n],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          l = Math.sqrt(dx * dx + dy * dy) || 1;
        return [x - (dy / l) * k, y + (dx / l) * k];
      });
    });
  // one wash, flat in the main, its pigment sunk a little toward the foot of the shape
  const W = (area, color, load, o = {}) => {
    const { edge = 0.7, bleed = 20, bloom = 240, step, sink = 0.22, ...rest } = o;
    const list = (typeof area[0][0] === 'number' ? [area] : area).map((a) => cut(a, step));
    let y0 = Infinity,
      y1 = -Infinity;
    for (const a of list)
      for (const [, y] of a) {
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    const l =
      typeof load === 'number'
        ? { from: [0, y0, clamp(load * (1 - sink))], to: [0, y1, clamp(load * (1 + sink * 0.6))] }
        : load;
    wash({
      area: list,
      color,
      load: l,
      edge: edge * U,
      bleed: bleed * U,
      bloom: bloom * U,
      rough: 0.45,
      pool: 0.55,
      uneven: 0.09,
      grain: 0.1,
      ...rest,
    });
  };
  // paper kept bare along a line: how a light edge is left, not painted
  const spare = (pts, w, o) => trail(pts, o).map((r) => ribbon(r, w));
  const water = (area) => wash({ area, rough: 0.3 });
  // where a drawn line touches the paper: it presses, thins, sometimes lifts off
  const trail = (pts, { lift = 0.3, wander = 0.7, step = 7 } = {}) => {
    const path = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const n = Math.max(
        1,
        Math.round(Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) / (step * U)),
      );
      for (let k = 0; k < n + (i + 2 === pts.length ? 1 : 0); k++)
        path.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
    }
    const s = rand(0, 999),
      z = step / 14;
    const runs = [[]];
    path.forEach(([x, y], i) => {
      if (noise((i * z) / 6 + s, 3.3) < -1 + lift * 1.6 && path.length > 8) {
        if (runs[runs.length - 1].length) runs.push([]);
        return;
      }
      const p = clamp(0.62 + 0.8 * noise((i * z) / 4 + s, 8.8));
      runs[runs.length - 1].push([
        x + wander * U * noise((i * z) / 4 + s, 9),
        y + wander * U * noise((i * z) / 4 + s, 21),
        Math.max(0.2, p),
      ]);
    });
    return runs.filter((r) => r.length > 2);
  };
  // ink: thin washes shaped like the mark of a pointed brush; many lines, one puddle color
  let pot = [];
  const ribbon = (r, w) => {
    const L1 = [],
      R1 = [];
    r.forEach(([x, y, p], i) => {
      const [a, b] = [r[Math.max(0, i - 1)], r[Math.min(r.length - 1, i + 1)]];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.sqrt(dx * dx + dy * dy) || 1;
      const end = Math.min(1, (i + 0.35) / 2.2, (r.length - 0.8 - i) / 3);
      const h = Math.max(0.12, end) * p * w * U * 0.72;
      L1.push([x - (dy / d) * h * rand(0.8, 1.15), y + (dx / d) * h * rand(0.8, 1.15)]);
      R1.push([x + (dy / d) * h * rand(0.8, 1.15), y - (dx / d) * h * rand(0.8, 1.15)]);
    });
    return [...L1, ...R1.reverse()];
  };
  const ink = (pts, w, o) => {
    for (const r of trail(pts, o)) pot.push(ribbon(r, w));
  };
  const flow = (color, load, o = {}) => {
    if (pot.length)
      wash({
        area: pot,
        color,
        load,
        edge: 0.45 * U,
        bleed: 6 * U,
        rough: 0.35,
        pool: 0.4,
        uneven: 0.35,
        bloom: 60 * U,
        grain: 0.35,
        ...o,
      });
    pot = [];
  };
  // gouache: lights put back over the dark, lean and a little dry
  const G = (pts, w, color, o = {}) => {
    const { lift = 0.3, wander, load = 0.55, ...rest } = o;
    for (const r of trail(pts, { lift, wander, step: 7 })) {
      const path = r.map(([x, y, p], i) => [
        x,
        y,
        Math.max(0.06, p * Math.min(1, (i + 0.2) / 2, (r.length - 0.8 - i) / 2.5)),
      ]);
      stroke({
        path,
        brush: {
          type: 'round',
          width: Math.max(1, w * 1.25 * U),
          splay: 0.4,
          streak: 0.95,
          toneVar: 0.35,
        },
        color,
        load,
        thinner: 0.45,
        contact: 0.75,
        end: 'taper',
        ...rest,
      });
    }
  };
  // the same line through bends, not corners
  const bend = (p, n = 5) => {
    const g = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
    const out = [];
    for (let i = 0; i + 1 < p.length; i++)
      for (let k = 0; k < n; k++) {
        const t = k / n,
          [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
        out.push(
          [0, 1].map(
            (j) =>
              0.5 *
              (2 * b[j] +
                (c[j] - a[j]) * t +
                (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
                (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t),
          ),
        );
      }
    return [...out, p[p.length - 1]];
  };
  // body color: one loaded touch
  const T = (pts, w, color, o = {}) => {
    const { type = 'flat', ...rest } = o;
    stroke({
      path: pts,
      brush: { type, width: Math.max(1, w * U), splay: 0.3, streak: 0.9, toneVar: 0.3 },
      color,
      load: 0.7,
      thinner: 0.3,
      ...rest,
    });
  };
  const blob = (x, y, rx, ry, wild = 0.3, n = 30) => {
    const s = rand(0, 1000);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      const k =
        1 +
        wild * 1.6 * noise(s + 1.6 * Math.cos(a), s + 1.6 * Math.sin(a)) +
        wild * 0.9 * noise(s + 40 + 4.5 * Math.cos(a), 4.5 * Math.sin(a));
      return [(x + rx * k * Math.cos(a)) * U, (y + ry * k * Math.sin(a)) * U];
    });
  };
  // foliage: single pressed touches, crowded into a puddle at the heart and loose at the rim
  const leaves = (x, y, rx, ry, n, size, droop = 0.7) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.2832),
        q =
          Math.sqrt(rand()) *
          (0.8 + 0.55 * noise(x / 40 + 1.5 * Math.cos(a), y / 40 + 1.5 * Math.sin(a)));
      const px = x + rx * q * Math.cos(a),
        py = y + ry * q * Math.sin(a);
      const th = Math.atan2(Math.sin(a) + droop, Math.cos(a) * 1.3) + rand(-0.7, 0.7);
      const l = size * rand(0.6, 1.5),
        h = l * rand(0.2, 0.36),
        c = Math.cos(th),
        d = Math.sin(th),
        k = rand(-0.25, 0.25) * l;
      const at = (u, v) => [(px + u * c - v * d) * U, (py + u * d + v * c) * U];
      out.push([
        at(-l / 2, 0),
        at(-l * 0.25, -h * 0.7 + k * 0.4),
        at(0.05 * l, -h + k * 0.6),
        at(l * 0.32, -h * 0.5 + k * 0.4),
        at(l / 2, 0),
        at(l * 0.3, h * 0.6 + k * 0.4),
        at(0, h + k * 0.6),
        at(-l * 0.28, h * 0.6 + k * 0.4),
      ]);
    }
    return out;
  };
  const sc = drawn(kit);
  return {
    hold,
    spare,
    ink,
    flow,
    G,
    bend,
    M,
    U,
    lerp,
    clamp,
    pick,
    hand,
    cut,
    W,
    water,
    T,
    blob,
    leaves,
    sc,
    kit,
    drawn,
  };
});

// Khuê Văn Các as shapes: what belongs to the light, what belongs to the shade.
helper('khue', (world) => {
  const { U, lerp } = helper('studio')();
  const { P, box, raw } = world;
  const legs = [
    [1.93, 1.93],
    [-1.93, 1.93],
    [1.93, -1.93],
    [-1.93, -1.93],
  ].map(([x, z]) => box({ x, z, w: 0.85, d: 0.85, y0: 0.2, y1: 2.78 }));
  const feet = [
    [1.93, 1.93],
    [-1.93, 1.93],
    [1.93, -1.93],
    [-1.93, -1.93],
  ].map(([x, z]) => box({ x, z, w: 1.06, d: 1.06, y0: 0, y1: 0.2 }));
  const floor = box({ w: 4.95, d: 4.95, y0: 2.74, y1: 3.2 });
  const rail = box({ w: 4.96, d: 4.96, y0: 3.2, y1: 3.74 });
  const room = box({ w: 3.5, d: 3.5, y0: 3.2, y1: 5.5 });
  const low = raw.roof({
    w: 5.7,
    d: 5.7,
    y0: 5.28,
    topW: 3.2,
    topD: 3.2,
    y1: 6.02,
    lift: 0.4,
    sag: 0.05,
  });
  const G = { w: 4.35, y0: 6.05, hipW: 3.1, hipD: 2.2, hip: 6.55, y1: 7.15 };
  const curl = (t, s) => 0.38 * Math.abs(t) ** 3 * (1 - s) ** 2;
  const front = (t, s) => {
    const k = Math.min(1, s / 0.5),
      q = Math.max(0, (s - 0.5) / 0.5);
    return raw.point(
      (t * lerp(G.w, G.hipW, k)) / 2,
      lerp(lerp(G.y0, G.hip, k), G.y1, q) + curl(t, s) - 0.18 * s * (1 - s),
      lerp(lerp(-G.w / 2, -G.hipD / 2, k), 0, q),
    );
  };
  const flank = (t, s) =>
    raw.point(
      -lerp(G.w, G.hipW, s) / 2,
      lerp(G.y0, G.hip, s) + curl(t, s * 0.5),
      -(t * lerp(G.w, G.hipD, s)) / 2,
    );
  const slope = (tile) => {
    const run = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    return [
      ...run((k) => tile(-1 + 2 * k, 0), 14),
      ...run((k) => tile(1, k), 6).slice(1),
      ...run((k) => tile(1 - 2 * k, 1), 8).slice(1),
      ...run((k) => tile(-1, 1 - k), 6).slice(1, -1),
    ];
  };
  const gx = -G.hipW / 2 + 0.05;
  const gable = [
    raw.point(gx, G.hip - 0.05, -G.hipD / 2),
    raw.point(gx, G.y1, 0),
    raw.point(gx, G.hip - 0.05, G.hipD / 2),
  ];
  const soffit = (r, w, y) => [
    ...r.side.eave,
    ...r.front.eave.slice(1),
    raw.point(w / 2, y, w / 2),
  ];
  const eave2 = (tile) => Array.from({ length: 15 }, (_, i) => tile(-1 + i / 7, 0));
  const roofs = {
    lowF: low.front.outline,
    lowS: low.side.outline,
    topF: slope(front),
    topS: slope(flank),
    gable,
  };
  const under = [
    raw.point(-2.4, 2.78, -2.4),
    raw.point(2.4, 2.78, -2.4),
    raw.point(2.4, 2.78, 2.4),
    raw.point(-2.4, 2.78, 2.4),
  ];
  const all = [
    ...Object.values(roofs),
    under,
    ...feet.map((l) => l.face('top')),
    soffit(low, 5.7, 5.28),
    floor.face('front'),
    floor.face('side'),
    room.face('front'),
    room.face('side'),
    ...[...legs, ...feet].flatMap((l) => [l.face('front'), l.face('side')]),
  ];
  return {
    feet,
    legs,
    floor,
    rail,
    room,
    low,
    front,
    flank,
    roofs,
    soffit: soffit(low, 5.7, 5.28),
    soffitTop: [...eave2(flank), ...eave2(front).slice(1), raw.point(G.w / 2, G.y0, G.w / 2)],
    under,
    all,
    G,
    P,
    U,
  };
});

// A student in white with a leaf hat, seen from behind: outlines in meters, on her own spot.
helper('student', (world) => {
  const { M, U, sc, bend } = helper('studio')();
  const [x, z, k = 1] = M.lady;
  const to = world || sc,
    m = sc.raw.pxPerMeter(x, z) * k;
  const at = (a, h) => {
    const [px, py] = to.raw.point(x, h * k, z);
    return [px + a * m, py];
  };
  const shape = (list) => list.map(([a, h]) => at(a, h));
  const soft = (list) => bend(shape([...list, list[0]]), 4).slice(0, -1);
  return {
    at,
    m: m / U,
    dress: soft([
      [0.04, 1.42],
      [0.125, 1.36],
      [0.15, 1.26],
      [0.13, 1.1],
      [0.115, 0.98],
      [0.15, 0.84],
      [0.175, 0.6],
      [0.225, 0.3],
      [0.29, 0.1],
      [0.19, 0.06],
      [0.1, 0.11],
      [-0.02, 0.07],
      [-0.12, 0.1],
      [-0.15, 0.32],
      [-0.15, 0.6],
      [-0.145, 0.82],
      [-0.11, 0.98],
      [-0.125, 1.1],
      [-0.15, 1.26],
      [-0.12, 1.36],
      [-0.04, 1.42],
    ]),
    arms: [
      soft([
        [0.1, 1.375],
        [0.165, 1.31],
        [0.205, 1.16],
        [0.24, 0.99],
        [0.215, 0.83],
        [0.18, 0.76],
        [0.165, 0.84],
        [0.185, 0.98],
        [0.155, 1.12],
        [0.125, 1.2],
      ]),
      soft([
        [-0.1, 1.375],
        [-0.165, 1.31],
        [-0.21, 1.17],
        [-0.235, 1.03],
        [-0.17, 0.9],
        [-0.08, 0.93],
        [-0.13, 0.99],
        [-0.18, 1.06],
        [-0.15, 1.14],
        [-0.125, 1.2],
      ]),
    ],
    shade: soft([
      [-0.04, 1.42],
      [-0.05, 1.22],
      [-0.01, 1.02],
      [-0.05, 0.82],
      [0.0, 0.52],
      [0.03, 0.09],
      [-0.12, 0.1],
      [-0.15, 0.32],
      [-0.15, 0.6],
      [-0.145, 0.82],
      [-0.11, 0.98],
      [-0.125, 1.1],
      [-0.15, 1.26],
      [-0.12, 1.36],
    ]),
    legs: shape([
      [-0.09, 0.16],
      [0.17, 0.16],
      [0.16, 0.02],
      [0.08, 0.01],
      [0.05, 0.1],
      [0.02, 0.01],
      [-0.08, 0.02],
    ]),
    hat: shape([
      [-0.245, 1.485],
      [-0.13, 1.59],
      [-0.05, 1.69],
      [0.0, 1.735],
      [0.05, 1.69],
      [0.13, 1.59],
      [0.245, 1.485],
      [0.13, 1.455],
      [0.0, 1.445],
      [-0.13, 1.455],
    ]),
    head: shape([
      [-0.07, 1.52],
      [0.07, 1.52],
      [0.06, 1.41],
      [0.035, 1.35],
      [-0.035, 1.35],
      [-0.065, 1.42],
    ]),
  };
});
