/** The parts of the mill that turn, open, or walk: drums, the lid over the flue, the herd on its round, and the one that won't come in. */
import * as T from 'three';
import type { Creature } from '../../../fauna/creature';
import type { Entity, Palette, V3 } from '../../../game/types';
import { thing } from '../../../game/registry';
import { mist } from '../../../look/mist';
import type { P3, Room } from '../../types';
import { drape } from '../../kits/line';
import { beam, c, dark, k, old, tube, turned, type Coat } from './mill';
import { FAN, RUN, vanes } from './back';
import { HOME } from './east';
import palettes from './palette';
import { card, DRUMS } from './works';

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

/** The matching mittens on the drying lines. When the page has been taken,
 * the one above the count swings towards the wool wicket instead. */
export function drying(r: Room) {
  for (const [mark, size] of [['stair-mitt', 1], ['count-mitt', 0.76]] as const) {
    const m = r.m, wool: Coat = { tex: 'wool', tint: 0xee5432, glow: 0.44, solid: false },
      cream = { ...wool, tint: 0xffdd86 },
      mitten = m.part(() => {
        turned(m, 0, -1.01, 0, [[0, 0.055], [0.04, 0.15], [0.16, 0.211], [0.48, 0.195], [0.71, 0.15]], 12, wool);
        turned(m, 0, -0.32, 0, [[0, 0.19], [0.19, 0.204]], 12, cream);
        m.bar([0, -0.53, 0], [0.31, -0.71, 0], 0.1, wool, 9, 0.067);
        m.box(0, -0.19, 0, 0.082, 0.26, 0.072, cream);
        for (const y of [-0.83, -0.73]) turned(m, 0, y, 0, [[0, 0.216], [0.044, 0.216]], 12, cream, { caps: false });
      });
    m.place(mitten, 0, 0, 0).node.position.copy(r.mark(mark).at);
    mitten.node.scale.set(size, size, size * 0.58);
    let time = 0, turn = -0.67;
    r.every((dt) => {
      time += dt;
      turn += ((r.game.save.taken['dr-page-wray'] ? 0.92 : -0.67) - turn) * Math.min(1, 2 * dt);
      mitten.node.rotation.z = turn + 0.2 * Math.sin(2.8 * time + size * 4.5);
      mitten.node.rotation.y = 0.24 * Math.sin(time * 1.9);
    });
  }
}

/** Pinned by its own folded weight. The loose corner lifts in the draught. */
export function quilt(r: Room) {
  const item = r.item('dr-notion-quilt', r.mark('quilt').at);
  if (!item) return;
  const m = r.m, cloth: Coat = { tex: 'quilt', tint: 0xf85b2b, glow: 0.38, solid: false },
    fold = m.part(() => {
      m.box(-0.61, -0.046, 0, 1.32, 0.12, 2.12, cloth, 'b');
    }),
    end = m.part(() => {
      for (const [a, b, tint] of [[0, 0.68, 0xeb4825], [0.68, 0.77, 0xffde85], [0.77, 0.94, 0xae2621], [0.94, 1, 0xffba53]]) {
        drape(m, 16, 4, (u, v) => {
          const t = a + (b - a) * v;
          return [t * (0.28 + 0.17 * Math.sin(15 * u + 3 * t)), -t * (2.56 - 1.3 * Math.abs(u - 0.62)), (u - 0.5) * (2.1 - 0.54 * t) + t * 0.28];
        }, { ...cloth, tint }, { wide: 2, high: 2.36 * (b - a) });
      }
    });
  for (const part of [fold, end]) m.place(part, -13.15, 12.05, 6);
  let time = 0;
  r.every((dt) => {
    time += dt;
    fold.node.visible = end.node.visible = !item.gone;
    end.node.rotation.z = 0.16 + 0.11 * Math.sin(time * 3.6) + 0.067 * Math.cos(time * 5.8);
  });
}

