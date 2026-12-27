/** Moves that more than one region's ways are made of. Points are in the room's own measure. `import { ring, land } from './hands.js'`. */
const DT = 1 / 30;
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const text = (d) => d.at.toArray().map((n) => n.toFixed(1)).join(', ');
/** Drawn to a ring by a tap of the line, and let go of a little above it. `most`: how far it may be; the line reaches 17. */
export const ring = (x, y, z) => async (d) => {
  const { p } = d,
    at = d.w.here.p(x, y, z),
    was = d.tilt;
  d.tilt = -1;
  let held = false;
  for (let go = 0; go < 3 && !held; go++) {
    const air = !p.grounded;
    if (!air) d.still();
    for (let i = 0; i < (air ? 8 : 26); i++) d.aim(at), await d.frame();
    d.press('line');
    d.aim(at);
    await d.frame();
    d.press('line', false);
    d.aim(at);
    held = await d.until(() => p.move === 'swing', 0.9);
    if (air) break;
  }
  d.tilt = was;
  if (!held) return d.fail(`the line did not hold at ${x}, ${y}, ${z}`);
  await d.until(() => p.move !== 'swing', 2.6);
  return true;
};
/** In the air: come down here, by the hands over the edge if need be. */
export const land = (x, y, z, near = 2, most = 5) => async (d) => {
  const { p } = d,
    to = d.w.here.p(x, y, z);
  for (let t = 0, n = 0; t < most; t += DT, n++) {
    if (p.grounded && t > 0.12 && flat(to, p.pos) < near && Math.abs(p.pos.y - to.y) < 1) return d.still(), true;
    d.lean(to, p.move === 'ledge' ? 1 : Math.min(1, flat(to, p.pos)), false);
    d.press('jump', p.move === 'ledge' && n % 6 < 3);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  return d.fail(`wanted to land at ${x}, ${y}, ${z}, came down at ${text(d)}`);
};
/** At a run, and off at `far` metres from the place it is meant for; by the hands over its edge if need be. */
export const leap = (x, y, z, far, how = '') => async (d) => {
  const { p } = d,
    to = d.w.here.p(x, y, z);
  let off = -1;
  for (let t = 0; t < 3; t += DT) {
    const left = flat(to, p.pos);
    d.lean(to, 1, !p.grounded && left < 0.6);
    if (how === 'sprint') d.press('dash');
    if (off < 0 && left < far) d.press('jump', (off = 0) === 0);
    else if (off >= 0 && (off += DT) > 0.32) d.press('jump', p.move === 'ledge' && t % 0.2 < 0.1);
    await d.frame();
    if (off > 0.15 && p.grounded) break;
  }
  d.still();
  return (flat(to, p.pos) < 1.6 && Math.abs(p.pos.y - to.y) < 0.9) || d.fail(`meant to leap to ${x}, ${y}, ${z}, came down at ${text(d)}`);
};
/**
 * On the Bias: off where one stands towards `to`, fall by `fall` metres (0: at the top of the jump), and be thrown at it. `steep`: how much of it goes up,
 * in degrees; 45 by itself. `run`: at a sprint first, and off at so many metres from the place.
 */
export const fling = (to, fall, { steep = 45, step = to, run = 0 } = {}) => async (d) => {
  const { p, g } = d,
    at = d.w.here.p(...to),
    off = d.w.here.p(...step),
    pitch = 0.24 - ((steep - 45) * Math.PI) / 180 / 1.15;
  if (run) d.press('dash'), await d.until(() => (d.lean(off, 1, false), flat(off, p.pos) < run), 3);
  d.lean(off, 1, false);
  d.press('jump');
  let high = p.pos.y;
  for (let t = 0; t < 4; t += DT) {
    d.lean(off, Math.min(1, flat(off, p.pos)), false);
    if (t > 0.2) d.press('jump', false);
    await d.frame();
    high = Math.max(high, p.pos.y);
    if (t > 0.25 && p.vel.y <= 0 && high - p.pos.y >= fall) break;
  }
  d.lean(at, 1, false);
  g.rigging.pitch = pitch;
  d.press('jump');
  for (let i = 0; i < 7; i++) {
    d.lean(at, 1, false);
    g.rigging.pitch = pitch;
    await d.frame();
  }
  d.press('jump', false);
  d.press('dash', false);
  d.log.push(`  thrown from ${text(d)} after a fall of ${fall}`);
  return true;
};
/** Through the best china in a floor: stand on it at (x, y, z), jump, and come down on it with the Weight (whichever head is on). Open already, it is only a step. `wet`: there is water under it. */
export const smash = (x, y, z, wet = false) => async (d) => {
  const { p } = d,
    to = d.w.here.p(x, y, z),
    over = async (most, test) => {
      for (let t = 0; t < most && !test(); t += DT) d.lean(to, Math.min(1, flat(to, p.pos) * 1.5), false), await d.frame();
      d.still();
    };
  await over(3, () => flat(to, p.pos) < 0.25 || p.pos.y < to.y - 1.5);
  if (p.pos.y > to.y - 1.5) {
    d.press('jump');
    await d.wait(0.34);
    d.press('jump', false);
    d.press('crouch');
    await d.frame();
    d.press('strike');
    await d.wait(0.1);
    d.press('strike', false);
    d.press('crouch', false);
  }
  return (await d.until(() => p.pos.y < to.y - 1.5, 3, 'the plate to give')) && d.until(() => (wet ? p.move === 'swim' : p.grounded), 5, wet ? 'the water under it' : 'the floor under it');
};
/** Out of the water by its edge: a stroke up with the button held, and forward, to (x, y, z) on dry ground. */
export const ashore = (x, y, z) => async (d) => {
  const to = d.w.here.p(x, y, z);
  for (let i = 0; i < 150 && !(d.p.grounded && Math.abs(d.p.pos.y - to.y) < 0.5); i++) {
    d.lean(to, 1, false);
    d.press('jump', i % 40 > 8 && i % 40 < 26);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  return d.p.grounded || d.fail('still in the water');
};
/** Through the best china that stands on edge: up to (x, y, z) in front of it, and as many blows as it takes at (a, b, c) in its middle. Open already, nothing. */
export const breaks = (from, to, id, most = 6) => async (d) => {
  const open = () => (d.g.save.rooms[d.w.here.id]?.[id] ?? 0) >= 2;
  if (open()) return true;
  if (!(await d.go([from]))) return false;
  for (let i = 0; i < most && !open(); i++) {
    d.lean(d.w.here.p(...to), 0.3, false);
    await d.frame();
    d.still();
    d.press('strike');
    await d.wait(0.1);
    d.press('strike', false);
    await d.until(() => !d.p.attack, 2);
    await d.wait(0.3);
  }
  return open() || (d.failed.push(`${id} in ${d.w.here.id} is whole after ${most} blows; has the hero the Weight?`), false);
};
/** Up a cork wall on the pins there are, one after another. `at`: a point of the wall's face, `top`: what one gets over at. */
export const pins = (at, top) => async (d) => {
  // The camera's pitch counts downwards; `aim` in drive.js has it the other way round.
  const was = d.tilt;
  d.tilt = -1;
  const { p } = d,
    face = d.w.here.p(...at);
  const look = (up) => d.aim({ x: face.x, y: p.pos.y + up, z: face.z });
  d.press('aim');
  for (let i = 0; i < 8; i++) look(1.9), await d.frame();
  d.press('aim', false);
  await d.wait(0.4);
  d.lean(face, 1, false);
  d.press('jump');
  const first = await d.until(() => p.move === 'pole', 1.5, 'the first pin');
  d.still();
  if (!first) return (d.tilt = was), false;
  await d.wait(0.2);
  for (let k = 0; k < 9; k++) {
    if (d.at.y + 2.2 > top) break;
    d.press('jump');
    await d.wait(0.07);
    d.press('aim');
    for (let i = 0; i < 24 && p.vel.y > -0.5; i++) look(-0.15), await d.frame();
    d.press('jump', false);
    d.press('aim', false);
    for (let i = 0; i < 36 && p.move !== 'pole' && !p.grounded; i++) d.lean(face, 0.4, false), await d.frame();
    d.still();
    if (p.grounded && d.at.y > top - 0.4) return (d.tilt = was), true;
    if (p.move !== 'pole') return (d.tilt = was), d.fail(`fell off the pins after ${k + 1}`);
    await d.wait(0.12);
  }
  d.press('jump');
  const over = await d.until(() => {
    d.lean(face, 1, false);
    if (d.time % 0.3 < 0.15) p.move === 'ledge' && d.press('jump');
    else if (p.vel.y < 0) d.press('jump', false);
    return p.grounded && d.at.y > top - 0.4;
  }, 3, 'the top');
  d.tilt = was;
  d.still();
  return over;
};
/** Out over an edge and down under one's hat to a place, turning back to it if it lies beneath. `off`: where to step out to first. */
export const glide = (off, x, y, z, most = 14) => async (d) => {
  const { p } = d,
    out = d.w.here.p(...off),
    to = d.w.here.p(x, y, z);
  for (let t = 0; t < 2 && (p.grounded || flat(out, p.pos) > 0.8); t += DT) d.lean(out, 1, false), await d.frame();
  d.press('jump', false);
  await d.frame();
  for (let t = 0; t < most; t += DT) {
    if (p.grounded) break;
    d.press('jump', p.pos.y - to.y < 3 + flat(to, p.pos) * 2 || p.vel.y < -12);
    d.lean(p.pos.y - to.y > 3 && flat(to, p.pos) < 5 && flat(out, p.pos) < 5 ? out : to);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  return (flat(to, p.pos) < 2.2 && Math.abs(p.pos.y - to.y) < 1.2) || d.fail(`wanted to come down at ${x}, ${y}, ${z}, came down at ${text(d)}`);
};
/** With Running, at a wall of packed lint: from `from` through to `to`. */
export const burst = (from, to) => async (d) => {
  if (!(await d.find([d.w.here.p(...from)], 'the lint in the doorway'))) return false;
  const at = d.w.here.p(...to);
  for (let go = 0; go < 4 && flat(at, d.p.pos) > 1.2; go++) {
    for (let i = 0; i < 6; i++) d.lean(at, 1, false), await d.frame();
    d.press('dash');
    for (let i = 0; i < 4; i++) d.lean(at, 1, false), await d.frame();
    d.press('dash', false);
    await d.until(() => (d.lean(at), flat(at, d.p.pos) < 0.8), 1);
  }
  d.still();
  return flat(at, d.p.pos) < 1.6 || d.fail('did not get through the lint');
};
