/**
 * Does the hero ever get inside something solid, or stuck? Throws them about at random: off floors, ropes and posts, at walls and corners, with every move they
 * have. The same seed gives the same throws, as long as the computer is quick enough for as many.
 *
 *   node tools/underloom/shot.mjs --blind --room thrums.heap --script tools/underloom/checks/inside.js --query "rooms=thrums.heap,thrums.knot&throws=120"
 *
 * --query  rooms=    'creel' or 'creel.run,creel.hoist'
 *          throws=120  each room;  secs=60  at most, each room, of real time;  seed=1
 *          bare=1      without the guard: what would happen if nobody were put back
 *          at=x,y,z    only from this place in the room (near it)
 *
 * INSIDE   the middle of the body came through a skin into something solid and was there for a third of a second. Hollow things one walks into don't count
 * BACK     it came through a skin and was put back at once (`skin()` in player/player.ts): nobody is stuck, but something let them in
 * THROUGH  it came through a skin and out on the other side: a wall one can pass
 * STUCK    four seconds of running and jumping in five directions didn't take them a metre and a half. HELD: because of a scene, a talk, lying down
 */
const Q = new URLSearchParams(location.hash.split('?')[1]),
  V = (x, y, z) => new T.Vector3(x, y, z),
  wanted = (Q.get('rooms') ?? 'creel.spindles').split(','),
  most = +(Q.get('throws') ?? 120),
  secs = +(Q.get('secs') ?? 60),
  at0 = Q.get('at')?.split(',').map(Number);
let seed = +(Q.get('seed') ?? 1);
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff,
  pick = (a) => a[Math.floor(rnd() * a.length)];
const d = await drive({ stitches: 'running+catch+bell+bias+ladder+plumb+tacking', events: ['arrived', 'snarl'], budget: 1e6, draw: false, god: false }),
  { p, w } = d,
  out = [],
  mid = () => p.pos.clone().add(V(0, 0.54, 0)),
  how = () => p.move + (p.pole ? '/' + p.pole.stance : '') + (p.line ? '+' + p.line.mode : '');

// The guard (`skin()` in player/player.ts), overheard.
const buried = g.solids.buried.bind(g.solids),
  crossed = g.solids.crossed.bind(g.solids);
let back = 0,
  step = 0;
// It asks three things in a row: did they come through a skin, are they inside, and were they before.
g.solids.crossed = (a, b) => {
  const skin = Q.has('bare') ? null : crossed(a, b);
  step = skin && Math.abs(b.x - p.pos.x) + Math.abs(b.z - p.pos.z) < 1e-6 && Math.abs(b.y - p.pos.y - 0.54) < 0.01 ? 1 : 0;
  return skin;
};
g.solids.buried = (q) => {
  const yes = buried(q);
  if (step === 2 && !yes) back++;
  step = step === 1 && yes ? 2 : 0;
  return yes;
};
const held = () => (g.director?.on ? 'a scene' : g.ui.talking ? 'a talk' : p.sewing ? 'sewing' : p.learning ? 'learning' : p.lain != null ? 'lying down' : p.seizedBy ? 'a beast' : g.input.blocked ? 'a screen' : '');
/** Chart places lie in closed frames too. A place is outside if one that is known to be sees it, beginning with the doors. */
let known = [];
const outside = (q) => {
  if (crossed(q, q.clone().add(V(0, 0.01, 0))) || buried(q)) return false;
  const near = known.map((k) => [k.distanceToSquared(q), k]).filter(([far]) => far < 900).sort((a, b) => a[0] - b[0]).slice(0, 50);
  return near.some(([, k]) => !crossed(k, q));
};

