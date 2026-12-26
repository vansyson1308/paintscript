// The place: Khuê Văn Các in Văn Miếu, seen across the well Thiên Quang, measured in meters.
// Lengths on the canvas are in thousandths of its width (`U`), so the painting scales.
helper('place', () => {
  const U = canvas.width / 1000;
  const sc = helper('scene')({
    x: 452 * U,
    y: 560 * U,
    scale: 72 * U,
    distance: 24,
    eye: 2.2,
    turn: 0.42,
  });
  const LEVEL = -0.6;
  const WELL_Z = -7;
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (list) => list[Math.floor(rand() * list.length) % list.length];
  const inside = (poly, x, y) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i],
        [bx, by] = poly[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  };
  // a stroke in canvas units
  const S = (path, width, color, o = {}) => {
    const { type = 'flat', brush = {}, ...rest } = o;
    return stroke({
      path,
      color,
      ...rest,
      brush: { type, width: Math.max(1, width * U), ...brush },
    });
  };
  const px = (list) => list.map(([x, y]) => [x * U, y * U]);
  // a loose closed outline around (x, y), its rim pushed in and out
  const blob = (x, y, rx, ry, wild = 0.25, n = 46) => {
    const s = rand(0, 1000);
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      const k =
        1 +
        wild * 1.6 * noise(s + 1.7 * Math.cos(a), s + 1.7 * Math.sin(a)) +
        wild * 0.7 * noise(s + 40 + 5 * Math.cos(a), 5 * Math.sin(a));
      return [(x + rx * k * Math.cos(a)) * U, (y + ry * k * Math.sin(a)) * U];
    });
  };
  // cover an outline in short strokes laid along `angle`
  const coat = (area, angle, w, colorAt, o = {}) => {
    const { gap = 0.62, length = 70, jitter = 0.12, ...rest } = o;
    // with no angle, along the outline's first side: the foot of a wall, in perspective
    const [p0, p1] = area;
    const turn = angle ?? Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    for (const [a, b] of sc.rows(area, turn, w * gap * U, {
      inset: w * 0.45 * U,
      length: length * U,
    })) {
      const j = () => rand(-jitter, jitter) * w * U;
      const flip = rand() < 0.5;
      const from = [a[0] + j(), a[1] + j()],
        to = [b[0] + j(), b[1] + j()];
      S(
        flip ? [to, from] : [from, to],
        w * rand(0.85, 1.15),
        colorAt((a[0] + b[0]) / 2 / U, (a[1] + b[1]) / 2 / U),
        { end: 'stop', ...rest },
      );
    }
  };
  // what stands in front of the trees: kept clear of their washes and leaves
  const lowTier = sc.roof({ w: 5.6, d: 5.6, y0: 5.28, topW: 3.3, topD: 3.3, y1: 5.98, lift: 0.34 });
  // the upper roof: hips below, an upright gable above
  const crest = (world) => {
    const G = { w: 4.3, y0: 6.02, hipW: 3.15, hipD: 2.3, hip: 6.5, y1: 7.08 };
    const curl = (t, s) => 0.32 * Math.abs(t) ** 3.2 * (1 - s) ** 2;
    const front = (t, s) => {
      const k = Math.min(1, s / 0.5),
        q = Math.max(0, (s - 0.5) / 0.5);
      return world.point(
        (t * lerp(G.w, G.hipW, k)) / 2,
        lerp(lerp(G.y0, G.hip, k), G.y1, q) + curl(t, s) - 0.16 * s * (1 - s),
        lerp(lerp(-G.w / 2, -G.hipD / 2, k), 0, q),
      );
    };
    const flank = (t, s) =>
      world.point(
        -lerp(G.w, G.hipW, s) / 2,
        lerp(G.y0, G.hip, s) + curl(t, s * 0.5),
        -(t * lerp(G.w, G.hipD, s)) / 2,
      );
    const gx = -G.hipW / 2 + 0.05;
    const gable = [
      world.point(gx, G.hip - 0.05, -G.hipD / 2),
      world.point(gx, G.y1, 0),
      world.point(gx, G.hip - 0.05, G.hipD / 2),
    ];
    return { G, front, flank, gable };
  };
  // the outline of a slope given as tile(t, s)
  const slopeArea = (tile) => {
    const run = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    return [
      ...run((k) => tile(-1 + 2 * k, 0), 16),
      ...run((k) => tile(1, k), 8).slice(1),
      ...run((k) => tile(1 - 2 * k, 1), 8).slice(1),
      ...run((k) => tile(-1, 1 - k), 8).slice(1, -1),
    ];
  };
  const high = crest(sc);
  const roofs = [
    lowTier.front.outline,
    lowTier.side.outline,
    slopeArea(high.front),
    slopeArea(high.flank),
    high.gable,
  ];
  const upper = sc.box({ w: 4.86, d: 4.86, y0: 2.76, y1: 2.97 });
  const ledge = sc.box({ w: 5.02, d: 5.02, y0: 2.97, y1: 3.2 });
  const body = sc.box({ w: 3.5, d: 3.5, y0: 3.2, y1: 5.7 });
  const legs = [
    [1.93, 1.93],
    [-1.93, 1.93],
    [1.93, -1.93],
    [-1.93, -1.93],
  ].map(([x, z]) => sc.box({ x, z, w: 0.85, d: 0.85, y0: 0, y1: 2.8 }));
  const silhouette = [
    ...roofs,
    upper.face('front'),
    upper.face('side'),
    ledge.face('front'),
    ledge.face('side'),
    body.face('front'),
    body.face('side'),
    ...legs.flatMap((l) => [l.face('front'), l.face('side')]),
  ];
  const onPavilion = (x, y) => silhouette.some((o) => inside(o, x, y));
  return {
    crest,
    slopeArea,
    U,
    sc,
    LEVEL,
    WELL_Z,
    lerp,
    pick,
    inside,
    S,
    px,
    blob,
    coat,
    silhouette,
    onPavilion,
  };
});

