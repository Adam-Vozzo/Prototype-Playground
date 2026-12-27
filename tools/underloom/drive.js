/**
 * Drives the real hero with real input: from door to door, on ways of its own or on ways you give it. Every check that walks uses this one.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script my-check.js          where my-check.js says, for instance:
 *
 *   const d = await drive({ stitches: 'running+ladder', events: ['snarl-undone'] });     // before any room is made: shapes ask about both
 *   await d.start('thrums.heap');                                  // or a door, a bed, a spawn: d.start('thrums.stair', 'th-2'), or a point: [x, y, z]
 *   await d.through(['thrums.combings', 'thrums.stair', 'th-3']);  // rooms or doors, in order; it finds its own way through each room
 *   await d.go([[2, 0, 5], [4, 3, -6, 'sprint'], 'th-4']);         // or points of the room, as somebody would walk them, and a door
 *   return d.report();                                             // { failed: 'nothing', ... }
 *
 * Its own ways are made of walking, jumping, ledges, poles, rides, rising air (with the bell) and lifts. What else a room asks (rings, pins,
 * slides, wall jumps, something to pull first) you tell it, once, in tools/underloom/ways/<region>.js; `through` looks there first:
 *
 *   export default {
 *     'thrums.slipway': { 'th-4>th-5': [[27, 0, -4], (d) => d.use(), (d) => d.until(() => d.at.y > 31.5, 20, 'the cage'), ...] },
 *     'thrums.knot': { '>th-4': [...] },                           // from whichever door you come
 *     'moth.market': { '>mo-pin-market': [...] },                  // to a thing that lies there, from the first point on
 *   };
 *
 * A point is [x, y, z] in the room's own space, with words if walking isn't all: 'sprint', 'dash', 'slide', 'climb' (up a pole to that height, then off
 * towards the next point), 'drop' (off the edge without a jump), 'jump' (now), 'swim', 'dive', 'glide' (hold the hat open until there).
 */
const HZ = 30;

import { knacks } from './knacks.js';

