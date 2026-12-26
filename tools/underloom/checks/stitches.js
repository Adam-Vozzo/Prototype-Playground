// Every stitch where it is wanted: in the rooms themselves, by the real hero, who has that stitch and only what the way there asks for besides.
//   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/stitches.js --query 'only=toll,wick&budget=100'
const query = new URLSearchParams(location.hash.split('?')[1]),
  only = query.get('only')?.split(',');
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** From wall to wall, a jump at each touch, until the feet are above `top`. a and b: a point on either wall. */
const chimney = (a, b, top) => async (d) => {
  const [A, B] = [a, b].map((v) => d.w.here.p(...v)),
    { p } = d;
  let to = A,
    since = 0,
    held = 0;
  for (let t = 0; t < 14; t += 1 / 30) {
    if (d.at.y > top) return d.press('jump', false), true;
    d.lean(to, 1, false);
    since++;
    if (--held <= 0) d.press('jump', false);
    if ((p.move === 'cling' && since > 3) || (p.grounded && since > 8)) {
      if (p.move === 'cling') to = to === A ? B : A;
      d.press('jump', false);
      await d.frame();
      d.press('jump');
      d.lean(to, 1, false);
      held = 9;
      since = 0;
    }
    if (p.move === 'ledge' && since > 6) (held = 3), (since = 0), d.press('jump');
    await d.frame();
  }
  d.still();
  return d.fail(`the chimney: wanted ${top} m up`);
};
/** Up a soft wall on one pin: from the floor in front of it, throwing at the soles from the top of each jump. `at`: a point of its face. */
const pins = (at, top) => async (d) => {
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
  await d.until(() => p.move === 'pole', 1.5, 'the first pin');
  d.still();
  await d.wait(0.2);
  const tall = [d.at.y];
  for (let k = 0; k < 9; k++) {
    if (d.at.y + 2.2 > top) break;
    d.press('jump');
    await d.wait(0.07);
    d.press('aim');
    for (let i = 0; i < 24 && p.vel.y > -0.5; i++) look(-0.15), await d.frame();
    d.press('jump', false);
    d.press('aim', false);
    for (let i = 0; i < 36 && p.move !== 'pole' && !p.grounded; i++) d.lean(face, 0.4, false), await d.frame();
    if (p.grounded && d.at.y > top - 0.4) return d.still(), (d.tilt = was), true;
    d.still();
    tall.push(d.at.y);
    d.log.push(`pins: feet at ${tall.map((y) => y.toFixed(1))}, pin in hand ${p.pins}`);
    if (p.move !== 'pole') return d.fail(`fell off the pins after ${k + 1}`);
    await d.wait(0.12);
  }
  // And over.
  d.press('jump');
  d.lean(face, 1, false);
  let high = 0;
  const over = await d.until(() => {
    d.lean(face, 1, false);
    high = Math.max(high, d.at.y);
    if (d.time % 0.3 < 0.15) p.move === 'ledge' && d.press('jump');
    else if (d.p.vel.y < 0) d.press('jump', false);
    return p.grounded && d.at.y > top - 0.4;
  }, 3, 'the top');
  d.log.push(`pins: feet as high as ${high.toFixed(1)} on the way over`);
  d.tilt = was;
  if (!over) return false;
  d.still();
  return true;
};
/** Stand before a sealed door and do what opens it. */
const open = (id, how) => async (d) => {
  const { p } = d,
    seal = d.g.things.all.filter((e) => !e.gone && e.kind === 'seal').sort((a, b) => flat(a.pos, p.pos) - flat(b.pos, p.pos))[0];
  if (!seal || flat(seal.pos, p.pos) > 6) return d.fail(`no seal stands at ${id}`);
  await d.until(() => (d.lean(seal.pos), flat(seal.pos, p.pos) < 1.1), 4, 'the seal to be in reach');
  d.still();
  await d.wait(0.2);
  await how(d);
  return d.until(() => !!d.g.save.doors[id], 8, `${id} to give`);
};
/** A curtain of wax a room has hung in an open doorway: flame against it until it's down. */
const melt = (id) => async (d) => {
  const { p } = d,
    near = () => d.g.things.all.filter((e) => !e.gone && e.kind === 'seal').sort((a, b) => flat(a.pos, p.pos) - flat(b.pos, p.pos))[0],
    wax = near();
  if (!wax || flat(wax.pos, p.pos) > 7) return d.fail(`no wax hangs at ${id}`);
  await d.until(() => (d.lean(wax.pos), flat(wax.pos, p.pos) < 1), 5, 'the wax to be in reach');
  d.still();
  await burn(d);
  return d.until(() => wax.gone, 9, `the wax at ${id} to go`);
};
const ring = (d) => d.tap('toll'),
  // The same button puts it out: it may still be alight from the trial before.
  burn = async (d) => d.p.flame || d.tap('wick'),
  pull = async (d) => (d.press('use'), await d.wait(6), d.press('use', false));

