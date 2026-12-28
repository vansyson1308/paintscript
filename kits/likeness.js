/**
 * Likeness kit: a passage that saves one helper, `likeness`, for making the head kit's head
 * a particular person's by measuring reference pictures instead of guessing by eye. Run it
 * after kits/head.js. It lays no paint and reads no pictures: you mark the points.
 *
 *   paintscript run kits/head.js kits/toward.js kits/likeness.js sitter.js --out portrait.png
 *
 * On each picture, note where the marks of the head kit fall, in that picture's own px:
 * `eyeIn.l`, `wing.r`, `noseTip`, `chin`, and the rest of what `helper('head')(…).marks()`
 * lists (`.l` and `.r` are the left and right of the picture), plus `edge`, points along the
 * outline of jaw and cheeks. Any few will do; pictures from different sides complete each
 * other. One picture tells its lens and its moment; five or more tell the person.
 *
 *   const { measure, check } = helper('likeness')();
 *   const views = [{ name: 'front', marks: { 'eyeIn.l': [503, 520], … }, edge: [[205, 830], …] }, …];
 *   const { head } = measure(views);
 *   const h = helper('head')({ x: 700, y: 830, scale: 46, turn: -0.3, ...head });
 *   log(check(head, views)); // how far off, feature by feature, before any paint
 *
 * `frame` puts a face's lengths and widths in distances between the eyes, for a picture or a
 * head: look at it again after every change made by eye.
 *
 * How it works: the pose of the head in every picture and one shape for all of them are
 * solved together, by turns, starting from an average head and leaving it only as far as the
 * pictures insist. The shape comes back as options of the head kit.
 */