/* ---------- drums ---------- */
/** Slide under the first, stand on the second, and let the third take you over. They stop when the wind does. */
export function turning(r: Room) {
  // This return is driven by the line shaft, like the roving belt.
  const { m } = r, belt = m.part(() => {
    m.box(0, -0.1, 8.5, 1.84, 0.1, 17, { ...k.floor, solid: 'cloth', tint: 0xdacaba });
    for (let i = 0; i < 17; i++) {
      for (const s of [-1, 1]) m.bar([s * 0.65, 0, i + 0.27], [0, 0, i + 0.62], 0.042, { ...old, tint: 0xb05b30, solid: false }, 4);
    }
  }, true);
  m.place(belt, 12.09, 15.76, 0);
  const start = belt.node.position.z;
  let lap = 0;
  r.every(dt => {
    lap += dt * 5;
    if (lap >= 1) {
      lap -= 1;
      belt.node.position.z -= 1;
      belt.mover!.tick(dt);
    }
    belt.node.position.z = start + lap;
  });
  if (r.flag('#carder')) return;
  DRUMS.forEach((d, i) => {
    const part = r.m.part(() => card(r.m, i), true);
    r.m.place(part, 0, d.y, d.z);
    // The second rolls against you, the third with you.
    const w = [0.55, 0.42, -0.36][i];
    r.every((dt) => void (part.node.rotation.x += w * dt));
  });
}