// The pavilion itself, painted into whichever scene it is handed: the air, or the water.
// `tone` turns each color into the one seen there; `far` leaves out what water would lose.
helper('pavilion', (sc, { tone = (c) => c, far = false } = {}) => {
  const { U, S, coat, lerp, pick, crest, slopeArea } = helper('place')();
  const v = Math.PI / 2;
  const P = sc.point;
  const T = (...c) => tone(pick(c));
  const wsh = (area, color, load, o = {}) =>
    wash({
      area,
      color: tone(color),
      load,
      edge: 0.7 * U,
      rough: 0.35,
      pool: 0.5,
      bloom: 60 * U,
      ...o,
    });
  const line = (a, b, w, c, o = {}) => S([a, b], w, c, { end: 'stop', ...o });

  // --- four brick pillars, bare paper lit by the sun, their left sides in violet shade
  const legs = [
    [1.93, 1.93],
    [-1.93, 1.93],
    [1.93, -1.93],
    [-1.93, -1.93],
  ];
  legs.forEach(([x, z], i) => {
    const b = sc.box({ x, z, w: 0.85, d: 0.85, y0: 0, y1: 2.78 });
    const back = i < 2;
    coat(
      b.face('front'),
      v,
      12,
      () => T(...(back ? ['#c9b7b4', '#bfaeb2'] : ['#f8ecd2', '#f5e6c8', '#faf1de'])),
      { load: 0.9, length: 500, brush: { streak: 0.1 } },
    );
    coat(
      b.face('side'),
      v,
      10,
      () => T(...(back ? ['#8b8296', '#827a92'] : ['#b8aab2', '#aea1ac'])),
      { load: 0.9, length: 500, brush: { streak: 0.1 } },
    );
    dry();
    wsh(b.face('front'), back ? '#a08a94' : '#e6c085', back ? 0.4 : 0.28, {
      pool: 0.9,
      uneven: 1,
      bloom: 30 * U,
    });
    wsh(b.face('side'), '#94868c', back ? 0.5 : 0.3, { pool: 0.9, uneven: 1, bloom: 30 * U });
    // damp and moss climbing from the ground, shade dropping from the floor above
    wsh(
      b.rect('front', 0, 1, 0, 1.1),
      '#7f7a58',
      { from: [...b.front(0.5, 0), 0.7], to: [...b.front(0.5, 1.1), 0] },
      { pool: 0, uneven: 1, bloom: 24 * U },
    );
    wsh(
      b.rect('side', 0, 1, 0, 1.1),
      '#5f6460',
      { from: [...b.side(0.5, 0), 0.7], to: [...b.side(0.5, 1.1), 0] },
      { pool: 0, uneven: 1, bloom: 24 * U },
    );
    wsh(
      b.rect('front', 0, 1, 1.9, 2.78),
      '#6f6288',
      { from: [...b.front(0.5, 2.78), 0.6], to: [...b.front(0.5, 1.95), 0] },
      { pool: 0 },
    );
    dry();
    if (!far && !back)
      for (const face of ['front', 'side']) {
        const dark = face === 'front' ? '#b08a5e' : '#5d5884';
        const hi = face === 'front' ? '#fffaf0' : '#c9c1d6';
        // raised frame and the cloud carved in each panel
        const q = (u, h) => b[face](u, h);
        for (const [u0, u1] of [
          [0.13, 0.13],
          [0.87, 0.87],
        ])
          line(q(u0, 0.35), q(u1, 2.4), 1.6, tone(dark));
        line(q(0.13, 2.4), q(0.87, 2.4), 1.6, tone(dark));
        line(q(0.13, 0.35), q(0.87, 0.35), 1.6, tone(dark));
        line(q(0.17, 0.4), q(0.17, 2.36), 1, tone(hi));
        // cloud scrolls carved down the panel
        for (let h = 0.62; h < 2.2; h += 0.42) {
          const k = Math.round(h / 0.42) % 2 ? 1 : -1;
          const c = (a, e) => q(0.5 + k * a, h + e);
          S(
            [
              c(-0.26, 0.02),
              c(-0.12, 0.07),
              c(0.02, 0.0),
              c(0.14, 0.05),
              c(0.2, 0.14),
              c(0.12, 0.21),
              c(0.04, 0.15),
              c(0.1, 0.11),
            ],
            1.5,
            tone(dark),
            { type: 'round', end: 'taper' },
          );
          S([c(-0.2, 0.09), c(-0.14, 0.17), c(-0.05, 0.14)], 1.3, tone(dark), {
            type: 'round',
            end: 'taper',
          });
          S([c(-0.24, 0.0), c(-0.1, 0.045), c(0.02, -0.02)], 0.9, tone(hi), {
            type: 'round',
            end: 'taper',
          });
        }
      }
  });

  // --- the ceiling over the open ground floor, seen from below
  const under = [P(-2.4, 2.78, -2.4), P(2.4, 2.78, -2.4), P(2.4, 2.78, 2.4), P(-2.4, 2.78, 2.4)];
  coat(under, 0, 7, () => T('#4b2430', '#5b2a30', '#3d2233'));
  dry();

  // a red ground floated under the lacquer, so no bare paper glints between the strokes
  const under2 = sc.box({ w: 4.9, d: 4.9, y0: 2.76, y1: 3.2 });
  const core = sc.box({ w: 3.48, d: 3.48, y0: 3.2, y1: 5.5 });
  for (const [b, f, c] of [
    [under2, 'front', '#9a4526'],
    [under2, 'side', '#4d2838'],
    [core, 'front', '#a83a28'],
    [core, 'side', '#4e2036'],
  ])
    wsh(b.face(f), c, 1, { rough: 0, pool: 0, uneven: 0.2, grain: 0 });
  dry();

  // --- beam, carved and gilded fascia, floor
  const beam = sc.box({ w: 4.9, d: 4.9, y0: 2.74, y1: 2.97 });
  coat(beam.face('front'), null, 8, () => T('#8f3324', '#a63d29', '#7f2c25'), { length: 600 });
  coat(beam.face('side'), null, 8, () => T('#4d2033', '#5a2434'), { length: 600 });
  const band = sc.box({ w: 5.06, d: 5.06, y0: 2.97, y1: 3.22 });
  coat(band.face('front'), null, 8, () => T('#c98b3a', '#d9a04a', '#b87530'), { length: 600 });
  coat(band.face('side'), null, 8, () => T('#7a5046', '#6a4348'), { length: 600 });
  dry();
  if (!far)
    for (const [face, n, lo, hi] of [
      ['front', 26, '#7b3a22', '#ffe19a'],
      ['side', 24, '#452338', '#b98a5e'],
    ])
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        S(
          [band[face](u - 0.012, 0.05), band[face](u, 0.2), band[face](u + 0.012, 0.05)],
          2,
          tone(lo),
          { type: 'round' },
        );
        S([band[face](u + 0.012, 0.17), band[face](u + 0.018, 0.1)], 1.8, tone(hi), {
          type: 'round',
        });
      }

  // --- under the eaves
  const soffit = (roof, w, y) => {
    const area = [...roof.side.eave, ...roof.front.eave.slice(1), P(w / 2, y, w / 2)];
    const f = roof.front.eave;
    wsh(area, '#3b1d2c', 1, { rough: 0, pool: 0, grain: 0 });
    coat(
      area,
      Math.atan2(f[8][1] - f[4][1], f[8][0] - f[4][0]),
      4,
      () => T('#3b1d2c', '#4a2430', '#331a2b'),
      { length: 400 },
    );
    line(f[16], area[area.length - 1], 4, T('#3b1d2c'), { type: 'round' });
  };
  const lower = sc.roof({
    w: 5.6,
    d: 5.6,
    y0: 5.28,
    topW: 3.3,
    topD: 3.3,
    y1: 5.98,
    lift: 0.34,
    sag: 0.05,
  });
  soffit(lower, 5.6, 5.28);
  dry();

  // --- the red lacquered room
  const room = sc.box({ w: 3.5, d: 3.5, y0: 3.2, y1: 5.45 });
  coat(room.face('front'), v, 12, () => T('#b53a26', '#a93322', '#c2482d', '#9f2f24'), {
    length: 45,
  });
  coat(room.face('side'), v, 11, () => T('#6a2233', '#5b1f34', '#752835'), { length: 45 });
  dry();
  coat(room.face('front'), v, 9, () => T('#b93d28', '#ad3624', '#c54c31'), {
    length: 60,
    load: 0.5,
    gap: 1.1,
  });
  dry();
  // shade the eaves throw on it
  wsh(
    room.rect('front', 0, 1, 1.45, 2.25),
    '#4a2036',
    { from: [...room.front(0.5, 2.2), 0.95], to: [...room.front(0.5, 1.35), 0.15] },
    { pool: 0.2 },
  );
  wsh(
    room.rect('side', 0, 1, 1.2, 2.25),
    '#33203f',
    { from: [...room.side(0.5, 2.2), 0.9], to: [...room.side(0.5, 1.2), 0.1] },
    { pool: 0.2 },
  );
  dry();
  for (const face of ['front', 'side']) {
    const lit = face === 'front';
    const gold = lit ? ['#e9b04c', '#ffd98a', '#c98a34'] : ['#96674a', '#a87a52', '#7a4f47'];
    const q = (u, h) => room[face](u, h);
    const r = 0.7;
    const c = 0.98;
    // corner posts and panel frames
    for (const u of [0.02, 0.22, 0.78, 0.98])
      line(q(u, 0.05), q(u, 2.1), u < 0.1 || u > 0.9 ? 6 : 3.4, T(lit ? '#7d2620' : '#451a30'));
    for (const h of [0.2, 1.78]) line(q(0.02, h), q(0.98, h), 3.4, T(lit ? '#7d2620' : '#451a30'));
    if (!far)
      for (const u of [0.035, 0.235, 0.765])
        line(q(u, 0.1), q(u, 1.7), 1.2, T(lit ? '#e0744a' : '#8f4550'));
    // the round window: dusk behind it, a heavy ring, spokes like rays
    const hole = room.disc(face, 0.5, c, r);
    coat(hole, 0, 7, () => T(lit ? '#3a1f2c' : '#2a1a2e', lit ? '#472630' : '#311d33'));
    dry();
    const at = (k, a) => q(0.5 + (k * r * Math.cos(a)) / 3.5, c + k * r * Math.sin(a));
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * Math.PI;
      S(
        [at(0.24, a), at(0.93, a)],
        far ? 3.6 : 3,
        T(lit ? '#d2603a' : '#8a3b42', lit ? '#c24e30' : '#7b343f'),
        { end: 'stop' },
      );
      if (!far)
        S([at(0.3, a + 0.05), at(0.9, a + 0.02)], 1, T(lit ? '#ffc48a' : '#b06a62'), {
          end: 'stop',
        });
    }
    const ring = (k, w, color, from = 0, to = 2 * Math.PI) =>
      S(
        Array.from({ length: 41 }, (_, i) => at(k, lerp(from, to, i / 40))),
        w,
        color,
        { type: 'round', end: 'stop' },
      );
    ring(0.24, 3.4, T(lit ? '#d2603a' : '#8a3b42'));
    ring(1.0, 8, T(lit ? '#8a2a21' : '#4c1c31'));
    ring(0.985, 3.4, T(gold[0]));
    if (!far) ring(1.03, 1.6, T(gold[1]), 0.2, 2.5);
    ring(0.12, 3.2, T(gold[0]));
    // gilded words: the name over the window, a verse down each side
    if (lit) {
      const [sl, sr, sb, st] = [0.29, 0.71, 1.8, 2.15];
      coat(room.rect('front', sl, sr, sb, st), null, 6, () => T('#6d1a1a', '#7a201d'), {
        length: 200,
      });
      dry();
      if (!far) {
        // 奎文閣, written right to left
        const WORDS = [
          [
            [
              [0.08, 0.02],
              [0.08, 1],
            ],
            [
              [0.08, 0.04],
              [0.42, 0.04],
            ],
            [
              [0.42, 0.04],
              [0.42, 0.34],
            ],
            [
              [0.08, 0.18],
              [0.42, 0.18],
            ],
            [
              [0.08, 0.33],
              [0.42, 0.33],
            ],
            [
              [0.58, 0.04],
              [0.92, 0.04],
            ],
            [
              [0.92, 0.04],
              [0.92, 1],
              [0.84, 0.94],
            ],
            [
              [0.58, 0.04],
              [0.58, 0.34],
            ],
            [
              [0.58, 0.18],
              [0.92, 0.18],
            ],
            [
              [0.58, 0.33],
              [0.92, 0.33],
            ],
            [
              [0.46, 0.42],
              [0.28, 0.62],
            ],
            [
              [0.42, 0.48],
              [0.62, 0.48],
              [0.3, 0.74],
            ],
            [
              [0.4, 0.54],
              [0.74, 0.74],
            ],
            [
              [0.36, 0.76],
              [0.36, 0.96],
            ],
            [
              [0.36, 0.77],
              [0.64, 0.77],
            ],
            [
              [0.64, 0.77],
              [0.64, 0.96],
            ],
            [
              [0.36, 0.95],
              [0.64, 0.95],
            ],
          ],
          [
            [
              [0.48, 0.0],
              [0.55, 0.15],
            ],
            [
              [0.06, 0.26],
              [0.94, 0.26],
            ],
            [
              [0.72, 0.28],
              [0.5, 0.62],
              [0.08, 0.96],
            ],
            [
              [0.28, 0.28],
              [0.5, 0.62],
              [0.94, 0.96],
            ],
          ],
          [
            [
              [0.12, 0.16],
              [0.88, 0.16],
            ],
            [
              [0.5, 0.0],
              [0.45, 0.2],
              [0.08, 0.46],
            ],
            [
              [0.52, 0.18],
              [0.92, 0.46],
            ],
            [
              [0.28, 0.52],
              [0.72, 0.52],
            ],
            [
              [0.5, 0.4],
              [0.5, 0.66],
            ],
            [
              [0.18, 0.67],
              [0.82, 0.67],
            ],
            [
              [0.26, 0.82],
              [0.74, 0.82],
            ],
            [
              [0.5, 0.69],
              [0.5, 0.97],
            ],
            [
              [0.08, 0.98],
              [0.92, 0.98],
            ],
          ],
        ];
        const size = 0.26;
        WORDS.forEach((strokes, k) => {
          const u0 = 0.36 + k * 0.14 - size / 7;
          for (const s of strokes)
            S(
              s.map(([a, b]) => q(u0 + (a * size) / 3.5, st - 0.045 - b * size)),
              1.45,
              T('#ffd987', '#f7c868'),
              { type: 'round', end: 'stop' },
            );
        });
      }
      const frame = room.rect('front', sl, sr, sb, st);
      frame.forEach((p, k) => line(p, frame[(k + 1) % 4], 2, T(gold[0]), { type: 'round' }));
    }
    for (const u of [0.12, 0.88]) {
      coat(room.rect(face, u - 0.045, u + 0.045, 0.45, 1.62), v, 6, () =>
        T(lit ? '#7a1f1c' : '#41182d'),
      );
      if (!far)
        for (let h = 0.55; h < 1.55; h += 0.2)
          for (let k = 0; k < 4; k++)
            S(
              [
                q(u + rand(-0.028, 0.0), h + rand(0, 0.12)),
                q(u + rand(0, 0.028), h + rand(0, 0.12)),
              ],
              1.2,
              T(gold[0], gold[1]),
              { type: 'round' },
            );
    }
  }
  dry();

  // --- turned balusters and their rail
  const rail = sc.box({ w: 4.96, d: 4.96, y0: 3.22, y1: 3.72 });
  for (const [face, n, c1, c2] of [
    ['side', 26, '#5d2236', '#8f4650'],
    ['front', 28, '#9c3324', '#ef9a62'],
  ]) {
    const q = (u, h) => rail[face](u, h);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const post = i % 7 === 0;
      line(q(u, 0.02), q(u, 0.46), post ? 5 : 2.8, T(c1));
      if (!far) line(q(u + 0.004, 0.08), q(u + 0.004, 0.4), 1, T(c2));
    }
    line(q(0, 0.06), q(1, 0.06), 3, T(c1));
    line(q(0, 0.47), q(1, 0.47), 5.4, T(c1));
    line(q(0, 0.5), q(1, 0.5), 1.8, T(c2));
  }
  dry();

  // --- two tiers of old tile, brown red and mossy grey
  const slope = (tile, side, width) => {
    const area = slopeArea(tile);
    const mid = side
      ? ['#5b4150', '#4e3c50', '#66484f']
      : ['#a4593c', '#94503a', '#b46a45', '#8b6650'];
    const a = tile(0, 0),
      b = tile(0, 1);
    coat(area, Math.atan2(b[1] - a[1], b[0] - a[0]), side ? 7 : 9, () => T(...mid), {
      length: 300,
      gap: 0.5,
      brush: { streak: 0.4 },
    });
    dry();
    // ribs run from eave to ridge, each with its shade and its light
    const n = Math.round(width / 0.145);
    for (let i = 0; i <= n; i++) {
      const t = -1 + (2 * i) / n;
      const rib = (o, a = 0.02, b = 0.97) =>
        Array.from({ length: 5 }, (_, k) =>
          tile(Math.max(-1, Math.min(1, t + o)), lerp(a, b, k / 4)),
        );
      S(
        rib((0.02 / width) * 2),
        3.4,
        T(side ? '#33293f' : '#5f3431', side ? '#3b2c42' : '#6d3a32'),
        { end: 'stop' },
      );
      S(
        rib((-0.035 / width) * 2),
        3,
        T(
          ...(side
            ? ['#75586a', '#6b5263', '#7e6470']
            : ['#c97c50', '#bd6c45', '#d59465', '#a88768']),
        ),
        { end: 'stop', load: 0.8 },
      );
      if (!far && !side)
        for (let k = 0; k < 5; k++) {
          const s = rand(0.03, 0.95);
          S(
            [tile(t - 0.02, s), tile(t - 0.02, s + 0.06)],
            2.2,
            T('#f0bd8a', '#e2a274', '#cfc0a0', '#8f9072'),
            { type: 'round', load: 0.6 },
          );
        }
    }
    dry();
    // years of rain: moss in transparent patches
    wash({
      area,
      color: tone(side ? '#3c4a58' : '#6b7a55'),
      load: 0.4,
      edge: 3 * U,
      uneven: 1,
      bloom: 28 * U,
      pool: 0,
      rough: 0.6,
    });
    wash({
      area,
      color: tone('#4a3350'),
      load: { from: [...tile(0, 1), 0.55], to: [...tile(0, 0.45), 0] },
      pool: 0,
      edge: 2 * U,
    });
    dry();
  };
  const eave = (tile, side) => {
    const e = (dy) =>
      Array.from({ length: 13 }, (_, i) => {
        const p = tile(-1 + i / 6, 0);
        return [p[0], p[1] + dy * U];
      });
    const down = sc.point(0, 1, 0)[1] < sc.point(0, 0, 0)[1] ? 1 : -1;
    S(e(5.5 * down), 6, T(side ? '#2d1d33' : '#52242c'), { end: 'stop' });
    S(e(0.5 * down), 4.4, T(side ? '#8a7080' : '#e6b98a'), { end: 'stop' });
    if (!far)
      for (let i = 0; i <= 34; i++) {
        const p = tile(-1 + i / 17, 0);
        S([[p[0], p[1] + 2.5 * down * U]], 3.2, T(side ? '#5c4152' : '#a4553a'), { type: 'round' });
      }
  };
  slope(lower.side.tile, true, 5.6);
  slope(lower.front.tile, false, 5.6);
  eave(lower.side.tile, true);
  eave(lower.front.tile, false);
  dry();
  const neck = sc.box({ w: 3.1, d: 3.1, y0: 5.92, y1: 6.2 });
  coat(neck.face('front'), null, 6, () => T('#5a2430', '#6b2a2f'), { length: 600 });
  coat(neck.face('side'), null, 6, () => T('#33203a', '#3d2238'), { length: 600 });
  const { G, front, flank, gable } = crest(sc);
  dry();
  slope(flank, true, G.w);
  wsh(gable, '#5e2a3c', 1, { rough: 0, pool: 0, grain: 0 });
  coat(gable, 0, 5, () => T('#5e2a3c', '#6a3040'), { length: 200, gap: 0.5 });
  line(gable[0], gable[1], 5, T('#b58a7a'));
  line(gable[1], gable[2], 5, T('#6a5566'));
  slope(front, false, G.w);
  eave(flank, true);
  eave(front, false);
  dry();

  // --- mortar hips, ridge, and what rides on them
  const cream = ['#ecd9b4', '#f6e8c8', '#d9bf97'];
  const dusk = ['#8d8198', '#9d8fa2'];
  const spine = (pts, w, lit = true) => {
    S(pts, w, T(...(lit ? ['#8a6a5c', '#7d5f5a'] : ['#4a3c54'])), { end: 'stop', type: 'round' });
    S(
      pts.map(([x, y]) => [x - 0.6 * U, y - 0.16 * w * U]),
      w * 0.55,
      T(...(lit ? cream : dusk)),
      { end: 'stop', type: 'round' },
    );
  };
  const rake = (tile, t, a, b) => Array.from({ length: 7 }, (_, i) => tile(t, lerp(a, b, i / 6)));
  spine(rake(lower.front.tile, 1, 0, 1), 6.5);
  spine(rake(lower.side.tile, -1, 0, 1), 5.5, false);
  spine(rake(lower.front.tile, -1, 0, 1), 7);
  spine(rake(front, 1, 0, 1), 6);
  spine(rake(flank, -1, 0, 1), 5, false);
  spine(rake(front, -1, 0, 1), 6.5);
  // corner scrolls
  const scroll = (x, y, z, out, size, lit) => {
    const [cx, cy] = P(x, y, z);
    const up = P(0, 1, 0)[1] < P(0, 0, 0)[1] ? -1 : 1;
    const o = (a, b) => [cx + out * a * size * U, cy + up * b * size * U];
    S(
      [o(-9, -1), o(0, 0), o(9, 5), o(13, 13), o(8, 20), o(2, 16), o(5, 11)],
      4.6,
      T(...(lit ? ['#a08672'] : ['#584a60'])),
      { type: 'round', end: 'taper' },
    );
    S([o(-7, 1), o(0, 2), o(8, 7), o(11, 13), o(7, 18)], 2.2, T(...(lit ? cream : dusk)), {
      type: 'round',
      end: 'taper',
    });
  };
  scroll(2.8, 5.64, -2.8, 1, 1.05, true);
  scroll(-2.8, 5.64, 2.8, -1, 0.9, false);
  scroll(-2.8, 5.64, -2.8, -1, 1.15, true);
  scroll(2.15, 6.36, -2.15, 1, 0.95, true);
  scroll(-2.15, 6.36, 2.15, -1, 0.8, false);
  scroll(-2.15, 6.36, -2.15, -1, 1.05, true);
  // the ridge
  const R = (x, h) => P(x, G.y1 + h, 0);
  for (const [h, w, c] of [
    [0.02, 11, '#8a6a5c'],
    [0.09, 9, '#d9bf97'],
    [0.17, 4, '#f6e8c8'],
  ])
    line(R(-1.66, h), R(1.66, h), w, T(c));
  // two dragons turned to the sun between them, built of overlapping scales
  for (const k of [-1, 1]) {
    const n = 30;
    const spineAt = (i) => {
      const f = i / n; // 0 at the tail, 1 at the head
      return [
        lerp(1.62, 0.5, f),
        0.24 +
          0.13 * Math.sin(f * 9.4 + 1.9) * (0.5 + 0.5 * f) +
          (0.28 * Math.max(0, f - 0.82)) / 0.18 +
          0.3 * (Math.max(0, 0.2 - f) / 0.2) ** 1.5,
      ];
    };
    const thick = (f) => 3 + 8.5 * Math.sin(Math.PI * Math.min(1, 0.18 + 0.8 * f)) ** 0.8;
    for (const [dy, kw, cs] of [
      [0.012, 1.25, ['#6d5a58', '#5d4d56']],
      [0, 1, ['#c9ad88', '#b89a7c', '#d9c09a']],
      [0.03, 0.5, ['#f6e8c8', '#fff3da']],
    ])
      for (let i = 0; i < n; i++) {
        const [a, h] = spineAt(i),
          [a2, h2] = spineAt(i + 1);
        S([R(k * a, h - 0.012 + dy), R(k * a2, h2 - 0.012 + dy)], thick(i / n) * kw, T(...cs), {
          type: 'round',
          end: 'stop',
        });
      }
    if (!far)
      for (let i = 4; i < n - 2; i += 2) {
        const [a, h] = spineAt(i);
        S([R(k * a, h + 0.05), R(k * (a + 0.05), h + 0.16)], 2, T('#e6cfa6', '#a58b74'), {
          type: 'round',
          end: 'taper',
        });
      }
    // tail curl, head, jaw and mane
    const d = (a, h) => R(k * a, h);
    S(
      [d(1.62, 0.62), d(1.7, 0.74), d(1.64, 0.88), d(1.5, 0.86), d(1.48, 0.74), d(1.56, 0.7)],
      4,
      T('#c9ad88'),
      { type: 'round', end: 'taper' },
    );
    S([d(0.54, 0.38), d(0.44, 0.46), d(0.31, 0.43)], 9, T('#7d6a62'), {
      type: 'round',
      end: 'taper',
    });
    S([d(0.54, 0.41), d(0.44, 0.49), d(0.32, 0.47)], 5.4, T('#ecd9b4'), {
      type: 'round',
      end: 'taper',
    });
    S([d(0.46, 0.4), d(0.36, 0.35)], 3.4, T('#b89a7c'), { type: 'round', end: 'taper' });
    for (const [a, h] of [
      [0.56, 0.74],
      [0.66, 0.7],
      [0.72, 0.6],
    ])
      S([d(0.46, 0.48), d(lerp(0.5, a, 0.5), h - 0.05), d(a, h)], 2.6, T('#d9bf97', '#a08672'), {
        type: 'round',
        end: 'taper',
      });
  }
  // the sun in its flames
  const disc = (r) =>
    Array.from({ length: 25 }, (_, i) =>
      R(r * Math.cos((i / 24) * 6.2832), 0.42 + r * Math.sin((i / 24) * 6.2832)),
    );
  for (const [a, l, w] of [
    [-0.1, 0.3, 4],
    [0.45, 0.34, 5],
    [1.0, 0.4, 6],
    [1.57, 0.5, 7],
    [2.14, 0.4, 6],
    [2.69, 0.34, 5],
    [3.24, 0.3, 4],
  ]) {
    const f = (r, o) => R(r * Math.cos(a + o), 0.42 + r * Math.sin(a + o));
    S([f(0.12, 0), f(0.6 * l + 0.05, 0.14), f(l, -0.05)], w, T('#8a6a5c'), {
      type: 'round',
      end: 'taper',
    });
    S([f(0.12, 0), f(0.6 * l + 0.04, 0.16), f(l - 0.03, -0.03)], w * 0.6, T('#f0d9ae', '#e3c08a'), {
      type: 'round',
      end: 'taper',
    });
  }
  coat(disc(0.17), 0, 4, () => T('#d9a457', '#e6b869'));
  S(disc(0.17), 3, T('#8a6a5c'), { type: 'round', end: 'stop' });
  S(disc(0.1), 2.2, T('#fff0cc'), { type: 'round', end: 'stop' });
  dry();
});

