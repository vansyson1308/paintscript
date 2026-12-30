/**
 * Head kit: a passage that saves one helper, `head`, for painting a portrait from
 * construction instead of from a photograph. Run it before the passages that use it:
 *
 *   paintscript run kits/head.js kits/toward.js sitter.js --out portrait.png
 *
 * It lays no paint. It builds a head as a surface in centimeters, turns it, lights it,
 * and answers questions about any canvas point: which part is there, where on the face it
 * is, how it faces, how much light reaches it, and which feature it belongs to. Colors,
 * brushes, and the likeness stay with the script.
 *
 *   const h = helper('head')({ x: 690, y: 840, scale: 45, turn: -0.4 });
 *   const p = h.at(700, 900);          // { part: 'face', x, y, nx, ny, nz, key, air } or null
 *   const f = h.features(p);           // { iris: 0, lash: 0, upperLip: 0.8, ... }
 *   const [x, y] = h.point(1.4, -6.9); // a corner of the mouth, on the canvas
 *   stroke({ path: h.lock(1, 0.2), brush: 'rigger', color: '#1d1512' });
 *   h.marks()['eyeIn.l'];              // a landmark on the surface, in centimeters
 *
 * Face axes, seen from the front: x runs right from the middle of the face, y up from the
 * line of the eyes, z out toward the viewer, all in centimeters. `turn` swings the face
 * (negative to the right of the canvas), `nod` tips it down, `cant` leans it. Every shape
 * number has an average default; pass `face`, `eyes`, `brows`, `lips`, `hair` to make a
 * person of it. Curves are lists of [position, value] knots. kits/likeness.js finds those
 * numbers from marks on reference pictures; `bare: true` answers only for the surface and its
 * marks, without drawing or lighting it, which is all that measuring needs.
 */