export async function drive(g, T, opts = {}) {
  const { Nav } = await import('/src/prototypes/underloom/fauna/nav.ts'),
    { kitOf } = await import('/src/prototypes/underloom/sim/notions.ts');
  const p = g.player,
    w = g.world,
    failed = [],
    log = [],
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    UP = V(0, 1, 0),
    DOWN = V(0, -1, 0);
  const query = new URLSearchParams(location.hash.split('?')[1]),
    t0 = performance.now(),
    budget = +(query.get('budget') ?? opts.budget ?? 80) * 1000;
  let time = 0,
    frames = 0;
  g.drawing = !!(opts.draw ?? query.get('draw'));
  g.cheats.god = opts.god ?? true;

  /* ---------- time ---------- */

  const { port1, port2 } = new MessageChannel(),
    due = [],
    turn = () => new Promise((r) => (due.push(r), port2.postMessage(0))),
    pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  port1.onmessage = () => due.shift()?.();
  let last = null,
    rooms = {};
  /** One frame, as the page would do it. The workers need real time, not only game time: while something is on its way it waits a little. */
  async function frame() {
    g.frame(1 / HZ);
    frames++;
    time += 1 / HZ;
    const id = w.here?.id;
    if (id) rooms[id] = (rooms[id] ?? 0) + 1 / HZ;
    if (p.grounded) last = where();
    // Something has hold of you: struggle.
    if (!opts.manual && p.seizedBy) press('jump', frames % 6 < 3);
    // A scene, or somebody talking: on with it.
    if (!opts.manual && g.director?.on) g.director.skip();
    // Clicked, not pressed: with the interface hidden nothing on the screen can have the keys, and they would go on talking for ever.
    if (!opts.manual && g.ui.talking && frames % 12 === 6) {
      // Asked something: the first answer there is.
      document.querySelector('.ul-talk .ul-answer')?.click();
      document.querySelector('.ul-talk .ul-talk-label')?.click();
    }
    for (const f of d.each) f();
    if (opts.afterFrame) await opts.afterFrame();
    if (!w.idle) await pause(3);
    else if (!(frames % 20)) await pause();
    else await turn();
  }
  const late = () => performance.now() - t0 > budget;
  async function until(test, most = 10, what = '') {
    for (let t = 0; t < most; t += 1 / HZ) {
      if (test()) return true;
      await frame();
    }
    if (test()) return true;
    if (what) fail(`waited ${most} s for ${what}`);
    return false;
  }
  const wait = async (seconds) => void (await until(() => false, seconds));

  /* ---------- where, and what went wrong ---------- */

  const origin = () => w.here.p(0, 0, 0);
  const own = (a = p.pos) => a.clone().sub(origin());
  const text = (a) => (Array.isArray(a) ? a : a.toArray()).map((n) => +n.toFixed(1)).join(', ');
  const under = () => {
    const hit = g.solids.ray(p.pos.clone().addScaledVector(UP, 0.3), DOWN, 3);
    return !hit ? 'nothing within 3 m' : `${hit.surface ?? 'something'}${hit.mover ? ' that moves' : ''}${hit.distance > 0.5 ? `, ${(hit.distance - 0.3).toFixed(1)} m down` : ''}`;
  };
  const where = () => `${w.here?.id} ${text(own())}`;
  /** What has the hero in its hands, so that no key does anything. */
  const inHand = () => (g.director?.on ? 'a scene' : g.ui.talking ? 'a talk' : p.sewing ? 'sewing' : p.learning ? 'learning' : p.lain != null ? 'lying down' : p.unpicking ? 'unpicking' : g.input.blocked ? 'a screen' : '');
  function fail(what) {
    const line = `${where()}: ${what} [${inHand() && `held by ${inHand()}, `}${p.move}${p.hp > 0 ? '' : ', dead'}, over ${under()}${p.grounded || !last ? '' : `, last stood at ${last}`}]`;
    failed.push(line);
    return false;
  }

  /* ---------- hands and feet ---------- */

  const held = new Set();
  function press(a, on = true) {
    if (on === held.has(a)) return;
    if (on) held.add(a);
    else held.delete(a);
    g.input.press(a, on);
  }
  function still() {
    g.input.virtual.x = g.input.virtual.y = 0;
    for (const a of [...held]) press(a, false);
  }
  /** Lean towards a point of the world, as far as `most` of the stick. Eases off so as not to run past it. */
  function lean(to, most = 1, ease = true) {
    const dx = to.x - p.pos.x,
      dz = to.z - p.pos.z,
      far = Math.hypot(dx, dz);
    if (far > 0.02) g.rigging.yaw = Math.atan2(dx, dz);
    g.input.virtual.y = ease ? Math.min(most, Math.sqrt(far * 46) / 6) : most;
    return far;
  }
  const tap = async (a, seconds = 0.1) => {
    press(a);
    await wait(seconds);
    press(a, false);
    await frame();
  };
  const things = (kind, far = 3.4) => g.things.all.filter((o) => o.interact && (!kind || o.kind === kind || o.id === kind) && o.interact.ready?.(g) !== false && o.pos.distanceTo(p.pos) < Math.max(far, (o.interact.radius ?? 0) + 0.8)).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
  /** Use what is in reach: the nearest, or the nearest of a kind. */
  async function use(kind) {
    const [e] = things(kind);
    if (!e) return fail(`nothing${kind ? ` called '${kind}'` : ''} in reach to use`);
    e.interact.use(g);
    await frame();
    return true;
  }
  /** Look at a point of the room and throw the line there. `hold`: swing from it towards `to` and let go on the way up; otherwise it pulls you. */
  async function line(at, { hold = true, to = null, most = 6 } = {}) {
    const ring = w.here.p(...at),
      goal = to && w.here.p(...to);
    aim(ring);
    await frame();
    aim(ring);
    press('line');
    if (!hold) {
      await wait(0.07);
      press('line', false);
    }
    if (!(await until(() => p.move === 'swing', 1.2))) return press('line', false), fail(`the line did not hold at ${text(at)}`);
    let high = 0;
    for (let t = 0; t < most && p.move === 'swing'; t += 1 / HZ) {
      const past = goal ? (goal.x - ring.x) * (p.pos.x - ring.x) + (goal.z - ring.z) * (p.pos.z - ring.z) : 0,
        flat = Math.hypot(p.pos.x - ring.x, p.pos.z - ring.z),
        drop = ring.y - p.pos.y - 1.2;
      if (goal) lean(goal, 1, false);
      // Let go going up, a good way past the ring.
      if (hold && goal && past > 0 && flat > drop * 0.75 && p.vel.y > 0) high++;
      if (high > 1) break;
      await frame();
    }
    press('line', false);
    if (hold) await tap('jump', 0.12);
    return true;
  }
  /** Turn the camera to a point of the world. */
  function aim(at) {
    const eye = g.camera.position;
    g.rigging.yaw = Math.atan2(at.x - eye.x, at.z - eye.z);
    g.rigging.pitch = Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) * (d.tilt ?? 1);
  }

  /* ---------- one point ---------- */

  /**
   * Go to a point of the world. Jumps when something stands in the way or the ground stops, as somebody would who had never been here;
   * `auto: false` leaves that to whoever planned the way.
   */
  async function reach(at, how = '', next = null, { near = 0.6, auto = true, most = 7 + p.pos.distanceTo(at) / 2.2, quiet = false } = {}) {
    const site = w.here,
      is = (word) => how.includes(word),
      climb = is('climb'),
      dir = V(),
      v = V(),
      was = p.pos.clone(),
      trail = [];
    let jumped = -1,
      stuck = 0,
      done = false,
      now = is('jump') || is('dash') || is('glide');
    for (let t = 0; t < most; t += 1 / HZ) {
      if (w.here !== site) return true;
      dir.set(at.x - p.pos.x, 0, at.z - p.pos.z);
      const far = dir.length(),
        up = at.y - p.pos.y;
      dir.normalize();
      if (climb) {
        if (p.move === 'pole' && up < 0.25) {
          // Off it, towards what comes next.
          if (next) lean(next, 1, false);
          press('jump', false);
          await frame();
          press('jump');
          for (let k = 0; k < 9; k++) {
            if (next) lean(next, 1, false);
            await frame();
          }
          press('jump', false);
          done = true;
          break;
        }
      } else if (far < near && Math.abs(up) < 0.9 && (p.grounded || p.move === 'swim' || is('swim'))) {
        done = true;
        break;
      }
      lean(at, is('slow') ? 0.4 : 1, !p.grounded || far < 0.8);
      if (climb && p.move === 'pole') g.input.virtual.y = 1;
      if (is('drop') && !p.grounded) lean(at);
      const speed = Math.hypot(p.vel.x, p.vel.z);
      let jump = false;
      if (p.grounded && p.move === 'ground') {
        const wall = g.solids.ray(v.copy(p.pos).addScaledVector(UP, 0.55), dir, 0.7 + speed * 0.09),
          ground = g.solids.ray(v.copy(p.pos).addScaledVector(dir, 0.35 + speed * 0.05).addScaledVector(UP, 0.4), DOWN, 1.5);
        if (auto) {
          if (wall && wall.normal.y < 0.5 && up > -0.5) jump = true;
          if (!ground && up > -1.6 && far > 1.2 && !is('drop')) jump = true;
        }
        if (climb && far < 1.6) jump = true;
        // A leap somebody planned: from the very edge if it is a wide one.
        if (now && (far < 2.6 || !ground || up > 1 || stuck > 0.2)) (jump = true), (now = false);
      }
      if (p.move === 'ledge' && p.moveTime > 0.2) jump = true;
      if (jump && jumped < -0.1) {
        press('jump');
        jumped = is('glide') ? 9 : 0.5;
      }
      jumped -= 1 / HZ;
      if (jumped <= 0) press('jump', false);
      if (is('glide')) {
        // Open the hat once the jump is over, and shut it over the spot.
        if (!p.grounded && p.vel.y < 0 && !d.open) press('jump', false), (d.open = 1);
        else if (d.open) press('jump', far > 0.5 || up > 0), (jumped = 9);
        if (p.grounded && d.open) d.open = 0;
      }
      press('dash', is('sprint') || (is('dash') && !p.grounded && far > 2 && p.vel.y < 3));
      if (is('slide')) press('crouch', speed > 5.2 || held.has('crouch'));
      if (is('dive')) press('crouch', up < -0.4), press('jump', up > 0.4);
      if (is('swim') && p.move === 'swim' && up > 0.6 && far < 1.4) press('jump', frames % 12 < 6);
      if (p.pos.distanceTo(was) < 0.05) stuck += 1 / HZ;
      else {
        stuck = 0;
        was.copy(p.pos);
      }
      if (stuck > 0.8 && (p.grounded || p.move === 'pole') && jumped <= 0) {
        press('jump');
        jumped = 0.45;
        stuck = 0;
      }
      await frame();
      if (!(frames % 6)) trail.push(text(own()) + (jump ? '!' : '') + ' ' + p.move);
    }
    still();
    d.open = 0;
    if (w.here !== site) return true;
    const ok = done || (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < Math.max(1.6, near) && Math.abs(p.pos.y - at.y) < 1.4);
    if (!ok && opts.tell && quiet) log.push(`    ${text(own(at))} '${how}': ${trail.slice(-16).join(' | ')}`);
    if (!ok && !quiet) {
      const a = own(at);
      fail(`wanted ${text(a)}${how ? ` by '${how}'` : ''}, short of it by ${Math.hypot(at.x - p.pos.x, at.z - p.pos.z).toFixed(1)} m and ${(at.y - p.pos.y).toFixed(1)} m up`);
      log.push('  ' + trail.slice(-12).join(' | '));
    }
    return ok;
  }
  const to = (x, y, z, how = '', next = null) => reach(w.here.p(x, y, z), how, next && w.here.p(...next));

  /* ---------- ways of its own ---------- */

  const charts = new Map();
  // The walking script builds a finer map than the game does. Count that as well
  // as the search, or its first 100 ms in the Heap look like a frozen game.
  function thought(at) {
    const ms = performance.now() - at;
    d.thought += ms;
    opts.onThink?.(at, ms);
  }
  /** What can be stood on in a room, and everything besides walking and jumping that joins it up. */
  function chart(site = w.here) {
    let c = charts.get(site);
    if (c) return c;
    const began = performance.now();
    charts.clear(); // one at a time: rooms are taken down and made again
    const { box } = site,
      size = box.getSize(V()),
      wide = box.clone().expandByScalar(0.6),
      nav = new Nav(g.solids, wide, site.chunk, true, Math.min(0.8, Math.max(0.45, Math.sqrt((size.x * size.z) / 9000)))),
      { cell, nx, nodes, columns } = nav,
      x0 = wide.min.x + cell / 2 + 0.013,
      z0 = wide.min.z + cell / 2 + 0.017;
    // Floors that hang on something that could move: scaffolds, wagons, whatever `live` put in.
    for (const m of g.solids.movers) {
      if (!m.solid || m.owner?.tags?.has('creature') || m.bounds.isEmpty() || !wide.intersectsBox(m.bounds) || site.rides?.some((r) => r.node === m.node)) continue;
      const { min, max } = m.bounds,
        up = V(0, max.y + 0.4, 0);
      for (let i = Math.max(0, Math.ceil((min.x - x0) / cell)); i < nx && x0 + i * cell < max.x; i++)
        for (let j = Math.max(0, Math.ceil((min.z - z0) / cell)); j * nx < columns.length && z0 + j * cell < max.z; j++) {
          up.x = x0 + i * cell;
          up.z = z0 + j * cell;
          const hit = g.solids.ray(up, DOWN, max.y - min.y + 0.5);
          if (!hit || hit.mover !== m || hit.normal.y < 0.7) continue;
          const roof = g.solids.ray(hit.point.clone().addScaledVector(UP, 0.05), UP, 6);
          columns[j * nx + i].push(nodes.length);
          nodes.push({ x: up.x, y: hit.point.y, z: up.z, column: j * nx + i, head: roof ? roof.distance : 60, depth: 0, hurts: false, room: -1, links: null, climbs: null, worn: 0 });
        }
    }
    flood(nav, wide, x0, z0);
    /** Hubs: a pole, a ride at one stop, a column of rising air. You get on from some places and off at others. */
    const hubs = [];
    const beside = (x, z, r, y0, y1) => nodes.flatMap((n, i) => (n.y > y0 && n.y < y1 && Math.hypot(n.x - x, n.z - z) < r && n.head > 1.5 ? [i] : []));
    // A long cord is made of several bars, one above the other.
    const cords = [];
    for (const b of [...g.solids.bars].filter((b) => b.kind !== 'pin' && Math.abs(b.a.y - b.b.y) > 0.7 * b.a.distanceTo(b.b)).sort((a, b) => Math.min(a.a.y, a.b.y) - Math.min(b.a.y, b.b.y))) {
      const [lo, hi] = b.a.y < b.b.y ? [b.a, b.b] : [b.b, b.a],
        under = cords.find((c) => c.hi.distanceTo(lo) < 0.4);
      if (under) under.hi = hi;
      else if (wide.containsPoint(lo)) cords.push({ lo, hi });
    }
    for (const { lo, hi } of cords) {
      hubs.push({ kind: 'pole', at: lo, top: hi, on: () => beside(lo.x, lo.z, 1.7, lo.y - 2.4, hi.y - 0.8), off: () => beside(hi.x, hi.z, 3, lo.y + 0.5, hi.y + 0.6) });
    }
    if (p.has('bell'))
      for (const z of g.solids.zones) {
        if (z.kind !== 'updraft' || z.on === false || !wide.intersectsBox(z.box)) continue;
        const mid = z.box.getCenter(V()),
          half = z.box.getSize(V()).multiplyScalar(0.5),
          top = z.box.max.y;
        hubs.push({
          kind: 'air',
          at: mid.clone().setY(z.box.min.y),
          top: mid.clone().setY(top),
          on: () => nodes.flatMap((n, i) => (Math.abs(n.x - mid.x) < half.x && Math.abs(n.z - mid.z) < half.z && n.y > z.box.min.y - 2 && n.y < top - 2 ? [i] : [])),
          off: () => nodes.flatMap((n, i) => (n.y < top - 1 && n.y > z.box.min.y && Math.hypot(n.x - mid.x, n.z - mid.z) < half.x + 1.5 + (top - n.y) * 1.6 ? [i] : [])),
        });
      }
    for (const ride of site.rides ?? []) {
      // From the landing on to it, and not from under it.
      const round = Math.max(4.2, Math.max(...(ride.size ?? [0])) / 2 + 2);
      ride.spots.forEach((at, stop) => hubs.push({ kind: 'ride', ride, stop, at, top: at, on: () => beside(at.x, at.z, round, at.y - 1, at.y + 1), off: () => beside(at.x, at.z, round, at.y - 1, at.y + 1) }));
    }
    const first = nodes.length,
      board = new Map();
    hubs.forEach((h, i) => {
      h.id = first + i;
      for (const n of h.on()) board.set(n, [...(board.get(n) ?? []), h]);
    });
    c = { site, nav, nodes, hubs, first, board, bad: new Map(), tide: tide() };
    charts.set(site, c);
    thought(began);
    return c;
  }
  /* Water is a second floor: places at its surface, where you swim (`wet`), and what is on the bottom, where you walk with the lead on (`deep`). */
  const waters = () => g.solids.zones.filter((z) => z.kind === 'water' && z.on !== false);
  /** How high it stands just now. Some of it comes and goes. */
  const tide = () => waters().reduce((n, z) => n + z.box.max.y, 0);
  const SWIM = 0.66;
  function flood(nav, wide, x0, z0) {
    const all = waters().filter((z) => wide.intersectsBox(z.box)),
      { cell, nx, nodes, columns } = nav,
      at = V();
    for (const n of nodes) n.deep = n.depth > 1.02;
    if (!all.length) return;
    for (const z of all) {
      const { min, max } = z.box;
      if (max.y - min.y < 1.02) continue;
      for (let i = Math.max(0, Math.ceil((min.x - x0) / cell)); i < nx && x0 + i * cell < max.x; i++)
        for (let j = Math.max(0, Math.ceil((min.z - z0) / cell)); j * nx < columns.length && z0 + j * cell < max.z; j++) {
          at.set(x0 + i * cell, max.y + 0.05, z0 + j * cell);
          // More water on top of this, a bottom one can stand on, or a lid: no swimming here.
          if (g.solids.zone('water', at) || g.solids.ray(at, DOWN, 1.07) || !g.solids.fits(at.setY(max.y - SWIM), 0.36, 1.5)) continue;
          const id = nodes.length;
          columns[j * nx + i].push(id);
          nodes.push({ x: at.x, y: max.y - SWIM, z: at.z, column: j * nx + i, head: 60, depth: 0, hurts: false, room: -1, links: null, climbs: null, worn: 0, wet: true });
        }
    }
  }
  /** Is there room for the shoulders all the way up from here? */
  const chimney = (n, to) => [[0.36, 0], [-0.36, 0], [0, 0.36], [0, -0.36]].every(([x, z]) => !g.solids.ray(V(n.x + x, n.y + 0.5, n.z + z), UP, Math.max(0.1, to - n.y + 0.9)));
  /** From the surface: along it, on to a shore that is level with it, and down. */
  function strokes(nav, i) {
    const n = nav.nodes[i],
      out = [];
    for (let k = 0; k < 8; k++) {
      const c = nav.step(n.column, k, 1),
        len = nav.cell * (k & 1 ? Math.SQRT2 : 1);
      if (c < 0) continue;
      for (const id of nav.columns[c]) {
        const m = nav.nodes[id],
          rise = m.y - n.y;
        if (m.deep || rise < -0.35 || rise > 0.42 || !(m.wet || stands(m))) continue;
        if (!nav.clear(n.x, n.y + 0.55, n.z, m.x, m.y + 0.55, m.z) || !nav.clear(n.x, n.y + 1.3, n.z, m.x, m.y + 1.3, m.z)) continue;
        out.push({ to: id, kind: m.wet ? 'swim' : 'walk', cost: len * 1.7, rise: 0, across: len });
      }
    }
    for (const id of nav.columns[n.column]) {
      const m = nav.nodes[id];
      if (m.deep && stands(m) && m.y < n.y && nav.clear(n.x, n.y + 0.3, n.z, m.x, m.y + 0.3, m.z) && chimney(m, n.y)) out.push({ to: id, kind: 'sink', cost: 3 + (n.y - m.y) * 0.8, rise: 0, across: 0 });
    }
    return out;
  }
  /** How high a held jump goes, and the highest floor one gets up on from it with the hands, with a little to spare. */
  const { speed, rise: heavy, fall: drops } = g.tuning.jump,
    APEX = (speed * speed) / (2 * heavy) + 0.06,
    TOP = APEX + p.height * 0.555;
  /** Metres a jump carries over a rise (or a drop), running or sprinting. */
  const span = (rise, pace) => pace * (speed / heavy + 0.04 + Math.sqrt((2 * Math.max(0.03, APEX - rise)) / drops)) - 0.35;
  const stands = (n) => (!n.deep || p.has('plumb')) && n.head >= 1.5 && !n.hurts && (n.room < 0 || n.room >= 0.3);
  /** Every floor within one jump of a place, up, down or across, that has nothing in between. */
  function leaps(nav, i) {
    const n = nav.nodes[i],
      up = V(),
      out = [];
    if (!stands(n)) return out;
    for (let d = 0; d < 8; d++) {
      const len = nav.cell * (d & 1 ? Math.SQRT2 : 1),
        next = nav.step(n.column, d, 1),
        edge = n.wet || !n.links.some((l) => l.kind === 'walk' && nav.nodes[l.to].column === next),
        seen = {};
      for (let k = 1; k * len < 9; k++) {
        const c = nav.step(n.column, d, k);
        if (c < 0) break;
        // A swimmer has no run-up, and a walker down there has no speed.
        if (k * len > (n.wet ? 2.2 : n.deep ? 4 : 99)) break;
        for (const id of nav.columns[c]) {
          const m = nav.nodes[id],
            rise = m.y - n.y,
            across = k * len,
            band = Math.round(rise * 2);
          // On the same floor you walk, unless the floor stops here.
          if (n.wet ? m.wet || m.deep || rise > 2.4 : n.deep ? m.wet || rise > 2.4 : m.deep) continue;
          if (rise > TOP || rise < -30 || seen[band] > 3 || (rise <= 0.42 && !edge && !m.wet) || (rise < -0.5 && across < 0.9) || !stands(m)) continue;
          const far = span(Math.min(APEX - 0.25, rise), 9.3);
          if (across > far) continue;
          const peak = Math.max(n.y, m.y) + 0.95,
            t = rise > 0.4 ? 0.22 : rise < -1.2 ? 0.75 : 0.5,
            x = n.x + (m.x - n.x) * t,
            z = n.z + (m.z - n.z) * t;
          // Straight up beside it, as high as the hands have to go: there may be something over your head.
          if (rise > 0.9 && !g.solids.fits(up.set(n.x, n.y + Math.max(0.6, rise - 1.2), n.z), 0.34, 1.5)) continue;
          // And straight down past the edge: room for the shoulders, not only for a line.
          if (rise < -0.5 && !g.solids.fits(up.set(m.x, Math.max(m.y + 0.05, n.y - 0.9), m.z), 0.38, 1.5)) continue;
          if (!nav.clear(n.x, n.y + 0.55, n.z, x, peak, z) || !nav.clear(x, peak, z, m.x, m.y + 0.45, m.z)) continue;
          // The first bit of a floor may be too near a wall to stand on: a few of each.
          seen[band] = (seen[band] ?? 0) + 1;
          const sprint = across > span(Math.min(APEX - 0.25, rise), 6);
          out.push({ to: id, kind: 'hop', cost: across * 1.5 + Math.abs(rise) * 0.8 + (sprint ? 6 : 2.5), rise, across, sprint });
        }
      }
    }
    return out;
  }
  /** `gentle`: the way one would show somebody. No leap off a landing while there is a stair, and no jump that wants a run-up while there is one that doesn't. */
  const dear = (l) => (opts.gentle ? Math.max(0, -l.rise - 3) * 14 + Math.max(0, l.rise - 1.3) * 12 + (l.sprint ? 30 : 0) + (l.across > 3 ? 8 : 0) : 0);
  /** A way between two places of a room, or as near as it gets. */
  function search(c, start, goals) {
    const { nav, nodes, hubs, first, board, bad } = c,
      n = first + hubs.length,
      cost = new Float32Array(n).fill(Infinity),
      from = new Int32Array(n).fill(-1),
      via = new Array(n),
      shut = new Uint8Array(n),
      heap = [],
      goal = new Set(goals),
      aim = nodes[goals[0]];
    const push = (i, k) => {
      heap.push([k, i]);
      for (let a = heap.length - 1; a > 0; ) {
        const b = (a - 1) >> 1;
        if (heap[b][0] <= heap[a][0]) break;
        [heap[a], heap[b]] = [heap[b], heap[a]];
        a = b;
      }
    };
    const pop = () => {
      const top = heap[0],
        end = heap.pop();
      if (heap.length) {
        heap[0] = end;
        for (let a = 0; ; ) {
          let b = 2 * a + 1;
          if (b >= heap.length) break;
          if (b + 1 < heap.length && heap[b + 1][0] < heap[b][0]) b++;
          if (heap[a][0] <= heap[b][0]) break;
          [heap[a], heap[b]] = [heap[b], heap[a]];
          a = b;
        }
      }
      return top;
    };
    const relax = (i, j, step, link) => {
      const total = cost[i] + step + (bad.get(i + '>' + j) ?? 0);
      if (total >= cost[j]) return;
      cost[j] = total;
      from[j] = i;
      via[j] = link;
      const m = nodes[j];
      push(j, total + (m ? Math.hypot(m.x - aim.x, m.y - aim.y, m.z - aim.z) * 0.9 : 0));
    };
    cost[start] = 0;
    push(start, 0);
    let best = start,
      near = Infinity;
    while (heap.length) {
      const [, i] = pop();
      if (shut[i]) continue;
      shut[i] = 1;
      if (goal.has(i)) {
        best = i;
        near = 0;
        break;
      }
      if (i >= first) {
        const h = hubs[i - first];
        if (h.kind === 'ring') for (const o of hubs) if (o.kind === 'ring' && h.next(o)) relax(i, o.id, 4 + o.at.distanceTo(h.at) / 2, { kind: 'ring' });
        if (h.kind === 'ride') for (const o of hubs) if (o.ride === h.ride && o !== h) relax(i, o.id, 4 + o.at.distanceTo(h.at) / 3, { kind: 'ride' });
        for (const j of (h.offs ??= h.off())) {
          const m = nodes[j],
            y = h.kind === 'ride' ? h.at.y + 0.6 : (h.up?.(m.y) ?? Math.min(h.top.y, m.y + 1.4));
          if (h.kind !== 'ride' && !nav.clear(h.top.x, y, h.top.z, m.x, m.y + 0.6, m.z)) continue;
          relax(i, j, 2 + Math.hypot(m.x - h.at.x, m.z - h.at.z) + (h.kind === 'ride' ? 0 : Math.abs(m.y - h.at.y) * 1.1), { kind: 'off', hub: h });
        }
        continue;
      }
      const m = nodes[i];
      const far = Math.hypot(m.x - aim.x, (m.y - aim.y) * 2, m.z - aim.z);
      if (far < near) (near = far), (best = i);
      if (!m.links) m.wet ? (m.links = strokes(nav, i)) : nav.expand(i);
      // With the lead on, off it comes and up you go.
      if (m.deep) for (const id of nav.columns[m.column]) if (nodes[id].wet && nodes[id].y > m.y && nav.clear(m.x, m.y + 0.3, m.z, m.x, nodes[id].y + 0.3, m.z) && chimney(m, nodes[id].y)) relax(i, id, 3 + (nodes[id].y - m.y) * 0.8, { kind: 'float' });
      for (const l of m.links) {
        const o = nodes[l.to];
        if (l.kind === 'swim' || l.kind === 'sink') relax(i, l.to, l.cost, l);
        // Whoever walks in too deep is swimming.
        else if (l.kind === 'walk' && l.rise <= 0.42 && stands(o) && (m.deep || !o.deep)) relax(i, l.to, l.cost, l);
      }
      for (const l of (m.leaps ??= leaps(nav, i))) relax(i, l.to, l.cost + dear(l), l);
      for (const l of knack.scales(c, i)) relax(i, l.to, l.cost, l);
      for (const h of board.get(i) ?? []) if (!h.sees || h.sees(i)) relax(i, h.id, h.sees ? 6 : 2, { kind: 'on', hub: h });
    }
    const out = [];
    for (let i = best; i !== -1; i = from[i]) out.unshift({ i, link: via[i] ?? null, at: i >= first ? hubs[i - first].at.clone() : V(nodes[i].x, nodes[i].y, nodes[i].z) });
    return { whole: near === 0, steps: out, best, cost };
  }
  /** Is it plain floor all the way from here to there? */
  function level(a, b) {
    const far = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.ceil(far / 0.35),
      v = V(),
      dir = V(b.x - a.x, 0, b.z - a.z).normalize(),
      side = V(dir.z, 0, -dir.x);
    let y = a.y;
    for (let k = 1; k <= n; k++) {
      for (const s of [0, 0.3, -0.3]) {
        v.lerpVectors(a, b, k / n).addScaledVector(side, s).setY(y + 0.6);
        const hit = g.solids.ray(v, DOWN, 1.1);
        if (!hit || Math.abs(hit.point.y - y) > 0.42) return false;
        if (!s) v.y = hit.point.y;
      }
      const hit = g.solids.ray(v.lerpVectors(a, b, k / n).setY(y + 0.6), DOWN, 1.1);
      for (const h of [0.5, 1.3]) if (g.solids.ray(v.setY(hit.point.y + h), dir, 0.5)) return false;
      y = hit.point.y;
    }
    return Math.abs(y - b.y) < 0.5;
  }
  /** Walk to one of some places in this room by a way of its own. `what` is for the message when there is none. */
  async function find(goals, what, below = 2.5) {
    const site = w.here;
    let said = '',
      sunk = false;
    const sink = async () => {
      sunk = true;
      await tap('crouch');
      await until(() => p.deep && p.grounded, 14);
    };
    for (let go = 0; go < 6 && !late(); go++) {
      if (!(await until(() => p.grounded || p.move === 'swim', 4))) await tap('jump');
      if (charts.has(site) && Math.abs(charts.get(site).tide - tide()) > 0.3) charts.clear();
      const c = chart(site),
        near = goals.flatMap((a) => {
          const i = c.nav.nearest(a, undefined, below);
          // A sill under water can be swum over as well.
          return i < 0 ? [] : [i, ...c.nav.columns[c.nodes[i].column].filter((o) => c.nodes[o].wet && Math.abs(c.nodes[o].y - a.y) < 2.4)];
        });
      if (!near.length) return fail(`there is no floor at ${what}`);
      // Still on the way up: it ends at the surface or under a roof.
      if (p.move === 'swim') await until(() => p.move !== 'swim' || Math.abs(p.vel.y) < 0.3, 14);
      let start = c.nav.nearest(p.pos);
      if (p.move === 'swim' && !c.nodes[start]?.wet) {
        start = -1;
        let best = 2.5;
        c.nodes.forEach((n, i) => {
          const far = n.wet && Math.abs(n.y - p.pos.y) < 1.2 ? Math.hypot(n.x - p.pos.x, n.z - p.pos.z) : 9;
          if (far < best) (best = far), (start = i);
        });
        // Under a roof, or half way down: with the lead on there is always a floor.
        if (start < 0 && p.has('plumb')) {
          await sink();
          start = c.nav.nearest(p.pos);
        }
      }
      if (start < 0) return fail('stands on nothing it knows');
      const t = performance.now();
      let way = search(c, start, near);
      if (!way.whole && knack.look(c)) way = search(c, start, near);
      thought(t);
      if (!way.whole) {
        // Not along the top: then along the bottom.
        if (!sunk && p.move === 'swim' && p.has('plumb')) {
          await sink();
          continue;
        }
        const n = c.nodes[way.best];
        said = `knows no way to ${what}; the nearest it could stand is ${text(own(V(n.x, n.y, n.z)))}`;
        // Something may still be on its way: a lift, a tide, a door.
        if (go < 1) {
          await wait(1.5);
          charts.clear();
          continue;
        }
        return fail(said);
      }
      if (await follow(c, way.steps)) return true;
      if (w.here !== site) return true;
    }
    return late() ? false : fail(`tried six times to get to ${what}`);
  }
  async function follow(c, steps) {
    const site = w.here,
      worse = (k, n) => {
        const key = steps[k - 1].i + '>' + steps[k].i;
        c.bad.set(key, (c.bad.get(key) ?? 0) + n);
      };
    for (let k = 1; k < steps.length; k++) {
      if (w.here !== site) return true;
      if (late()) return false;
      const { link, at } = steps[k];
      let ok;
      if (link.kind === 'walk') {
        // As far along as it is plain floor.
        let j = k;
        while (j + 1 < steps.length && steps[j + 1].link.kind === 'walk' && j - k < 14 && level(p.pos, steps[j + 1].at)) j++;
        k = j;
        ok = await reach(steps[k].at, '', null, { near: steps[k + 1]?.link.kind === 'hop' ? 0.3 : 0.5, auto: false, quiet: true, most: 3 + p.pos.distanceTo(steps[k].at) / 2.5 });
        // Something that wasn't on the plan is in the way: over it.
        if (!ok) ok = await reach(steps[k].at, '', null, { near: 0.6, quiet: true, most: 4 });
      } else if (link.kind === 'swim') {
        while (steps[k + 1]?.link.kind === 'swim' && c.nav.clear(p.pos.x, at.y + 0.5, p.pos.z, steps[k + 1].at.x, at.y + 0.5, steps[k + 1].at.z) && p.pos.distanceTo(steps[k + 1].at) < 12) k++;
        ok = await reach(steps[k].at, '', null, { near: 0.5, auto: false, quiet: true, most: 4 + p.pos.distanceTo(steps[k].at) / 2 });
      } else if (link.kind === 'sink') {
        await tap('crouch');
        for (let t = 0, most = 3 + (p.pos.y - at.y) / 2; t < most && !(p.deep && p.grounded); t += 1 / HZ) lean(at), await frame();
        still();
        // Past it: then from wherever that is.
        await until(() => p.grounded || p.move === 'swim', 14);
        ok = p.deep && Math.abs(p.pos.y - at.y) < 1;
      } else if (link.kind === 'float') {
        await tap('crouch');
        for (let t = 0, most = 4 + (at.y - p.pos.y) / 2; t < most && !(p.move === 'swim' && Math.abs(p.pos.y - at.y) < 0.4); t += 1 / HZ) lean(at), await frame();
        still();
        ok = p.move === 'swim';
      } else if (link.kind === 'scale' || link.kind === 'glide') ok = await knack[link.kind](steps[k - 1].at, at);
      else if (link.kind === 'hop') ok = await hop(steps[k - 1].at, at, link, c.nodes[steps[k].i]?.wet);
      else if (link.kind === 'on') {
        const off = steps[k + 1],
          h = link.hub;
        if (h.kind === 'ride') {
          ok = await ride(h, steps[k + 1].link.kind === 'ride' ? c.hubs[steps[k + 1].i - c.first] : null);
          if (steps[k + 1].link.kind === 'ride') k++;
        } else if (h.kind === 'pole') {
          // A metre below where you want to be: the jump does the rest, and there is often a beam over the top.
          const up = V(h.at.x, Math.min(h.top.y - 0.9, Math.max(off.at.y - 0.9, h.at.y + 0.6)), h.at.z);
          ok = await reach(up, 'climb', off.at, { quiet: true, most: 7 + Math.abs(up.y - p.pos.y) / 2 });
          if (ok) ok = await land(off.at);
          k++;
        } else if (h.kind === 'shaft') ok = await knack.shaft(h, steps[++k].at);
        else if (h.kind === 'ring') {
          ok = await knack.ring(h);
          while (ok && steps[k + 1].link.kind === 'ring') ok = await knack.ring(c.hubs[steps[++k].i - c.first]);
          if (ok) ok = await land(steps[++k].at, 5);
        } else {
          ok = await soar(h, off.at);
          k++;
        }
      } else if (link.kind === 'off') ok = await reach(at, '', null, { near: 0.6, quiet: true });
      if (ok) continue;
      if (w.here !== site) return true;
      worse(k, link.kind === 'walk' ? 6 : 25);
      const a = own(steps[k - 1].at),
        b = own(at);
      log.push(`  ${where()}: missed a ${link.kind}${link.hub ? ' ' + link.hub.kind : ''} from ${text(a)} to ${text(b)}; tries another way`);
      return false;
    }
    return true;
  }
  /** In the air already: come down at a point. */
  async function land(at, most = 4) {
    const trail = [];
    for (let t = 0; t < most && !(p.grounded && t > 0.1); t += 1 / HZ) {
      lean(at);
      if (p.move === 'ledge' && p.moveTime > 0.15) lean(at, 1, false);
      if (p.move === 'cling' || p.move === 'pole') await tap('jump', 0.3);
      await frame();
      if (opts.tell) trail.push(`${text(own())} ${p.move}`);
    }
    g.input.virtual.y = 0;
    const ok = p.grounded && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 1.5 && Math.abs(at.y - p.pos.y) < 1.2;
    if (!ok && opts.tell) log.push(`    down at ${text(own(at))}: ${trail.filter((_, i) => !(i % 2)).join(' | ')}`);
    return ok;
  }
  async function hop(from, at, { rise, across, sprint }, wet = false) {
    if (!(await reach(from, '', null, { near: 0.3, auto: false, quiet: true, most: 2.5 }))) return false;
    const dir = V(at.x - from.x, 0, at.z - from.z).normalize(),
      v = V();
    // A short drop needs no jump.
    const leap = rise > -1 || across > 1.6;
    if (rise > 1.2) {
      // Close to the wall, or the head finds the edge before the hands do.
      for (let t = 0; t < 0.6; t += 1 / HZ) {
        if (g.solids.ray(v.copy(p.pos).addScaledVector(UP, 0.5), dir, 0.75)) break;
        if (!g.solids.ray(v.copy(p.pos).addScaledVector(dir, 0.45).addScaledVector(UP, 0.4), DOWN, 1)) break;
        if (Math.hypot(p.pos.x - from.x, p.pos.z - from.z) > across - 0.9) break;
        lean(at, 0.5, false);
        await frame();
      }
    }
    // Lead soles: slow in the air, and every current has its way with them. So at a run, with a push in the middle.
    const lead = p.deep;
    if (sprint || lead) press('dash');
    for (let t = 0; t < 1.2 && leap; t += 1 / HZ) {
      lean(at, 1, false);
      const gone = Math.hypot(p.pos.x - from.x, p.pos.z - from.z),
        edge = !g.solids.ray(v.copy(p.pos).addScaledVector(dir, 0.3 + Math.hypot(p.vel.x, p.vel.z) * 0.045).addScaledVector(UP, 0.4), DOWN, 0.9),
        wall = g.solids.ray(v.copy(p.pos).addScaledVector(UP, 0.5), dir, 0.8);
      if (!p.grounded || edge || wall || across - gone < 2.4) break;
      await frame();
    }
    if (leap && (p.grounded || p.move === 'swim')) press('jump');
    let air = 0;
    const trail = [];
    for (let t = 0; t < 4; t += 1 / HZ) {
      const far = lean(at, 1, true);
      if (opts.tell && !(frames % 2)) trail.push(`${text(own())} ${p.move}`);
      if (!p.grounded) air += 1 / HZ;
      if (p.move === 'ledge') {
        lean(at, 1, false);
        press('jump', p.moveTime > 0.25 && frames % 4 < 2);
      } else if (p.vel.y < 0 || t > (lead ? 1.2 : 0.5)) press('jump', false);
      if (lead && !p.grounded) press('dash', t < 0.25 || t > 0.32);
      if (p.move === 'pole') await tap('jump');
      if (wet && p.move === 'swim' && t > 0.3) {
        await until(() => Math.abs(p.pos.y - at.y) < 0.5, 3);
        break;
      }
      if (p.grounded && (air > 0.1 || t > 0.8) && (far < 0.6 || t > 1.2)) break;
      if (p.grounded && !leap && far < 0.5 && Math.abs(at.y - p.pos.y) < 0.6) break;
      await frame();
    }
    // Landed on the very top of it, the key may still be down, and the next jump would be none.
    press('jump', false);
    still();
    await frame();
    const ok = (p.grounded || (wet && p.move === 'swim')) && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < (wet ? 2.5 : 1.3) && Math.abs(at.y - p.pos.y) < 0.9;
    if (!ok && opts.tell) log.push(`    jump to ${text(own(at))}: ${trail.slice(0, 24).join(' | ')}`);
    return ok;
  }
  /** Under the open hat, up a column of rising air and off it at the right height. */
  async function soar(h, at) {
    const over = h.at.clone().setY(at.y);
    await reach(V(h.at.x, p.pos.y, h.at.z), '', null, { near: 0.8, quiet: true, most: 4 });
    press('jump');
    await wait(0.4);
    press('jump', false);
    await frame();
    for (let t = 0; t < 25 && p.pos.y < at.y + 1.3; t += 1 / HZ) {
      lean(over);
      press('jump');
      if (p.grounded && t > 0.5) {
        press('jump', false);
        await frame();
        press('jump');
        await wait(0.3);
        press('jump', false);
        await frame();
      }
      await frame();
    }
    for (let t = 0; t < 14 && !p.grounded; t += 1 / HZ) {
      const far = lean(at);
      press('jump', far > 0.7 || p.pos.y > at.y + 6);
      await frame();
    }
    still();
    return p.grounded && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) < 2 && Math.abs(at.y - p.pos.y) < 1.2;
  }
  /** Onto a ride at one stop, and to another. */
  async function ride(from, dest) {
    const { ride: r } = from;
    if (r.stop !== from.stop || r.moving) {
      // It comes to meet you, or there is a handle that calls it.
      if (!(await until(() => r.stop === from.stop && !r.moving, 4))) {
        const [call] = things('lever', 4);
        call?.interact.use(g);
        if (!(await until(() => r.stop === from.stop && !r.moving, 40))) return false;
      }
    }
    if (!(await reach(from.at, '', null, { near: 0.5, quiet: true }))) return false;
    if (!dest) return true;
    for (let k = 0; k < 6 && r.stop !== dest.stop; k++) {
      if (!r.moving && r.goal !== dest.stop) {
        const [lever] = things('lever', 3);
        if (lever) lever.interact.use(g);
        else r.go(dest.stop);
        await frame();
        if (!r.moving) r.go(dest.stop);
      }
      await until(() => !r.moving, 60);
    }
    await wait(0.3);
    return r.stop === dest.stop && r.aboard(p.pos);
  }

  /* ---------- doors ---------- */

  const doorOf = (id) => w.here.doors[id];
  /** Where you stand before you go through one: in front of it, or round the edge of a hole. */
  function sill(q) {
    if (q.face === 'down') {
      const out = [];
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push(w.here.p(q.at[0] + x * (q.wide / 2 + 0.5), q.at[1], q.at[2] + z * (q.high / 2 + 0.5)));
      return out;
    }
    if (q.face === 'up') {
      // Up through a ceiling: somewhere high beside it.
      return [w.here.p(q.at[0], q.at[1] - 1.5, q.at[2])];
    }
    return [w.here.p(q.at[0] + Math.sin(q.yaw) * 1.3, q.at[1], q.at[2] + Math.cos(q.yaw) * 1.3)];
  }
  /** Through a door of the room we are in, from right in front of it. */
  async function leave(id) {
    const from = w.here,
      q = doorOf(id),
      door = w.doors.get(id);
    if (!door) return fail(`${id} hangs nowhere`);
    const { plan } = door;
    let bar = door.barred(from.id);
    if (bar === 'latched' && plan.from === from.id) {
      // It lifts by itself for whoever comes to it on its own side.
      await reach(sill(q)[0], '', null, { near: 0.5, quiet: true, most: 5 });
      for (const t = performance.now(); door.barred(from.id) === 'latched' && performance.now() - t < 45000; ) await frame(), await pause(10);
      bar = door.barred(from.id);
    }
    if (bar && bar !== 'sealed') return fail(`${id} is ${bar}${plan.needs ? ` (${from.id === plan.a ? plan.needs : (plan.back ?? plan.needs)})` : ''}`);
    // On a machine that is doing ten other things the room behind can take its time. That is not what is being tried here.
    if (plan.kind !== 'lift' && !door.fall && !door.dead)
      for (const t = performance.now(); !w.sites.get(door.other(from.id))?.ready && performance.now() - t < 45000; ) await frame(), await pause(10);
    // Some seals want a hand: a bell rung, a flame held to it, the thread pulled out.
    const hand = bar === 'sealed' && plan.kind === 'seal' && /\b(toll|wick|unpick)\b/.exec(plan.needs)?.[1];
    if (hand && p.has(hand) && !g.save.doors[id]) {
      await reach(w.here.p(q.at[0] + Math.sin(q.yaw) * 0.9, q.at[1], q.at[2] + Math.cos(q.yaw) * 0.9), '', null, { near: 0.4, quiet: true, most: 4 });
      aim(w.here.p(q.at[0], q.at[1] + 1.2, q.at[2]));
      if (hand === 'unpick') press('use');
      else await tap(hand);
      const ok = await until(() => g.save.doors[id], 9);
      if (hand === 'unpick') press('use', false);
      if (hand === 'wick' && p.flame) await tap('wick');
      if (!ok) return fail(`${id} would not open to ${hand}`);
    }
    if (plan.kind === 'lift') {
      const k = door.ends.findIndex((e) => e.room === from.id),
        deep = w.here.p(q.at[0] - Math.sin(q.yaw) * 2.2, q.at[1], q.at[2] - Math.cos(q.yaw) * 2.2);
      if (!(await until(() => door.shutters[k].open > 0.9, 12, `the lift at ${id}`))) return false;
      await reach(deep, '', null, { near: 0.5, quiet: true, most: 4 });
      if (!(await until(() => w.here !== from, 45, `${id} to arrive`))) return false;
      if (!(await until(() => door.shutters[1 - k].open > 0.9, 12, `${id} to open at the top`))) return false;
      return enter(id);
    }
    if (q.face === 'down') {
      const mid = w.here.p(...q.at);
      await until(() => door.clear, 14);
      for (let t = 0; t < 8 && w.here === from; t += 1 / HZ) {
        lean(mid);
        await frame();
      }
      still();
      if (w.here === from) return fail(`did not fall through ${id}`);
      await until(() => p.grounded || p.move === 'swim' || p.deep, 12);
      return true;
    }
    // It looks up when somebody stands before it, not when they are in the same hall.
    if (!door.clear) await reach(sill(q)[0], '', null, { near: 0.5, quiet: true, most: 4 });
    if (!(await until(() => door.clear, 14))) return fail(`${id} stays shut`);
    const out = w.here.p(q.at[0] - Math.sin(q.yaw) * 2.6, q.at[1], q.at[2] - Math.cos(q.yaw) * 2.6);
    for (let t = 0; t < 6 && w.here === from; t += 1 / HZ) {
      lean(out, 1, false);
      // A sill that has been left higher than the floor, or a wind against you.
      press('jump', t > 2.5 && frames % 20 < 6);
      await frame();
      if (door.fall?.on) break;
    }
    press('jump', false);
    if (door.fall?.on) {
      // All the way down, with the hat open some of the time.
      g.input.virtual.y = 0;
      for (let t = 0; t < 90 && !p.grounded; t += 1 / HZ) {
        press('jump', t % 9 > 1 && t % 9 < 7);
        await frame();
      }
      still();
    }
    if (w.here === from) return still(), fail(`could not get through ${id}`);
    return enter(id);
  }
  /** Come in far enough for the shutter to drop behind. */
  async function enter(id) {
    const q = doorOf(id);
    if (!q) return still(), true;
    const at = w.here.p(q.at[0] + Math.sin(q.yaw) * 1.6, q.at[1], q.at[2] + Math.cos(q.yaw) * 1.6),
      side = (a) => (a.x - w.here.p(...q.at).x) * Math.sin(q.yaw) + (a.z - w.here.p(...q.at).z) * Math.cos(q.yaw);
    for (let t = 0; t < 3 && side(p.pos) < 1.2; t += 1 / HZ) {
      lean(at);
      await frame();
    }
    still();
    return true;
  }
  /** To a door of this room by a way of its own, or the one written down, and (unless `through` is false) through it. */
  async function door(id, from = null, through = true) {
    const here = w.here,
      q = doorOf(id);
    if (!q) return fail(`has no door ${id}`);
    const told = await ways(here.id),
      way = told[`${from}>${id}`] ?? told['>' + id];
    if (way) return (await go(way.at(-1) === id ? way.slice(0, -1) : way)) && (!through || w.here !== here || leave(id));
    if (p.pos.distanceTo(sill(q)[0]) > 1.6 && !(await find(sill(q), `${id}`))) return false;
    return !through || w.here !== here || leave(id);
  }
  /** To something that lies in this room, by its name in the plan. Its own way, if there is one, is called '>name'. */
  async function fetchThing(id) {
    const way = (await ways(w.here.id))['>' + id],
      lies = () => g.things.all.find((o) => o.planned === id && !o.gone);
    if (way) {
      if (Array.isArray(way[0]) && !(await find([w.here.p(...way[0].slice(0, 3))], id))) return false;
      if (!(await go(way))) return false;
    }
    if (g.save.taken[id]) return true;
    const e = lies();
    if (!e) return fail(`${id} isn't there`);
    if (way && e.pos.distanceTo(p.pos) < 2) return true;
    // It rides on something: to where one gets on, and over.
    const r = w.here.rides?.find((o) => o.aboard(e.pos));
    if (r) {
      const c = chart(),
        hub = c.hubs.find((h) => h.ride === r && h.stop === r.stop);
      if (hub && !(await find(hub.on().map((i) => V(c.nodes[i].x, c.nodes[i].y, c.nodes[i].z)), id))) return false;
      return reach(e.pos, '', null, { near: 0.8 });
    }
    // Some hang where one has to jump for them.
    if (!(await find([e.pos.clone()], id, 4.5))) return false;
    if (!e.gone && e.pos.y - p.pos.y > 1.6) {
      press('jump');
      await wait(0.4);
      press('jump', false);
      await until(() => p.grounded || p.move === 'swim', 3);
    }
    return true;
  }
  const known = {};
  /** What the region's builder has written down about a room. */
  async function ways(room) {
    const region = room.split('.')[0];
    known[region] ??= await fetch(`/tools/underloom/ways/${region}.js`)
      .then((r) => (r.ok && /javascript/.test(r.headers.get('content-type')) ? import(`/tools/underloom/ways/${region}.js`) : { default: {} }))
      .then((m) => m.default);
    return { ...known[region][room], ...opts.ways?.[room] };
  }

  /* ---------- whole ways ---------- */

  /** Points of the room, functions (they get this driver), and doors. */
  async function go(points) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      if (late()) return false;
      let ok = true;
      if (typeof a === 'string') ok = await (Math.min(...sill(doorOf(a) ?? { at: [0, 0, 0] }).map((s) => s.distanceTo(p.pos))) > 2.4 ? door(a, 'walk') : leave(a));
      else if (typeof a === 'function') ok = (await a(d)) !== false;
      else {
        const [x, y, z, how] = a,
          n = points[i + 1];
        ok = await to(x, y, z, how, Array.isArray(n) ? n : null);
        // Missed it: from the nearest place it knows a way from, once more.
        if (!ok && !late()) {
          failed.pop();
          log.push(`  ${where()}: missed point ${i} (${text(a.slice(0, 3))}) and tries again`);
          const back = points.slice(0, i).findLast((b) => Array.isArray(b) && !b[3]?.includes('climb'));
          if (back) await find([w.here.p(...back.slice(0, 3))], `point ${i - 1}`);
          ok = await to(x, y, z, how, Array.isArray(n) ? n : null);
        }
      }
      if (!ok) return false;
    }
    return true;
  }
  /** Doors from one room to another, the fewest, by what the hero has. */
  function road(from, goal) {
    const { atlas } = w,
      prev = new Map([[from, null]]);
    for (const [id] of prev) {
      if (id === goal) break;
      for (const q of atlas.rooms.get(id).doors) {
        const next = atlas.across(q, id),
          need = atlas.need(q, id);
        if (prev.has(next) || !need?.some((all) => all.every((t) => p.has(t)))) continue;
        if (q.kind === 'latch' && q.from !== id && !g.save.doors[q.id]) continue;
        prev.set(next, { id, door: q.id });
      }
    }
    if (!prev.has(goal)) return null;
    const out = [];
    for (let id = goal; prev.get(id); id = prev.get(id).id) out.unshift(prev.get(id).door);
    return out;
  }
  /**
   * From where the hero is, through a list of rooms and doors in order. Rooms that don't touch are joined by the shortest road.
   * '+ladder' in the list: the hero learns it there. '#row': that has happened now.
   */
  async function through(list) {
    let from = d.came;
    const all = [].concat(list);
    for (const [i, stop] of all.entries()) {
      d.left = all.slice(i);
      // In a page's address a plus is a space.
      if (stop[0] === '+' || stop[0] === ' ') {
        p.stitches.add(stop.slice(1));
        charts.clear();
        continue;
      }
      if (stop[0] === '#') {
        g.done(stop);
        continue;
      }
      const doors = stop.includes('.') ? (stop === w.here.id ? [] : (() => {
        const q = Object.values(w.here.doors).find((o) => o.to === stop && !w.doors.get(o.id)?.barred(w.here.id));
        return q ? [q.id] : road(w.here.id, stop);
      })()) : [stop];
      if (!doors) return fail(`with ${[...p.stitches].join('+') || 'nothing'} there is no road to ${stop}`);
      for (const id of doors) {
        const was = w.here.id,
          t = time;
        if (late()) return log.push(`out of time in ${was}, before ${id}`), false;
        if (!(await door(id, from))) return false;
        log.push(`${was.padEnd(22)} ${(from ?? 'start').padEnd(10)} > ${id.padEnd(10)} ${(time - t).toFixed(0)} s`);
        d.came = from = id;
        d.passed.push(id);
        const bad = w.here.trouble;
        if (bad.length) fail(`trouble in the room: ${bad.join('; ')}`);
      }
    }
    d.left = null;
    return true;
  }
  /** Stand somewhere: in a room, at one of its doors, beds or spawns, or at a point of it. The room is made afresh with what the hero has. */
  async function start(room, at) {
    if (opts.stitches !== undefined) {
      p.lent = false;
      p.stitches = new Set([].concat(opts.stitches).flatMap((s) => s.split(/[+ ]/)).filter(Boolean));
      // People go by the save, and a visit for testing begins with everything in it: Wray kept her pin to herself.
      g.save.stitches = [...p.stitches].filter((s) => s !== 'weight');
      // The Loom Weight is a head and no stitch: it lies in the kit, and is put on for what only it breaks.
      if (p.stitches.delete('weight')) {
        const kit = kitOf(g);
        if (!kit.crooks.includes('weight')) kit.crooks.push('weight');
      }
    }
    for (const e of opts.events ?? []) g.done(e);
    const t = performance.now(),
      spot = typeof at === 'string' ? at : null;
    while (g.moving) await pause(20);
    if (spot || w.here?.id !== room || w.here.stale) {
      void g.go('world', spot ? `${room}:${spot}` : room, { seconds: 0 });
      await pause(20);
      while ((g.moving || w.here?.id !== room) && performance.now() - t < 40000) await pause(20);
    }
    if (w.here?.id !== room) return fail(`never got to ${room}`);
    if (Array.isArray(at)) p.place(w.here.p(...at), 0);
    charts.clear();
    d.came = spot && w.here.doors[spot] ? spot : null;
    await until(() => p.grounded, 3);
    await wait(0.3);
    return true;
  }
  const report = (more = {}) => ({
    failed: failed.length ? failed : 'nothing',
    doors: d.passed.length,
    ...(d.left ? { left: d.left } : {}),
    here: where(),
    game: `${Math.round(time)} s`,
    real: `${Math.round((performance.now() - t0) / 1000)} s, ${Math.round(d.thought / 1000)} of them looking for ways`,
    log,
    ...more,
  });
  const d = { g, p, w, T, failed, log, each: [], passed: [], came: null, left: null, thought: 0, tilt: 1, tell: !!opts.tell, frame, until, wait, late, use, things, press, tap, still, lean, aim, line, to, reach, go, thing: fetchThing, find, door, walk: (id, from) => door(id, from, false), leave, through, road, start, fail, own, report, chart, search, rooms: () => rooms };
  const knack = knacks(d);
  Object.defineProperties(d, { at: { get: () => own() }, time: { get: () => time }, budget: { get: () => budget } });
  return d;
}
