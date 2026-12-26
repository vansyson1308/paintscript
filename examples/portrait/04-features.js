/** Passage 4: small brushes only where a feature is; the planes keep their big strokes. */
const { h, want } = helper('sitter')();
const lay = helper('toward');
const busy = (x, y) => {
  let most = 0;
  for (const [dx, dy] of [
    [0, 0],
    [14, 0],
    [-14, 0],
    [0, 14],
    [0, -14],
  ]) {
    const f = h.features(h.at(x + dx, y + dy));
    most = Math.max(
      most,
      f.lash,
      f.crease,
      f.white,
      f.iris,
      f.mouth,
      f.upperLip,
      f.lowerLip,
      f.nostril,
      f.brow * 0.8,
    );
  }
  return most;
};
const [left, top] = h.point(-6.2, 3.2);
const [, bottom] = h.point(0, -9.5);
const region = { x: left, y: top, w: 13 * h.pxPerCm, h: bottom - top };
lay(want, {
  width: 12,
  tolerance: (x, y) => (busy(x, y) > 0.15 ? 0.028 : 0.055),
  region,
  vary: [0.009, 0.007],
  load: 0.36,
  hold: 0.14,
});
dry();
lay((x, y) => (busy(x, y) > 0.12 ? want(x, y) : null), {
  width: 5.5,
  tolerance: 0.032,
  region,
  vary: [0.006, 0.004],
  brush: { type: 'round' },
  load: 0.42,
  hold: 0.25,
  spacing: 0.7,
});
dry();
