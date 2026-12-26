/**
 * Passage 1: the sitter, an invented man with silver hair, and the color of everything on
 * him. Saves `sitter`, which builds the head and returns `want(x, y)`, the picture the
 * later passages paint toward. No paint yet.
 */
helper('sitter', () => {
  const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const unit = (v) => Math.max(0, Math.min(1, v));
  const h = helper('head')({
    x: 720,
    y: 850,
    scale: 45,
    turn: -0.34,
    nod: 0.02,
    cant: -0.05,
    light: [0.64, 0.5, 0.62],
    face: {
      neck: 5.2,
      cords: 0.6,
      neckline: [6.4, -15.4],
      side: [
        [-11.3, 2.5],
        [-10.4, 3.7],
        [-9.3, 4.7],
        [-8, 5.6],
        [-6.6, 6.1],
        [-5, 6.4],
        [-3, 6.8],
        [-1.5, 7],
        [0.5, 7],
        [3, 7],
        [6, 7],
        [8, 6.5],
        [10, 4.7],
        [11, 3],
        [11.7, 0.6],
      ],
    },
    eyes: { half: 1.4, upper: 0.46, lower: 0.38, gaze: [-0.08, 0.02] },
    brows: {
      line: [
        [-0.1, 1.5],
        [0, 1.52],
        [0.3, 1.72],
        [0.6, 1.85],
        [0.85, 1.6],
        [1.05, 1.2],
      ],
    },
    lips: { half: 2.45, upper: 0.42, lower: 0.72, bow: 0.1, smile: 0.12 },
    hair: {
      part: -0.4,
      volume: 0.8,
      lift: 1.1,
      fall: 1.5,
      root: [
        [0, 7.2],
        [0.2, 9],
        [0.45, 10.4],
        [0.7, 11.3],
        [1, 11.55],
      ],
    },
  });
  // flesh from shadow to light, OKLab: russet darks, greyer halftones, warm lights
  const FLESH = [
    [0, [0.27, 0.036, 0.028]],
    [0.2, [0.4, 0.05, 0.042]],
    [0.4, [0.55, 0.05, 0.052]],
    [0.58, [0.67, 0.038, 0.048]],
    [0.78, [0.79, 0.032, 0.056]],
    [1, [0.88, 0.018, 0.05]],
  ];
  const flesh = (v) => {
    let k = 0;
    while (k < FLESH.length - 2 && v > FLESH[k + 1][0]) k++;
    return between(
      FLESH[k][1],
      FLESH[k + 1][1],
      unit((v - FLESH[k][0]) / (FLESH[k + 1][0] - FLESH[k][0])),
    );
  };
  const want = (X, Y) => {
    const p = h.at(X, Y);
    if (!p) {
      // the wall: warm dark behind the light side of the head, lighter behind the shadow side
      const t = unit(X / canvas.width + (0.25 * Y) / canvas.height - 0.1);
      const n = noise(X / 260, Y / 340) * 0.05;
      return [0.6 - 0.26 * t + n, 0.014 + 0.012 * t, 0.05 - 0.02 * t + n * 0.1];
    }
    const bounce = 0.16 * Math.max(0, p.nz * 0.1 - p.nx * 0.8);
    const v = Math.min(1, p.key * 0.74 + p.air * 0.36 + bounce * 0.6);
    if (p.part === 'hair')
      return between([0.36, 0.004, 0.012], [0.74, 0.002, 0.014], unit(p.key ** 1.6 * 0.8 + bounce));
    if (p.part === 'cloth' || p.part === 'collar') {
      const fold =
        noise(p.x / 2.2 + p.y / 6, p.y / 5) * 0.1 + noise(p.x / 1.1 - p.y / 3, p.y / 3.5) * 0.05;
      return between([0.17, 0.004, -0.004], [0.4, -0.022, 0.012], unit(v * 1.02 - 0.06 + fold));
    }
    let c = flesh(v);
    // light thrown back into the far edge of the shadow
    c = between(
      c,
      [c[0] * 0.92 + 0.04, 0.03, 0.04],
      0.55 * unit((-p.nx - 0.45) / 0.5) * (1 - p.key),
    );
    if (p.part === 'ear') return [c[0] * Math.min(1.02, 0.95 - 0.44 + 0.5 * p.air), c[1], c[2]];
    if (p.part === 'neck') return [c[0] * 0.94, c[1] + 0.003, c[2]];
    // redder across cheeks and nose, cooler around the mouth and chin
    const a = Math.abs(p.x);
    const near = (cx, cy, w, t) => Math.exp(-(((a - cx) / w) ** 2) - ((p.y - cy) / t) ** 2);
    const red =
      0.018 * near(4, -2.6, 2.2, 1.9) +
      0.02 * near(0, -3.7, 1.3, 1) +
      0.01 * near(3.2, -0.9, 1.4, 0.5);
    const cool = 0.01 * near(1.5, -8.6, 3.2, 2.2);
    c = [c[0] - red * 0.5 - cool, c[1] + red - cool, c[2] + red * 0.2 - cool];
    const f = h.features(p);
    c = between(c, [c[0] * 0.78, 0.07, 0.042], f.upperLip * 0.85);
    c = between(c, [c[0] * 0.87, 0.075, 0.046], f.lowerLip * 0.85);
    c = between(c, [0.26, 0.06, 0.03], f.mouth * 0.85);
    c = between(c, [0.22, 0.05, 0.03], f.nostril);
    c = between(c, [0.46, 0.01, 0.022], f.brow * 0.7);
    c = between(c, [0.38, 0.056, 0.048], f.crease * 0.6);
    const eye = f.white + f.iris;
    if (eye > 0) {
      let e = between(
        [0.4, 0.02, 0.02],
        [0.77, 0.008, 0.02],
        Math.min(1, (0.3 + v * 0.75) * (1 - (0.6 * f.lidShade) / eye)),
      );
      e = between(e, [0.55, 0.07, 0.04], (0.8 * f.corner) / eye);
      e = between(e, [0.3, 0.012, 0.03], f.iris / eye);
      e = between(e, [0.1, 0.004, 0.004], f.pupil / eye);
      e = between(e, [0.95, 0, 0.01], f.glint / eye);
      c = between(c, e, Math.min(1, eye));
    }
    c = between(c, [0.2, 0.025, 0.02], Math.min(1, f.lash * 1.1));
    return between(c, [0.32, 0.04, 0.035], f.lowerLid * 0.45);
  };
  return { h, want };
});
