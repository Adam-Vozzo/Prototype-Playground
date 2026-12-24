/** Things on threads: gauze, lamp, bell. All of them sway when the Toll goes by, and two of them can be cut down. */
import * as T from 'three';
import type { Entity, Game, Hit, V3 } from '../../game/types';
import type { Loom } from '../../game/game';
import { Skin } from '../../look/materials';
import { burning, chemistry, puddle, type Screen } from '../elements';
import type { PropOptions } from '../props';
import { Body } from './body';
import { card, dress, goods, main, type Goods } from './base';
import { shape, type Finish, type P } from './carve';
import { building, solidFor } from './fixed';
import { goodsSheet, rects } from './sheet';
import { shards } from './shards';

export interface Hanging extends Goods {
  /** Set it swinging, 0..1, without anyone having struck it. */
  sway(k: number): void;
}
export interface Bell extends Hanging {
  pitch: number;
  ring(k: number, dir: V3 | null, by: Entity | null): void;
}
const p = new T.Vector3(),
  q = new T.Vector3(),
  ink = new T.Color(),
  warm = new T.Color(0xffb865);
const cuts = new Set<Hit['kind']>(['strike', 'claw', 'pin', 'slam', 'throw', 'bite']);

/* ---- gauze ---- */
const COLS = 7,
  ROWS = 8;
