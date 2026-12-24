/** Things that stay where they're put: brazier, drum, line ring, practice dummy. */
import * as T from 'three';
import type { Entity, Game, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import { Mover } from '../../game/solids';
import { surfaceNames } from '../../game/surfaces';
import { Skin } from '../../look/materials';
import { applyElement, burning, chemistry } from '../elements';
import type { PropOptions } from '../props';
import { card, dress, goods, main } from './base';
import { shape, type Finish, type P } from './carve';

const p = new T.Vector3(),
  q = new T.Vector3(),
  ink = new T.Color();
const saffron = new T.Color(0xe9b44c);

/** Collision for a turned solid: rows of [height, radius]. */
function turned(rows: [number, number][], n: number, top?: 'drum'): T.BufferGeometry {
  const pos: number[] = [],
    surf: number[] = [];
  const at = (r: number, i: number, y: number) => [r * Math.sin((i / n) * Math.PI * 2), y, r * Math.cos((i / n) * Math.PI * 2)];
  const wall = surfaceNames.indexOf('metal'),
    lid = surfaceNames.indexOf(top ?? 'metal');
  for (let i = 0; i < n; i++) {
    for (let k = 1; k < rows.length; k++) {
      const a = at(rows[k - 1][1], i, rows[k - 1][0]),
        b = at(rows[k - 1][1], i + 1, rows[k - 1][0]),
        c = at(rows[k][1], i + 1, rows[k][0]),
        d = at(rows[k][1], i, rows[k][0]);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      surf.push(wall, wall, wall, wall, wall, wall);
    }
    const [y, r] = rows[rows.length - 1];
    pos.push(0, y, 0, ...at(r, i, y), ...at(r, i + 1, y));
    surf.push(lid, lid, lid);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('surf', new T.BufferAttribute(new Uint8Array(surf), 1));
  return g;
}
export function solidFor(game: Game, e: Entity, node: T.Object3D, geo: T.BufferGeometry): () => void {
  node.position.copy(e.pos);
  const m = game.solids.addMover(new Mover(node, geo));
  m.owner = e;
  return () => game.solids.removeMover(m);
}
/** Is the area still being put together? Lamps made now are baked into its walls. */
export const building = (game: Game) => !game.solids.geometry;

/* ---- brazier ---- */
const IRON = 0x57504c;
const brazierShape = (k: number, color: number) => (dead: boolean) =>
  shape(`brazier:${k}:${color}:${dead}`, (c) => {
    const iron: Finish = { tile: 'iron', tint: IRON },
      paint: Finish = { tile: 'iron', tint: color };
    // Three legs, bowed like a table that has been carrying too long.
    for (let i = 0; i < 3; i++)
      c.at(0, 0, 0, 0, (i * Math.PI * 2) / 3 + 0.3, 0, () => {
        c.wire([[0, 0.02, 0.4 * k], [0, 0.2 * k, 0.29 * k], [0, 0.42 * k, 0.25 * k], [0, 0.62 * k, 0.33 * k]], 0.028 * k, iron, 5);
        c.box(0, 0, 0.42 * k, 0.09 * k, 0.03, 0.13 * k, iron);
      });
    c.at(0, 0.22 * k, 0, Math.PI / 2, 0, 0, () => c.hoop(0, 0, 0, 0.275 * k, 0.014 * k, 9, iron));
    c.lathe(0, 0.46 * k, 0, [[0, 0.09 * k, paint, 0.5], [0.06 * k, 0.24 * k, paint, 0.75], [0.16 * k, 0.345 * k, paint], [0.25 * k, 0.375 * k, paint]], 10, paint, { caps: false });
    c.lathe(0, 0.46 * k, 0, [[0.25 * k, 0.375 * k], [0.27 * k, 0.395 * k], [0.295 * k, 0.37 * k], [0.27 * k, 0.33 * k]], 10, iron, { caps: false });
    // The rim is a length of loom reed, bent round. One tooth has gone.
    for (let i = 0; i < 15; i++) {
      if (i === 4) continue;
      const a = (i / 15) * Math.PI * 2,
        r = 0.372 * k,
        l = (0.16 + 0.03 * Math.sin(i * 5)) * k;
      c.at(Math.sin(a) * r, 0.74 * k, Math.cos(a) * r, 0.16, a, 0, () => c.box(0, 0, 0, 0.034 * k, l, 0.014 * k, iron, { b: null }));
    }
    const coal: Finish = dead ? { tile: 'coals', tint: 0x2a2624 } : { tile: 'coals', glow: true };
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        r = (i ? 0.1 + 0.035 * i : 0) * k * 0.8;
      c.at(Math.cos(a) * r, 0.66 * k, Math.sin(a) * r, i, a, i * 2, () => c.box(0, -0.05 * k, 0, 0.17 * k, 0.12 * k, 0.15 * k, { ...coal, part: [(i % 3) / 3, 0.2, 0.33, 0.4], fit: true }));
    }
    c.shade((_x, y) => 0.62 + 0.38 * Math.min(1, y / (0.5 * k)));
  });
export function brazier(game: Game, at: V3, opts: PropOptions): Entity {
  const k = 1.12 * (opts.size ?? 1),
    skin = new Skin(),
    make = brazierShape(k, main(opts, 0x8d4a34)),
    lit = dress(make(false), skin),
    out = dress(make(true), skin),
    node = new T.Group().add(lit, out);
  const e = goods(game, 'brazier', node, skin, at, opts);
  if (building(game)) (game as Loom).light.lamp(p.copy(at).setY(at.y + 1.2 * k), 0xff9a4e, 7.5 * k, 0.75).on = 0;
  e.radius = 0.4 * k;
  e.height = 0.95 * k;
  e.matter!.heat = 1;
  e.traits = { flammable: Infinity };
  e.blaze = 0.84 * k;
  e.hearth = (v) => v.set(e.pos.x, e.pos.y + 0.7 * k, e.pos.z);
  e.pogo = true;
  e.hit = (hit, g) => {
    if (hit.kind === 'shock' || hit.kind === 'burn') return 'none';
    g.sound.play('clink', e.pos);
    if (!burning(e)) return 'clink';
    // Knock it, and the coals go where the blow was going.
    p.copy(e.pos).setY(e.pos.y + 0.8 * k);
    g.fx.burst('ember', p, { dir: hit.dir, count: 26, speed: 5 });
    for (const d of [0.9, 1.8, 2.7])
      for (const t of g.things.near(q.copy(e.pos).addScaledVector(hit.dir, d), 0.55)) if (t !== e && t !== hit.from) applyElement(t, 'heat', 0.65, g, hit.from);
    return 'clink';
  };
  e.scan = () =>
    burning(e)
      ? card('brazier', 'Comb Brazier', 'FIXTURE · FIRE', 'use', 'Coals in a bowl, with a bent loom-reed for a rim. Strike it and the coals go visiting.', ['Lights: oil, gauze, lint', 'Feared by: everything with fur', 'Put out by: water'])
      : card('brazier-out', 'Comb Brazier, Out', 'FIXTURE', 'lore', 'Wet coals in a bowl. They tick as they cool, like something counting down to being a rock.', ['Wants: a flame']);
  const off = solidFor(game, e, node, turned([[0, 0.3 * k], [0.45 * k, 0.26 * k], [0.62 * k, 0.4 * k], [0.86 * k, 0.4 * k]], 8));
  e.update = (dt) => {
    lit.visible = burning(e);
    out.visible = !lit.visible;
    e.lit(dt);
  };
  const dispose = e.dispose!;
  e.dispose = () => (off(), dispose());
  return game.things.add(e);
}

/* ---- drum ---- */
export function drum(game: Game, at: V3, opts: PropOptions): Entity {
  const k = opts.size ?? 1,
    color = main(opts, 0x9a4a3c),
    R = 0.74 * k,
    H = 0.66 * k,
    skin = new Skin();
  const body = dress(
    shape(`drum:${k}:${color}`, (c) => {
      const stave: Finish = { tile: 'drum', tint: color },
        hoop: Finish = { tile: 'wood', tint: 0xcdbd9a };
      c.lathe(0, 0, 0, [[0.05 * k, R * 0.93, stave, 0.55], [H * 0.5, R * 1.02, stave], [H - 0.06 * k, R * 0.97, stave]], 12, stave, { caps: false });
      c.lathe(0, 0, 0, [[0, R * 0.93], [0.03 * k, R], [0.09 * k, R]], 12, hoop, { caps: false, wrap: 3 });
      c.lathe(0, 0, 0, [[H - 0.1 * k, R * 0.99], [H - 0.08 * k, R * 1.05], [H - 0.015 * k, R * 1.05], [H, R * 0.99]], 12, hoop, { caps: false, wrap: 3 });
      // Cord laced hoop to hoop, up and down, all the way round.
      const cord: Finish = { tile: 'rope', tint: 0xe6d9ba },
        eye = (i: number, y: number, r: number): P => [Math.sin((i / 12) * Math.PI * 2) * r, y, Math.cos((i / 12) * Math.PI * 2) * r];
      for (let i = 0; i < 12; i++) {
        const lo = 0.09 * k,
          hi = H - 0.1 * k;
        c.wire([eye(i, hi, R), eye(i + 0.25, H * 0.5, R * 1.045), eye(i + 0.5, lo, R * 0.985)], 0.013 * k, cord, 3);
        c.wire([eye(i + 0.5, lo, R * 0.985), eye(i + 0.75, H * 0.5, R * 1.045), eye(i + 1, hi, R)], 0.013 * k, cord, 3);
      }
      // Pegs that keep it tight; one has worked loose.
      for (let i = 0; i < 6; i++)
        c.at(0, 0, 0, 0, ((i + 0.5) / 6) * Math.PI * 2, 0, () => c.bar([0, H * 0.62, R * 0.98], [i === 2 ? 0.05 : 0, H * (i === 2 ? 0.42 : 0.7), R * 1.13], 0.026 * k, { tile: 'wood', tint: 0x7a6248 }, 5));
    }),
    skin,
  );
  const head = dress(
    shape(`drumhead:${k}`, (c) => {
      const hide: Finish = { tile: 'hide', tint: 0xeadfc4, fit: true };
      const ring = (r: number, y: number, i: number): P => [r * Math.sin((i / 12) * Math.PI * 2), y, r * Math.cos((i / 12) * Math.PI * 2)];
      const uv = (r: number, i: number): [number, number] => [0.5 + r * 0.5 * Math.sin((i / 12) * Math.PI * 2), 0.5 - r * 0.5 * Math.cos((i / 12) * Math.PI * 2)];
      for (let i = 0; i < 12; i++) {
        c.quad([0, -0.035 * k, 0], ring(R * 0.5, -0.02 * k, i), ring(R * 0.5, -0.02 * k, i + 1), [0, -0.035 * k, 0], hide, [uv(0, i), uv(0.5, i), uv(0.5, i + 1), uv(0, i)]);
        c.quad(ring(R * 0.5, -0.02 * k, i), ring(R, 0, i), ring(R, 0, i + 1), ring(R * 0.5, -0.02 * k, i + 1), hide, [uv(0.5, i), uv(1, i), uv(1, i + 1), uv(0.5, i + 1)]);
      }
    }),
    skin,
  );
  head.position.y = H + 0.012;
  const node = new T.Group().add(body, head);
  const e = goods(game, 'drum', node, skin, at, opts);
  e.radius = R;
  e.height = H;
  e.traits = { flammable: 9 };
  e.blaze = 1.1;
  e.pogo = true;
  let v = 0,
    x = 0;
  const thump = (speed: number) => {
    if (v < -2) return;
    v = -Math.min(26, 8 + speed * 1.2);
    game.sound.play('pogo', e.pos, { pitch: 1.15 - 0.2 * k });
    game.fx.burst('dust', p.copy(e.pos).setY(e.pos.y + H), { count: 9, speed: 2 });
    game.bus.emit('noise', { at: e.pos.clone(), radius: 14, source: e, kind: 'drum' });
  };
  e.hit = (hit) => {
    if (hit.kind === 'shock' || hit.kind === 'burn') return 'none';
    thump(hit.knock);
    return 'clink';
  };
  const stop = game.bus.on('land', ({ at: l, surface, speed }) => {
    if (surface === 'drum' && Math.abs(l.y - e.pos.y - H) < 0.6 && Math.hypot(l.x - e.pos.x, l.z - e.pos.z) < R + 0.2) thump(speed);
  });
  e.scan = () => card('drum', 'Parish Drum', 'FIXTURE · BOUNCES', 'use', "Hide over six staves, mended once with somebody's best thread. It gives back a little more than you put in, which is not how anything else here works.", ['Bounce: 2.1 m', 'Heard from: 14 m']);
  const off = solidFor(game, e, node, turned([[0, R], [H, R]], 12, 'drum'));
  e.update = (dt) => {
    v += (-x * 900 - v * 9) * dt;
    x += v * dt;
    head.scale.y = 1 + x * 9;
    head.position.y = H + 0.012 + Math.min(0, x) * 0.12;
    e.lit(dt);
  };
  const dispose = e.dispose!;
  e.dispose = () => (off(), stop(), dispose());
  return game.things.add(e);
}

/* ---- ring for the line ---- */
export function ring(game: Game, at: V3, opts: PropOptions): Entity {
  const k = opts.size ?? 1,
    R = 0.27 * k,
    skin = new Skin();
  const node = dress(
    shape(`ring:${k}`, (c) => {
      const iron: Finish = { tile: 'iron', tint: 0x6d6a66 };
      c.hoop(0, 0, 0, R, 0.036 * k, 12, iron);
      // Saffron thread wound on in three places. Saffron always means you can use it.
      const wrap: Finish = { tile: 'wound', tint: 0xf0bc55, glow: true };
      for (const [a, b] of [[1.2, 3.8], [5.2, 6.9], [8.2, 10.8]]) {
        const pt = (i: number): P => [R * Math.sin((i / 12) * Math.PI * 2), R * Math.cos((i / 12) * Math.PI * 2), 0];
        const mid = (a + b) / 2;
        c.wire([pt(a), pt(mid), pt(b)], 0.05 * k, wrap, 6);
      }
      c.box(0, R - 0.02 * k, 0, 0.09 * k, 0.13 * k, 0.09 * k, iron, {}, 0.7);
      c.hoop(0, R + 0.15 * k, 0, 0.045 * k, 0.014 * k, 6, iron);
      // A loose tail with a knot in it, to show the wind.
      c.wire([[0, -R - 0.03 * k, 0], [0.02, -R - 0.17 * k, 0.01], [-0.01, -R - 0.3 * k, 0]], 0.009 * k, wrap, 3);
      c.box(-0.01, -R - 0.35 * k, 0, 0.034 * k, 0.05 * k, 0.034 * k, wrap);
    }),
    skin,
    0.72,
  );
  const e = goods(game, 'ring', node, skin, at, opts, ['prop', 'anchor'], 0);
  e.radius = R;
  e.height = 0.1;
  e.matter = undefined;
  e.focus = (v) => v.copy(e.pos);
  e.scan = () => card('ring', 'Line Ring', 'ANCHOR', 'use', 'An iron ring on a cord, wound with live thread. Nobody has ever found the top of the cord.', ['Takes: your line', 'Holds: anything']);
  let cord = -1,
    tilt = 0,
    yaw = opts.yaw ?? 0;
  const t0 = Math.random() * 9;
  e.update = (dt, g) => {
    // Everything here hangs from something. If there's no ceiling, it hangs from the loom.
    if (cord < 0) cord = opts.drop ?? g.solids.ray(p.copy(e.pos), up, 60)?.distance ?? 60;
    const line = g.player.line,
      used = line?.target === e,
      t = g.time + t0;
    let want = Math.sin(t * 0.9) * 0.05;
    if (used) {
      yaw += angle(Math.atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z) - yaw) * Math.min(1, dt * 8);
      want = -Math.min(0.7, Math.hypot(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z) * 0.09);
    }
    tilt += (want - tilt) * Math.min(1, dt * 7);
    node.position.copy(e.pos);
    node.rotation.set(tilt, yaw + (used ? 0 : Math.sin(t * 0.37) * 0.25), 0, 'YXZ');
    const s = chemistry(g).strokes;
    ink.setHex(0x3a342e);
    p.copy(e.pos).setY(e.pos.y + R + 0.18 * k);
    q.copy(p).setY(e.pos.y + cord);
    s.line(p, q, 0.05, 'thread', 0, ink, 1, 0);
    const beat = 0.5 + 0.5 * Math.sin(t * 2.3);
    s.card(e.pos, (1.25 + beat * 0.2) * k, 'halo', 0, saffron, used ? 0.6 : 0.16 + beat * 0.14, 1);
    // One glint, climbing.
    const c = (t * 0.45) % 1;
    p.set(e.pos.x, e.pos.y + R + 0.2 + c * 1.6, e.pos.z);
    s.card(p, 0.05, 'ember', 0, saffron, Math.sin(c * Math.PI), 0.6);
    e.lit(dt);
  };
  return game.things.add(e);
}
const up = new T.Vector3(0, 1, 0);
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---- practice dummy ---- */
export function target(game: Game, at: V3, opts: PropOptions): Entity {
  const k = opts.size ?? 1,
    color = main(opts, 0xc4b192),
    skin = new Skin();
  const stand = dress(
    shape(`dummystand:${k}`, (c) => {
      const wood: Finish = { tile: 'wood', tint: 0x7d6248 };
      for (let i = 0; i < 3; i++)
        c.at(0, 0, 0, 0, (i / 3) * Math.PI * 2 + 0.5, 0, () => c.wire([[0, 0.16 * k, 0.03], [0, 0.13 * k, 0.2 * k], [0, 0.03 * k, 0.33 * k], [0, 0.03 * k, 0.4 * k]], 0.032 * k, wood, 5));
      c.lathe(0, 0, 0, [[0.1 * k, 0.04 * k], [0.18 * k, 0.07 * k], [0.24 * k, 0.035 * k], [0.4 * k, 0.03 * k]], 7, wood);
      c.shade((_x, y) => 0.6 + 0.4 * Math.min(1, y / (0.3 * k)));
    }),
    skin,
  );
  const torso = dress(
    shape(`dummy:${k}:${color}`, (c) => {
      const sack: Finish = { tile: 'sack', tint: color },
        wood: Finish = { tile: 'wood', tint: 0x7d6248 };
      // A tailor's dress form, a size nobody is.
      c.lathe(0, 0, 0, [[0, 0.13 * k, sack, 0.6], [0.05 * k, 0.21 * k, sack, 0.8], [0.2 * k, 0.225 * k], [0.36 * k, 0.165 * k], [0.55 * k, 0.24 * k], [0.68 * k, 0.235 * k], [0.78 * k, 0.13 * k], [0.84 * k, 0.07 * k]], 10, sack, { wrap: 2 });
      c.lathe(0, 0.84 * k, 0, [[0, 0.062 * k], [0.02 * k, 0.085 * k], [0.05 * k, 0.05 * k], [0.09 * k, 0.062 * k], [0.13 * k, 0.045 * k], [0.15 * k, 0.012 * k]], 8, wood);
      for (const s of [-1, 1]) {
        c.at(s * 0.215 * k, 0.66 * k, 0, 0, 0, s * -1.35, () => c.lathe(0, 0, 0, [[0, 0.1 * k], [0.07 * k, 0.085 * k], [0.09 * k, 0.05 * k]], 7, sack));
      }
      // Rings, sewn on over the chest and following it round.
      const butt: Finish = { tile: 'butt', fit: true },
        chest: [number, number][] = [[0.36, 0.182], [0.46, 0.217], [0.55, 0.252], [0.68, 0.247], [0.72, 0.207]];
      for (let j = 1; j < chest.length; j++)
        for (let i = 0; i < 4; i++) {
          const q4 = (u: number, [y, r]: [number, number]): P => [Math.sin((u - 2) * 0.33) * r * k, y * k, Math.cos((u - 2) * 0.33) * r * k],
            v = (y: number) => (y - 0.36) / 0.36;
          c.quad(q4(i, chest[j - 1]), q4(i + 1, chest[j - 1]), q4(i + 1, chest[j]), q4(i, chest[j]), butt, [[i / 4, v(chest[j - 1][0])], [(i + 1) / 4, v(chest[j - 1][0])], [(i + 1) / 4, v(chest[j][0])], [i / 4, v(chest[j][0])]]);
        }
      // Pins left in by whoever was fitting it.
      for (const [x, y] of [[-0.12, 0.22], [0.09, 0.17], [0.14, 0.27]]) c.bar([x * k, y * k, 0.19 * k], [x * 1.3 * k, (y + 0.03) * k, 0.3 * k], 0.006, { tile: 'brass', tint: 0xd8c8a0 }, 3);
      c.shade((_x, y) => 0.72 + 0.28 * Math.min(1, y / (0.4 * k)));
      c.warp((v) => {
        v.x += v.y * 0.03;
        v.z *= 0.86;
      });
    }),
    skin,
  );
  torso.position.y = 0.38 * k;
  const node = new T.Group().add(stand, torso);
  const e = goods(game, 'target', node, skin, at, opts);
  e.radius = 0.28 * k;
  e.height = 1.35 * k;
  e.lockable = true;
  e.pogo = true;
  e.traits = { soft: true };
  e.focus = (v) => v.set(e.pos.x, e.pos.y + 0.95 * k, e.pos.z);
  const lean = new T.Vector2(),
    push = new T.Vector2();
  let sum = 0,
    quiet = 0,
    last = 0,
    best = 0,
    blows = 0;
  e.hit = (hit, g) => {
    skin.flash();
    last = hit.damage;
    sum += hit.damage;
    blows++;
    quiet = 1.6;
    best = Math.max(best, sum);
    const c = Math.cos(e.yaw),
      s = Math.sin(e.yaw),
      f = 2.5 + Math.min(9, hit.knock) * 0.7;
    push.x += (hit.dir.x * c - hit.dir.z * s) * f;
    push.y += (hit.dir.x * s + hit.dir.z * c) * f;
    p.set(e.pos.x + (Math.random() - 0.5) * 0.4, e.pos.y + 1.5 * k, e.pos.z + (Math.random() - 0.5) * 0.4);
    g.fx.word(String(hit.damage), p, hit.kind === 'shock' ? 0x9fe8d4 : hit.kind === 'burn' ? 0xf0a050 : 0xe6dcc0);
    g.fx.burst('lint', q.copy(hit.at), { count: 5, dir: hit.dir });
    return 'hurt';
  };
  e.scan = () => card('target', 'The Obliging Form', 'PRACTICE', 'use', "A tailor's dress form in a size nobody is, with rings sewn on. It has been hit more than anything in the city and has kept its posture.", [`Last blow: ${last}`, `Best run: ${best}`]);
  e.update = (dt, g) => {
    // A stiff spring in the post: rocks, overshoots, stands up again.
    push.x += (-lean.x * 95 - push.x * 4.2) * dt;
    push.y += (-lean.y * 95 - push.y * 4.2) * dt;
    lean.x += push.x * dt;
    lean.y += push.y * dt;
    const l = lean.length();
    if (l > 0.85) lean.multiplyScalar(0.85 / l);
    torso.rotation.set(lean.y, Math.sin(g.time * 14) * Math.min(0.3, l * 0.5), -lean.x);
    if (quiet > 0 && (quiet -= dt) <= 0) {
      if (blows > 1) g.fx.word(`${sum} in ${blows}`, p.set(e.pos.x, e.pos.y + 1.75 * k, e.pos.z), 0xe9b44c);
      sum = blows = 0;
    }
    e.lit(dt);
  };
  return game.things.add(e);
}