for (const id of [...w.atlas.rooms.keys()].filter((id) => w.atlas.rooms.get(id).plan.at && wanted.some((r) => id === r || id.startsWith(r + '.')))) {
  if (!(await d.start(id))) {
    out.push(`== ${id}: no way in`);
    continue;
  }
  await d.until(() => w.idle, 40, 'idle');
  const box = w.here.box,
    o = w.here.p(0, 0, 0),
    loc = (v) => v.clone().sub(o).toArray().map((n) => +n.toFixed(1)).join(),
    nodes = d.chart(w.here).nodes.filter((n) => !at0 || o.clone().add(V(...at0)).distanceTo(n) < 3),
    ropes = [...g.solids.bars].filter((b) => box.containsPoint(b.a) && box.containsPoint(b.b) && b.a.distanceTo(b.b) > 1.5 && b.kind !== 'pole' && !at0),
    finds = {},
    note = (kind, s) => (finds[kind] ??= []).push(s),
    began = performance.now();
  known = [mid(), ...Object.values(g.area.spawns).map((q) => q.pos.clone().add(V(0, 0.54, 0)))].filter((q) => box.containsPoint(q));
  for (let i = 0; i < 1200; i++) {
    const q = pick(d.chart(w.here).nodes);
    if (!q) break;
    const at = V(q.x, q.y + 0.6, q.z);
    if (outside(at)) known.push(at);
  }
  let n = 0;
  if (nodes.length)
    for (let tries = 0; n < most && tries < most * 6 && performance.now() - began < secs * 1000; tries++) {
      for (const k of ['jump', 'line', 'aim', 'dash', 'crouch', 'strike']) d.press(k, false);
      d.still();
      // The fade after a fall takes real time, and blind that is hundreds of steps.
      for (let i = 0; i < 80 && g.ui.busy; i++) await new Promise((done) => setTimeout(done, 50));
      g.input.blocked = false;
      if (w.here.id !== id) {
        await d.start(id);
        await d.until(() => w.idle, 40, 'idle');
      }
      p.hp = p.hpMax;
      p.thread = p.threadMax;
      p.pins = p.pinsMax = 3;
      const kind = rnd(),
        rope = kind < 0.3 && ropes.length ? pick(ropes) : null;
      let yaw = rnd() * 6.283,
        at;
      if (rope) {
        at = rope.a.clone().lerp(rope.b, 0.1 + 0.8 * rnd()).add(V(0, 0.35, 0));
        yaw = Math.atan2(rope.b.x - rope.a.x, rope.b.z - rope.a.z) + pick([0, Math.PI, Math.PI / 2]);
      } else {
        const q = pick(nodes);
        at = V(q.x, q.y + 0.05, q.z);
        if (kind > 0.6) {
          // In the air, a step from a wall or a post, facing it.
          const up = at.clone().add(V(0, 1.5 + rnd() * 8, 0)),
            dir = V(Math.sin(yaw), 0, Math.cos(yaw)),
            h = !g.solids.ray(at.clone().add(V(0, 0.6, 0)), V(0, 1, 0), up.y - at.y) && g.solids.ray(up, dir, 9);
          if (!h || Math.abs(h.normal.y) > 0.4 || h.distance < 1.2) continue;
          at = up.addScaledVector(dir, h.distance - 1);
        }
      }
      const middle = at.clone().add(V(0, 0.54, 0));
      if (!outside(middle) || g.solids.distance(middle, 0.3) < 0.27) continue;
      p.place(at, yaw);
      g.rigging.reset(g);
      g.rigging.yaw = yaw;
      for (let i = 0; i < 6; i++) await d.frame();
      if (buried(mid())) continue;
      n++;
      const log = [],
        up = {};
      let was = '',
        inside = 0,
        next = 0,
        mx = 0,
        my = 1,
        deed = '',
        spot = null,
        came = false,
        rest = p.pos.clone(),
        still = 0;
      back = 0;
      const press = (k, frames, i) => (d.press(k, true), (up[k] = i + frames));
      for (let i = 0; i < 240; i++) {
        for (const k in up) if (up[k] <= i) (d.press(k, false), delete up[k], k === 'aim' && press('strike', 3, i));
        if (--next <= 0) {
          next = 4 + Math.floor(rnd() * 22);
          deed = pick(['jump', 'jump', 'jump', 'dash', 'crouch', 'line', 'line', 'zip', 'pin', 'pin', 'turn', 'turn', 'on', 'back', 'side', 'strike']);
          if (deed === 'jump') press('jump', 3 + Math.floor(rnd() * 14), i);
          else if (deed === 'line' || deed === 'zip') {
            g.rigging.pitch = -0.9 + rnd() * 1.2;
            press('line', deed === 'zip' ? 3 : 10 + Math.floor(rnd() * 60), i);
          } else if (deed === 'pin') {
            g.rigging.pitch = -0.5 + rnd() * 0.8;
            press('aim', 12, i);
          } else if (deed === 'turn') yaw += (rnd() - 0.5) * 3;
          else if (deed === 'on') (mx = 0), (my = 1);
          else if (deed === 'back') (mx = 0), (my = -1);
          else if (deed === 'side') (mx = pick([1, -1])), (my = pick([0, 1]));
          else press(deed, 3, i);
        }
        g.rigging.yaw = yaw;
        g.input.virtual.x = mx;
        g.input.virtual.y = my;
        const from = p.pos.clone(),
          before = how();
        await d.frame();
        if (w.here.id !== id || p.pos.distanceTo(from) > 4) break;
        const now = how(),
          tell = () => `${before} > ${now} ${loc(from)} > ${loc(p.pos)}, frame ${i} after ${deed}, from ${loc(at)} [${log.slice(-5).join(' ')}]`;
        if (now !== was) log.push(`${i}:${(was = now)}`);
        if (back) {
          note('BACK', tell());
          back = 0;
        }
        const skin = crossed(from.setY(from.y + 0.54), mid());
        from.y -= 0.54;
        if (!buried(mid())) came = false;
        else if (skin) came = true;
        else if (!inside) came = false;
        if (skin && !came) {
          // A step up on to something passes its edge. A wall has a side.
          const dir = p.pos.clone().sub(from),
            far = dir.length(),
            h = far > 1e-4 && g.solids.ray(from.clone().add(V(0, 0.54, 0)), dir.divideScalar(far), far);
          if (h && !h.behind && !buried(from.clone().add(V(0, 0.54, 0)))) note('THROUGH', `${h.surface} ${tell()}`);
        }
        if (came) {
          spot ??= tell();
          if (++inside === 20) {
            note('INSIDE', spot);
            break;
          }
        } else (inside = 0), (spot = null);
        if (p.pos.distanceTo(rest) > 0.5) (rest = p.pos.clone()), (still = 0);
        else if (++still === 90) {
          for (const k of ['jump', 'line', 'aim']) d.press(k, false);
          const s = p.pos.clone();
          let far = 0;
          for (let j = 0; j < 240 && far < 1.5 && w.here.id === id; j++) {
            g.rigging.yaw = Math.floor(j / 48) * 1.35;
            g.input.virtual.x = 0;
            g.input.virtual.y = 1;
            d.press('jump', j % 30 < 8);
            await d.frame();
            far = Math.max(far, p.pos.distanceTo(s));
          }
          if (far < 1.5) note(held() ? 'HELD' : 'STUCK', `${held()} ${loc(s)} ${now}, got ${far.toFixed(1)} m; from ${loc(at)} [${log.slice(-5).join(' ')}]`);
          break;
        }
      }
    }
  out.push(`== ${id}: ${known.length} places known, ${n} throws${n < most ? ' (no more in time)' : ''}, ${['INSIDE', 'BACK', 'THROUGH', 'STUCK', 'HELD'].map((k) => `${finds[k]?.length ?? 0} ${k}`).join(', ')}`);
  for (const [k, all] of Object.entries(finds)) for (const s of all.slice(0, 5)) out.push(`   ${k} ${s}`);
}
return out;
