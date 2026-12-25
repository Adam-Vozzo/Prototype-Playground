/**
 * Ways round Selvage that the walker in tools/underloom/drive.js can't think of: up between the staves of the still heddle, and up it by its
 * rings. Points are in the room's own space. Everything here is real input; `d` is the driver.
 */
const at = (d, x, y, z) => d.w.here.p(x, y, z),
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const decks = [0, 17, 35, 53, 71, 88],
  half = (i) => (i % 2 ? 2.8 : -0.8);

/** From one stave to the other, up through the open half of the next deck, and off on to its shut half. */
const lift = (i) => async (d) => {
  const { p } = d,
    high = decks[i + 1],
    z = half(i + 1),
    y0 = at(d, 0, 0, 0).y;
  let side = 1;
  for (let t = 0; t < 40; t += 1 / 30) {
    const up = p.pos.y - y0;
    if (up > high + 0.5) {
      d.press('jump', false);
      for (let k = 0; k < 60; k++) {
        d.lean(at(d, 3, 0, half(i)), 1, false);
        await d.frame();
        if (p.grounded && p.pos.y - y0 > high - 0.4) return d.still(), true;
      }
      if (p.pos.y - y0 < high - 1) continue;
    }
    d.lean(at(d, side > 0 ? 4.2 : 1.8, 0, z), 1, false);
    if (p.grounded && p.move === 'ground') d.press('jump');
    if (p.move === 'cling') {
      side = p.pos.x > at(d, 3, 0, 0).x ? -1 : 1;
      d.lean(at(d, side > 0 ? 4.2 : 1.8, 0, z), 1, false);
      d.press('jump', false);
      await d.frame();
      d.press('jump');
      for (let k = 0; k < 5; k++) await d.frame();
    }
    await d.frame();
  }
  d.still();
  d.failed.push(`selvage.mooring: lift ${i + 1} got us to ${(p.pos.y - y0).toFixed(1)} m of ${high}`);
  return false;
};
/** Pulled to a ring, and let go of there. */
const ring = (x, y, z) => async (d) => {
  const { p } = d;
  await d.line([x, y, z], { hold: false });
  // Drawn there, and let go of a little above it.
  await d.until(() => p.move !== 'swing', 2.4);
  return true;
};
const land = (x, y, z, near = 2) => async (d) => {
  const to = at(d, x, y, z);
  for (let t = 0; t < 5; t += 1 / 30) {
    if (d.p.grounded && flat(to, d.p.pos) < near && Math.abs(d.p.pos.y - to.y) < 1) return d.still(), true;
    d.lean(to, Math.min(1, flat(to, d.p.pos)), false);
    await d.frame();
  }
  d.still();
  d.failed.push(`${d.w.here.id}: wanted to land at ${x},${y},${z}, came down at ${d.p.pos.clone().sub(at(d, 0, 0, 0)).toArray().map((n) => n.toFixed(1))}`);
  return false;
};
const out = 2.3,
  side = 3 + out + 4.6;
/** Three rings to a deck. */
const rings = (i) => {
  const y = decks[i],
    h = decks[i + 1] - y;
  return [[7.6, y, 1], ring(side + 0.4, y + h * 0.26, 2.5), ring(side + 0.4, y + h * 0.64, -0.5), ring(side - 0.4, y + h * 1.06, 2), land(7, y + h, 1)];
};

export default {
  'selvage.mooring': {
    '>ha-moor': [(d) => d.go(d.p.has('ladder')
      ? [[3, 0, 6], [3, 0, half(1)], lift(0), lift(1), lift(2), lift(3), lift(4), [3, 88, -3.2], [7.3, 88, -3], [7.3, 88, 5], [11, 88, 7], 'ha-moor']
      : [...[0, 1, 2, 3, 4].flatMap(rings), [11, 88, 7], 'ha-moor'])],
  },
};
