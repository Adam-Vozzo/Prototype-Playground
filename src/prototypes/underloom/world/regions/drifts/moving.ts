/** The parts of the mill that turn, open, or walk: drums, the lid over the flue, the herd on its round, and the one that won't come in. */
import * as T from 'three';
import type { Creature } from '../../../fauna/creature';
import type { Entity, V3 } from '../../../game/types';
import { thing } from '../../../game/registry';
import type { P3, Room } from '../../types';
import { beam, c, dark, k, old, tube, type Coat } from './mill';
import { RUN } from './back';
import { DRUMS, paddles } from './works';

export const spots = (r: Room, name: string): V3[] => (r.has(name) ? r.marks(name).map((q) => q.at) : []);

/** Something to use, without a body of its own: the machine it belongs to is in the shape. */
export function handle(r: Room, id: string, at: V3 | P3, label: string, use: () => void, ready: () => boolean = () => true, radius = 2): Entity {
  const p = Array.isArray(at) ? r.p(...at) : at.clone();
  return r.add({
    ...thing('lever', new T.Group(), ['interact'], p),
    planned: id,
    radius: 0.3,
    height: 1,
    interact: { label, radius, ready, use },
    update() {},
  } as unknown as Entity);
}

/* ---------- drums ---------- */
/** Slide under the first, stand on the second, and let the third take you over. They stop when the wind does. */
export function turning(r: Room) {
  if (r.flag('#carder')) return;
  DRUMS.forEach((d, i) => {
    const part = r.m.part(() => {
      k.roller(r.m, 0, 0, 0, d.R * 2, 16.4, { stand: false });
      if (i === 2) paddles(r.m, d.R);
    }, true);
    r.m.place(part, 0, d.y, d.z);
    // The second rolls against you, the third with you.
    const w = [0.55, 0.42, -0.36][i];
    r.every((dt) => void (part.node.rotation.x += w * dt));
  });
}

/* ---------- the lid ---------- */
/** Two leaves of grating over the flue. A pull on the chain lets them down, and then they are down for good. */
export function lid(r: Room, R: number) {
  const y = r.mark('lid').at.y - r.plan.at![1],
    grate: Coat = { tex: 'grate', tint: 0x8d7f84, solid: 'metal', cell: 1.6 },
    iron: Coat = { tex: 'iron', tint: 0x6a5f66, solid: 'metal' };
  const leaves = [-1, 1].map((s) => {
    const leaf = r.m.part(() => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * R,
          half = Math.sqrt(Math.max(0.2, R * R - x * x));
        r.m.box(s * (x - R), -0.16, 0, R / n - 0.02, 0.12, half * 2, grate);
      }
      r.m.box(s * (0.1 - R), -0.22, 0, 0.2, 0.2, R * 1.96, iron);
      for (const z of [-0.5, 0.5]) r.m.box((-s * R) / 2, -0.26, z * R, R * 0.84, 0.12, 0.16, iron);
    }, true);
    r.m.place(leaf, s * R, y, 0);
    return { leaf, s };
  });
  let open = r.get('lid') ? 1 : 0;
  const set = () => leaves.forEach(({ leaf, s }) => void (leaf.node.rotation.z = s * 1.5 * open * open * (3 - 2 * open)));
  set();
  const drop = () => {
    if (r.get('lid')) return;
    r.set('lid');
    r.game.sound.play('chain', r.mark('lid').at);
    r.game.shake(0.3, r.mark('lid').at);
  };
  r.every((dt) => {
    if (!r.get('lid') || open >= 1) return;
    open = Math.min(1, open + dt / 0.9);
    set();
  });
  return { drop, get open() {
    return open > 0.95;
  } };
}

