/** The machines of the Cards, one a room: the leaves of the Canyon, the drawers of the Index, the stamps, the light, the leaves of the stair, the chain, the slide. */
import * as T from 'three';
import { shaft } from '../../../look/glow';
import type { Mover } from '../../../game/solids';
import type { Room } from '../../types';
import { drape } from '../../kits/line';
import { FEED, DRAWER, DRAWERS, R as WALL } from './drum';
import { free, handle, here, marks, once, own, reading, soft, type Reading } from './moving';
import { cards, COLS, lights, STEP } from './pattern';
import { upper, drum, elbow, lower } from '../waste';
import { LEAVES } from './way';
import { LEAF, LINK, linkAt, loads, LOOP, SIEVE, SPOTS, SQUARE, SQUARES, STAMP } from './works';

const PI = Math.PI,
  HALF = PI / 2;
const wood = { tex: 'rack', tint: 0xb89a74, cell: 3 } as const,
  iron = { tex: 'iron', tint: 0x6a6258 } as const,
  brass = { tex: 'brass', tint: 0xd0b27c, cell: 99 } as const,
  edge = { tex: 'cardedge', tint: 0xf4e4c4, cell: 3 } as const;

/** Towards `to` at no more than `rate` a second. */
const near = (x: number, to: number, step: number) => (Math.abs(to - x) <= step ? to : x + Math.sign(to - x) * step);

/* ---------- the Canyon ---------- */

/** Three cards as big as houses, that turn a quarter for as long as there is a hole. */
export function leaves(r: Room) {
  const read = reading(r, cards.canyon, [6, 6]),
    TOP = 37.52;
  LEAVES.at.forEach(([x, z], i) => {
    const part = r.m.part(() => {
      // A low crawl under a closed leaf, or wait for the punch to let you
      // through. The edge strips and two large fields turn with the card.
      const { w, h } = LEAVES, half = w / 2,
        face = { tex: 'rag', tint: [0xfff5e3, 0xc6d3f4, 0xfff9ee][i], solid: false, double: true, glow: 0.24, cell: 4 } as const;
      r.m.clip(0, 0, 0, w, h, 0.28, 'wood');
      for (const s of [-1, 1]) {
        r.m.box(s * (half - 0.23), 0, 0, 0.46, h, 0.32, { ...edge, tint: 0xb58367, solid: false });
        r.m.box(0, s > 0 ? h - 0.28 : 0, 0, w - 0.92, 0.28, 0.31, { ...edge, solid: false });
      }
      for (const [a, b, punched] of [[0.28, 1.3, 0], [1.3, 4.3, 1], [4.3, 8, 0], [8, 21, 1], [21, 24, 0], [24, 34, 1], [34, h - 0.28, 0]]) {
        const u = half - 0.46;
        r.m.quad([-u, a, 0], [u, a, 0], [u, b, 0], [-u, b, 0], punched ? { ...face, tex: 'punchhole', uv: 8.5 } : face);
      }
      // The joint turns with the leaf. Two cheeks take the load off the card.
      for (const s of [-1, 1]) {
        r.m.box(0, h - 1.46, s * 0.16, 1.04, 1.59, 0.08, { ...iron, solid: false });
        for (const x of [-0.32, 0.32]) r.m.bar([x, h - 1.16, s * 0.2], [x, h - 1.16, s * 0.27], 0.093, { ...brass, solid: false }, 8);
      }
      r.m.lathe(0, h + 0.13, 0, [[0, 0.69], [0.14, 0.69], [0.3, 0.42], [0.49, 0.42]], 16, { ...brass, solid: false });
      r.m.bar([0, h, 0], [0, h + 2.86, 0], 0.23, { ...iron, solid: false }, 6);
    }, true);
    let turn = read.on(i) ? 1 : 0;
    const put = () => r.m.place(part, x, TOP - LEAVES.h, z, soft(turn) * HALF);
    put();
    r.every((dt) => {
      // Afterwards they lie open until they are asked.
      const to = free(r) && !read.going ? 1 : read.on(i) ? 1 : 0,
        was = turn;
      turn = near(turn, to, dt / 2.4);
      if (turn === was) return;
      if ((was === 0 || was === 1) && here(r)) r.game.sound.play('loom.stop', r.p(x, 3, z), { gain: 0.35, pitch: 0.7 + i * 0.12 });
      put();
    });
  });
}

/* ---------- the Index ---------- */

/** Two lengths of the same continuous belt. Slide by one card on each
 * tick, resetting inside the roller below and the two housings above. */
