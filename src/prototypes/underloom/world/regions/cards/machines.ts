/** The machines of the Cards, one a room: the leaves of the Canyon, the drawers of the Index, the stamps, the light, the leaves of the stair, the chain, the slide. */
import * as T from 'three';
import type { Mover } from '../../../game/solids';
import type { Room } from '../../types';
import { DRAWER, DRAWERS, R as WALL } from './drum';
import { clamp, free, handle, here, marks, once, own, reading, soft, type Reading } from './moving';
import { cards, COLS, lights, STEP } from './pattern';
import { LEAVES } from './way';
import { LEAF, LINK, linkAt, LOOP, SQUARE, SQUARES, STAMP } from './works';

const PI = Math.PI,
  HALF = PI / 2;
const wood = { tex: 'rack', tint: 0xb89a74, cell: 3 } as const,
  iron = { tex: 'iron', tint: 0x6a6258 } as const,
  brass = { tex: 'brass', tint: 0xd0b27c, cell: 99 } as const,
  card = { tex: 'punched', tint: 0xf2e2c0, cell: 4 } as const,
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
        face = { tex: 'rag', tint: [0xf5d7b8, 0xcab4ad, 0xf2dfc7][i], solid: false, double: true, glow: 0.08, cell: 4 } as const;
      r.m.clip(0, 0, 0, w, h, 0.28, 'wood');
      for (const s of [-1, 1]) {
        r.m.box(s * (half - 0.23), 0, 0, 0.46, h, 0.32, { ...edge, tint: 0xb58367, solid: false });
        r.m.box(0, s > 0 ? h - 0.28 : 0, 0, w - 0.92, 0.28, 0.31, { ...edge, solid: false });
      }
      for (const [a, b, punched] of [[0.28, 1.3, 0], [1.3, 4.3, 1], [4.3, 8, 0], [8, 21, 1], [21, 24, 0], [24, 34, 1], [34, h - 0.28, 0]]) {
        const u = half - 0.46;
        r.m.quad([-u, a, 0], [u, a, 0], [u, b, 0], [-u, b, 0], punched ? { ...face, tex: 'punchhole', uv: 8.5 } : face);
      }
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