export function gauze(game: Game, at: V3, opts: PropOptions): Entity {
  const wide = 1.35 * (opts.size ?? 1),
    tall = opts.drop ?? 2.5,
    color = new T.Color(main(opts, 0xddd4bf)),
    skin = new Skin();
  const rod = dress(
    shape(`rod:${wide}`, (c) => {
      const wood: Finish = { tile: 'wood', tint: 0x7a6248 };
      c.bar([-wide * 0.56, 0, 0], [wide * 0.56, 0, 0], 0.028, wood, 5);
      for (const s of [-1, 1]) c.lathe(s * wide * 0.57, -0.045, 0, [[0, 0.02], [0.045, 0.05], [0.09, 0.02]], 6, wood);
    }),
    skin,
  );
  const geo = new T.BufferGeometry(),
    n = (COLS + 1) * (ROWS + 1),
    pos = new Float32Array(n * 3),
    rgb = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    index: number[] = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const a = j * (COLS + 1) + i,
        b = a + COLS + 1;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const normals = new Float32Array(n * 3);
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
  geo.setIndex(index);
  const cloth = new T.Mesh(geo, skin.material(goodsSheet()));
  cloth.frustumCulled = false;
  const node = new T.Group().add(rod, cloth);
  const e = goods(game, 'gauze', node, skin, at, opts, ['prop'], 0) as Hanging & Goods;
  e.pos.setY(at.y - tall);
  e.radius = wide * 0.42;
  e.height = tall;
  e.traits = { flammable: 5.2, soft: true };
  e.pogo = false;
  const screen: Screen = { mid: p.clone().set(at.x, at.y - tall / 2, at.z), yaw: e.yaw, half: wide / 2, tall: tall / 2, thick: 1 };
  chemistry(game).screens.add(screen);

  /** The blow that cut it, across the cloth and through it. */
  const shove = new T.Vector2();
  let gust = 0,
    fall = 0,
    dropped = false,
    flung = 0,
    burn = 0,
    floor: number | null = null,
    age = 0;
  /** Bulge of each point off the plane, with its speed: the hero walks through and it parts. */
  const out = new Float32Array(n),
    speed = new Float32Array(n);
  const c = Math.cos(e.yaw),
    s = Math.sin(e.yaw),
    seed = Math.random() * 20,
    flip = seed > 10;

  e.sway = (k) => void (gust = Math.max(gust, k));
  e.cut = (g) => {
    if (dropped) return false;
    dropped = true;
    screen.thick = 0;
    g.sound.play('step-cloth', e.pos);
    g.fx.burst('lint', p.copy(at), { count: 10 });
    return true;
  };
  e.hit = (hit, g) => {
    if (hit.kind === 'shock' || hit.kind === 'burn') return 'none';
    gust = 1;
    if (hit.kind === 'throw' || !cuts.has(hit.kind) || hit.kind === 'pin') return 'none';
    if (!dropped) shove.set(hit.dir.x * c - hit.dir.z * s, hit.dir.x * s + hit.dir.z * c).multiplyScalar(Math.min(1.3, 0.5 + hit.knock * 0.12));
    e.cut!(g, hit.from);
    return 'hurt';
  };
  /** The fire climbs, so the hem is where it burns. */
  const hem = () => -tall * (1 - burn);
  e.hearth = (v) => (dropped ? v.set(at.x + shove.x * c + shove.y * s, (floor ?? e.pos.y) + 0.1, at.z - shove.x * s + shove.y * c) : v.set(at.x + Math.sin(game.time * 5 + seed) * wide * 0.3 * c, at.y + hem(), at.z - Math.sin(game.time * 5 + seed) * wide * 0.3 * s));
  e.blaze = 1.15;
  e.burnt = (g) => {
    e.gone = true;
    g.fx.burst('ember', p.copy(at), { count: 16 });
  };
  e.scan = () => card('gauze', 'Gauze', 'CLOTH · FLAMMABLE', 'use', 'Loose weave, four washes from being a rumour. Whatever stands behind it is not seen, including by you.', ['Hides: what is behind it', 'Cut by: the Crook, Snips', 'Burns: upward']);

  let near = 0;
  e.update = (dt, g) => {
    age += dt;
    const lit = burning(e);
    if (lit) burn = Math.min(1, burn + dt / 5);
    if (lit && burn > 0.55) screen.thick = 0;
    gust *= Math.exp(-dt * 0.8);
    if (dropped) {
      fall += dt;
      rod.position.y = Math.max((floor ?? -99) - at.y + 0.03, -16 * fall * fall);
      flung = 1 - Math.exp(-fall * 4);
      rod.position.x = shove.x * flung;
      rod.position.z = shove.y * flung;
      rod.rotation.x = Math.min(1.2, fall * 3) * (shove.y < 0 ? -1 : 1);
      if (fall > 9) {
        skin.uniforms.uFade.value = Math.max(0, 1 - (fall - 9) / 2);
        if (fall > 11) return void (e.gone = true);
      }
    }
    if (floor === null) {
      const h = g.solids.ray(p.copy(at).setY(at.y - 0.1), down, 40);
      floor = h ? h.point.y : at.y - 40;
    }
    e.lit(dt);
    // Far away it hangs still; nobody can see a fold move at forty metres.
    if ((near -= dt) < 0) near = at.distanceTo(g.camera.position) > 38 && age > 1 && !lit && !dropped ? 0.6 : 0;
    if (near > 0) return;
    const t = g.time + seed,
      hero = g.player,
      hx = hero.pos.x - at.x,
      hz = hero.pos.z - at.z,
      along = hx * c - hz * s,
      off = hx * s + hz * c,
      top = rects.gauze;
    const bottom = hem();
    for (let j = 0; j <= ROWS; j++) {
      const v = j / ROWS,
        y = bottom * v;
      for (let i = 0; i <= COLS; i++) {
        const k = j * (COLS + 1) + i,
          x = (i / COLS - 0.5) * wide * (1 - 0.1 * v),
          fold = Math.sin(i * 2.1 + seed) * (0.055 + 0.05 * v);
        let want = v * (0.05 + gust * 0.28) * Math.sin(t * (1.1 + gust * 1.6) + i * 0.55 + v * 1.4);
        // Pushed aside by whoever walks through.
        const dy = at.y + y - hero.pos.y;
        if (dy > -0.3 && dy < 1.5 && Math.abs(off) < 0.6 && Math.abs(along - x) < 0.55) want += (off > 0 ? -1 : 1) * (0.62 - Math.abs(off)) * (1 - Math.abs(along - x) / 0.55) * 1.3 * Math.min(1, v * 3);
        speed[k] += ((want - out[k]) * 60 - speed[k] * 7) * dt;
        out[k] += speed[k] * dt;
        let Y = y - v * v * Math.abs(out[k]) * 0.25,
          Z = fold + out[k],
          X = x;
        if (dropped) {
          // It comes down in a heap.
          const low = floor - at.y + 0.03 + 0.05 * Math.abs(Math.sin(i * 1.9 + j * 2.7));
          Y = Math.max(low, Y - 16 * fall * fall);
          if (Y <= low) {
            const flat = Math.min(1, fall * 1.6);
            Z += Math.sin(j * 1.7 + i) * 0.3 * flat + (j / ROWS - 0.5) * 0.7 * flat;
            X += Math.sin(j * 2.3 + seed) * 0.16 * flat;
          }
          // Off the way it was struck, the top of it furthest.
          X += shove.x * flung * (1 - 0.35 * v);
          Z += shove.y * flung * (1 - 0.35 * v);
        }
        pos[k * 3] = X;
        pos[k * 3 + 1] = Y;
        pos[k * 3 + 2] = Z;
        // Shade lives in the folds, and grime at the foot.
        const deep = 0.78 + 0.22 * Math.sin(i * 2.1 + seed + 0.8),
          foot = 1 - 0.28 * v * v,
          char = lit || burn > 0 ? Math.min(1, Math.max(0, 1 - (v > 1 ? 0 : (1 - v) * tall * (1 - burn) * 2.2))) : 0,
          m = deep * foot * (1 - 0.86 * char) * (1 - 0.35 * flung);
        rgb[k * 3] = color.r * m;
        rgb[k * 3 + 1] = color.g * m;
        rgb[k * 3 + 2] = color.b * m;
        uv[k * 2] = (top.x + 0.5 + (flip ? 1 - i / COLS : i / COLS) * (top.w - 1)) / 512;
        uv[k * 2 + 1] = 1 - (top.y + v * (1 - burn * 0.55) * top.h) / 512;
        const slope = Math.cos(i * 2.1 + seed) * 0.5;
        normals[k * 3] = -slope;
        normals[k * 3 + 1] = 0.1;
        normals[k * 3 + 2] = 0.86;
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.uv.needsUpdate = geo.attributes.normal.needsUpdate = true;
  };
  const dispose = e.dispose!;
  e.dispose = () => {
    chemistry(game).screens.delete(screen);
    geo.dispose();
    dispose();
  };
  const put = game.things.add(e);
  // The mesh hangs from the hook; `pos` is the foot of the curtain so that things bump into the cloth.
  node.position.copy(at);
  return put;
}
const down = new T.Vector3(0, -1, 0);

/* ---- lamp ---- */
export function lamp(game: Game, at: V3, opts: PropOptions): Entity {
  const k = opts.size ?? 1,
    drop = opts.drop ?? 1.4,
    color = main(opts, 0x8a6f48),
    skin = new Skin(),
    light = (game as Loom).light;
  // Local origin is where the thread is tied on.
  const lantern = dress(
    shape(`lamp:${k}:${color}`, (c) => {
      const brass: Finish = { tile: 'brass', tint: color },
        dark: Finish = { tile: 'iron', tint: 0x4a423c };
      const H = 0.52 * k;
      c.lathe(0, -H, 0, [[0.02 * k, 0.03 * k], [0.05 * k, 0.1 * k], [0.08 * k, 0.135 * k], [0.105 * k, 0.135 * k], [0.115 * k, 0.11 * k]], 6, brass);
      c.lathe(0, -H, 0, [[0.115 * k, 0.1 * k], [0.3 * k, 0.118 * k]], 6, { tile: 'pane', glow: true }, { caps: false, wrap: 6 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.bar([Math.sin(a) * 0.112 * k, -H + 0.105 * k, Math.cos(a) * 0.112 * k], [Math.sin(a) * 0.13 * k, -H + 0.31 * k, Math.cos(a) * 0.13 * k], 0.011 * k, dark, 4);
      }
      // The cap is a thimble, dimples and all.
      c.lathe(0, -H, 0, [[0.295 * k, 0.165 * k], [0.32 * k, 0.175 * k], [0.345 * k, 0.13 * k], [0.42 * k, 0.095 * k], [0.45 * k, 0.05 * k], [0.47 * k, 0.018 * k]], 8, brass);
      c.hoop(0, -0.02 * k, 0, 0.035 * k, 0.009 * k, 6, dark);
      c.bar([0, -H + 0.02 * k, 0], [0, -H - 0.05 * k, 0], 0.014 * k, brass, 5, 0.028 * k);
    }),
    skin,
  );
  const e = goods(game, 'lamp', lantern, skin, at, opts, ['prop'], 0) as Hanging & Goods;
  const H = 0.52 * k;
  e.radius = 0.18 * k;
  e.height = H;
  e.mass = 4;
  e.traits = { fragile: 2.5, conductive: true };
  e.focus = (v) => v.copy(e.pos).setY(e.pos.y + H * 0.5);
  e.pogo = true;
  if (building(game)) light.lamp(p.set(at.x, at.y - drop - H * 0.6, at.z), 0xffb05c, 7, 0.55).on = 0;
  const shine = Object.assign(light.lamp(at, 0xffb05c, 6.5, 0.75), { live: true });
  /** Pendulum angles about the hook. */
  const lean = new T.Vector2((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06),
    v = new T.Vector2();
  let body: Body | null = null;
  const seed = Math.random() * 30;
  const place = () => {
    e.pos.set(at.x + Math.sin(lean.x) * drop, at.y - Math.cos(Math.hypot(lean.x, lean.y)) * drop - H, at.z + Math.sin(lean.y) * drop);
  };
  place();
  e.sway = (a) => {
    v.x += (Math.random() - 0.5) * a * 2;
    v.y += (Math.random() - 0.5) * a * 2;
  };
  e.cut = (g, by) => {
    if (body) return false;
    e.vel.set(v.x * drop, 0, v.y * drop);
    body = new Body(e, { form: 'round', half: [0.17 * k, H / 2, 0.17 * k], sound: 'clink', knock: (s) => s > e.traits!.fragile! && (smash(), true) });
    body.thrower = by;
    body.spin.set(v.y, 0.4, -v.x);
    g.sound.play('line-snap', p.copy(at));
    // The end of the thread whips back up.
    g.fx.burst('thread', p.set(e.pos.x, e.pos.y + H, e.pos.z), { count: 6 });
    return true;
  };
  e.hit = (hit, g) => {
    if (hit.kind === 'shock' || hit.kind === 'burn') return 'none';
    skin.flash(0.7);
    if (body) {
      body.push(hit);
      return 'hurt';
    }
    v.x += (hit.dir.x * hit.knock * 0.45) / Math.max(0.6, drop);
    v.y += (hit.dir.z * hit.knock * 0.45) / Math.max(0.6, drop);
    if (hit.kind === 'plunge') return 'clink';
    if (cuts.has(hit.kind)) e.cut!(g, hit.from);
    return 'hurt';
  };
  function smash() {
    if (e.gone) return;
    e.gone = true;
    const mid = e.pos.clone().setY(e.pos.y + 0.15);
    shards(game).burst(mid, e.vel, [color, 0xf0c070, 0x5a4a3a], 14, 0.07 * k, 1.6);
    game.sound.play('jar-break', mid);
    game.bus.emit('noise', { at: mid, radius: 14, source: e, kind: 'smash' });
    game.bus.emit('break', { what: e, at: mid });
    const h = game.solids.ray(mid, down, 5),
      pool = h && puddle(game, h.point, 1.25, 'oil');
    if (pool && !game.solids.zone('water', mid)) {
      pool.matter!.heat = 1;
      game.fx.burst('ember', mid, { count: 24, speed: 4 });
    }
  }
  e.scan = () => card('lamp', 'Thimble Lamp', 'FIXTURE · FIRE', 'use', 'A brass lantern with a thimble for a hat, hung by one thread. One thread is the regulation number.', ['Cut by: the Crook, a pin, Snips', 'Falls: alight']);
  e.update = (dt, g) => {
    if (body) {
      body.step(dt, g);
      if (e.gone) return;
    } else {
      const w = 9.8 / Math.max(0.5, drop + H * 0.5);
      const breeze = 0.012 * Math.sin(g.time * 0.8 + seed);
      v.x += (-Math.sin(lean.x) * w - v.x * 0.5 + breeze) * dt;
      v.y += (-Math.sin(lean.y) * w - v.y * 0.5 + breeze * 0.6) * dt;
      lean.addScaledVector(v, dt);
      lean.clampLength(0, 1.2);
      place();
      lantern.position.set(e.pos.x, e.pos.y + H, e.pos.z);
      lantern.rotation.set(-lean.y, (opts.yaw ?? 0) + Math.sin(g.time * 0.5 + seed) * 0.3, lean.x, 'YXZ');
      ink.setHex(0xb9ab8c).multiplyScalar(0.6);
      p.copy(lantern.position);
      if (drop > 0.05 && lantern.visible) chemistry(g).strokes.line(p, at, 0.045, 'thread', 0, ink, 1, 0);
    }
    const f = 0.9 + 0.07 * Math.sin(g.time * 11 + seed) + 0.05 * Math.sin(g.time * 23 + seed * 2);
    shine.at.set(e.pos.x, e.pos.y + 0.2, e.pos.z);
    shine.power = 0.75 * f;
    p.set(e.pos.x, e.pos.y + H * 0.4, e.pos.z);
    chemistry(g).strokes.card(p, 2.1 * k, 'halo', 0, warm, 0.42 * f, 1);
    e.lit(dt);
  };
  const dispose = e.dispose!;
  e.dispose = () => {
    const i = light.lamps.indexOf(shine);
    if (i >= 0) light.lamps.splice(i, 1);
    dispose();
  };
  return game.things.add(e);
}

/* ---- bell ---- */
/** `pitch` 0 is a deep, broad bell, 1 a small bright one. Stands in its own frame unless `drop` hangs it from a hook. */
export function bell(game: Game, at: V3, opts: PropOptions): Bell {
  const pitch = opts.pitch ?? 0.5,
    k = (opts.size ?? 1) * (1.25 - 0.62 * pitch),
    R = 0.42 * k,
    H = 0.78 * k,
    color = main(opts, 0x6f9484),
    hung = opts.drop !== undefined,
    top = hung ? -opts.drop! : 0.62 * k + H + 0.12 * k,
    skin = new Skin();
  // Everything that swings hangs from the hinge at local 0.
  const swing = dress(
    shape(`bell:${k}:${color}`, (c) => {
      const cast: Finish = { tile: 'bell', tint: color },
        iron: Finish = { tile: 'iron', tint: 0x5a524c };
      c.lathe(0, -H, 0, [[0, R * 0.93, cast, 0.55], [0.03 * k, R, cast, 0.9], [0.1 * k, R * 0.9, cast], [0.24 * k, R * 0.7, cast], [0.46 * k, R * 0.6, cast], [0.6 * k, R * 0.5, cast], [0.67 * k, R * 0.26, cast]], 11, cast, { caps: false });
      c.disc(0, -H + 0.67 * k, 0, R * 0.26, 11, cast);
      // Inside is dark, so the mouth reads as a mouth.
      c.disc(0, -H + 0.09 * k, 0, R * 0.9, 11, { tile: 'iron', tint: 0x1c1a18 }, true);
      c.wire([[-0.07 * k, -0.12 * k, 0], [-0.06 * k, -0.02 * k, 0], [0.06 * k, -0.02 * k, 0], [0.07 * k, -0.12 * k, 0]], 0.022 * k, iron, 5);
      // A crack, stopped at both ends with a drilled hole, the way it's done.
      c.wire([[R * 0.72, -H + 0.12 * k, R * 0.52], [R * 0.66, -H + 0.2 * k, R * 0.42], [R * 0.56, -H + 0.3 * k, R * 0.41]], 0.008 * k, { tile: 'iron', tint: 0x181614 }, 3);
    }),
    skin,
  );
  const clapper = dress(
    shape(`clapper:${k}`, (c) => {
      const iron: Finish = { tile: 'iron', tint: 0x4a423c };
      c.bar([0, -0.14 * k, 0], [0, -H - 0.03 * k, 0], 0.014 * k, iron, 4);
      c.lathe(0, -H - 0.1 * k, 0, [[0, 0.03 * k], [0.03 * k, 0.062 * k], [0.08 * k, 0.05 * k], [0.12 * k, 0.015 * k]], 7, iron);
    }),
    skin,
  );
  const node = new T.Group().add(swing);
  swing.add(clapper);
  swing.position.y = top;
  if (!hung)
    node.add(
      dress(
        shape(`bellframe:${k}`, (c) => {
          const wood: Finish = { tile: 'wood', tint: 0x7f6950 },
            iron: Finish = { tile: 'iron', tint: 0x5a524c };
          const w = R + 0.2 * k,
            b = 0.085 * k,
            y = top + 0.03 * k;
          for (const s of [-1, 1]) {
            for (const z of [-1, 1]) c.bar([s * w, 0, z * 0.3 * k], [s * w * 0.94, y, z * 0.05 * k], b * 0.62, wood, 4, b * 0.5);
            c.box(s * w, 0, 0, b * 1.5, b * 0.9, 0.78 * k, wood);
            c.bar([s * w * 0.97, y * 0.42, -0.19 * k], [s * w * 0.97, y * 0.42, 0.19 * k], b * 0.3, wood, 4);
            c.box(s * w * 0.94, y - b * 0.4, 0, b * 1.7, b * 0.5, b * 1.9, iron);
          }
          // The beam sags toward the side that has been pulled on longest.
          c.at(0, y + b * 0.5, 0, 0, 0, 0.03, () => c.box(0, 0, 0, w * 2.3, b * 1.25, b * 1.25, wood));
          c.shade((_x, v) => 0.62 + 0.38 * Math.min(1, v / (0.6 * k)));
        }),
        skin,
      ),
    );
  const e = goods(game, 'bell', node, skin, at, opts, ['prop'], 0.5) as Bell;
  e.pitch = pitch;
  e.height = hung ? H : top + 0.1 * k;
  e.radius = hung ? R : R + 0.12 * k;
  if (hung) e.pos.setY(at.y + top - H);
  e.traits = { conductive: true };
  e.pogo = true;
  e.lockable = false;
  e.focus = (v) => v.set(e.pos.x, at.y + top - H * 0.5, e.pos.z);
  const lean = new T.Vector2(),
    v = new T.Vector2(),
    clap = new T.Vector2(),
    cv = new T.Vector2();
  let wait = 0;
  const add = (dir: V3 | null, a: number) => {
    const c = Math.cos(e.yaw),
      s = Math.sin(e.yaw),
      x = dir ? dir.x * c - dir.z * s : (Math.random() - 0.5) * 0.4,
      z = dir ? dir.x * s + dir.z * c : 1;
    v.x += x * a * (hung ? 1 : 0.18);
    v.y += z * a;
  };
  e.sway = (a) => add(null, a * 1.6);
  e.ring = (a, dir, by) => {
    add(dir, 1.4 + a * 3);
    if (wait > 0) return;
    wait = 0.22;
    e.focus!(p);
    game.sound.play(pitch < 0.34 ? 'bell-low' : pitch < 0.67 ? 'bell-mid' : 'bell-high', p, { gain: 0.6 + a * 0.4, pitch: 0.8 + pitch * 0.5 });
    game.fx.burst('ring', p, { size: 1 + (1 - pitch), color: 0xe6dcc0 });
    skin.flash(0.45);
    game.bus.emit('bell', { at: p.clone(), pitch, source: e });
    game.bus.emit('noise', { at: p.clone(), radius: 24 - pitch * 6, source: by ?? e, kind: 'bell' });
  };
  e.hit = (hit) => {
    if (hit.kind === 'burn') return 'none';
    const flat = q.copy(hit.dir).setY(0);
    e.ring(Math.min(1, hit.knock / 9 + 0.2), flat.lengthSq() > 0.02 ? flat.normalize() : null, hit.from);
    return 'clink';
  };
  e.tags.add('interact');
  e.interact = {
    label: 'Ring the bell',
    radius: 1.35 + R,
    use: (g) => e.ring(0.5, q.copy(e.pos).sub(g.player.pos).setY(0).normalize(), g.player),
  };
  e.scan = () =>
    card(
      'bell',
      pitch < 0.34 ? 'Low Bell' : pitch < 0.67 ? 'Middle Bell' : 'High Bell',
      'INSTRUMENT',
      'lore',
      'Cast bronze, gone green, with a crack somebody took the trouble to stop. Bells are how one storey tells another that it is about to move, or that it has, or that it is sorry.',
      [`Note: ${['the lowest', 'low', 'middle', 'high', 'the highest'][Math.min(4, Math.floor(pitch * 5))]}`, 'Heard by: everyone', 'Carries: a shock'],
    );
  const off = hung ? null : frameSolid(game, e, R + 0.2 * k, top, k);
  e.update = (dt, g) => {
    wait -= dt;
    const w = 13 / (0.5 + k * 0.6);
    v.x += (-lean.x * w * 3 - v.x * 0.75) * dt;
    v.y += (-lean.y * w * 3 - v.y * 0.75) * dt;
    lean.addScaledVector(v, dt).clampLength(0, 1.05);
    // The clapper is late to everything.
    cv.x += (-(clap.x + lean.x) * w * 2 - cv.x * 1.6) * dt;
    cv.y += (-(clap.y + lean.y) * w * 2 - cv.y * 1.6) * dt;
    clap.addScaledVector(cv, dt).clampLength(0, 0.42);
    swing.rotation.set(-lean.y, 0, lean.x);
    clapper.rotation.set(-clap.y, 0, clap.x);
    if (hung) {
      ink.setHex(0x3a342e);
      p.set(at.x, at.y + top, at.z);
      if (node.visible) chemistry(g).strokes.line(p, q.copy(at), 0.07, 'thread', 0, ink, 1, 0);
      node.position.copy(at);
    }
    e.lit(dt);
  };
  const dispose = e.dispose!;
  e.dispose = () => (off?.(), dispose());
  const put = game.things.add(e);
  node.position.copy(at);
  return put;
}
/** Two posts and a beam to stand on. The bell between them isn't solid, so you can plunge onto it. */
function frameSolid(game: Game, e: Entity, w: number, top: number, k: number) {
  const parts: [P, P][] = [
    [[-w, top / 2, 0], [0.14 * k, top, 0.34 * k]],
    [[w, top / 2, 0], [0.14 * k, top, 0.34 * k]],
  ];
  const pos: number[] = [];
  for (const [mid, size] of parts) {
    const g = new T.BoxGeometry(...size).translate(...mid).toNonIndexed();
    pos.push(...(g.getAttribute('position').array as Float32Array));
    g.dispose();
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  return solidFor(game, e, e.node, geo);
}