// The well's edge: a white balustrade with green ceramic panels over a wall of mossy brick.
helper('wellside', (sc, { tone = (c) => c, far = false } = {}) => {
  const { U, S, coat, pick, LEVEL, WELL_Z } = helper('place')();
  const T = (...c) => tone(pick(c));
  const X0 = -7.6,
    X1 = 5.4;
  const wall = sc.box({ x: (X0 + X1) / 2, z: WELL_Z, w: X1 - X0, d: 0.3, y0: LEVEL, y1: 0 });
  const face = wall.face('front');
  coat(face, null, 11, () => T('#a8926f', '#968563', '#b59c76', '#87805f'), { length: 60 });
  dry();
  const X = (x) => (x - X0) / (X1 - X0);
  {
    for (let h = 0.06; h < -LEVEL; h += 0.11)
      for (let x = X0 + rand(0, 0.3); x < X1; x += rand(0.24, 0.34)) {
        const c = T('#b59a74', '#94836a', '#7d7d5c', '#a67f5c', '#676a50');
        S([wall.front(X(x), h), wall.front(X(x + 0.22), h)], 6.4, c, {
          end: 'stop',
          load: rand(0.4, 1),
        });
      }
  }
  dry();
  wash({
    area: face,
    color: tone('#4e5f43'),
    load: { from: [...wall.front(0.5, 0), 0.4], to: [...wall.front(0.5, -LEVEL), 0.05] },
    uneven: 1,
    bloom: 40 * U,
    pool: 0,
  });
  wash({
    area: face,
    color: tone('#4a4468'),
    load: { from: [...wall.front(0.05, 0.5), 0.35], to: [...wall.front(0.6, 0.5), 0.02] },
    uneven: 0.8,
    bloom: 90 * U,
    pool: 0,
  });
  dry();
  // coping
  const cap = sc.box({ x: (X0 + X1) / 2, z: WELL_Z, w: X1 - X0, d: 0.5, y0: 0, y1: 0.12 });
  for (let k = 0; k < 2; k++)
    coat(cap.face('front'), null, 7, () => T('#e8d8b8', '#dccbb0', '#f0e2c4'), {
      length: 160,
      gap: 0.45,
    });
  coat(cap.face('top'), null, 4, () => T('#fbf0d6'), { length: 300 });
  dry();
  const step = 1.62;
  for (let x = X0; x < X1 - 0.1; x += step) {
    // one ceramic panel between two posts
    const b = sc.box({ x: x + step / 2, z: WELL_Z, w: step - 0.24, d: 0.12, y0: 0.12, y1: 0.84 });
    coat(b.face('front'), null, 9, () => T('#d9ccb0', '#cfc3ac'), { length: 300, gap: 0.42 });
    dry();
    const n = 5;
    for (let i = 0; i < n; i++)
      for (const [h0, h1] of [
        [0.1, 0.37],
        [0.37, 0.64],
      ]) {
        const u0 = ((i + 0.08) / n) * 0.94 + 0.03,
          u1 = ((i + 0.92) / n) * 0.94 + 0.03,
          um = (u0 + u1) / 2,
          hm = (h0 + h1) / 2;
        const q = [
          b.front(um, h0 + 0.015),
          b.front(u1, hm),
          b.front(um, h1 - 0.015),
          b.front(u0, hm),
        ];
        coat(q, 0, 6, () => T('#23423a', '#2c4b3e'));
        S([...q, q[0]], 3.2, T('#4c8a68', '#5d9a72', '#3f7a60'), { type: 'round', end: 'stop' });
        if (!far) S([q[3], q[2]], 1.2, T('#b9dba8', '#9acca0'), { type: 'round', end: 'stop' });
      }
    const rail = sc.box({ x: x + step / 2, z: WELL_Z, w: step, d: 0.2, y0: 0.78, y1: 0.92 });
    coat(rail.face('front'), null, 6, () => T('#eadbbd', '#f3e6ca'), { length: 300 });
    S([rail.front(0, 0.13), rail.front(1, 0.13)], 2.2, T('#fffaf0'), { end: 'stop' });
    S([rail.front(0, 0.0), rail.front(1, 0.0)], 1.6, T('#7d7186'), { end: 'stop' });
  }
  dry();
  for (let x = X0; x < X1 + 0.1; x += step) {
    const p = sc.box({ x, z: WELL_Z, w: 0.25, d: 0.25, y0: 0, y1: 1.08 });
    coat(p.face('front'), Math.PI / 2, 8, () => T('#f3e6ca', '#eadabd', '#f8eed8'), {
      length: 200,
      brush: { streak: 0.2 },
    });
    coat(p.face('side'), Math.PI / 2, 5, () => T('#aea1a9', '#a2959f'), { length: 200 });
    dry();
    wash({
      area: p.rect('front', 0, 1, 0, 0.6),
      color: tone('#77784f'),
      load: { from: [...p.front(0.5, 0), 0.7], to: [...p.front(0.5, 0.6), 0] },
      uneven: 1,
      bloom: 14 * U,
      pool: 0,
    });
    const c = sc.box({ x, z: WELL_Z, w: 0.36, d: 0.36, y0: 1.08, y1: 1.18 });
    coat(c.face('front'), null, 5, () => T('#f6ead0'), { length: 100 });
    coat(c.face('side'), null, 4, () => T('#9a90a6'), { length: 100 });
    const t = sc.box({ x, z: WELL_Z, w: 0.22, d: 0.22, y0: 1.18, y1: 1.3 });
    coat(t.face('front'), null, 5, () => T('#fbf3e0'), { length: 100 });
    coat(t.face('side'), null, 4, () => T('#a79cae'), { length: 100 });
    if (!far) S([c.front(0, 0), c.front(1, 0)], 1.5, T('#8b7f8e'), { end: 'stop' });
    dry();
  }
});