const trials = {
  ladder: { has: 'ladder', room: 'moth.hall', at: [-13.7, 14.2, -19], go: [chimney([-15.4, 16, -19], [-12, 16, -19], 27.4)] },
  bias: {
    has: 'bias',
    room: 'moth.hall',
    at: [-11.8, 28.5, -20],
    async act(d) {
      const { p } = d,
        // Down past the front of the glazed gallery, in under it, and up through the hole in its floor.
        front = d.w.here.p(-11.9, 0, -22.4),
        hole = d.w.here.p(-11.9, 0, -26),
        floor = d.w.here.p(-7.6, 0, -25.8);
      for (let i = 0; i < 90 && d.at.y > 20.9; i++) d.lean(front), await d.frame();
      for (let i = 0; i < 60 && d.at.y > 11 && flat(p.pos, hole) > 1; i++) d.lean(hole, 1, false), await d.frame();
      d.still();
      await d.frame();
      const from = d.at.toArray().map((n) => +n.toFixed(1));
      d.still();
      d.press('jump');
      let high = -99;
      for (let i = 0; i < 90 && !(p.grounded && i > 9); i++) {
        high = Math.max(high, d.at.y);
        // Over the edge, or with the hands on it.
        if (d.at.y > 20.7) d.lean(floor);
        else if (i > 8) d.lean(hole, flat(p.pos, hole) > 0.7 ? 0.3 : 0);
        await d.frame();
      }
      d.still();
      d.log.push(`turned at ${from}, as high as ${high.toFixed(1)}`);
      return d.at.y > 21.8 || d.fail('not in the gallery');
    },
  },
  tacking: { has: 'running+tacking', room: 'drifts.needleroom', at: [-3, 0.1, 7.6], go: [pins([-3, 0, 9.6], 7.7)] },
  toll: { has: 'toll', room: 'thrums.westfray', spot: 'th-19', go: [open('th-19', ring), 'th-19'] },
  wick: { has: 'wick', room: 'dye.waxworks', spot: 'dy-14', go: [open('dy-14', burn), 'dy-14'] },
  wax12: { has: 'running+wick', room: 'dye.madder', spot: 'dy-12', go: [melt('dy-12'), 'dy-12'] },
  wax15: { has: 'running+catch+wick', room: 'dye.dryingloft', spot: 'dy-15', go: [melt('dy-15'), 'dy-15'] },
  unpick: { has: 'unpick', room: 'moth.hole', spot: 'ro-moth', go: [open('ro-moth', pull), 'ro-moth'] },
  rack: { has: 'running+tacking+bias', room: 'creel.crabshelf', spot: 'cr-4', through: ['cr-14'] },
  stair: { has: 'running+tacking+ladder', room: 'creel.turning', spot: 'cr-3', through: ['cr-5'] },
  catch: { has: 'running+catch', room: 'creel.run', spot: 'cr-11', through: ['cr-12'] },
  bell: { has: 'running+bell', room: 'harness.updraft', spot: 'ha-8', through: ['ha-9'] },
  plumb: { has: 'running+plumb', room: 'treadles.divingbell', spot: 'tr-3', through: ['tr-4', 'tr-5'] },
};
const out = {};
for (const [id, t] of Object.entries(trials)) {
  if (only && !only.includes(id)) continue;
  g.save.doors = {};
  const d = await drive({ stitches: t.has, budget: 60 });
  try {
    if (await d.start(t.room, t.spot ?? t.at)) {
      if (g.player.pinsMax !== undefined && t.has.includes('tacking')) g.player.pinsMax = g.player.pins = 1;
      if (t.act) await t.act(d);
      if (t.go) await d.go(t.go);
      if (t.through) await d.through(t.through);
    }
  } catch (e) {
    d.fail('stopped: ' + e.stack?.split('\n').slice(0, 3).join(' '));
  }
  d.still();
  const r = d.report();
  out[id] = [r.failed === 'nothing' ? 'ok' : r.failed, r.here, r.game, r.real, ...r.log.slice(-4)];
}
return out;