function feed(r: Room, read: Reading) {
  const { rise, run, yaw, y } = FEED, count = 11;
  for (const s of [-1, 1]) {
    const belt = r.m.part(() => {
      for (let i = 0; i < count; i++) {
        const point = (u: number, t: number): [number, number, number] => [u, rise * (i + t) / count, s * run * (i + t) / count];
        for (const [a, b] of [[-2.9, -2.5], [-2.5, 2.5], [2.5, 2.9]]) {
          const binding = a !== -2.5;
          r.m.quad(point(a, 0.01), point(b, 0.01), point(b, 0.99), point(a, 0.99),
            { tex: binding ? 'plain' : 'pianola', tint: binding ? 0x845335 : 0xfff2cf, glow: binding ? 0.29 : 0.52, solid: false, double: true, cell: 99 },
            [[0, 0], [1, 0], [1, 1], [0, 1]]);
        }
      }
    });
    r.m.place(belt, 0, y, 0, yaw);
    const origin = belt.node.position.clone(), step = new T.Vector3(0, rise / count, s * run / count).applyQuaternion(belt.node.quaternion);
    r.every(() => {
      const slide = s * (soft(Math.min(1, (read.t % 1) * 3)) - 0.5);
      belt.node.position.copy(origin).addScaledVector(step, slide);
    });
  }
}

export function drawers(r: Room) {
  const read = reading(r, cards.index, [5.2, 4.4]),
    { w, h, long } = DRAWER;
  feed(r, read);
  let all = r.get('drawers') > 0;
  DRAWERS.forEach((d, i) => {
    const part = r.m.part(() => {
      r.m.box(0, -h, 0, w, h, long, { ...wood, solid: 'wood' }, '', { tex: 'cardedge', tint: 0xe8d6b2, cell: 2 });
      r.m.box(0, -h - 0.02, -long / 2 - 0.05, w + 0.2, h + 0.06, 0.14, { ...wood, tint: 0x845745, glow: 0.32, cell: 99, solid: 'wood' });
      for (let j = 0; j <= i; j++) r.m.box((j - i / 2) * 0.29, -0.27, -long / 2 - 0.134, 0.14, 0.14, 0.03, { tex: 'plain', glow: 1, tint: 0xffdda6, solid: false });
      const pull = { ...brass, tint: 0xffc776, glow: 0.56, solid: false } as const;
      for (const s of [-1, 1]) {
        const x = s * 0.57;
        r.m.bar([x, -0.56, -long / 2 - 0.12], [x, -0.56, -long / 2 - 0.18], 0.19, pull, 12);
        r.m.bar([x, -0.56, -long / 2 - 0.18], [x, -0.56, -long / 2 - 0.36], 0.076, pull, 8);
      }
      r.m.bar([-0.64, -0.56, -long / 2 - 0.36], [0.64, -0.56, -long / 2 - 0.36], 0.085, pull, 10);
    }, true);
    const shut = WALL + long / 2 + 0.1,
      open = WALL - long / 2 + 0.1;
    let out = all || read.on(i) ? 1 : 0;
    const put = () => {
      const q = shut + (open - shut) * soft(out);
      r.m.place(part, Math.sin(d.a) * q, d.y, Math.cos(d.a) * q, d.a);
    };
    put();
    r.every((dt) => {
      if (free(r) && !all && read.going && read.t > 6) (all = true), r.set('drawers');
      const was = out;
      out = near(out, all || read.on(i) ? 1 : 0, dt / 0.7);
      if (out === was) return;
      if ((was === 0 || was === 1) && here(r)) r.game.sound.play(was ? 'door.latch' : 'gate', part.node.position, { gain: 0.35, pitch: 0.9 + i * 0.07 });
      put();
    });
  });
  // Struck after everything was out: they go in again, and come out in order.
  once(r, '#reader', () => {
    const bus = r.game.bus.on('hit', ({ target }) => {
      if (target.kind === 'card' && all && here(r)) (all = false), r.set('drawers', 0);
    });
    r.off(bus);
  });
}

/* ---------- the Press ---------- */

