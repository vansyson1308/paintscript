/**
 * Compare kit: a passage that saves one helper, `compare`, which says how far a passage of
 * the painting is from the picture in mind, and which way. Run it before the passages that
 * use it:
 *
 *   paintscript run kits/compare.js check.js --in portrait.paint
 *
 * `want(x, y)` is the same function `toward` paints from: OKLab [l, a, b] at a canvas point,
 * or null where nothing is wanted. Name the parts and read the list from the top: the worst
 * comes first. Fix that one, compare again, and keep the change only if the list got better.
 *
 *   const compare = helper('compare');
 *   log(compare(want, { eye: { x: 300, y: 400, w: 120, h: 60 }, mouth: { x: 380, y: 640, w: 160, h: 80 } }));
 *
 * Each part gets `off`, the mean OKLab distance; `match`, how well its lights and darks agree,
 * 1 at best, whatever the overall key; and `move`, the [x, y] shift in pixels that would make
 * them agree best, so an eye painted 6 px too low says [0, -6].
 */
helper('compare', (want, parts, options = {}) => {
  const {
    /** Farthest shift tried, in pixels. */
    reach = 16,
    /** About how many points to look at in each part. */
    samples = 600,
  } = options;
  if (!(samples >= 4)) throw new RangeError('compare(): samples must be 4 or more');
  const inside = (x, y) => x >= 0 && y >= 0 && x < canvas.width && y < canvas.height;
  /** Correlation of the wanted lightness with the painted one, `dx, dy` away. */
  const agree = (spots, dx, dy) => {
    let [n, sa, sb, aa, bb, ab] = [0, 0, 0, 0, 0, 0];
    for (const { x, y, color } of spots) {
      if (!inside(x + dx, y + dy)) continue;
      const p = at(x + dx, y + dy).oklab.l;
      n++;
      sa += color[0];
      sb += p;
      aa += color[0] * color[0];
      bb += p * p;
      ab += color[0] * p;
    }
    // a third of the part off the canvas is too little to judge
    if (n < spots.length * 0.67) return 0;
    const spread = (aa - (sa * sa) / n) * (bb - (sb * sb) / n);
    return spread < 1e-9 ? 0 : (ab - (sa * sb) / n) / Math.sqrt(spread);
  };

  const list = [];
  for (const [name, area] of Object.entries(parts)) {
    const step = Math.max(1, Math.sqrt((area.w * area.h) / samples));
    const spots = [];
    for (let y = area.y + step / 2; y < area.y + area.h; y += step)
      for (let x = area.x + step / 2; x < area.x + area.w; x += step) {
        const color = inside(x, y) && want(x, y);
        if (color) spots.push({ x, y, color });
      }
    if (spots.length < 4) {
      list.push({ part: name, off: 0, match: 0, move: [0, 0], samples: spots.length });
      continue;
    }
    let off = 0;
    for (const { x, y, color } of spots) {
      const p = at(x, y).oklab;
      off += Math.sqrt((p.l - color[0]) ** 2 + (p.a - color[1]) ** 2 + (p.b - color[2]) ** 2);
    }
    const match = agree(spots, 0, 0);
    let best = { score: match, dx: 0, dy: 0 };
    // coarse first, then around the best one
    for (const [grain, span] of [
      [4, reach],
      [1, 3],
    ]) {
      const { dx: cx, dy: cy } = best;
      for (let dy = -span; dy <= span; dy += grain)
        for (let dx = -span; dx <= span; dx += grain) {
          const [mx, my] = [cx + dx, cy + dy];
          if (Math.max(Math.abs(mx), Math.abs(my)) > reach) continue;
          // a longer move has to earn it
          const score = agree(spots, mx, my) - 0.0004 * (Math.abs(mx) + Math.abs(my));
          if (score > best.score + 1e-6) best = { score, dx: mx, dy: my };
        }
    }
    list.push({
      part: name,
      off: Math.round((off / spots.length) * 1000) / 1000,
      match: Math.round(match * 1000) / 1000,
      // the painting's own feature sits at +d, so it has to go back by d
      move: [0 - best.dx, 0 - best.dy],
      samples: spots.length,
    });
  }
  return list.sort((a, b) => b.off - a.off);
});
