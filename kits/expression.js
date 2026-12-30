/**
 * Expression kit: a passage that saves one helper, `expression`, that puts a look on a head
 * from kits/head.js and tips it on its neck. Run it after that kit, before the passages:
 *
 *   paintscript run kits/head.js kits/expression.js sitter.js --out portrait.png
 *
 * It lays no paint. A smile is not a mouth: the corners go out and up, the cheeks rise, and
 * the lower lids follow. So a look here is a list of soft pulls on the whole resting face, and
 * the result answers the same questions as the head it was given:
 *
 *   const rest = helper('head')({ x: 690, y: 840, scale: 45 });
 *   const h = helper('expression')(rest, { smile: 0.6, lids: 0.3, tilt: 0.1 });
 *   const p = h.at(700, 900);        // the resting face as it is now seen there
 *   const f = h.features(p);         // lips, lids and irises have moved with it
 *   h.outline(['face']);             // so have the edges
 *
 * smile  0 at rest, 1 a broad smile with the mouth closed; below 0 the corners fall
 * lids   how far the lids close on the iris from above, 0 to 1
 * tilt   lean of the head in radians, positive clockwise. The neck leans with it, less and
 *        less down to the collar, which stays: a head tipped on an upright neck looks cut out.
 * pulls  more pulls of your own, each { at, by, reach } in centimeters of the face:
 *        `at` its middle [x, y], `by` how far that point goes, `reach` its half width and height
 *
 * Pulls slide the surface over the picture; they do not turn it. Light from `at()` stays that
 * of the resting face, so the fold beside the mouth and the lit cheek are the painter's to add.
 */
helper('expression', (head, options = {}) => {
  const { smile = 0, lids = 0, tilt = 0, pulls = [] } = options;
  for (const [key, v] of Object.entries({ smile, lids, tilt }))
    if (typeof v !== 'number' || !Number.isFinite(v))
      throw new TypeError(`expression(): ${key} must be a finite number`);
  if (Math.abs(smile) > 1.5) throw new RangeError('expression(): smile goes from -1.5 to 1.5');
  if (lids < 0 || lids > 1) throw new RangeError('expression(): lids goes from 0 to 1');
  if (Math.abs(tilt) > 0.5) throw new RangeError('expression(): tilt goes from -0.5 to 0.5');
  if (typeof head?.marks !== 'function' || typeof head.place !== 'function')
    throw new TypeError("expression(): the first argument is a head from helper('head')");

  const px = head.pxPerCm;
  const marks = head.marks();
  const all = [];
  const add = ([x, y], [dx, dy], [rx, ry], name) => {
    for (const v of [x, y, dx, dy, rx, ry])
      if (typeof v !== 'number' || !Number.isFinite(v))
        throw new TypeError(`expression(): ${name} needs at, by and reach as pairs of numbers`);
    if (!(rx > 0 && ry > 0)) throw new RangeError(`expression(): ${name}.reach must be positive`);
    if (dx === 0 && dy === 0) return;
    const c = head.point(x, y);
    const to = head.point(x + dx, y + dy);
    // the far side of a turned face is narrower, and so is what a pull reaches there
    const a = head.point(x - rx / 2, y);
    const b = head.point(x + rx / 2, y);
    const wide = Math.max(rx * px * 0.35, Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2));
    all.push([c[0], c[1], to[0] - c[0], to[1] - c[1], wide, ry * px]);
  };
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'l' : 'r';
    const at = (name) => marks[`${name}.${key}`];
    const [mx, my] = at('mouthEnd');
    const [ex, low] = at('lidLow');
    const top = at('lidTop')[1];
    add([mx, my], [side * 0.3 * smile, 0.5 * smile], [1, 0.8], 'smile');
    add([side * 3.5, (low + my) / 2], [side * 0.08 * smile, 0.42 * smile], [1.5, 1.3], 'smile');
    // a smile lifts the lower lid; a frown leaves it
    add([ex, low], [0, 0.16 * Math.max(0, smile)], [1.2, 0.32], 'smile');
    add([ex, top], [0, -(top - low) * 0.45 * lids], [1.2, 0.34], 'lids');
  }
  pulls.forEach((p, i) => {
    add(p?.at ?? [], p?.by ?? [], p?.reach ?? [], `pulls[${i}]`);
  });

  const cos = Math.cos;
  const sin = Math.sin;
  // the lean is whole at the chin and gone at the collar
  const chin = head.place(marks.chin);
  const collar = head.place([0, marks.chin[1] - 5.2, 0]);
  const lean = (y) => {
    const t = Math.max(0, Math.min(1, (collar[1] - y) / (collar[1] - chin[1])));
    return tilt * t * t * (3 - 2 * t);
  };
  const push = (x, y) => {
    let dx = 0;
    let dy = 0;
    for (const [cx, cy, vx, vy, rx, ry] of all) {
      const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (e > 9) continue;
      const g = Math.exp(-e);
      dx += vx * g;
      dy += vy * g;
    }
    return [dx, dy];
  };
  const turn = (x, y, angle) => {
    const dx = x - collar[0];
    const dy = y - collar[1];
    return [
      collar[0] + dx * cos(angle) - dy * sin(angle),
      collar[1] + dx * sin(angle) + dy * cos(angle),
    ];
  };
  /** Where a canvas point of the resting head goes. */
  const from = ([x, y]) => {
    const [dx, dy] = push(x, y);
    return turn(x + dx, y + dy, lean(y + dy));
  };
  /** Which canvas point of the resting head is seen at a point now. */
  const rest = ([x, y]) => {
    let q = [x, y];
    for (let i = 0; tilt !== 0 && i < 6; i++) q = turn(x, y, -lean(q[1]));
    let [u, v] = q;
    for (let i = 0; all.length > 0 && i < 7; i++) {
      const [dx, dy] = push(u, v);
      u = q[0] - dx;
      v = q[1] - dy;
    }
    return [u, v];
  };
  const moved = (p) => (p ? from(p) : p);

  return {
    ...head,
    at: (x, y) => head.at(...rest([x, y])),
    point: (x, y) => from(head.point(x, y)),
    place: (p) => from(head.place(p)),
    outline: (...given) => head.outline(...given).map((path) => path.map(moved)),
    lock: (...given) => head.lock(...given).map(moved),
    from,
    rest,
  };
});
