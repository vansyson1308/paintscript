/**
 * Trace kit: a passage that saves one helper, `trace`, for checking the drawing of a face, or
 * of anything else, against pictures taken from the same side, and for correcting it before
 * any paint goes down. It lays no paint and reads no pictures: you mark the points.
 *
 *   paintscript run kits/head.js kits/toward.js kits/trace.js sitter.js --out portrait.png
 *
 * `likeness.js` finds the one head behind several pictures. What a head does not model, such as
 * a hairline, the set of an ear, or a jaw at this very turn, is drawn by hand, and there the
 * features can all sit right while everything around them has slid. So note the same few points
 * on the picture and on the drawing, each in its own pixels, and the lines around them:
 *
 *   const { over, gaps, bend } = helper('trace')();
 *   const photo = { marks: { eyeL: [655, 705], eyeR: [1125, 795], mouth: [820, 1340] },
 *     lines: { jaw: [[262, 1240], [420, 1420], …], hairline: [[300, 430], …] } };
 *   const mine = { marks: { eyeL: [495, 640], … }, lines: { jaw: […], hairline: […] } };
 *   log(gaps(mine, [photo], { unit: 64 })); // worst line first, in units of 64 px
 *
 * `over` lays a picture on the drawing by the marks they share: moved, turned, and sized, never
 * stretched, so what does not fit still shows. `gaps` says how far each line of the drawing is
 * from the same line in the pictures, and which way. `bend` moves the drawing there: points that
 * should move, points that should stay, and a smooth sheet between.
 *
 *   const fix = bend(moves, { stay: Object.values(mine.marks) });
 *   const h = fix.view(helper('head')(sitter)); // the same head, drawn where the pictures have it
 */