/* ---------- the roving belt ---------- */
/** The shaft turns and the wheel doesn't: whatever held them together has worn out. A pin through the cork does as well, and then the road runs. */
export function roving(r: Room) {
  const { m, game } = r,
    a = new T.Vector3(...RUN.a),
    dir = new T.Vector3(...RUN.b).sub(a),
    long = dir.length(),
    each = 1.6,
    n = Math.floor(long / each) - 1,
    hub = r.p(...RUN.hub),
    fleece: Coat = { ...k.floor, tex: 'wool', tint: 0xf0e8dc, solid: 'cloth', cell: 3 },
    belt = m.part(() => {
      m.box(0, -0.1, long / 2 - each / 2, RUN.wide - 0.1, 0.13, n * each, fleece);
      // Where one lap was joined to the next.
      for (let i = 0; i < n; i++) m.box(0, 0.02, long / 2 - each / 2 + (i + 0.5 - n / 2) * each, RUN.wide - 0.3, 0.05, 0.3, { ...fleece, tint: 0xd8cfc6, solid: false }, 'b');
    }, true),
    wheel = m.part(() => {
      const spoke: Coat = { ...old, tint: 0x8d7a6c, solid: false };
      tube(m, c.ring(0, 0, 0, RUN.R, { up: true, n: 18 }) as P3[], 0.36, { tex: 'cork', tint: 0x9d8468, solid: 'cork' }, { n: 6, caps: false });
      for (let i = 0; i < 3; i++) {
        const q = (i / 3) * Math.PI;
        beam(m, [Math.sin(q) * RUN.R, Math.cos(q) * RUN.R, 0], [-Math.sin(q) * RUN.R, -Math.cos(q) * RUN.R, 0], 0.22, 0.28, spoke);
      }
      tube(m, [[0, 0, -0.5], [0, 0, 0.6]], 0.5, { tex: 'cork', tint: 0xb08e66, solid: 'cork' }, { n: 9 });
    }, true),
    // The end of the shaft, which has never stopped.
    shaft = m.part(() => m.box(0, -0.17, -0.66, 0.34, 0.34, 0.3, { ...dark, solid: false }));
  dir.divideScalar(long);
  m.place(belt, ...RUN.a, Math.atan2(dir.x, dir.z));
  belt.node.rotation.order = 'YXZ';
  belt.node.rotation.x = -Math.asin(dir.y);
  m.place(wheel, ...RUN.hub);
  m.place(shaft, ...RUN.hub);
  const home = belt.node.position.clone();
  let s = 0,
    pace = r.get('belt') ? 3.4 : 0,
    t = 0;
  const go = () => {
    if (r.get('belt')) return;
    r.set('belt');
    game.sound.play('lift.start', hub);
    game.shake(0.35, hub);
  };
  r.off(game.bus.on('pin', ({ at, kind }) => void (kind === 'stick' && at.distanceTo(hub) < RUN.R + 0.8 && go())));
  handle(r, 'belt-hub', r.mark('hub').at, 'Pin the wheel to its shaft', go, () => r.is('tacking') && !r.get('belt'), 2.6);
  r.every((dt) => {
    t += dt;
    if (r.get('belt')) pace += (3.4 - pace) * Math.min(1, dt * 0.7);
    shaft.node.rotation.z -= dt * (3.4 / RUN.R);
    // It wants to: every turn of the shaft it is taken along a hand's breadth, and falls back.
    wheel.node.rotation.z = pace ? wheel.node.rotation.z - (dt * pace) / RUN.R : -0.05 * Math.max(0, Math.sin(t)) ** 3;
    if (!pace) return;
    const step = pace * dt;
    s += step;
    if (s >= each) {
      s -= each;
      belt.node.position.copy(home).addScaledVector(dir, s - step);
      // Back by one lap, and that was no movement, or everybody on it would come too.
      belt.mover!.tick(dt);
    }
    belt.node.position.copy(home).addScaledVector(dir, s);
  });
}

