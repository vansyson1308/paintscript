/** Passage 2: the wall in broad crossed strokes, then the big masses, nothing smaller than a thumb. */
const { h, want } = helper('sitter')();
const lay = helper('toward');
for (const [width, tolerance, hold] of [
  [150, 0.03, 0.25],
  [95, 0.03, 0.5],
]) {
  lay(want, {
    width,
    tolerance,
    hold,
    vary: [0.026, 0.011],
    brush: { type: 'flat', splay: 0.6, stiffness: 0.7 },
    load: 0.45,
    length: [1.5, 4],
    flow: (x, y) => (h.at(x, y) ? undefined : 0.9 + noise(x / 300, y / 300) * 2.2),
  });
  dry();
}
const head = { x: 120, y: 180, w: 1150, h: 1300 };
lay(want, { width: 60, tolerance: 0.04, vary: [0.014, 0.01], load: 0.45, region: head });
dry();
// the garment in long pulls from the neck outward, the way it hangs
const cloth = (x, y) => (['cloth', 'collar'].includes(h.at(x, y)?.part) ? want(x, y) : null);
for (const width of [84, 46])
  lay(cloth, {
    width,
    tolerance: 0.035,
    drift: 0.08,
    vary: [0.014, 0.006],
    brush: { type: 'flat', splay: 0.5 },
    load: 0.5,
    length: [3, 8],
    hold: 0.3,
    flow: (x, y) => Math.atan2(y - 1250, (x - 710) * 0.8) + noise(x / 160, y / 160) * 0.5,
    region: { x: 0, y: 1380, w: 1500, h: 620 },
  });
dry();
lay(want, { width: 26, tolerance: 0.05, load: 0.45, hold: 0.4, region: head });
dry();