helper('likeness', () => {
  const FAR = 150;
  const side = (name) => (name.endsWith('.l') ? -1 : 1);
  const base = (name) => name.replace(/\.[lr]$/, '');
  const paired = (name) => /\.[lr]$/.test(name);
  const mirror = (p, s) => [p[0] * s, p[1], p[2]];

  /** Where a point of the head falls in a picture: the head kit's own pose and lens. */
  const see = (p, v) => {
    const [ct, st] = [Math.cos(v.turn), Math.sin(-v.turn)];
    const [cn, sn] = [Math.cos(v.nod), Math.sin(v.nod)];
    const [cc, sc] = [Math.cos(v.cant), Math.sin(v.cant)];
    const x1 = p[0] * ct + p[2] * st;
    const z1 = p[2] * ct - p[0] * st;
    const y2 = p[1] * cn - z1 * sn;
    const k = (v.scale * FAR) / (FAR - (p[1] * sn + z1 * cn));
    return [v.x + (x1 * cc - y2 * sc) * k, v.y - (x1 * sc + y2 * cc) * k];
  };

  /** Solve a small symmetric system by elimination. */
  const solve = (A, b) => {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let i = 0; i < n; i++) {
      let best = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[best][i])) best = j;
      [M[i], M[best]] = [M[best], M[i]];
      const d = M[i][i] || 1e-12;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const f = M[j][i] / d;
        for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k];
      }
    }
    return M.map((row, i) => row[n] / (row[i] || 1e-12));
  };
  /**
   * Least squares by damped steps: `off(p)` gives the errors at p. A big error counts by its
   * size, not its square, so one misplaced mark cannot pull the whole head.
   */
  const settle = (start, sizes, off, rounds = 12) => {
    const cost = (r) => r.reduce((s, e) => s + (Math.abs(e) < 1 ? e * e : 2 * Math.abs(e) - 1), 0);
    let p = [...start];
    let r = off(p);
    let c = cost(r);
    let damp = 1e-3;
    for (let k = 0; k < rounds; k++) {
      const J = p.map((v, i) => {
        const q = [...p];
        q[i] = v + sizes[i];
        return off(q).map((e, j) => (e - r[j]) / sizes[i]);
      });
      const w = r.map((e) => 1 / Math.max(1, Math.abs(e)));
      const A = J.map((a) => J.map((b) => a.reduce((s, e, j) => s + e * b[j] * w[j], 0)));
      const g = J.map((a) => -a.reduce((s, e, j) => s + e * r[j] * w[j], 0));
      let better = false;
      for (let t = 0; t < 6 && !better; t++) {
        const step = solve(
          A.map((row, i) => row.map((e, j) => (i === j ? e * (1 + damp) + 1e-9 : e))),
          g,
        );
        const q = p.map((v, i) => v + step[i]);
        const rq = off(q);
        const cq = cost(rq);
        if (cq < c) {
          better = true;
          if (c - cq < 1e-7 * c) k = rounds;
          [p, r, c] = [q, rq, cq];
          damp = Math.max(1e-9, damp / 5);
        } else damp *= 8;
      }
      if (!better) break;
    }
    return { p, cost: c };
  };

  /** What a mark is worth: a millimeter for a crisp corner, more where skin only turns. */
  const LOOSE = {
    hairline: 5,
    chin: 2.5,
    noseBase: 2,
    browIn: 2.5,
    browOut: 2.5,
    browTop: 1.6,
    browLow: 1.6,
    lidTop: 1.4,
    lidLow: 1.4,
    lipLow: 1.6,
    earTop: 4,
    earLow: 4,
  };
  const MM = 0.1;
  const POSE = ['turn', 'nod', 'cant', 'x', 'y', 'scale'];

  /** The pose that best carries these points onto a picture's marks. */
  const place = (points, view, start) => {
    const names = Object.keys(view.marks).filter((n) => points[base(n)]);
    if (names.length < 4) throw new RangeError('likeness: a picture needs at least 4 marks');
    const seen = names.map((n) => view.marks[n]);
    const span = Math.max(
      ...seen.map((a) => Math.max(...seen.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))),
    );
    const mean = (i) => seen.reduce((s, m) => s + m[i], 0) / seen.length;
    const tries = start
      ? [start]
      : [-1.2, -0.7, -0.25, 0.25, 0.7, 1.2].map((turn) => ({
          turn,
          nod: 0,
          cant: 0,
          x: mean(0),
          y: mean(1) - span * 0.2,
          scale: span / 14,
        }));
    let best = null;
    for (const t of tries) {
      const got = settle(
        POSE.map((k) => t[k]),
        [1e-3, 1e-3, 1e-3, 0.1, 0.1, 0.01],
        (p) => {
          const v = Object.fromEntries(POSE.map((k, i) => [k, p[i]]));
          const out = [];
          names.forEach((n, i) => {
            const q = see(mirror(points[base(n)], paired(n) ? side(n) : 1), v);
            const tol = v.scale * MM * (LOOSE[base(n)] ?? 1) * 1.5;
            out.push((q[0] - seen[i][0]) / tol, (q[1] - seen[i][1]) / tol);
          });
          // heads are mostly upright, and rarely nod far
          out.push(v.nod / 0.5, v.cant / 0.8);
          return out;
        },
        start ? 6 : 30,
      );
      if (!best || got.cost < best.cost) best = got;
    }
    return Object.fromEntries(POSE.map((k, i) => [k, best.p[i]]));
  };

  const copy = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]]));

  /** One set of points in space for all the pictures, and the pose of each. */
  const points = (views, average, give = 0.55) => {
    const start = {};
    for (const [n, p] of Object.entries(average)) if (!n.endsWith('.l')) start[base(n)] = [...p];
    const now = copy(start);
    let poses = views.map((v) => place(now, v));
    for (let round = 0; round < 14; round++) {
      for (const n of Object.keys(now)) {
        const sights = [];
        views.forEach((v, i) => {
          for (const [m, at] of Object.entries(v.marks))
            if (base(m) === n) sights.push([poses[i], paired(m) ? side(m) : 1, at]);
        });
        if (!sights.length) continue;
        const loose = LOOSE[n] ?? 1;
        const single = start[n][0] === 0;
        const got = settle(
          single ? now[n].slice(1) : now[n],
          single ? [1e-3, 1e-3] : [1e-3, 1e-3, 1e-3],
          (q) => {
            const p = single ? [0, ...q] : q;
            const out = p.map((e, i) => (e - start[n][i]) / give);
            for (const [v, s, at] of sights) {
              const o = see(mirror(p, s), v);
              const tol = v.scale * MM * loose * 1.5;
              out.push((o[0] - at[0]) / tol, (o[1] - at[1]) / tol);
            }
            return out;
          },
          4,
        );
        now[n] = single ? [0, ...got.p] : got.p;
      }
      poses = views.map((v, i) => place(now, v, poses[i]));
    }
    return { points: now, poses };
  };

  // ---- from points in space to the head kit's own numbers --------------------------------
  const between = (knots, t) => {
    if (t <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++)
      if (t <= knots[i][0]) {
        const [a, b] = [knots[i - 1], knots[i]];
        return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
      }
    return knots[knots.length - 1][1];
  };
  const bare = (options) => helper('head')({ x: 0, y: 0, scale: 1, ...options, bare: true });
  const shift = (knots, by) => knots.map(([t, v]) => [t, v + between(by, t)]);

  /** Options of the head kit whose marks fall on these points. */
  const shape = (want) => {
    const d = bare({});
    const start = d.marks();
    const at = (o, n) => o[n] ?? o[`${n}.r`];
    // heights first: everything on the face moves up or down with the marks around it
    const levels = [
      'chin',
      'lipLow',
      'lipPart',
      'noseBase',
      'noseTip',
      'eyeIn',
      'browLow',
      'hairline',
    ]
      .map((n) => [at(start, n)[1], at(want, n)[1]])
      .sort((a, b) => a[0] - b[0]);
    levels.push([levels[levels.length - 1][0] + 5, levels[levels.length - 1][1] + 5]);
    levels.unshift([levels[0][0] - 1, levels[0][1] - 1]);
    const level = (y) => between(levels, y);
    const high = (knots) => knots.map(([y, v]) => [level(y), v]);
    const eyeX = (want.eyeIn[0] + want.eyeOut[0]) / 2;
    const face = {
      ...d.face,
      side: high(d.face.side),
      front: high(d.face.front),
      back: high(d.face.back),
      noseHeight: high(d.face.noseHeight),
      noseWidth: high(d.face.noseWidth),
      nostril: want.nostril[1],
      bumps: d.face.bumps.map(([x, y, w, h, z]) => [
        Math.abs(y) < 2 && x > 1 ? (x * eyeX) / d.eyes.x : x,
        level(y),
        w,
        h,
        z,
      ]),
      earAt: [
        d.face.earAt[0] +
          (want.earTop[1] + want.earLow[1] - at(start, 'earTop')[1] - at(start, 'earLow')[1]) / 2,
        d.face.earAt[1] +
          (want.earTop[2] + want.earLow[2] - at(start, 'earTop')[2] - at(start, 'earLow')[2]) / 2,
      ],
      ear: (want.earTop[1] - want.earLow[1]) / (at(start, 'earTop')[1] - at(start, 'earLow')[1]),
    };
    const wing = face.bumps[face.wing];
    face.bumps[face.wing] = [
      wing[0] + want.wing[0] - at(start, 'wing')[0],
      want.wing[1],
      ...wing.slice(2),
    ];
    face.noseWidth = face.noseWidth.map(([y, w]) => [
      y,
      w * (y < want.noseTip[1] + 1 ? want.wing[0] / at(start, 'wing')[0] : 1),
    ]);
    const eyes = {
      ...d.eyes,
      x: eyeX,
      y: (want.eyeIn[1] + want.eyeOut[1]) / 2,
      half: (want.eyeOut[0] - want.eyeIn[0]) / 2,
      tilt: (want.eyeOut[1] - want.eyeIn[1]) / 2,
    };
    eyes.upper = want.lidTop[1] - eyes.y;
    eyes.lower = eyes.y - want.lidLow[1];
    const lips = {
      ...d.lips,
      y: want.lipPart[1],
      half: want.mouthEnd[0],
      upper: want.lipTop[1] - want.lipPart[1] + 0.06,
      lower: want.lipPart[1] - want.lipLow[1],
      smile: want.mouthEnd[1] - want.lipPart[1],
    };
    lips.bow = Math.max(0, want.bow[1] - lips.y - lips.upper * 0.9);
    // the brow keeps its curve and is bent to pass through the four marks
    const long = (want.browOut[0] - want.browIn[0]) / 0.95;
    const from = want.browIn[0] - 0.03 * long;
    const middle = (want.browTop[1] + want.browLow[1]) / 2;
    const line = d.brows.line;
    const thick = (want.browTop[1] - want.browLow[1]) / 2 / between(d.brows.thick, 0.5);
    const brows = {
      from,
      to: from + long,
      line: shift(line, [
        [0.03, want.browIn[1] - between(line, 0.03)],
        [0.5, middle - between(line, 0.5)],
        [0.98, want.browOut[1] - between(line, 0.98)],
      ]),
      thick: d.brows.thick.map(([t, v]) => [t, v * thick]),
    };
    // then depths, by looking at what comes out and correcting it
    const depth = ['chin', 'lipPart', 'noseBase', 'browIn', 'hairline'];
    for (let round = 0; round < 4; round++) {
      const have = bare({ face, eyes, brows, lips }).marks();
      const by = depth.map((n) => [want[n][1], want[n][2] - at(have, n)[2]]);
      const eye =
        (want.eyeIn[2] + want.eyeOut[2]) / 2 - (at(have, 'eyeIn')[2] + at(have, 'eyeOut')[2]) / 2;
      const nose = want.noseTip[2] - have.noseTip[2] - between(by, want.noseTip[1]);
      const tall = Math.max(...face.noseHeight.map((k) => k[1]));
      face.front = shift(face.front, by);
      face.noseHeight = face.noseHeight.map(([y, v]) => [y, (v * (tall + nose)) / tall]);
      // the socket carries the eye in or out
      face.bumps = face.bumps.map((b, i) =>
        i === 1
          ? [
              ...b.slice(0, 4),
              Math.max(b[4] - 0.25, Math.min(b[4] + 0.25, b[4] + eye - between(by, eyes.y))),
            ]
          : b,
      );
    }
    return { face, eyes, brows, lips };
  };

  /** Points along the outline of a picture's face, each with the way out of the head. */
  const outward = (view, pose, points3) => {
    const inside = see([0, points3.noseTip[1], 4], pose);
    const edge = view.edge ?? [];
    const near = (i, d) => {
      const j = i + d;
      const far =
        !edge[j] || Math.hypot(edge[j][0] - edge[i][0], edge[j][1] - edge[i][1]) > pose.scale * 3.2;
      return far ? edge[i] : edge[j];
    };
    return edge.flatMap((q, i) => {
      const [a, b] = [near(i, -1), near(i, 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!l) return [];
      let n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
      if (n[0] * (q[0] - inside[0]) + n[1] * (q[1] - inside[1]) < 0) n = [-n[0], -n[1]];
      return [{ q, n }];
    });
  };
  /** How far outside (+) the drawn outline each edge point of the head falls, in cm. */
  const overhang = (head, pose, edge) => {
    const seen = [];
    for (let i = 0; i <= 22; i++) {
      const angle = -2 + (4 * i) / 22;
      const low = head.jaw(Math.cos(angle));
      for (let j = 0; j <= 20; j++)
        seen.push(see(head.skin(angle, low + ((3 - low) * j) / 20), pose));
    }
    return edge.map(({ q, n }) => {
      let best = -1e9;
      for (const p of seen) {
        const out = (p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1];
        // only what is about level with the point speaks for it
        const along = Math.abs((p[0] - q[0]) * n[1] - (p[1] - q[1]) * n[0]);
        if (out > best && along < pose.scale * 2.2) best = out;
      }
      return best / pose.scale;
    });
  };

  /** Fit jaw and cheeks to the outlines, keeping every feature where it is. */
  const contour = (head, views, poses, points3) => {
    const edges = views.map((v, i) => outward(v, poses[i], points3));
    if (!edges.some((e) => e.length)) return head;
    const chin = head.face.front[0][0];
    const at = [chin, chin + 1.3, chin + 2.8, chin + 4.5, chin + 6.5, chin + 9, chin + 12];
    const make = (p) => ({
      ...head,
      face: {
        ...head.face,
        side: shift(head.face.side, [...at.map((y, i) => [y, p[i]]), [chin + 16, 0]]),
        front: shift(head.face.front, [
          [chin, p[7]],
          [chin + 2.4, p[7]],
          [chin + 4, 0],
        ]),
        jaw: head.face.jaw + p[8],
        jawBend: head.face.jawBend + p[9],
      },
    });
    const got = settle(
      [...at.map(() => 0), 0, 0, 0],
      [...at.map(() => 0.02), 0.02, 0.02, 0.02],
      (p) => {
        const now = bare(make(p));
        const out = views.flatMap((_, i) => overhang(now, poses[i], edges[i]).map((e) => e / 0.15));
        // smooth, and no farther from the average than the pictures ask
        for (let i = 0; i < 7; i++) out.push(p[i] / 0.9, i ? (p[i] - p[i - 1]) / 0.35 : 0);
        out.push(p[7] / 0.4, p[8] / 0.5, p[9] / 0.2);
        return out;
      },
      6,
    );
    return make(got.p);
  };

  /** The whole way: marks on pictures in, options for the head kit out. */
  const measure = (views) => {
    if (!Array.isArray(views) || !views.length)
      throw new TypeError('likeness.measure(): pass a list of pictures, each { marks, edge }');
    const { points: found, poses } = points(views, bare({}).marks());
    let head = shape(found);
    head = contour(head, views, poses, found);
    return { head, points: found, poses };
  };

  /**
   * How far a head is from the pictures, in millimeters: over all, by feature (the mean
   * error across the pictures, right of the picture and up positive), and along the outline.
   */
  const check = (head, views) => {
    const model = bare(head);
    const all = model.marks();
    const own = Object.fromEntries(
      Object.entries(all)
        .filter(([n]) => !n.endsWith('.l'))
        .map(([n, p]) => [base(n), p]),
    );
    const sums = {};
    const per = views.map((v) => {
      const pose = place(own, v);
      let sum = 0;
      let count = 0;
      for (const [n, q] of Object.entries(v.marks)) {
        if (!all[n] || /^(hairline|ear)/.test(n)) continue;
        const o = see(all[n], pose);
        const e = [((o[0] - q[0]) / pose.scale) * 10, ((q[1] - o[1]) / pose.scale) * 10];
        sums[n] ??= [0, 0, 0];
        sums[n][0] += e[0];
        sums[n][1] += e[1];
        sums[n][2]++;
        sum += e[0] ** 2 + e[1] ** 2;
        count++;
      }
      const edge = overhang(model, pose, outward(v, pose, own));
      return {
        name: v.name,
        pose,
        marks: Math.sqrt(sum / count),
        edge: edge.length ? 10 * Math.sqrt(edge.reduce((s, e) => s + e * e, 0) / edge.length) : 0,
      };
    });
    const mean = (k) => per.reduce((s, v) => s + v[k], 0) / per.length;
    const features = Object.entries(sums)
      .map(([name, [x, y, n]]) => ({ name, x: x / n, y: y / n }))
      .sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
    return { marks: mean('marks'), edge: mean('edge'), views: per, features };
  };

  /**
   * The frame of a face: how long its parts sit below the eyes and how wide it is on the way
   * down, all in distances between the eyes. Pass a picture, { marks, edge }, or a head from
   * the head kit, and compare the two: features can each be right and the face still be
   * someone else's. A width the outline does not reach on both sides is null.
   */
  const frame = (face) => {
    const drawn = typeof face.outline === 'function';
    const marks = drawn
      ? Object.fromEntries(Object.entries(face.marks()).map(([n, p]) => [n, face.place(p)]))
      : face.marks;
    const edge = drawn ? (face.outline(['face'])[0] ?? []) : (face.edge ?? []);
    const middle = (a, b) => {
      const [p, q] = [marks[a], marks[b]];
      if (!p || !q) throw new TypeError(`likeness.frame(): marks need ${a} and ${b}`);
      return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    };
    const l = middle('eyeIn.l', 'eyeOut.l');
    const r = middle('eyeIn.r', 'eyeOut.r');
    const apart = Math.hypot(r[0] - l[0], r[1] - l[1]);
    const [ux, uy] = [(r[0] - l[0]) / apart, (r[1] - l[1]) / apart];
    // across the face and down it, whichever way the head leans
    const own = ([x, y]) => {
      const [dx, dy] = [x - (l[0] + r[0]) / 2, y - (l[1] + r[1]) / 2];
      return [(dx * ux + dy * uy) / apart, (dy * ux - dx * uy) / apart];
    };
    const outline = edge.map(own);
    /** Where the outline passes one level on one side, between the points above and below. */
    const reach = (side, level) => {
      let above = null;
      let below = null;
      for (const p of outline) {
        if (p[0] * side <= 0) continue;
        if (p[1] <= level && (!above || p[1] > above[1])) above = p;
        if (p[1] >= level && (!below || p[1] < below[1])) below = p;
      }
      if (!above || !below) return null;
      const t = below[1] - above[1] < 1e-9 ? 0 : (level - above[1]) / (below[1] - above[1]);
      return Math.abs(above[0] + (below[0] - above[0]) * t);
    };
    const across = (level) => {
      if (level === null) return null;
      const [a, b] = [reach(-1, level), reach(1, level)];
      return a === null || b === null ? null : a + b;
    };
    const down = (name) => (marks[name] ? own(marks[name])[1] : null);
    const [nose, mouth, chin] = [down('noseBase'), down('lipPart'), down('chin')];
    const jaw = mouth === null || chin === null ? null : (mouth + chin) / 2;
    return {
      down: { nose, mouth, chin },
      wide: { nose: across(nose), mouth: across(mouth), jaw: across(jaw) },
    };
  };

  return { measure, check, frame, see };
});