/* ---------- the herd ---------- */
const DOWN = new T.Vector3(0, -1, 0);
/** While it blows the herd keeps to its round, one behind another: down into the wind and home before it. */
export function herding(r: Room) {
  const line = spots(r, 'round'),
    fold = spots(r, 'fleece');
  if (line.length < 2 || r.flag('#carder')) return;
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + line[i].distanceTo(line[i - 1]));
  const whole = far.at(-1)!,
    herd: Creature[] = [],
    GAP = 5,
    /** Where along the round, `s` metres from the fold. */
    along = (s: number, out: T.Vector3) => {
      let i = 1;
      while (i < line.length - 1 && far[i] < s) i++;
      return out.lerpVectors(line[i - 1], line[i], Math.min(1, Math.max(0, (s - far[i - 1]) / (far[i] - far[i - 1]))));
    },
    spot = new Map<Creature, T.Vector3>(),
    { player } = r.game;
  let front = -1,
    wait = 30,
    look = 0;
  const place = (c: Creature, i: number) => {
    const s = front - i * GAP,
      at = spot.get(c)!;
    return s < 0 || s > whole ? at.copy(fold[i % fold.length]) : along(s, at);
  };
  r.every((dt) => {
    if ((look -= dt) < 0) {
      look = 1;
      for (const e of r.game.things.all) {
        const c = e as Creature & { sixth?: boolean };
        if (c.species !== 'fleece' || c.sixth || spot.has(c) || !r.box.containsPoint(c.pos)) continue;
        spot.set(c, new T.Vector3());
        // Two may have been put down on the same spot, and then neither can move.
        const free = fold.filter((f) => herd.every((o) => Math.hypot(o.pos.x - f.x, o.pos.z - f.z) > 2.6));
        if (herd.some((o) => o.pos.distanceTo(c.pos) < 2.4) && free.length) c.pos.copy(free[0]);
        herd.push(c);
        const was = c.pos.clone();
        let still = 0;
        c.behaviours.push({
          name: 'walking the round',
          // Eyes shut: nothing but a fire is seen, or smelt, from in there.
          want: () => (r.flag('#carder') ? 0 : front < 0 ? 0.2 : c.society.fire(c.pos, 8) ? 0.55 : 0.9),
          run(dt) {
            const at = place(c, herd.indexOf(c)),
              off = Math.hypot(at.x - c.pos.x, at.z - c.pos.z);
            c.doing = front < 0 ? 'resting in the lee, before the next round' : 'walking the round, with its eyes shut';
            // Always on the move: the place itself walks on in front of it.
            if (c.go(at, Math.min(2.7, 1.1 + off * 0.45), front < 0 ? 1.4 : 0.5, 'walk') !== 'going') c.play('idle');
            if (front < 0 || off < 2) return void (still = 0);
            if (Math.hypot(c.pos.x - was.x, c.pos.z - was.z) > 0.5) (was.copy(c.pos), (still = 0));
            // Somebody in the way, who can't see it either: they shove, as Fleeces do.
            else if ((still += dt) > 1.6) {
              const step = (1.3 * dt) / off;
              c.pos.x += (at.x - c.pos.x) * step;
              c.pos.z += (at.z - c.pos.z) * step;
              const top = r.game.solids.ray(c.pos.clone().setY(c.pos.y + 1.6), DOWN, 4);
              if (top) c.pos.y = Math.max(c.pos.y, c.pos.y + 1.6 - top.distance);
              if (still > 3) (was.copy(c.pos), (still = 0));
            }
          },
        });
      }
      for (let i = herd.length; i--; ) if (herd[i].gone || herd[i].dead) herd.splice(i, 1);
    }
    if (front < 0) {
      // They don't set off alone if there is anybody to take along.
      const near = r.game.world?.here?.id === r.id && player.pos.distanceTo(fold[0]) < 15;
      wait -= dt * (near ? 8 : 1);
      if (wait < 0 && herd.length) {
        // Whoever stands nearest the lane goes first, or it couldn't get past the others.
        herd.sort((a, b) => a.pos.distanceTo(line[1]) - b.pos.distanceTo(line[1]));
        front = 0;
      }
      return;
    }
    // It slows down for whoever is a little behind, and not for whoever has other plans.
    const lag = herd.reduce((m, c, i) => {
      const off = front - i * GAP < 1 ? 0 : c.pos.distanceTo(place(c, i));
      return off > 11 ? m : Math.max(m, off);
    }, 0);
    front += dt * 1.65 * Math.min(1, Math.max(0.35, (6 - lag) / 3));
    if (front > whole + herd.length * GAP) {
      front = -1;
      wait = 40;
    }
  });
}

/** The sixth. It faces the wind, and nobody can call it in but somebody with a bell of their own. */
export async function sixth(r: Room) {
  const { flags } = r.game.save;
  if (flags['sixth.home']) return;
  const post = r.mark('sixth'),
    c = (await r.spawn('fleece', post.at, { yaw: post.yaw })) as Creature & { sixth?: boolean };
  c.sixth = true;
  const gate = r.doors['dr-4'],
    home = r.p(gate.at[0] + 1.6, gate.at[1], gate.at[2]);
  let going = 0;
  c.behaviours.push({
    name: 'facing the wind',
    want: () => 0.8,
    run(dt) {
      if (!going) {
        c.doing = 'facing the wind';
        if (c.pos.distanceTo(post.at) > 3 && c.go(post.at, 1.3, 1.5, 'walk') === 'going') return;
        c.yaw += Math.atan2(Math.sin(post.yaw - c.yaw), Math.cos(post.yaw - c.yaw)) * Math.min(1, dt);
        return c.play('idle');
      }
      c.doing = 'going home';
      going += dt;
      const went = c.go(home, 2, 2, 'walk');
      if (went === 'there' || (going > 90 && c.pos.distanceTo(r.game.player.pos) > 25)) c.gone = true;
    },
  });
  r.off(
    r.game.bus.on('toll', ({ at, call }) => {
      if (going || call || c.gone || at.distanceTo(c.pos) > 9) return;
      going = 0.01;
      flags['sixth.home'] = 1;
      r.game.sound.play('fleece.rise', c.pos);
      r.game.persist();
    }),
  );
}