/* ---------- the great fan ---------- */
/** As slow as something that size goes. It stops when the wind does, wherever it happens to be. */
export function fanning(r: Room) {
  const part = r.m.part(() => vanes(r.m), true);
  r.m.place(part, ...FAN.at);
  if (r.flag('#carder')) return;
  let pace = 0.5;
  r.every((dt) => {
    if (r.flag('#carder')) pace = Math.max(0, pace - dt * 0.09);
    part.node.rotation.z -= pace * dt;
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
              if (still > 3) (was.copy(c.pos), (still = 0));
            }
          },
        });
      }
      for (let i = herd.length; i--; ) if (herd[i].gone || herd[i].dead) herd.splice(i, 1);
    }
    if (front < 0) {
      // The Field wakes the Walk long before the hero reaches the gate.
      // Finish a round already on the road, but wait here for company.
      if (r.game.world?.here?.id !== r.id) return;
      const near = player.pos.distanceTo(fold[0]) < 15;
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
  // Call after the missing flock. Turn to a passer-by once, just as a Fleece
  // waiting for its last lamb does. The return bell only reaches nine metres.
  let going = 0, call = 0, asked = false;
  c.behaviours.push({
    name: 'facing the wind',
    want: () => 0.8,
    run(dt) {
      if (!going) {
        const hero = r.game.player;
        if (!asked && r.game.area.room === r.id && hero.pos.distanceToSquared(c.pos) < 8 * 8) {
          asked = true;
          call = 2.2;
          c.say('fleece.idle', 18, 'call');
        }
        if (call > 0) {
          call -= dt;
          c.watch(hero.pos, 0.4);
          c.doing = 'calling for the flock';
          return c.play('call', 2.2);
        }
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

/* ---------- White-Out ---------- */
/**
 * What happens in there to somebody with nothing in their hands. The seventh rag is only on by a corner. When you come up to it the wind has it, and it goes by
 * you, home, the way all of them point; and in the quiet after that there is a bell, further in, which was there all the time. It answers one's own.
 */
/**
 * The White-Out begins before its door. From the Thicket there is a white page in the arch; the last few steps up to it the white comes out to meet
 * one, and by the sill there is nothing else, however fast anybody runs. It lets go the same way on the way out.
 */
export function closing(r: Room) {
  const { game } = r,
    world = game.world!,
    door = r.doors['dr-15'],
    sill = r.p(...door.at),
    base = r.p(0, 0, 0).y,
    white: Palette = { ...palettes.driftsWhite, haze: palettes.driftsWhite.fog, hazy: 0, low: { ...palettes.driftsWhite.low!, y: base - 20 } },
    // Deep, or its own soft edge would show in the arch.
    page = mist(r.m, door.at[0], door.at[1] - 0.5, door.at[2] - 7.4, 26, 5.6, 14, white.fog, 0);
  let on = false,
    since = 9;
  const lay = (k: number) => {
    if (k > 0 || on) world.veil(white, k);
    on = k > 0;
  };
  r.every((dt) => {
    const id = world.here?.id,
      far = game.player.pos.distanceTo(sill);
    since = id === r.id ? since + dt : 0;
    // Once the room's own air is all there, the cloud has nothing to add to it.
    page.amount = id === r.id ? 0 : 1.6 * T.MathUtils.smoothstep(far, 2.6, 5);
    lay(id === r.id ? (since < 1.3 ? 1 : 0) : id === 'drifts.thicket' ? 1 - T.MathUtils.smoothstep(far, 4.6, 9.5) : 0);
  });
  r.off(game.bus.on('room', ({ id }) => void (id !== r.id && id !== 'drifts.thicket' && lay(0))));
  r.off(() => lay(0));
}
export function torn(r: Room) {
  const { game } = r,
    { player } = game,
    from = r.mark('torn').at,
    to = r.mark('caught').at.clone().add(new T.Vector3(0, -0.75, 0)),
    home = new T.Vector3(HOME[0], 0, HOME[1]).normalize(),
    yaw = Math.atan2(-HOME[1], HOME[0]),
    rag = r.m.part(() => drape(r.m, 8, 3, (u, v) => [u * 1.15, -0.1 - (1 - v) * 0.44, 0], { tex: 'cloth', tint: 0xb83a26, sway: false }, { wide: 1.15, high: 0.44 })),
    cloth = rag.node.children.map((o) => {
      const pos = (o as T.Mesh).geometry.getAttribute('position') as T.BufferAttribute;
      return { pos, was: Float32Array.from(pos.array) };
    }),
    /** `wild` 0 hangs out straight, 1 is all over the place. */
    flap = (t: number, wild: number) => {
      for (const { pos, was } of cloth) {
        for (let i = 0; i < pos.count; i++) {
          const u = was[i * 3] / 1.15,
            v = was[i * 3 + 1];
          pos.setXYZ(i, was[i * 3] * (1 - 0.12 * wild * u), v + u * (0.05 + 0.2 * wild) * Math.sin(t * 9 - u * 5), u * (0.12 + 0.26 * wild) * Math.sin(t * (11 + 5 * wild) - u * 6 + v * 2));
        }
        pos.needsUpdate = true;
      }
    },
    v = new T.Vector3(),
    side = new T.Vector3(),
    by = new T.Vector3();
  r.m.place(rag, 0, 0, 0);
  rag.node.rotation.y = yaw;
  let state = r.get('rag') ? 2 : 0,
    t = 0,
    gone = 0;
  rag.node.position.copy(state ? to : from);

  // The bell, on an arm of the thirty-eighth post.
  const at = r.mark('bell').at,
    cup = r.m.part(() => {
      const brass: Coat = { tex: 'iron', tint: 0xd0a04e, cell: 99, solid: false };
      turned(r.m, 0, -0.34, 0, [[0, 0.17], [0.03, 0.16], [0.12, 0.105], [0.21, 0.09], [0.26, 0.03]], 12, brass);
      tube(r.m, [[0, 0, 0], [0, -0.09, 0]], 0.012, { ...brass, tint: 0x7d5a3a }, { n: 4 });
      tube(r.m, [[0, -0.14, 0], [0.01, -0.36, 0]], 0.014, { ...brass, tint: 0x5c4c40 }, { n: 4 });
    });
  r.m.place(cup, 0, 0, 0).node.position.copy(at);
  let next = state ? 3 : 1e9,
    swing = 0;
  const due: [number, () => void][] = [];
  const strike = (loud = 1) => {
    // As far off as it is, but never so far that one doesn't hear which way.
    const far = v.copy(at).sub(player.pos).setY(0).length();
    by.copy(player.pos).addScaledVector(v, Math.min(1, 15 / Math.max(far, 1))).setY(at.y);
    for (const [wait, pitch] of [[0, 1.12], [0.62, 0.94]] as const) due.push([wait, () => void game.sound.play('bell-high', by, { pitch, gain: 0.55 * loud })]);
    swing = 1;
  };
  r.off(
    game.bus.on('toll', ({ call }) => {
      if (call || !state || game.world?.here?.id !== r.id) return;
      next = 11;
      due.push([1.3, () => strike(1.3)]);
    }),
  );
  r.every((dt) => {
    t += dt;
    for (let i = due.length; i--; ) if ((due[i][0] -= dt) <= 0) due.splice(i, 1)[0][1]();
    swing = Math.max(0, swing - dt / 5);
    cup.node.rotation.z = Math.sin(t * 4.4) * (0.05 + 0.4 * swing * swing);
    if (game.world?.here?.id === r.id && (next -= dt) < 0) {
      next = 8 + 5 * r.rand();
      strike();
    }
    if (state === 2) return flap(t, 0.25);
    if (state === 0) {
      const d = player.pos.distanceTo(v.copy(from).setY(player.pos.y)),
        near = Math.min(1, Math.max(0, (13 - d) / 6));
      flap(t, 0.3 + 0.7 * near);
      rag.node.rotation.y = yaw + 0.2 * near * Math.sin(t * 6);
      if (d > 8) return;
      state = 1;
      r.set('rag');
      game.sound.play('glide-open', from, { gain: 1, pitch: 1.3 });
      game.fx.burst('lint', from, { count: 14, speed: 4 });
      // By whichever side of you it comes from, an arm's length off.
      side.set(home.z, 0, -home.x);
      if (by.copy(player.pos).sub(from).setY(0).dot(side) > 0) side.negate();
      return;
    }
    // On its way: it hangs a moment over its post, comes down to the height of a face, and goes by, wherever you have got to by then.
    gone += dt / 4;
    if (gone < 0.5) {
      const { x, y, z } = player.pos;
      path[0].copy(from);
      path[1].copy(from).addScaledVector(home, 0.9).setY(from.y + 0.35);
      path[2].set(mixed(from.x, x, 0.55), y + 1.15, mixed(from.z, z, 0.55));
      path[3].copy(player.pos).addScaledVector(side, 0.75).setY(y + 0.95);
      path[4].copy(player.pos).addScaledVector(home, 8).setY(y + 1.7);
      path[5].copy(player.pos).addScaledVector(home, 22).setY(y + 2.4);
    }
    flap(t, 1);
    const s = Math.min(1, gone) * (path.length - 1),
      i = Math.min(path.length - 2, Math.floor(s)),
      q = s - i,
      p = (n: number) => path[Math.min(path.length - 1, Math.max(0, n))];
    for (const a of ['x', 'y', 'z'] as const) rag.node.position[a] = 0.5 * (2 * p(i)[a] + (p(i + 1)[a] - p(i - 1)[a]) * q + (2 * p(i - 1)[a] - 5 * p(i)[a] + 4 * p(i + 1)[a] - p(i + 2)[a]) * q * q + (3 * p(i)[a] - p(i - 1)[a] - 3 * p(i + 1)[a] + p(i + 2)[a]) * q ** 3);
    rag.node.rotation.set(0.7 * Math.sin(gone * 9), yaw + 1.1 * Math.sin(gone * 7), 0.8 * Math.sin(gone * 12), 'YXZ');
    if (gone < 1) return;
    // It gets as far as the first post, and hangs on there with the other.
    state = 2;
    next = 1.6;
    rag.node.position.copy(to);
    rag.node.rotation.set(0, yaw + 0.25, 0);
  });
}
const path = Array.from({ length: 6 }, () => new T.Vector3()),
  mixed = (a: number, b: number, k: number) => a + (b - a) * k;
