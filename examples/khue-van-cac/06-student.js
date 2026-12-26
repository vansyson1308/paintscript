// The student who has stopped in front of it.
const { M, W, ink, flow, bend, hand } = helper('studio')();
if (M.lady) {
  const Y = helper('student')(),
    q = Y.at,
    C = M.khue,
    h = (l) => l.map(hand);
  W([Y.dress, Y.legs], M.shade, 0.08, { step: 4 });
  W(Y.hat, '#dcc08a', 0.55, { step: 4 });
  W(Y.head, '#d59b78', 0.8, { step: 3 });
  dry();
  W(
    [Y.shade, [q(-0.09, 0.16), q(0.06, 0.16), q(0.05, 0.1), q(0.02, 0.01), q(-0.08, 0.02)]],
    M.shade,
    0.42,
    { step: 4, edge: 1.1 },
  );
  W([q(0.12, 0.8), q(0.17, 0.42), q(0.22, 0.1), q(0.16, 0.1), q(0.12, 0.42)], M.shade, 0.22, {
    step: 4,
    edge: 1,
  });
  W([q(-0.23, 1.475), q(-0.12, 1.6), q(0.0, 1.735), q(-0.03, 1.46)], '#8f7a5c', 0.55, { step: 4 });
  dry();
  ink(bend(h([q(0.0, 1.47), q(0.03, 1.3), q(0.02, 1.1), q(0.04, 0.93)])), 9, { lift: 0, step: 4 });
  ink(h([q(-0.05, 1.46), q(0.06, 1.46)]), 5, { lift: 0, step: 3 });
  ink(h([q(-0.235, 1.475), q(0, 1.45), q(0.24, 1.49)]), 1.8, { lift: 0.1, step: 4 });
  ink(h([q(-0.08, 0.02), q(0.0, 0.015)]), 3, { lift: 0, step: 2 });
  ink(h([q(0.09, 0.02), q(0.18, 0.025)]), 3, { lift: 0, step: 2 });
  flow(C.ink, 0.8);
  ink(bend(h([q(0.13, 1.22), q(0.145, 1.05), q(0.14, 0.88)])), 1.4, { lift: 0.1, step: 3 });
  ink(bend(h([q(-0.15, 1.18), q(-0.15, 1.0), q(-0.14, 0.86)])), 1.4, { lift: 0.1, step: 3 });
  flow(M.shade, 0.3);
  dry();
}