export function stamps(r: Room) {
  const read = reading(r, cards.press, [6.6, 4.4], { also: ['press2'], pace: 1 }),
    { x: sx, w, d, h, up, half, z: rows, holes } = STAMP,
    { game } = r,
    p = game.player;
  // All six eccentrics share an axle. They turn a quarter circle per
  // column so the keyways come back to the same place when the card stops.
  const drive = r.m.part(() => {
    const rim = { ...brass, tint: 0xf7b761, glow: 0.34, solid: false } as const;
    for (const row of rows) {
      const z = row + 1.76; // just past the arch
      const point = (i: number, radius: number, depth: number): [number, number, number] =>
        [Math.cos(i * PI / 10) * radius, Math.sin(i * PI / 10) * radius, z + depth];
      for (let j = 0; j < 20; j++) {
        const q = j < 6 ? 1.34 : 2.2;
        for (const f of [-0.34, 0.34]) r.m.quad(point(j, q, f), point(j, 2.76, f), point(j + 1, 2.76, f), point(j + 1, q, f), { ...rim, double: true });
        r.m.quad(point(j, 2.76, -0.34), point(j + 1, 2.76, -0.34), point(j + 1, 2.76, 0.34), point(j, 2.76, 0.34), { ...iron, tint: 0x997865, glow: 0.21, solid: false, double: true });
        r.m.quad(point(j, q, -0.34), point(j + 1, q, -0.34), point(j + 1, q, 0.34), point(j, q, 0.34), { ...rim, double: true });
        if (j === 0 || j === 6) r.m.quad(point(j, 1.34, -0.34), point(j, 2.2, -0.34), point(j, 2.2, 0.34), point(j, 1.34, 0.34), { ...rim, double: true });
        if (j % 4 === 0) r.m.bar([0, 0, z], point(j, 2.48, 0), 0.2, rim, 5);
      }
      r.m.bar([1, 1.55, z - 0.5], [1, 1.55, z + 0.5], 0.29, { ...iron, solid: false }, 8);
    }
  });
  r.m.place(drive, sx, 14.2, 0);
  r.every(() => { drive.node.rotation.z = -read.t * PI / 2; });
  // What each does just now: 1 is down. And how long since it got somebody.
  rows.forEach((z, i) => {
    const gaps = [...holes[i]].sort((a, b) => a - b),
      part = r.m.part(() => {
        // A hammer like a piano's: iron, with red felt on whatever comes down.
        const body = { ...iron, tint: 0xad9481, glow: 0.18, solid: 'metal' as const },
          felt = { tex: 'felt', tint: 0xd8322a, glow: 0.5, solid: false, cell: 3 } as const,
          pale = { tex: 'plain', tint: 0xffe6b4, glow: 0.8, solid: false } as const,
          pad = [[0, 0], [0.12, 0.14], [0.5, 0.17], [0.72, 0]];
        const block = (a: number, b: number, z0: number, z1: number, front: number[]) => {
          r.m.box((a + b) / 2, 0, (z0 + z1) / 2, b - a, h, z1 - z0, body, 'b', { ...iron, tint: 0xb8a88e });
          r.m.quad([a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1], { ...felt, glow: 0.62 });
          for (const s of front) for (let j = 0; j < 3; j++) {
            const [[y0, o0], [y1, o1]] = [pad[j], pad[j + 1]],
              [p, q] = s > 0 ? [a, b] : [b, a];
            r.m.quad([p, y0, s * (d / 2 + o0)], [q, y0, s * (d / 2 + o0)], [q, y1, s * (d / 2 + o1)], [p, y1, s * (d / 2 + o1)], felt);
          }
        };
        let from = -w / 2;
        for (const x of [...gaps, null]) {
          const to = x === null ? w / 2 : x - half;
          block(from, to, -d / 2, d / 2, [-1, 1]);
          if (x === null) continue;
          for (const s of [-1, 1]) {
            block(x - half, x + half, s > 0 ? half : -d / 2, s > 0 ? d / 2 : -half, [s]);
            // Round a hole it is pale, as on the floor.
            r.m.box(x, 0.02, s * (half - 0.02), half * 2, 0.34, 0.05, pale, '');
            r.m.box(x + s * (half - 0.02), 0.02, 0, 0.05, 0.34, half * 2, pale, '');
          }
          from = x + half;
        }
        for (const load of loads(i)) {
          // As one weighs things: narrower on top, and a knob to take it by.
          const { x, w: wide } = load, [a, b, e, f] = [wide / 2 - 0.16, wide * 0.29, d / 2 - 0.3, 1.02], top = h + load.h,
            low = ([[-a, e], [a, e], [a, -e], [-a, -e]] as const).map(([u, v]) => [x + u, h, v] as [number, number, number]),
            high = ([[-b, f], [b, f], [b, -f], [-b, -f]] as const).map(([u, v]) => [x + u, top, v] as [number, number, number]),
            cast = { ...body, tint: 0xc4a283, glow: 0.24 };
          for (let j = 0; j < 4; j++) r.m.quad(low[j], low[(j + 1) % 4], high[(j + 1) % 4], high[j], cast);
          r.m.quad(high[0], high[1], high[2], high[3], cast);
          r.m.box(x, top - 0.16, 0, b * 2 + 0.16, 0.2, f * 2 + 0.16, { ...brass, tint: 0xf7b761, glow: 0.4, solid: false });
          for (const u of load.rods) {
            r.m.bar([u, top, 0], [u, 13.2, 0], 0.4, { ...brass, tint: 0xf3c07a, glow: 0.36, solid: false }, 9);
            r.m.bar([u, 12.9, 0], [u, 13.3, 0], 0.56, { ...iron, tint: 0xd09a70, glow: 0.24, solid: false }, 8);
          }
        }
        for (const s of [-1, 1]) for (let j = -5; j <= 5; j++) if (!gaps.some((g) => Math.abs(g - j * 2) < 0.3)) r.m.bar([j * 2, h * 0.75, s * d / 2], [j * 2, h * 0.75, s * (d / 2 + 0.07)], 0.13, { ...brass, solid: false, glow: 0.36 }, 5);
      }, true),
      mover = part.mover as Mover;
    let y = up,
      safe = 0,
      caught = false,
      down = false,
      speed = 0,
      landed = 9;
    const over = () => {
      const [px, , pz] = own(r, p.pos);
      return Math.abs(pz - z) < d / 2 + 0.2 && Math.abs(px - sx) < w / 2 && !gaps.some((g) => Math.abs(px - sx - g) < half + 0.05 && Math.abs(pz - z) < half + 0.05);
    };
    r.m.place(part, sx, y, z);
    r.every((dt) => {
      const t = read.t,
        col = Math.floor(t) % COLS,
        left = 1 - (t % 1),
        now = read.on(i),
        next = read.going && cards.press.rows[i][(col + 1) % COLS] === 'x' && !(free(r) && t >= COLS - 1),
        // It gives itself away: a hand's breadth down, a moment before.
        want = now ? 0.06 : next && left < 0.45 ? up - 0.7 : up,
        was = y,
        shook = landed;
      // Let go of, it falls: slowly for the first foot, and then it's there.
      speed = now && y > want ? Math.min(46, speed + dt * 210) : 0;
      y = near(y, want, now ? dt * speed : dt * (want < up ? 5 : 6));
      landed = down ? landed + dt : 9;
      safe -= dt;
      const feet = own(r, p.pos)[1];
      if (now && was > 0.1 && y < feet + 1.5 && was > feet && here(r) && over() && feet < 1.4) {
        // It has got you: a stitch, and out to the nearer side.
        if (safe <= 0) {
          safe = 1.4;
          caught = true;
          const s = Math.sign(own(r, p.pos)[2] - z) || 1;
          p.hurt({ kind: 'slam', damage: 1, from: null, at: p.pos.clone().setY(p.pos.y + 1), dir: new T.Vector3(0, 0.3, s).normalize(), knock: 9 } as Parameters<typeof p.hurt>[0], game);
          p.vel.set(p.vel.x * 0.3, 4, s * 9);
        }
      }
      // It never holds anybody under it, nor takes them up with it.
      if (caught && (!over() || y > feet + 1.9)) caught = false;
      mover.solid = !caught;
      if (now && !down && y < 0.1) {
        (down = true), (landed = 0);
        if (here(r)) {
          const at = r.p(sx, 0.2, z),
            far = at.distanceTo(p.pos);
          game.sound.play('punch.stamp', at, { gain: 1, pitch: 0.42 });
          game.sound.play('door.drop', at, { gain: 0.7, pitch: 0.6 });
          for (const q of [-10, -6, -2, 2, 6, 10]) for (const s of [-1, 1]) game.fx.burst('dust', r.p(sx + q, 0.2, z + s * (d / 2 + 0.2)), { count: 5, dir: new T.Vector3(0, 0.25, s), speed: 5 });
          if (far < 26) game.shake?.(0.24 * (1 - far / 27));
        }
      } else if (!now) down = false;
      // It gives a little on its felt, once.
      if (y !== was || shook < 0.6) r.m.place(part, sx, y + (landed < 0.5 ? 0.13 * Math.abs(Math.sin(landed * 20)) * Math.exp(-landed * 8) : 0), z);
    });
  });
}