export function drawers(r: Room) {
  const read = reading(r, cards.index, [5.2, 4.4]),
    { w, h, long } = DRAWER;
  let all = r.get('drawers') > 0;
  DRAWERS.forEach((d, i) => {
    const part = r.m.part(() => {
      r.m.box(0, -h, 0, w, h, long, { ...wood, solid: 'wood' }, '', { tex: 'cardedge', tint: 0xe8d6b2, cell: 2 });
      r.m.box(0, -h - 0.02, -long / 2 - 0.05, w + 0.2, h + 0.06, 0.14, { tex: 'drawers', tint: 0xe8d4b8, cell: 99, solid: 'wood' });
      r.m.box(0, -h * 0.6, -long / 2 - 0.2, 0.7, 0.14, 0.2, { ...brass, solid: false });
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
  // What each does just now: 1 is down. And how long since it got somebody.
  rows.forEach((z, i) => {
    const gaps = [...holes[i]].sort((a, b) => a - b),
      part = r.m.part(() => {
        const body = { ...iron, tint: 0x8c8070, solid: 'metal' as const };
        let from = -w / 2;
        for (const x of [...gaps, null]) {
          const to = x === null ? w / 2 : x - half;
          r.m.box((from + to) / 2, 0, 0, to - from, h, d, body, '', { ...iron, tint: 0xb8a88e });
          if (x !== null) {
            for (const s of [-1, 1]) r.m.box(x, 0, s * (d / 2 + half) * 0.5, half * 2, h, d / 2 - half, body, '');
            from = x + half;
          }
        }
        // Its lower edge is worn bright, so that one sees it come from across the room.
        for (const s of [-1, 1]) {
          let a = -w / 2;
          for (const x of [...gaps, null]) {
            const to = x === null ? w / 2 : x - half;
            r.m.box((a + to) / 2, 0.02, s * (d / 2 + 0.02), to - a, 0.2, 0.05, { tex: 'punched', tint: 0xfff0cc, solid: false, cell: 99, glow: 0.25 }, 'b');
            if (x !== null) a = x + half;
          }
        }
        for (const s of [-1, 1]) r.m.bar([s * 6, h, 0], [s * 6, h + 7, 0], 0.34, { ...iron, solid: false }, 7);
      }, true),
      mover = part.mover as Mover;
    let y = up,
      safe = 0,
      caught = false,
      down = false;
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
        was = y;
      y = near(y, want, dt * (want < 0.1 ? 34 : want < up ? 5 : 6));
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
        down = true;
        if (here(r)) {
          const at = r.p(sx, 0.2, z),
            far = at.distanceTo(p.pos);
          game.sound.play('punch.stamp', at, { gain: 0.9, pitch: 0.55 });
          for (const q of [-9, -4.5, 0, 4.5, 9]) for (const s of [-1, 1]) game.fx.burst('dust', r.p(sx + q, 0.2, z + s * (d / 2 + 0.1)), { count: 3, dir: new T.Vector3(0, 0.2, s), speed: 3 });
          if (far < 14) game.shake?.(0.12 * (1 - far / 16));
        }
      } else if (!now) down = false;
      if (y !== was) r.m.place(part, sx, y, z);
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
        r.m.box(0, -0.12, 0, SQUARE, 0.12, SQUARE, { tex: 'plain', tint: 0xfff6e0, glow: 0.9, solid: 'glass', cell: 99 }, '');
        // The beam it is the end of.
        for (const s of [-1, 1]) for (const [a, b] of [[s, -1], [1, s]] as const) void a, void b;
      }, true),
      beam = r.m.part(() => {
        const q = SQUARE * 0.42,
          top = 30.6 - at[1],
          face = { tex: 'plain', tint: 0xfff0d0, glow: 0.35, solid: false, double: true, cell: 99 } as const;
        for (const [ax, az, bx, bz] of [[-q, -q, q, -q], [q, -q, q, q], [q, q, -q, q], [-q, q, -q, -q]]) for (const [px, pz] of [[ax, az]]) r.m.bar([px, 0, pz], [px * 0.5, top, pz * 0.5], 0.012, face, 3), void bx, void bz;
      });
    r.m.place(part, ...at);
    r.m.place(beam, ...at);
    return { id, at, part, beam, on: -1 };
  });
  const seat = r.mark('lamp').at;
  r.every(() => {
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
      q.part.node.visible = q.beam.node.visible = !!on;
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
      r.m.box(0, -0.22, 0, size[0], 0.22, size[1], { ...card, solid: 'wood' }, '', edge);
      for (const s of [-1, 1]) r.m.bar([0, -0.1, (s * size[1]) / 2], [0, -0.1, s * (size[1] / 2 + 0.4)], 0.1, { ...brass, solid: false }, 6);
    }, true),
  );
  const put = () => parts.forEach((q, i) => r.m.place(q, ...leafAt((r.game.time * speed) / all + i / n)));
  put();
  r.every(put);
}

/* ---------- the Chain Drive ---------- */