helper('trace', () => {
  const finite = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);

  /** The move, turn, and size that best carry one set of marks onto another. */
  const over = (picture, drawing, hold) => {
    const names = (hold ?? Object.keys(picture.marks)).filter(
      (n) => finite(picture.marks[n]) && finite(drawing.marks[n]),
    );
    if (names.length < 2)
      throw new RangeError('trace.over(): picture and drawing must share at least 2 marks');
    const mean = (marks, i) => names.reduce((s, n) => s + marks[n][i], 0) / names.length;
    const [ax, ay] = [mean(picture.marks, 0), mean(picture.marks, 1)];
    const [bx, by] = [mean(drawing.marks, 0), mean(drawing.marks, 1)];
    let [re, im, size] = [0, 0, 0];
    for (const n of names) {
      const [px, py] = [picture.marks[n][0] - ax, picture.marks[n][1] - ay];
      const [qx, qy] = [drawing.marks[n][0] - bx, drawing.marks[n][1] - by];
      re += px * qx + py * qy;
      im += px * qy - py * qx;
      size += px * px + py * py;
    }
    if (size < 1e-9) throw new RangeError('trace.over(): the marks all lie on one point');
    const [c, s] = [re / size, im / size];
    const put = ([x, y]) => [bx + (x - ax) * c - (y - ay) * s, by + (x - ax) * s + (y - ay) * c];
    const off = names.map((n) => {
      const p = put(picture.marks[n]);
      return Math.hypot(p[0] - drawing.marks[n][0], p[1] - drawing.marks[n][1]);
    });
    return { put, scale: Math.hypot(c, s), turn: Math.atan2(s, c), fit: Math.max(...off) };
  };

  /** The nearest point of an open line, and whether it is one of the line's own ends. */
  const nearest = (line, [x, y]) => {
    let best = null;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l = dx * dx + dy * dy;
      const raw = l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0;
      const t = Math.max(0, Math.min(1, raw));
      const at = [a[0] + dx * t, a[1] + dy * t];
      const d = Math.hypot(at[0] - x, at[1] - y);
      const past = (i === 1 && raw < 0) || (i === line.length - 1 && raw > 1);
      if (!best || d < best.d) best = { at, d, past };
    }
    return best;
  };
  /** The same line with its points evenly apart. */
  const even = (line, n) => {
    const run = [0];
    for (let i = 1; i < line.length; i++)
      run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    let i = 1;
    return Array.from({ length: n }, (_, k) => {
      const at = (run[run.length - 1] * k) / (n - 1);
      while (i < line.length - 1 && run[i] < at) i++;
      const t = run[i] > run[i - 1] ? (at - run[i - 1]) / (run[i] - run[i - 1]) : 0;
      return [0, 1].map((q) => line[i - 1][q] + (line[i][q] - line[i - 1][q]) * t);
    });
  };

  /**
   * How far the lines of the drawing are from the pictures', worst first. `off` is the mean
   * distance, `move` the mean way to go, `[right, down]`, both in `unit` pixels of the drawing;
   * `moves` lists `[from, to]` pairs along the line, ready for `bend`. With several pictures the
   * target is their mean, and `apart` says how far they disagree: a gap no larger than that is
   * the pictures', not yours.
   */
  const gaps = (drawing, pictures, options = {}) => {
    const { hold, unit = 1, points = 9 } = options;
    if (!Array.isArray(pictures) || !pictures.length)
      throw new TypeError('trace.gaps(): pass a list of pictures, each { marks, lines }');
    if (!(points >= 2)) throw new RangeError('trace.gaps(): points must be 2 or more');
    const laid = pictures.map((p) => ({ p, put: over(p, drawing, hold).put }));
    const list = [];
    for (const [line, path] of Object.entries(drawing.lines ?? {})) {
      const theirs = laid
        .filter(({ p }) => p.lines?.[line]?.length > 1)
        .map(({ p, put }) => p.lines[line].map(put));
      if (!theirs.length || path.length < 2) continue;
      const moves = [];
      let apart = 0;
      for (const from of even(path, points)) {
        // a picture whose line stops short of this point has nothing to say about it
        const said = theirs.map((l) => nearest(l, from)).filter((n) => !n.past);
        if (!said.length) continue;
        const to = [0, 1].map((q) => said.reduce((s, n) => s + n.at[q], 0) / said.length);
        for (const n of said) apart = Math.max(apart, Math.hypot(n.at[0] - to[0], n.at[1] - to[1]));
        moves.push([from, to]);
      }
      if (!moves.length) continue;
      const mean = (f) => moves.reduce((s, m) => s + f(m), 0) / moves.length / unit;
      list.push({
        line,
        off: mean(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])),
        move: [mean(([a, b]) => b[0] - a[0]), mean(([a, b]) => b[1] - a[1])],
        apart: apart / unit,
        moves,
      });
    }
    return list.sort((a, b) => b.off - a.off);
  };

  /** Solve A x = b for several right sides, choosing the largest pivot. */
  const solve = (A, B) => {
    const n = A.length;
    const M = A.map((row, i) => [...row, ...B[i]]);
    const width = M[0].length;
    for (let i = 0; i < n; i++) {
      let best = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[best][i])) best = j;
      if (Math.abs(M[best][i]) < 1e-12)
        throw new RangeError('trace.bend(): the points lie on one line; add some that stay');
      [M[i], M[best]] = [M[best], M[i]];
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const f = M[j][i] / M[i][i];
        if (f) for (let k = i; k < width; k++) M[j][k] -= f * M[i][k];
      }
    }
    return M.map((row, i) => row.slice(n).map((v) => v / row[i]));
  };

  /**
   * A smooth correction of the drawing: `moves` are `[from, to]` pairs, `stay` points that keep
   * their place. `put` carries a point of the old drawing to the new one and `back` the other
   * way; `view(h)` wraps a head of the head kit, or anything with the same functions, so that
   * every passage after it paints the corrected one. `soft` above 0 lets the sheet miss a point
   * a little rather than buckle. A drawing cannot be folded: if points cross over, it says so.
   */
  const bend = (moves, options = {}) => {
    const { stay = [], soft = 0 } = options;
    const all = [...moves, ...stay.map((p) => [p, p])];
    if (all.length < 3) throw new RangeError('trace.bend(): give at least 3 points');
    if (!all.every((m) => finite(m[0]) && finite(m[1])))
      throw new TypeError('trace.bend(): moves are [[x, y], [x, y]] pairs, stay is [x, y] points');
    // the sheet is solved from the new drawing to the old, the way every lookup goes
    const xs = all.map((m) => m[1][0]);
    const ys = all.map((m) => m[1][1]);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const size = Math.max(x1 - x0, y1 - y0) || 1;
    const at = all.map((m) => [(m[1][0] - x0) / size, (m[1][1] - y0) / size]);
    const kernel = (d) => (d > 0 ? d * Math.log(d) : 0);
    const n = all.length;
    const A = [];
    for (let i = 0; i < n; i++)
      A.push([
        ...at.map((q, j) =>
          i === j ? soft * 0.01 : kernel((at[i][0] - q[0]) ** 2 + (at[i][1] - q[1]) ** 2),
        ),
        1,
        ...at[i],
      ]);
    for (let k = 0; k < 3; k++) A.push([...at.map((q) => (k ? q[k - 1] : 1)), 0, 0, 0]);
    const W = solve(A, [
      ...all.map((m) => [m[0][0] - m[1][0], m[0][1] - m[1][1]]),
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    const sheet = (x, y) => {
      const [u, v] = [(x - x0) / size, (y - y0) / size];
      const out = [0, 1].map((q) => W[n][q] + W[n + 1][q] * u + W[n + 2][q] * v);
      for (let i = 0; i < n; i++) {
        const k = kernel((u - at[i][0]) ** 2 + (v - at[i][1]) ** 2);
        out[0] += W[i][0] * k;
        out[1] += W[i][1] * k;
      }
      return out;
    };
    // looked up millions of times: kept on a grid, and let go to nothing outside the points
    const cells = 96;
    const step = (size * 1.5) / cells;
    const [gx, gy] = [(x0 + x1) / 2 - size * 0.75, (y0 + y1) / 2 - size * 0.75];
    const grid = [];
    for (let j = 0; j <= cells; j++)
      for (let i = 0; i <= cells; i++) {
        const [x, y] = [gx + i * step, gy + j * step];
        const out = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
        const t = Math.max(0, 1 - out / (size * 0.22));
        const k = t * t * (3 - 2 * t);
        grid.push(k ? sheet(x, y).map((v) => v * k) : [0, 0]);
      }
    const off = (x, y) => {
      const [a, b] = [(x - gx) / step, (y - gy) / step];
      if (!(a >= 0 && b >= 0 && a < cells && b < cells)) return [0, 0];
      const [i, j] = [Math.floor(a), Math.floor(b)];
      const [s, t] = [a - i, b - j];
      const k = j * (cells + 1) + i;
      return [0, 1].map(
        (q) =>
          (grid[k][q] * (1 - s) + grid[k + 1][q] * s) * (1 - t) +
          (grid[k + cells + 1][q] * (1 - s) + grid[k + cells + 2][q] * s) * t,
      );
    };
    for (let j = 0; j < cells; j++)
      for (let i = 0; i < cells; i++) {
        const k = j * (cells + 1) + i;
        const [p, r, d] = [grid[k], grid[k + 1], grid[k + cells + 1]];
        const area = (step + r[0] - p[0]) * (step + d[1] - p[1]) - (r[1] - p[1]) * (d[0] - p[0]);
        if (area <= 0)
          throw new RangeError(
            `trace.bend(): the drawing folds over itself near ${Math.round(gx + i * step)}, ${Math.round(gy + j * step)}; move those points less, or raise soft`,
          );
      }
    const back = (x, y) => {
      const d = off(x, y);
      return [x + d[0], y + d[1]];
    };
    const put = (x, y) => {
      let [a, b] = [x, y];
      for (let i = 0; i < 24; i++) {
        const d = off(a, b);
        const [na, nb] = [x - d[0], y - d[1]];
        const still = Math.abs(na - a) + Math.abs(nb - b) < 1e-3;
        [a, b] = [(a + na) / 2, (b + nb) / 2];
        if (still) break;
      }
      return [a, b];
    };
    const carry = (p) => (p ? [...put(p[0], p[1]), ...p.slice(2)] : p);
    const view = (h) => ({
      ...h,
      at: (x, y) => h.at(...back(x, y)),
      ...(h.point ? { point: (...p) => carry(h.point(...p)) } : {}),
      ...(h.place ? { place: (...p) => carry(h.place(...p)) } : {}),
      ...(h.lock ? { lock: (...p) => h.lock(...p).map(carry) } : {}),
      ...(h.outline ? { outline: (...p) => h.outline(...p).map((path) => path.map(carry)) } : {}),
    });
    return { put, back, view };
  };

  return { over, gaps, bend };
});