/* ---------- the Hall of Holes ---------- */

/** Squares of light one can walk on, laid by the card in the lamp. Before the Reader, one of them is always being read, and that one is dark. */
export function light(r: Room) {
  const { game } = r,
    names = ['road', 'shelf'] as const;
  let which = r.get('card') % 2,
    since = -9;
  const parts = Object.entries(SQUARES).map(([id, at]) => {
    const part = r.m.part(() => {
      r.m.box(0, -0.12, 0, SQUARE, 0.12, SQUARE, { tex: 'plain', tint: 0xfff6e0, glow: 0.9, solid: 'glass', cell: 99 });
    }, true);
    r.m.place(part, ...at);
    const beam = shaft(r.p(...at), new T.Vector3(0, 1, 0), SIEVE - at[1], SQUARE * 1.25, 0xffebb6, 0.36, 0.84);
    r.m.group.add(beam);
    r.off(() => {
      beam.removeFromParent();
      beam.geometry.dispose();
      (beam.material as T.Material).dispose();
    });
    return { id, at, part, beam, on: -1 };
  });
  // And the ones that go on down to the floor. They hold nobody.
  for (const [x, z, power] of SPOTS) {
    const beam = shaft(r.p(x, 0, z), new T.Vector3(0, 1, 0), SIEVE, 2.1, 0xcfdcff, 0.1 + 0.12 * power, 0.7);
    r.m.group.add(beam);
    r.off(() => {
      beam.removeFromParent();
      beam.geometry.dispose();
      (beam.material as T.Material).dispose();
    });
  }
  const screen = r.mark('screen');
  const shadow = r.m.part(() => {
    const point = (i: number, d: number): [number, number, number] => [Math.cos(i * PI / 20) * d, Math.sin(i * PI / 20) * d, 0];
    for (let i = 0; i < 40; i++) {
      r.m.quad(point(i, 0.34), point(i, 1.12), point(i + 1, 1.12), point(i + 1, 0.34), { tex: 'plain', tint: 0x332740, glow: 0.14, solid: false });
    }
  });
  r.m.place(shadow, ...own(r, screen.at), screen.yaw);
  const seat = r.mark('lamp').at;
  r.every(() => {
    shadow.node.visible = !game.save.taken['ca-spool-holes'];
    const road = lights[names[which]],
      t = game.time - since,
      col = Math.floor(game.time / STEP) % COLS;
    for (const q of parts) {
      const i = road.indexOf(q.id),
        read = !free(r) && i >= 0 && i % COLS === col,
        on = i >= 0 && t > 0.5 + i * 0.16 && !read ? 1 : 0;
      if (on === q.on) {
        // The next to be read trembles: there is a step's warning.
        if (on && !free(r)) q.part.node.visible = i % COLS !== (col + 1) % COLS || (game.time * 9) % 1 > 0.3;
        continue;
      }
      if (q.on >= 0 && here(r)) game.sound.play(on ? 'level' : 'wick', r.p(...q.at), { gain: 0.25, pitch: 1 + i * 0.08 });
      q.on = on;
      q.part.node.visible = q.beam.visible = !!on;
      (q.part.mover as Mover).solid = !!on;
    }
  });
  const change = () => {
    which = 1 - which;
    since = game.time;
    r.set('card', which);
    game.sound.play('gate', seat, { gain: 0.6, pitch: 1.3 });
  };
  handle(r, 'rack', r.mark('rack').at, () => (which ? 'Put in the card for the far door' : 'Put in the card for the shelf'), change, () => game.time - since > 1, 2.4);
}