export function drive(r: Room) {
  const { n, size, speed } = LINK,
    read = reading(r, cards.chain, [5, 3], { pace: 1 });
  // Afterwards it stands where it is, and goes from one blow to the next.
  let at = r.game.time * speed * 0.75,
    pace = 0,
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
      r.m.box(0, -0.3, 0, size[0], 0.3, size[1], { ...iron, tint: 0x9a8c78, solid: 'metal' }, '', { tex: 'parquet', tint: 0xc0a47c, solid: 'wood', cell: 3 });
      for (const s of [-1, 1]) {
        r.m.bar([(s * size[0]) / 2, 0, -size[1] / 2], [(s * size[0]) / 2, 2.6, -size[1] / 2], 0.08, { ...iron, solid: false }, 5);
        r.m.bar([(s * size[0]) / 2, 2.6, -size[1] / 2], [0, 3.4, -size[1] / 2], 0.08, { ...iron, solid: false }, 5);
      }
      // A lamp in each, so that one sees them go by in the dark.
      r.m.lathe(0, 2.7, -size[1] / 2, [[0, 0.02], [0.08, 0.17], [0.34, 0.17], [0.42, 0.02]], 6, { tex: 'plain', tint: 0xffd08a, glow: 1, solid: false, cell: 99 });
      r.m.box(0, 3.1, -size[1] / 2, 0.44, 0.08, 0.44, { ...iron, solid: false });
    }, true),
  );
  // The wheels it goes over: one can see one of them, or the other.
  const wheels = marks(r, 'wheel').map((q) => {
    const rim = LINK.R - 1.1,
      part = r.m.part(() => {
        const wood2 = { ...wood, tint: 0x9a7c58, solid: false as const },
          metal = { ...iron, tint: 0x8c8070, solid: false as const },
          p = (a: number, d: number, z = 0): [number, number, number] => [Math.cos(a) * d, Math.sin(a) * d, z];
        for (let i = 0; i < 24; i++) {
          const [a, b] = [(i * PI) / 12, ((i + 1) * PI) / 12];
          for (const z of [-0.5, 0.5]) r.m.bar(p(a, rim, z), p(b, rim, z), 0.24, metal, 5);
          r.m.bar(p(a, rim, -0.5), p(a, rim, 0.5), 0.1, metal, 4);
          // Teeth, one to every link of the small chain.
          r.m.bar(p(a, rim), p(a, rim + 0.9), 0.22, metal, 4, 0.1);
        }
        for (let i = 0; i < 8; i++) r.m.bar(p((i * PI) / 4, 1), p((i * PI) / 4, rim), 0.26, wood2, 5, 0.18);
        for (const [d, w] of [[3.4, 0.16], [1, 0.4]]) for (let i = 0; i < 12; i++) r.m.bar(p((i * PI) / 6, d), p(((i + 1) * PI) / 6, d), w, metal, 5);
      });
    r.m.place(part, ...own(r, q.at));
    return part.node;
  });
  const put = () => {
    parts.forEach((q, i) => r.m.place(q, ...linkAt(at / LOOP + i / n)));
    // Up on the west side: the top goes east.
    for (const w of wheels) w.rotation.z = -at / LINK.R;
  };
  put();
  r.every((dt) => {
    const goes = free(r) ? run : read.on(0),
      was = pace;
    pace = near(pace, goes ? speed : 0, dt * 5);
    if (pace && !was && here(r)) r.game.sound.play('lift.start', marks(r, 'wheel')[0].at, { gain: 0.6, pitch: 0.7 });
    if (!pace) return;
    at += pace * dt;
    put();
  });
}

/* ---------- the Waste Chute ---------- */

/** Tin polished by eleven generations of dots: it takes you along whether you sit down or not. */
export function slide(r: Room) {
  const way = marks(r, 'slide').map((q) => q.at),
    p = r.game.player,
    dir = new T.Vector3(),
    to = new T.Vector3();
  let speed = 0,
    dots = 0;
  r.every((dt) => {
    if (!here(r)) return;
    let best = -1,
      far = 3.2;
    for (let i = 0; i + 1 < way.length; i++) {
      // Nearest point of the piece from one mark to the next.
      dir.copy(way[i + 1]).sub(way[i]);
      const k = clamp(to.copy(p.pos).sub(way[i]).dot(dir) / dir.lengthSq());
      const q = to.copy(way[i]).addScaledVector(dir, k).distanceTo(p.pos);
      if (q < far) (far = q), (best = i);
    }
    if (best < 0 || !p.grounded || far > 2.4) return void (speed = Math.max(0, speed - dt * 12));
    dir.copy(way[best + 1]).sub(way[best]).normalize();
    speed = Math.min(15, Math.max(speed, 3) + dt * 9);
    // Along it, and a little towards the middle.
    const k = 1 - Math.exp(-dt * 6);
    p.vel.x += (dir.x * speed - p.vel.x) * k;
    p.vel.z += (dir.z * speed - p.vel.z) * k;
    if ((dots -= dt) < 0) {
      dots = 0.12;
      r.game.fx.burst('lint', p.pos, { count: 2, color: 0xfff4dc, speed: 2 });
    }
  });
}
export type { Reading };