helper('head', (options) => {
  const {
    x: ox,
    y: oy,
    scale,
    turn = 0,
    nod = 0,
    cant = 0,
    light = [0.55, 0.5, 0.7],
    detail = 4,
    far = 150,
  } = options;
  for (const [key, v] of Object.entries({ x: ox, y: oy, scale, turn, nod, cant, detail, far }))
    if (typeof v !== 'number' || !Number.isFinite(v))
      throw new TypeError(`head(): ${key} must be a finite number`);
  if (!(scale > 0) || !(detail >= 1)) throw new RangeError('head(): scale and detail are positive');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** 0 below a, 1 above b, smooth between; a may be the larger. */
  const step = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const bell = (v, center, width) => Math.exp(-(((v - center) / width) ** 2));
  /** A smooth curve through [position, value] knots, level beyond the ends. */
  const curve = (knots) => {
    const n = knots.length;
    const slope = (i) => {
      const a = knots[Math.max(0, i - 1)];
      const b = knots[Math.min(n - 1, i + 1)];
      return (b[1] - a[1]) / (b[0] - a[0]);
    };
    const slopes = knots.map((_, i) => slope(i));
    return (t) => {
      if (t <= knots[0][0]) return knots[0][1];
      if (t >= knots[n - 1][0]) return knots[n - 1][1];
      let i = 0;
      while (knots[i + 1][0] < t) i++;
      const h = knots[i + 1][0] - knots[i][0];
      const u = (t - knots[i][0]) / h;
      const u2 = u * u;
      const u3 = u2 * u;
      return (
        (2 * u3 - 3 * u2 + 1) * knots[i][1] +
        (u3 - 2 * u2 + u) * h * slopes[i] +
        (3 * u2 - 2 * u3) * knots[i + 1][1] +
        (u3 - u2) * h * slopes[i + 1]
      );
    };
  };

  // ---- the shape of the head -------------------------------------------------------
  const face = {
    /** Depth of the mask at the middle, without nose and lips, chin to crown. */
    front: [
      [-11.3, 7.9],
      [-10, 8.7],
      [-8.8, 8.65],
      [-7, 8.75],
      [-5, 8.7],
      [-3, 8.55],
      [0, 8.6],
      [2, 9],
      [4, 9],
      [6, 8.55],
      [8, 7.4],
      [9.8, 5.4],
      [11, 3.2],
      [11.7, 0.6],
    ],
    /** Half width: chin, jaw, cheekbones, temples, crown. */
    side: [
      [-11.3, 2.2],
      [-10.5, 3.3],
      [-9.5, 4.3],
      [-8.2, 5.2],
      [-6.8, 5.8],
      [-5, 6.3],
      [-3, 6.75],
      [-1.5, 6.95],
      [0.5, 7],
      [3, 7.05],
      [6, 7.1],
      [8, 6.5],
      [10, 4.7],
      [11, 3],
      [11.7, 0.6],
    ],
    /** Depth behind the ears. */
    back: [
      [-11.4, 1],
      [-8, 3],
      [-5, 6],
      [0, 9],
      [5, 9.8],
      [8, 8.4],
      [10, 6],
      [11.7, 0.6],
    ],
    /** How square a slice is: 2 an ellipse, more a box. */
    square: [
      [-11.4, 1.95],
      [-9, 2.05],
      [-7, 2.2],
      [-3, 2.3],
      [2, 2.45],
      [6, 2.4],
      [11.7, 2],
    ],
    noseHeight: [
      [-5.35, 0],
      [-5, 0.12],
      [-4.65, 0.75],
      [-4.3, 1.55],
      [-3.85, 2.12],
      [-3.4, 2.2],
      [-2.8, 1.98],
      [-2, 1.6],
      [-1, 1.12],
      [0, 0.72],
      [0.8, 0.5],
      [1.8, 0],
    ],
    noseWidth: [
      [-5, 0.85],
      [-4.4, 0.92],
      [-3.6, 0.95],
      [-2.8, 0.8],
      [-1.5, 0.66],
      [0, 0.68],
      [1.5, 1.1],
    ],
    /** How flat its bridge and steep its sides: 2 is round. */
    noseSquare: 2.4,
    /** Soft swellings and hollows on both sides: [x, y, width, height, depth]. */
    bumps: [
      [2.9, 1.7, 2.3, 0.8, 0.22], // brow ridge
      [3.3, 0.35, 1.9, 1.05, -0.82], // eye socket
      [1.55, 0.45, 0.6, 0.9, -0.42], // its inner corner
      [3.3, -0.15, 1.5, 0.8, 0.72], // eyeball under the lids
      [1.2, -4.15, 0.42, 0.48, 0.62], // wing of the nose
      [0, -3.75, 0.75, 0.6, 0.18], // tip
      [4.7, -2, 1.9, 1.5, 0.42], // cheekbone
      [4.7, -5.8, 1.7, 1.9, -0.26], // hollow under it
      [0, -6.7, 2.8, 2, 0.5], // the teeth behind the lips
      [0, -5.6, 0.26, 0.5, -0.12], // philtrum
      [0.45, -5.5, 0.22, 0.5, 0.07],
      [0, -8.75, 1.7, 0.55, -0.36], // groove above the chin
      [0, -10, 1.6, 0.95, 0.5], // chin
      [2.35, -7.05, 0.5, 0.6, -0.16], // corners of the mouth
    ],
    /** How far the edge of the jaw climbs from the chin to under the ear. */
    jaw: 5,
    /** How late it climbs: 1 straight away, 2 only near the ear. */
    jawBend: 1.6,
    /** Which of the swellings is the wing of the nose. */
    wing: 4,
    /** Height of the nostrils, and where each lies from the middle, its half width and height. */
    nostril: -4.68,
    nostrilAt: [0.7, 0.42, 0.17],
    neck: 5.35,
    /** How far the neck cords stand out. */
    cords: 0.28,
    /** The garment's neckline: radius and height at the side of the neck. */
    neckline: [6.15, -14.3],
    /** Size of the ears, against an average 6 cm, and where they hang: height and depth. */
    ear: 1,
    earAt: [-1.4, 0.2],
    /** How far the ear leans: 0 stands upright, 0.25 brings the lobe in to the jaw. */
    earLean: 0,
    ...options.face,
  };
  /** Eyes: center, half width, height of each lid over the axis, tilt, and where they look. */
  const eyes = {
    x: 3.2,
    y: -0.12,
    half: 1.5,
    upper: 0.52,
    lower: 0.42,
    tilt: 0.07,
    iris: 0.62,
    /** Half thickness of the lash line. */
    lash: 0.085,
    gaze: [0, 0],
    ...options.eyes,
  };
  /** Brows: inner and outer end, and the middle line and half thickness along them, 0 to 1. */
  const brows = {
    from: 1.4,
    to: 5.6,
    line: [
      [-0.1, 1.5],
      [0, 1.55],
      [0.3, 1.85],
      [0.6, 2.05],
      [0.85, 1.9],
      [1.05, 1.55],
    ],
    thick: [
      [0, 0.3],
      [0.3, 0.4],
      [0.6, 0.36],
      [1, 0.08],
    ],
    ...options.brows,
  };
  /** Lips: the parting line, half width, and how full each lip is. */
  const lips = {
    y: -6.95,
    half: 2.35,
    upper: 0.62,
    lower: 0.95,
    bow: 0.16,
    /** How far toward the corners the lower lip stays full: lower is rounder. */
    full: 2.4,
    /** The same for the upper lip: near 1 it falls straight from the bow to the corner. */
    arch: 1.7,
    /** How dark the corners are. */
    corner: 0.65,
    swell: 0.4,
    smile: 0,
    ...options.lips,
  };
  /**
   * Hair falls in locks from a parting: `root` is the height of the parting from the
   * forehead (0) to the back of the crown (1); `tip` gives, for the left and right of the
   * canvas, the angle around the head and the height where each lock ends.
   */
  const tip = {
    angle: [
      [0, 0.95],
      [0.14, 1.1],
      [0.27, 1.26],
      [0.4, 1.5],
      [0.55, 1.8],
      [0.7, 2.1],
      [1, 3.05],
    ],
    height: [
      [0, 4],
      [0.14, 1.6],
      [0.27, -1.2],
      [0.34, 0],
      [0.44, 1.7],
      [0.55, 0.9],
      [0.66, -2.6],
      [0.8, -4.6],
      [1, -5.2],
    ],
  };
  const hair = {
    part: -0.3,
    root: [
      [0, 6.7],
      [0.2, 8.7],
      [0.45, 10.4],
      [0.7, 11.3],
      [1, 11.55],
    ],
    volume: 1.45,
    lift: 0.8,
    fall: 2.1,
    left: tip,
    right: tip,
    ...options.hair,
  };

  const front = curve(face.front);
  const half = curve(face.side);
  const back = curve(face.back);
  const square = curve(face.square);
  const noseHeight = curve(face.noseHeight);
  const noseWidth = curve(face.noseWidth);
  const browLine = curve(brows.line);
  const browThick = curve(brows.thick);

  const relief = (x, y) => {
    const a = Math.abs(x);
    let z = 0;
    for (const [cx, cy, sx, sy, d] of face.bumps) {
      const e = ((a - cx) / sx) ** 2 + ((y - cy) / sy) ** 2;
      if (e < 9) z += d * Math.exp(-e);
    }
    if (y < 1.8 && y > -5.4 && a < 3)
      z += noseHeight(y) * Math.exp(-((a / noseWidth(y)) ** face.noseSquare));
    const m = 1 - (a / lips.half) ** 2;
    if (m > 0) {
      const v = y - lips.y - lips.smile * (a / lips.half) ** 2;
      z += lips.swell * m * bell(v, 0.5, 0.36);
      z += lips.swell * 1.25 * m * bell(v, -0.62, 0.42);
      z -= 0.34 * Math.sqrt(m) * bell(v, 0, 0.15);
    }
    return z;
  };
  /** The skin at an angle around the head (0 is the nose) and a height. */
  const skin = (angle, y) => {
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    const n = square(y);
    const r =
      ((Math.abs(s) / half(y)) ** n + (Math.abs(c) / (c > 0 ? front(y) : back(y))) ** n) **
      (-1 / n);
    const x = r * s;
    return [x, y, r * c + (c > 0 ? relief(x, y) * Math.min(1, c * 2.2) : 0)];
  };

  /** Where the skin of the face ends below, given the cosine of the angle around the head. */
  const jaw = (c) =>
    face.front[0][0] + (c > 0 ? (1 - c) ** face.jawBend * face.jaw : face.jaw - c * 1.5);
  /** A point of the skin from its front coordinates, in space. */
  const onFace = (x, y) => {
    // walk around the head to where the skin is x to the side
    let a = Math.asin(clamp(x / half(y), -1, 1));
    for (let i = 0; i < 8; i++) a += (x - skin(a, y)[0]) / 9;
    return skin(a, y);
  };
  /** An ear as a dish hinged in front: rim, inner ridge, hollow, tragus. */
  const out = 0.72;
  const earPoint = (side, u, v, d) => [
    side * (6.95 + face.ear * (u * Math.sin(out) + d * Math.cos(out) - face.earLean * (3 - v))),
    face.earAt[0] + face.ear * (v + 0.12 * u),
    face.earAt[1] - face.ear * (u * Math.cos(out) - d * Math.sin(out)),
  ];
  /**
   * The points a draftsman measures a head by, in space on its own axes. Pairs end in `.l`
   * and `.r`, the left and right of the canvas. The likeness kit compares them with a sitter.
   */
  const marks = () => {
    const all = {};
    const mid = (name, y) => {
      all[name] = skin(0, y);
    };
    const pair = (name, place) => {
      all[`${name}.l`] = place(-1);
      all[`${name}.r`] = place(1);
    };
    const on = (name, x, y) => pair(name, (side) => onFace(side * x, y));
    const nose = face.noseHeight;
    mid('hairline', hair.root[0][1]);
    mid('noseTip', nose.reduce((a, b) => (b[1] > a[1] ? b : a))[0]);
    mid('noseBase', nose[1][0]);
    mid('lipTop', lips.y + lips.upper - 0.06);
    mid('lipPart', lips.y);
    mid('lipLow', lips.y - lips.lower);
    mid('chin', face.front[0][0]);
    on('eyeIn', eyes.x - eyes.half, eyes.y - eyes.tilt);
    on('eyeOut', eyes.x + eyes.half, eyes.y + eyes.tilt);
    on('lidTop', eyes.x, eyes.y + eyes.upper);
    on('lidLow', eyes.x, eyes.y - eyes.lower);
    const along = (t) => brows.from + (brows.to - brows.from) * t;
    on('browIn', along(0.03), browLine(0.03));
    on('browTop', along(0.5), browLine(0.5) + browThick(0.5));
    on('browLow', along(0.5), browLine(0.5) - browThick(0.5));
    on('browOut', along(0.98), browLine(0.98));
    const wing = face.bumps[face.wing];
    on('wing', wing[0] + 1.6 * wing[2], wing[1]);
    on('nostril', face.nostrilAt[0], face.nostril);
    on('bow', 0.62, lips.y + lips.upper * 0.9 + lips.bow);
    on('mouthEnd', lips.half, lips.y + lips.smile);
    pair('earTop', (side) => earPoint(side, 1.7, 3, 0.2));
    pair('earLow', (side) => earPoint(side, 1, -3, 0.1));
    return all;
  };

  // ---- pose and projection ---------------------------------------------------------
  const poser = (t, n, c) => {
    const [ct, st, cn, sn, cc, sc] = [
      Math.cos(t),
      Math.sin(-t),
      Math.cos(n),
      Math.sin(n),
      Math.cos(c),
      Math.sin(c),
    ];
    return ([x, y, z]) => {
      const x1 = x * ct + z * st;
      const z1 = z * ct - x * st;
      const y2 = y * cn - z1 * sn;
      return [x1 * cc - y2 * sc, x1 * sc + y2 * cc, y * sn + z1 * cn];
    };
  };
  const pose = poser(turn, nod, cant);
  const poseNeck = poser(turn * 0.35, 0, cant * 0.35);
  const poseBody = poser(turn * 0.35 + (options.shoulders ?? 0.12), 0, 0);
  // 1/64 px steps, so the last bit of a sine never decides which pixel a point falls in
  const snap = (v) => Math.round(v * 64) / 64;
  const project = ([x, y, z]) => {
    const k = (scale * far) / (far - z);
    return [snap(ox + x * k), snap(oy - y * k)];
  };

  // only the construction, for measuring: quick, and nothing to paint from
  if (options.bare) return { marks, skin, jaw, pose, project, face, eyes, brows, lips, hair };

  // ---- the surfaces, drawn into a small buffer of what is where ------------------------
  const w = Math.ceil(canvas.width / detail);
  const h = Math.ceil(canvas.height / detail);
  const size = w * h;
  const Z = new Float32Array(size).fill(-1e9);
  const part = new Uint8Array(size);
  const fields = Array.from({ length: 6 }, () => new Float32Array(size));
  const PARTS = [null, 'face', 'ear', 'neck', 'hair', 'collar', 'cloth'];

  const triangle = (a, b, c, id) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5));
    const x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5));
    const y1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
        const v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
        const t = 1 - u - v;
        if (u < -1e-6 || v < -1e-6 || t < -1e-6) continue;
        const z = u * a[2] + v * b[2] + t * c[2];
        const i = y * w + x;
        if (z <= Z[i]) continue;
        Z[i] = z;
        part[i] = id;
        for (let k = 0; k < 6; k++) fields[k][i] = u * a[3 + k] + v * b[3 + k] + t * c[3 + k];
      }
  };
  /** Draw a grid of local points. side: 1 or -1 for which way it faces, 0 for both. */
  const sheet = (rows, id, place, side) => {
    const R = rows.length;
    const C = rows[0].length;
    const P = rows.map((r) => r.map(place));
    const V = P.map((r, i) =>
      r.map((p, j) => {
        const a = P[Math.min(R - 1, i + 1)][j];
        const b = P[Math.max(0, i - 1)][j];
        const c = P[i][Math.min(C - 1, j + 1)];
        const d = P[i][Math.max(0, j - 1)];
        const [ux, uy, uz] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        const [vx, vy, vz] = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const f = (side || (nz < 0 ? -1 : 1)) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        const k = (scale * far) / (far - p[2]) / detail;
        return [
          ox / detail + p[0] * k,
          oy / detail - p[1] * k,
          p[2],
          rows[i][j][0],
          rows[i][j][1],
          rows[i][j][2],
          nx * f,
          ny * f,
          nz * f,
        ];
      }),
    );
    for (let i = 0; i < R - 1; i++)
      for (let j = 0; j < C - 1; j++) {
        if (V[i][j][8] < -0.3 && V[i + 1][j + 1][8] < -0.3) continue;
        triangle(V[i][j], V[i][j + 1], V[i + 1][j], id);
        triangle(V[i][j + 1], V[i + 1][j + 1], V[i + 1][j], id);
      }
  };
  const grid = (rows, columns, at) =>
    Array.from({ length: rows + 1 }, (_, i) =>
      Array.from({ length: columns + 1 }, (_, j) => at(i / rows, j / columns)),
    );

  // skin, with more columns toward the front; the lower edge follows the jaw up to the ear
  sheet(
    grid(190, 170, (v, u) => {
      const k = u * 2 - 1;
      const angle = Math.PI * (0.6 * k + 0.4 * k * k * k);
      const c = Math.cos(angle);
      return skin(angle, 11.68 + (jaw(c) - 11.68) * v);
    }),
    1,
    pose,
    1,
  );
  for (const side of [-1, 1])
    sheet(
      grid(26, 48, (r, t) => {
        const cx = Math.cos(t * 2 * Math.PI);
        const cy = Math.sin(t * 2 * Math.PI);
        const u = 1.35 + cx * (1.65 + 0.35 * cy) * (cy < -0.5 ? 0.8 : 1) * r;
        const v = cy * 3 * r;
        let d = 0.5 * bell(r, 0.86, 0.13) * (cy > -0.75 ? 1 : 0.4);
        d += 0.36 * bell(r, 0.52, 0.13) * (cx > -0.2 ? 1 : 0.2);
        d -= 0.95 * Math.exp(-((u - 1.1) ** 2 + (v + 0.35) ** 2) / 0.55);
        d += 0.35 * Math.exp(-((u - 0.15) ** 2) / 0.1 - (v + 0.4) ** 2 / 0.35);
        return earPoint(side, u, v, d - Math.max(0, r - 0.93) * 7);
      }),
      2,
      pose,
      side,
    );
  sheet(
    grid(60, 90, (t, q) => {
      const angle = (q * 2 - 1) * Math.PI;
      const c = Math.cos(angle);
      const y = -5 - t * 18;
      const flare = Math.max(0, (t - 0.5) / 0.5) ** 2;
      // the slope of the shoulder muscle starts high, behind
      const slope = 1.5 * Math.max(0, (t - 0.18) / 0.5) ** 1.5 * step(0.5, -0.2, c);
      const x = Math.sin(angle) * (face.neck + flare * 8 + slope);
      let z = c * (face.neck + 0.05 + flare * 1.2) - 2.4 - t;
      if (c > 0) {
        z += 0.5 * bell(x, 0, 0.8) * bell(y, -15, 1.1);
        z += face.cords * bell(Math.abs(x), 1 + (1 - t) * 4.4, 1) * Math.min(1, t * 5);
      }
      return [x, y, z];
    }),
    3,
    poseNeck,
    1,
  );
  // shoulders in a plain garment, and its collar standing off the neck
  sheet(
    grid(50, 100, (t, q) => {
      const angle = (q * 2 - 1) * Math.PI;
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      const wide = face.neckline[0] + 0.45 + 16.5 * (1 - Math.exp(-t * 5.2)) + t * 2;
      const deep = face.neckline[0] + 0.25 + 5.5 * (1 - Math.exp(-t * 4));
      const r = ((Math.abs(s) / wide) ** 2.3 + (Math.abs(c) / deep) ** 2.3) ** (-1 / 2.3);
      return [
        r * s,
        face.neckline[1] - 1.3 - 26 * t + (c < 0 ? 1.6 : -1.3 * c) * (1 - t),
        r * c - 3.2,
      ];
    }),
    6,
    poseBody,
    1,
  );
  sheet(
    grid(12, 90, (t, q) => {
      const angle = (q * 2 - 1) * Math.PI;
      const c = Math.cos(angle);
      const roll = t * Math.PI;
      const r = face.neckline[0] + 0.55 * Math.sin(roll) + (1 - Math.cos(roll)) * 0.45;
      return [
        Math.sin(angle) * r,
        face.neckline[1] - (1 - Math.cos(roll)) * 0.95 + (c < 0 ? 1.5 : -1.5 * c),
        c * r * 0.98 - 3 + (c > 0 ? 0.35 : 0),
      ];
    }),
    5,
    poseBody,
    0,
  );

  // ---- hair ------------------------------------------------------------------------
  const root = curve(hair.root);
  const ends = {
    [-1]: {
      angle: curve(hair.left.angle),
      height: curve(hair.left.height),
      full: hair.left.full ?? 1,
    },
    1: {
      angle: curve(hair.right.angle),
      height: curve(hair.right.height),
      full: hair.right.full ?? 1,
    },
  };
  /** A point on a lock: side -1 or 1, u from the forehead to the crown, t from root to tip. */
  const lockPoint = (
    side,
    u,
    along,
    { long = 1, volume = 1, off = 0, sweep = 0, wave = 0, phase = 0 } = {},
  ) => {
    const t = clamp(along, 0, 1);
    const y0 = root(u);
    const y1 = y0 + (ends[side].height(u) - y0) * long;
    const bend = wave * t * Math.sin(phase + 7 * t);
    const angle =
      hair.part +
      (side * ends[side].angle(u) + sweep * t - hair.part) * (1 - (1 - t) ** 1.7) +
      bend;
    // locks at the forehead drop as \`fall\` says: near 1 straight across it, 2 and up late
    const drop = hair.fall + (1.6 - hair.fall) * u;
    const y = y0 + (y1 - y0) * (0.12 * t + 0.88 * t ** drop);
    const p = skin(angle, clamp(y, -5.5, 11.6));
    const r = Math.sqrt(p[0] ** 2 + p[2] ** 2) || 1;
    const lift =
      (hair.volume + hair.lift * (1 - u) * (side * hair.part < 0 ? 1 : 0.2)) * ends[side].full;
    const rise = Math.max(0, Math.sin(Math.PI * (0.12 + t * 0.88))) ** 0.8 * (1 - 0.35 * t);
    const top = Math.max(0, (y - 4.5) / 7.1);
    // fullest over the forehead and crown, closer to the head at the sides
    const v = (0.35 + lift * rise * (0.5 + 0.5 * Math.min(1, top * 2))) * volume + off;
    const k = (v * (1 - 0.45 * top)) / r;
    return [p[0] * (1 + k), y + v * top * 1.05, p[2] * (1 + k)];
  };
  if (options.hair !== null)
    for (const side of [-1, 1])
      for (const [volume, long] of [
        [0.55, 0.93],
        [1, 1],
      ])
        sheet(
          grid(60, 90, (t, u) =>
            lockPoint(side, u, t, {
              volume,
              long: long * (1 + 0.05 * Math.sin(u * 39 + side) + 0.05 * Math.sin(u * 83)),
              off:
                (0.17 * Math.sin(u * 47 + 1.5 * t + side) + 0.09 * Math.sin(u * 101 + 1.3)) *
                Math.min(1, t * 5),
            }),
          ),
          4,
          pose,
          0,
        );

  // ---- light -------------------------------------------------------------------------
  const norm = Math.sqrt(light[0] ** 2 + light[1] ** 2 + light[2] ** 2);
  const [lx, ly, lz] = light.map((v) => v / norm);
  const cm = scale / detail;
  /** Mean over a square, counting only what the head covers. */
  const blur = (from, r) => {
    const pass = (src, stride, count, line, lines) => {
      const dst = new Float32Array(size);
      for (let l = 0; l < lines; l++) {
        let sum = 0;
        let n = 0;
        const at = (i) => l * line + i * stride;
        for (let i = -r; i < count + r; i++) {
          const a = i + r;
          if (a < count && part[at(a)]) {
            sum += src[at(a)];
            n++;
          }
          const b = i - r - 1;
          if (b >= 0 && b < count && part[at(b)]) {
            sum -= src[at(b)];
            n--;
          }
          if (i >= 0 && i < count) dst[at(i)] = n > 0 ? sum / n : 0;
        }
      }
      return dst;
    };
    return pass(pass(from, 1, w, w, h), w, h, 1, w);
  };
  const open = new Float32Array(size).fill(1);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!part[i]) continue;
      for (let k = 1; k <= 20 && open[i] > 0; k++) {
        const d = 0.4 * k + 0.02 * k * k;
        const X = Math.round(x + lx * d * cm);
        const Y = Math.round(y - ly * d * cm);
        if (X < 0 || Y < 0 || X >= w || Y >= h) break;
        const j = Y * w + X;
        const over = part[j] ? Z[j] - Z[i] - lz * d : 0;
        if (over > 0.12 && over < 9)
          open[i] = Math.min(open[i], 1 - step(0.1, 0.35 + 0.05 * d, over));
      }
    }
  const cast = blur(open, Math.max(1, Math.round(0.12 * cm)));
  const around = blur(Z, Math.max(1, Math.round(1.3 * cm)));

  /** What is at a canvas point, or null where the head is not. */
  const at = (X, Y) => {
    const fx = clamp(X / detail - 0.5, 0, w - 1);
    const fy = clamp(Y / detail - 0.5, 0, h - 1);
    const x0 = Math.min(w - 2, Math.floor(fx));
    const y0 = Math.min(h - 2, Math.floor(fy));
    const id = part[Math.round(fy) * w + Math.round(fx)];
    if (!id) return null;
    const v = [0, 0, 0, 0, 0, 0, 0, 0];
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      const i = (y0 + (k >> 1)) * w + x0 + (k & 1);
      if (part[i] !== id) continue;
      const m = (k & 1 ? fx - x0 : 1 - fx + x0) * (k >> 1 ? fy - y0 : 1 - fy + y0) + 1e-6;
      sum += m;
      for (let f = 0; f < 6; f++) v[f] += m * fields[f][i];
      v[6] += m * cast[i];
      v[7] += m * (Z[i] - around[i]);
    }
    const [fxx, fyy, fzz, nx, ny, nz, c, proud] = v.map((q) => q / sum);
    const facing = nx * lx + ny * ly + nz * lz;
    const shut = clamp(1 + 0.28 * proud, 0.45, 1.12);
    return {
      part: PARTS[id],
      x: fxx,
      y: fyy,
      z: fzz,
      nx,
      ny,
      nz,
      /** Direct light, 0 to 1, with cast shadows. */
      key: step(-0.08, 1, facing) * c,
      /** Light from all around, less in hollows and under edges. */
      air: (0.72 + 0.24 * ny + 0.12 * nz) * shut,
    };
  };

  /** How much of each feature, 0 to 1, lies at a point of the face from \`at()\`. */
  const features = (p) => {
    const f = {
      brow: 0,
      upperLip: 0,
      lowerLip: 0,
      mouth: 0,
      nostril: 0,
      white: 0,
      iris: 0,
      pupil: 0,
      glint: 0,
      corner: 0,
      lash: 0,
      crease: 0,
      lowerLid: 0,
      lidShade: 0,
    };
    if (p?.part !== 'face' || p.nz < -0.05) return f;
    const { x, y } = p;
    const a = Math.abs(x);
    const l = a / lips.half;
    if (l < 1.12 && Math.abs(y - lips.y) < 2) {
      const line = lips.y - 0.05 * bell(a, 0, 0.5) + lips.smile * Math.min(1, l) ** 2;
      const over =
        l < 1
          ? lips.upper * (1 - l ** lips.arch) +
            lips.bow * bell(a, 0.62, 0.35) -
            0.06 * bell(a, 0, 0.25)
          : 0;
      const under = l < 1 ? lips.lower * (1 - l ** lips.full) ** 0.8 : 0;
      const inside =
        step(-0.07, 0.1, line + over - y) *
        step(-0.12, 0.14, y - line + under) *
        step(-0.05, 0.25, lips.half - a);
      f[y > line ? 'upperLip' : 'lowerLip'] = inside;
      f.mouth = bell(y, line, 0.09) * step(lips.half + 0.15, lips.half - 0.35, a);
      f.mouth = Math.max(f.mouth, lips.corner * bell(a, lips.half, 0.22) * bell(y, line, 0.17));
    }
    f.nostril = Math.min(
      1,
      1.05 *
        bell(a, face.nostrilAt[0], face.nostrilAt[1]) *
        bell(y - face.nostril - 0.12 * (a - face.nostrilAt[0]), 0, face.nostrilAt[2]),
    );
    const b = (a - brows.from) / (brows.to - brows.from);
    if (b > -0.1 && b < 1.06) {
      const th = browThick(b);
      f.brow =
        step(th + 0.2, th - 0.2, Math.abs(y - browLine(b))) *
        step(-0.08, 0.12, b) *
        step(1.05, 0.88, b);
    }
    const t = (a - eyes.x) / eyes.half;
    if (Math.abs(t) < 1.3 && Math.abs(y - eyes.y) < 1.8) {
      const k = clamp(t, -1, 1);
      const axis = eyes.y + eyes.tilt * t;
      const upper = axis + eyes.upper * (1 - Math.abs(k + 0.12 * (1 - k * k)) ** 2.3);
      const lower = axis - eyes.lower * (1 - Math.abs(k - 0.1 * (1 - k * k)) ** 2.4);
      const inside =
        Math.abs(t) < 1 ? step(-0.03, 0.05, upper - y) * step(-0.03, 0.05, y - lower) : 0;
      const side = x < 0 ? -1 : 1;
      const ex = (a - eyes.x) * side - eyes.gaze[0];
      const ey = y - eyes.y - 0.08 - eyes.gaze[1];
      const r = Math.sqrt(ex * ex + ey * ey);
      f.iris = inside * step(eyes.iris + 0.06, eyes.iris - 0.05, r);
      f.pupil = inside * step(eyes.iris * 0.5, eyes.iris * 0.38, r);
      const gx = ex - 0.27 * Math.sign(lx || 1);
      f.glint = inside * step(0.13, 0.06, Math.sqrt(gx * gx + (ey - 0.24) ** 2));
      f.white = inside - f.iris;
      f.corner = inside * step(-0.78, -0.98, t);
      f.lidShade = inside * step(0.5, 0, upper - y);
      f.lash =
        bell(y, upper + 0.03, eyes.lash + 0.025 * Math.max(0, k)) * step(1.12, 0.95, Math.abs(t));
      f.lowerLid = bell(y, lower - 0.02, 0.06) * step(1.06, 0.9, Math.abs(t));
      f.crease = bell(y, upper + 0.27 + 0.05 * k, 0.08) * step(1.18, 0.7, Math.abs(t));
    }
    return f;
  };

  /**
   * The outlines of one or more parts as smooth canvas paths, inside on the left as they
   * run: for a long stroke along an edge, or a wash that stops at it.
   */
  const outline = (names, soften = 3) => {
    const ids = [names].flat().map((n) => PARTS.indexOf(n));
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && ids.includes(part[y * w + x]);
    // walk cell edges with the shape on the left; each corner leads to the next
    const next = new Map();
    const link = (x0, y0, x1, y1) => {
      const k = y0 * (w + 1) + x0;
      if (!next.has(k)) next.set(k, []);
      next.get(k).push(y1 * (w + 1) + x1);
    };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!inside(x, y)) continue;
        if (!inside(x, y - 1)) link(x + 1, y, x, y);
        if (!inside(x - 1, y)) link(x, y, x, y + 1);
        if (!inside(x, y + 1)) link(x, y + 1, x + 1, y + 1);
        if (!inside(x + 1, y)) link(x + 1, y + 1, x + 1, y);
      }
    const paths = [];
    for (const start of next.keys()) {
      let path = [];
      let k = start;
      while (next.get(k)?.length) {
        path.push([(k % (w + 1)) * detail, Math.floor(k / (w + 1)) * detail]);
        k = next.get(k).pop();
      }
      if (path.length < 24) continue;
      const n = path.length;
      for (let pass = 0; pass < soften; pass++)
        path = path.map((_, i) => {
          const sum = [0, 0];
          for (let d = -3; d <= 3; d++) {
            const q = path[(i + d + n) % n];
            sum[0] += q[0] / 7;
            sum[1] += q[1] / 7;
          }
          return sum;
        });
      paths.push(path.filter((_, i) => i % 3 === 0).map(([x, y]) => [snap(x), snap(y)]));
    }
    return paths.sort((a, b) => b.length - a.length);
  };

  return {
    at,
    features,
    outline,
    /** A point of the face from its front coordinates, on the canvas. */
    point: (x, y) => project(pose(onFace(x, y))),
    marks,
    /** Any point in space around the head, [x, y, z] on its own axes, on the canvas. */
    place: (p) => project(pose(p)),
    /** One lock of hair from root to tip as canvas points; null points were behind the head. */
    lock: (side, u, spec = {}) => {
      const { from = 0, to = 1, points = 14 } = spec;
      const path = [];
      for (let i = 0; i < points; i++) {
        const p = pose(lockPoint(side, u, from + ((to - from) * i) / (points - 1), spec));
        const q = project(p);
        const ix = Math.floor(q[0] / detail);
        const iy = Math.floor(q[1] / detail);
        const hidden = ix >= 0 && iy >= 0 && ix < w && iy < h && Z[iy * w + ix] > p[2] + 0.9;
        path.push(hidden ? null : q);
      }
      return path;
    },
    /** Canvas px in one centimeter of the face. */
    pxPerCm: scale,
  };
});
