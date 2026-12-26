/** Passage 3: the planes of the face and neck, in strokes that turn with the form. */
const { h, want } = helper('sitter')();
const lay = helper('toward');
const flesh = (x, y) => (['face', 'neck', 'ear'].includes(h.at(x, y)?.part) ? want(x, y) : null);
const region = { x: 300, y: 430, w: 820, h: 1130 };
const flat = { type: 'flat', stiffness: 0.5, splay: 0.3 };
lay(flesh, {
  width: 40,
  tolerance: 0.028,
  region,
  vary: [0.018, 0.013],
  load: 0.4,
  thinner: 0.1,
  brush: flat,
  length: [1.5, 4],
});
dry();
lay(flesh, {
  width: 22,
  tolerance: 0.032,
  region,
  vary: [0.014, 0.011],
  load: 0.42,
  thinner: 0.1,
  length: [1.5, 5],
});
dry();
// the pit of the neck needs a smaller brush to meet the collar
lay(flesh, {
  width: 15,
  tolerance: 0.04,
  region: { x: 380, y: 1330, w: 680, h: 330 },
  load: 0.38,
  hold: 0.25,
});
dry();