/* ---------- the Laced Stair ---------- */

/** The k-th part of the way round for a leaf: from the lowest point, up the west side, over, and down the east. */
function leafAt(t: number): [number, number, number] {
  const { x, z, half: R, low, top } = LEAF,
    a = low + R,
    b = top - R,
    all = 2 * (b - a) + 2 * PI * R;
  let s = (((t % 1) + 1) % 1) * all;
  if (s < HALF * R) return [x - Math.sin(s / R) * R, a - Math.cos(s / R) * R, z];
  s -= HALF * R;
  if (s < b - a) return [x - R, a + s, z];
  s -= b - a;
  if (s < PI * R) return [x - Math.cos(s / R) * R, b + Math.sin(s / R) * R, z];
  s -= PI * R;
  if (s < b - a) return [x + R, b - s, z];
  s -= b - a;
  return [x + Math.cos(s / R) * R, a - Math.sin(s / R) * R, z];
}
export function paternoster(r: Room) {
  const { n, size, speed, half: R, low, top } = LEAF,
    all = 2 * (top - low - 2 * R) + 2 * PI * R;
  const parts = Array.from({ length: n }, () =>
    r.m.part(() => {
      r.m.box(0, -0.22, 0, size[0], 0.22, size[1], { ...edge, glow: 0.42, solid: 'wood' }, '', { tex: 'pasteboard', tint: 0xffefcb, glow: 0.36 });
      for (const s of [-1, 1]) r.m.bar([0, -0.1, (s * size[1]) / 2], [0, -0.1, s * (size[1] / 2 + 0.4)], 0.1, { ...brass, solid: false }, 6);
    }, true),
  );
  const wheels = [low + R - 0.1, top - R - 0.1].map((y) => {
    const wheel = r.m.part(() => {
      const ash = { ...brass, glow: 0.52, tint: 0xf9a34c, solid: false } as const;
      for (const z of [-2, 2]) {
        for (let i = 0; i < 10; i++) r.m.bar([0, 0, z], [Math.cos(i * PI / 5) * R, Math.sin(i * PI / 5) * R, z], 0.19, ash, 6, 0.094);
        // A lamp at the end of every spoke: it goes round lit, as at a fair.
        for (let i = 0; i < 10; i++) {
          const [x, h] = [Math.cos(i * PI / 5) * R, Math.sin(i * PI / 5) * R];
          const disc = (d: number): [number, number, number] => [x, h, z + Math.sign(z) * d];
          r.m.bar(disc(0.04), disc(0.16), 0.51, { ...iron, tint: 0x293046, solid: false }, 16, 0.45);
          r.m.bar(disc(0.16), disc(0.2), 0.4, ash, 16);
          r.m.bar([x, h, z + Math.sign(z) * 0.12], [x, h, z + Math.sign(z) * 0.42], 0.34, { tex: 'plain', tint: 0xffe2a4, glow: 1.16, solid: false }, 16, 0.2);
        }
        r.m.bar([0, 0, z - 0.34], [0, 0, z + 0.34], 0.85, { ...brass, glow: 0.32, solid: false }, 12);
        const face = Math.sign(z);
        r.m.bar([0, 0, z + face * 0.31], [0, 0, z + face * 0.4], 0.68, { ...iron, solid: false }, 20);
        for (let j = 0; j < 8; j++) {
          const a = j * PI / 4, x = 0.46 * Math.cos(a), y = 0.46 * Math.sin(a);
          r.m.bar([x, y, z + face * 0.39], [x, y, z + face * 0.46], 0.076, ash, 8);
        }
      }
    });
    return r.m.place(wheel, 0, y, LEAF.z).node;
  });
  // Several sizes of linen pinned to the same sagging line. Sway the line's
  // contents around the pins, leaving the line itself fixed in the frame.
  const washing = [12.4, 25.5, 40.8, 55].map((y, i) => {
    const wash = r.m.part(() => {
      const sag = (x: number) => 0.012 * (x * x - 166.41);
      for (let j = 0; j < 12; j++) {
        const a = -12.9 + j * 2.15, b = a + 2.15;
        r.m.bar([a, sag(a), 0], [b, sag(b), 0], 0.053, { ...wood, solid: false }, 4);
      }
      for (const [j, x] of [-10, -6.4, -3.4, 2, 6, 10].entries()) {
        const w = [3.6, 2, 2.48, 3.5, 2.54, 2.6][j], h = 2.3 + 1.1 * ((i + j) % 3);
        drape(r.m, 7, 6, (u, v) => {
          const a = x + (u - 0.5) * w;
          return [a + v * 0.37, sag(a) - v * (h + 0.22 * Math.sin(8 * u)), -v * (0.34 * Math.sin(12 * u + v) + v * 0.8) - 0.7 * Math.sin(v * PI)];
        }, { tex: 'rag', glow: 0.49, tint: [0xffebce, 0xf8c49f, 0xfff1d7, 0xf7dec7][(j + i) % 4] }, { wide: w, high: h });
      }
    });
    return r.m.place(wash, 0, y, 12.54).node;
  });
  const put = () => {
    parts.forEach((q, i) => r.m.place(q, ...leafAt((r.game.time * speed) / all + i / n)));
    for (const wheel of wheels) wheel.rotation.z = -r.game.time * speed / R;
    washing.forEach((q, i) => { q.rotation.x = 0.18 + 0.088 * Math.sin(r.game.time * 1.32 + i); });
  };
  put();
  r.every(put);
}

/* ---------- the Chain Drive ---------- */

export function drive(r: Room) {
  const { n, size } = LINK,
    read = reading(r, cards.chain, [5, 3], { pace: 1 }),
    // Three columns to go one link further, one to stand; soft at either end, so that nobody is thrown off.
    [going, soft] = [3, 0.34],
    top = 1 / (going - soft),
    far = (u: number) => (u <= 0 ? 0 : u < soft ? (top * u * u) / (2 * soft) : u > going - soft ? 1 - (top * (going - u) ** 2) / (2 * soft) : top * (u - soft / 2));
  // `at` is in links. Afterwards it stands, and goes from one blow to the next, and always stops where one can get on.
  let at = Math.floor(r.game.time / STEP / 4),
    into = 0,
    run = r.get('run') > 0;
  r.off(
    r.game.bus.on('hit', ({ target }) => {
      if (!free(r) || target.kind !== 'card' || !here(r)) return;
      run = !run;
      r.set('run', run ? 1 : 0);
    }),
  );
  const parts = Array.from({ length: n }, () =>
    r.m.part(() => {
      const [w, d] = [size[0] / 2, size[1] / 2];
      // One slab on a fork. A single broad-grained face covers the full travel.
      r.m.box(0, -0.3, 0, size[0], 0.3, size[1], { ...iron, tint: 0x9a8c78, solid: 'metal' }, 't');
      r.m.quad([-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d],
        { tex: 'washedoak', tint: 0xe6ac68, solid: 'wood', cell: 99, glow: 0.24 });
      const fork = { ...iron, tint: 0xc98a4b, glow: 0.35, solid: false as const };
      r.m.bar([0, -0.16, -1.8], [0, -0.87, -1.8], 0.21, fork, 8);
      for (const s of [-1, 1]) {
        r.m.bar([0, -0.81, -1.8], [s * (w - 0.16), -0.34, d - 0.15], 0.124, fork, 7);
        r.m.bar([s * (w - 0.16), -0.34, d - 0.15], [s * (w - 0.16), -0.34, -d], 0.085, fork, 6);
      }
      for (const s of [-1, 1]) {
        r.m.bar([(s * size[0]) / 2, 0, -size[1] / 2], [(s * size[0]) / 2, 2.6, -size[1] / 2], 0.08, { ...iron, solid: false }, 5);
        r.m.bar([(s * size[0]) / 2, 2.6, -size[1] / 2], [0, 3.4, -size[1] / 2], 0.08, { ...iron, solid: false }, 5);
      }
      r.m.bar([0, -0.21, -2.88], [0, -0.21, -1.26], 0.19, { ...iron, solid: false }, 6);
      // A lamp in each, so that one sees them go by in the dark.
      r.m.lathe(0, 2.7, -size[1] / 2, [[0, 0.02], [0.08, 0.29], [0.34, 0.29], [0.42, 0.02]], 6, { tex: 'plain', tint: 0xffb951, glow: 1, solid: false, cell: 99 });
      r.m.box(0, 3.1, -size[1] / 2, 0.44, 0.08, 0.44, { ...iron, solid: false });
    }, true),
  );
  // The wheels it goes over: one can see one of them, or the other.
  const wheels = marks(r, 'wheel').map((q) => {
    const rim = LINK.R - 1.1,
      part = r.m.part(() => {
        const wood2 = { ...wood, tint: 0xd78958, glow: 0.38, solid: false as const },
          metal = { ...iron, tint: 0xffce88, glow: 0.58, solid: false as const },
          p = (a: number, d: number, z = 0): [number, number, number] => [Math.cos(a) * d, Math.sin(a) * d, z];
        for (let i = 0; i < 24; i++) {
          const [a, b] = [(i * PI) / 12, ((i + 1) * PI) / 12];
          for (const z of [-0.5, 0.5]) r.m.bar(p(a, rim, z), p(b, rim, z), 0.24, metal, 5);
          r.m.bar(p(a, rim, -0.5), p(a, rim, 0.5), 0.1, metal, 4);
          // Teeth, one to every link of the small chain.
          r.m.bar(p(a, rim), p(a, rim + 1.1), 0.45, metal, 5, 0.32);
        }
        for (let i = 0; i < 8; i++) r.m.bar(p((i * PI) / 4, 1), p((i * PI) / 4, rim), 0.26, wood2, 5, 0.18);
        for (const [d, w] of [[3.4, 0.16], [1, 0.4]]) for (let i = 0; i < 12; i++) r.m.bar(p((i * PI) / 6, d), p(((i + 1) * PI) / 6, d), w, metal, 5);
      });
    r.m.place(part, ...own(r, q.at));
    return part.node;
  });
  const put = () => {
    const s = LINK.first + ((at + far(into)) * LOOP) / n;
    parts.forEach((q, i) => r.m.place(q, ...linkAt(s / LOOP + i / n)));
    // Up on the west side: the top goes east.
    for (const w of wheels) w.rotation.z = -s / LINK.R;
  };
  put();
  r.every((dt) => {
    const was = into;
    if (!free(r)) into = read.on(0) ? read.t % 4 : 0;
    else if (into > 0 || run) into += dt / STEP;
    if (into >= going || (was > 0 && !into)) (at++, (into = free(r) ? -1 : 0));
    if (into > 0 && was <= 0 && here(r)) r.game.sound.play('lift.start', marks(r, 'wheel')[0].at, { gain: 0.6, pitch: 0.7 });
    if (into !== was) put();
  });
}

/* ---------- the Waste Chute ---------- */

/** The lip catches a running jump as well as a single step. The bucket and the
 * green walk outside the first turn both lead to the old flap. */
export function slide(r: Room) {
  const { game } = r, p = game.player;
  const cleats = r.m.part(() => {
    for (let y = 0; y < 50; y += 4)
      r.m.box(0, y, 0, 16.8, 0.46, 0.66, { ...brass, glow: 0.75, solid: false });
  });
  r.every(() => {
    r.m.place(cleats, -34, 42 + (game.time * 7) % 4, 14.3);
    if (!here(r) || p.chute || p.hp <= 0) return;
    const { x, y, z } = p.pos;
    const lip = x >= 66.85 && x < 76 && y <= 85 && y >= 79 && z >= -131.3 && z <= -126;
    // Catch a miss above the grating, including a step off the bucket walk.
    const hole = x >= 64 && x <= 75 && y < 27.92 && y > 22 && z > -125 && z < -113;
    if (!lip && !hole) return;
    const at = new T.Vector3(), v = new T.Vector3(), ahead = new T.Vector3();
    let entry = 0, near = Infinity;
    // Pick up at the nearest part of this turn, never back at the lip.
    for (let s = 0; s < upper.getLength(); s += 0.4) {
      upper.getPointAt(s / upper.getLength(), at);
      if (at.y < y - 9) break;
      const far = at.distanceToSquared(p.pos);
      if (far < near) (entry = s), (near = far);
    }
    upper.getPointAt(entry / upper.getLength(), at);
    const start = p.pos.clone().sub(at);
    let line = upper, s = entry, speed = Math.max(6, Math.min(12, p.vel.length())), lane = 0;
    p.turn = p.lock = p.attack = null;
    p.aiming = p.grounded = false;
    game.sound.play('slide', p.pos, { gain: 0.8 });
    p.chute = { ahead, step };

    function step(dt: number) {
      const n = line.getLength(), left = n - s;
      // Coast into the fork, plunge past the belt, lose the last of the speed on the apron.
      const want = line === lower ? Math.min(21, 4 + left * 1.35) : line === upper && at.y > 26 ? 13.6 - 3 * soft((38 - at.y) / 10) : 20;
      speed += (want - speed) * (1 - Math.exp(-dt * 3));
      s += speed * dt;
      if (s >= n) {
        if (line === lower) return false;
        // A late tray costs a turn of the drum, never a stop against the brick.
        line = line === elbow ? lower : game.world?.doors.get('ca-waste')?.clear ? elbow : drum;
        s -= n;
        game.sound.play('door.drop', p.pos, { gain: 0.42, pitch: line === lower ? 1.2 : 0.7 });
      }
      const t = s / line.getLength();
      line.getPointAt(t, at);
      line.getTangentAt(t, v);
      if (t < 0.96) line.getPointAt(Math.min(1, (s + 6) / line.getLength()), ahead).sub(at);
      else ahead.copy(v);
      v.setY(0).normalize();
      lane += (1.3 * (p.wish.x * v.z - p.wish.z * v.x) - lane) * (1 - Math.exp(-dt * 8));
      at.x += lane * v.z;
      at.z -= lane * v.x;
      at.y += 0.07;
      if (line === upper && s - entry < 7) at.addScaledVector(start, 1 - soft((s - entry) / 7));
      p.vel.subVectors(at, p.pos).divideScalar(dt);
      p.pos.copy(at);
      p.yaw = Math.atan2(v.x, v.z);
      // Lean well out to the left over the green strip to step off.
      if (lip && at.y < 28.7 && at.y > 28.12 && at.z > -114.53 && lane > 1) {
        p.vel.set(-5, 0, 1);
        return false;
      }
      return true;
    }
  });
}
export type { Reading };
