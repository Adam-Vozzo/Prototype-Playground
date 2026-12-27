import * as T from 'three';
import type { Fx, Game, Palette, V3 } from '../game/types';
import { Bits, type Sort } from './fx/bits';
import { Blast } from './fx/blast';
import { Marks } from './fx/marks';
import { Motes } from './fx/motes';
import { Ribbons } from './fx/ribbons';
import { dropSprites } from './fx/sprites';
import { Sweeps } from './fx/sweeps';
import type { Light } from './light';

const BONE = 0xe6dcc0;
/** Every burst is one or more of these thrown together, each a share of the asked count. */
const sorts: Record<string, [Sort, number][]> = {
  dust: [
    [{ row: 'puff', size: [0.14, 0.42], life: [0.35, 0.8], grow: 2, speed: 1.5, lift: 0.4, drag: 4, spin: 1, color: 0xb9a88a, local: 0.55 }, 1],
    [{ row: 'chip', size: [0.05, 0.08], life: [0.3, 0.6], speed: 2, lift: 1.6, gravity: 14, bounce: 0.3, spin: 12, still: true, color: 0x8c7c64 }, 0.3],
  ],
  spark: [
    [{ row: 'dash', size: [0.19, 0.34], life: [0.12, 0.34], speed: 5, lift: 1, gravity: 9, drag: 2, stretch: 0.22, bounce: 0.4, glow: 2.6, color: 0x9fe8d4 }, 1],
    [{ row: 'star', size: [0.35, 0.5], life: [0.09, 0.12], speed: 0, glow: 1.6, color: 0xdffcf0 }, 0.08],
  ],
  lint: [[{ row: 'lint', size: [0.14, 0.32], life: [0.7, 1.9], speed: 2.2, lift: 0.8, gravity: 0.7, drag: 4, spin: 2, sway: 0.4, still: true, color: BONE }, 1]],
  splash: [
    [{ row: 'drop', size: [0.14, 0.35], life: [0.35, 0.7], speed: 2.4, lift: 2.6, gravity: 13, drag: 0.6, color: 0xa9c6c2 }, 1],
    [{ row: 'wisp', size: [0.2, 0.4], life: [0.25, 0.5], grow: 1.8, speed: 1.2, lift: 0.8, drag: 5, color: 0xc4d8d2 }, 0.3],
  ],
  ember: [[{ row: 'dash', size: [0.11, 0.23], life: [0.5, 1.5], speed: 1.8, lift: 1.4, gravity: -1.1, drag: 1.4, stretch: 0.25, sway: 0.7, glow: 2.8, color: 0xff8a3a }, 1]],
  smoke: [[{ row: 'puff', size: [0.3, 0.6], life: [0.9, 2], grow: 2.6, speed: 0.6, lift: 0.9, gravity: -0.5, drag: 1.6, spin: 0.6, sway: 0.2, color: 0x4a423e }, 1]],
  steam: [[{ row: 'wisp', size: [0.24, 0.5], life: [0.6, 1.4], grow: 2.4, speed: 0.6, lift: 1.1, gravity: -0.7, drag: 1.6, spin: 0.7, sway: 0.25, color: 0xdcdcd0, local: 0.4 }, 1]],
  // Nothing here bleeds red paint: dyed stuffing and a few snapped threads.
  blood: [
    [{ row: 'drop', size: [0.11, 0.27], life: [0.35, 0.7], speed: 3, lift: 1.4, gravity: 13, drag: 0.8, color: 0x7a2c26 }, 0.7],
    [{ row: 'curl', size: [0.18, 0.33], life: [0.5, 1.1], speed: 2.4, lift: 1, gravity: 3, drag: 3, spin: 6, color: 0xb04438 }, 0.4],
  ],
  thread: [[{ row: 'curl', size: [0.2, 0.4], life: [0.4, 1], speed: 2, lift: 0.7, gravity: 1.6, drag: 3.4, spin: 5, glow: 1.15, color: 0xe9b44c }, 1]],
  pinhit: [
    [{ row: 'star', size: [0.7, 0.9], life: [0.1, 0.12], speed: 0, glow: 1.7, color: 0xfff6dc }, 0.01],
    [{ row: 'dash', size: [0.17, 0.32], life: [0.1, 0.24], speed: 7, drag: 6, stretch: 0.2, spread: 0.75, glow: 1.4, color: 0xfff0cc }, 0.7],
    [{ row: 'lint', size: [0.12, 0.23], life: [0.4, 1], speed: 3, lift: 0.6, gravity: 1.2, drag: 4, spin: 3, still: true, color: BONE }, 0.4],
  ],
  clink: [
    [{ row: 'star', size: [0.45, 0.6], life: [0.08, 0.11], speed: 0, glow: 1.8, color: 0xffffff }, 0.01],
    [{ row: 'dash', size: [0.11, 0.21], life: [0.15, 0.45], speed: 5, lift: 1.4, gravity: 16, bounce: 0.45, stretch: 0.24, glow: 2, color: 0xffd9a0 }, 1],
  ],
  feather: [[{ row: 'feather', size: [0.2, 0.34], life: [1.2, 2.6], speed: 2.4, lift: 1.2, gravity: 1, drag: 3.6, spin: 1.6, sway: 0.9, color: BONE }, 1]],
  notion: [
    [{ row: 'curl', size: [0.22, 0.43], life: [0.6, 1.3], speed: 2.2, lift: 1.6, gravity: -0.4, drag: 2.6, spin: 4, glow: 1.5, color: 0xe9b44c }, 0.7],
    [{ row: 'star', size: [0.12, 0.3], life: [0.3, 0.8], speed: 2.6, lift: 1, drag: 3, glow: 1.6, color: 0xfff0cc }, 0.5],
  ],
};
export function makeFx(scene: T.Scene, light?: Light): Fx & { clear(): void; dispose(): void } {
  const bits = new Bits(scene),
    sweeps = new Sweeps(scene),
    marks = new Marks(scene),
    ribbons = new Ribbons(scene),
    motes = new Motes(scene),
    blast = new Blast();
  let game: Game | null = null,
    place: Palette | null = null;
  const sum = { n: 0, id: 0, when: -9, color: 0, at: new T.Vector3() };
  const c = new T.Color(),
    lit = new T.Color(),
    white = new T.Color(1, 1, 1),
    key = new T.Color(),
    haze = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    down = new T.Vector3(0, -1, 0),
    o = new T.Vector3(),
    from = new T.Vector3();
  /** Unlit things would float on top of a dark room: dust takes the light where it is born. */
  const shade = (at: V3, glow: number) => {
    lit.setRGB(1, 1, 1);
    if (!light || !game || glow >= 1) return lit;
    // From a little above: a puff born on the floor would look up at the underside of it and see no sun.
    light.at(o.copy(at).addScaledVector(up, 0.5), lit, key, from);
    lit.lerp(key, 0.45).lerp(white, glow);
    return lit;
  };
  const streak: Sort = { row: 'dash', size: [0.17, 0.29], life: [0.12, 0.3], speed: 9, drag: 3, stretch: 0.5, spread: 0.12, glow: 0.6, color: BONE };
  const fling = (list: [Sort, number][], at: V3, opts: NonNullable<Parameters<Fx['burst']>[2]>) => {
    const count = opts.count ?? 10,
      floor = (game?.solids.ray(o.copy(at).addScaledVector(up, 0.2), down, 4)?.point.y ?? at.y - 1.5) + 0.03;
    for (const [s, share] of list) {
      const n = count * share,
        // Shares under one still happen, just not every time, except the single flash.
        many = share <= 0.01 ? 1 : Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      if (!many) continue;
      if (share > 0.01 && opts.color !== undefined) c.setHex(opts.color);
      else c.setHex(s.color).lerp(haze, s.local ?? 0);
      c.multiply(shade(at, s.glow ?? 0));
      const k = opts.speed === undefined ? 1 : opts.speed / 2.5;
      bits.throw(s, at, opts.dir ?? null, many, opts.size ?? 1, s.speed * k, c, floor);
    }
  };
  return {
    burst(name, at, opts = {}) {
      if (name === 'ring') return sweeps.ring(at, opts.dir ?? up, opts.size ?? 1, opts.color ?? BONE);
      fling(sorts[name] ?? sorts.dust, at, opts);
    },
    word(text, at, color = BONE) {
      const far = game ? game.camera.position.distanceTo(at) : 6;
      // Many small sums at once are one sum, and it counts up.
      const n = game && /^\+(\d+)$/.exec(text);
      if (n) {
        const on = game!.time - sum.when < 0.7 && sum.color === color && sum.at.distanceTo(at) < 5;
        if (on) bits.wipe(sum.id);
        else sum.at.copy(at), (sum.n = 0), (sum.id = (sum.id % 999) + 1);
        sum.n += +n[1];
        sum.when = game!.time;
        sum.color = color;
        return bits.write('+' + sum.n, sum.at, c.setHex(color), 0.2 + far * 0.022, sum.id);
      }
      // Big enough to read from anywhere a blow can land.
      bits.write(text, at, c.setHex(color), 0.2 + far * 0.022);
    },
    decal(name, at, normal, size, color) {
      if (!game) return;
      c.setHex(color ?? { splat: 0x5a2420, scorch: 0x14100e, puddle: 0x2c3a3c, scuff: 0x3a342c }[name]);
      marks.add(game.solids, name, at, normal, size, c);
    },
    arc(at, dir, axis, radius, color = 0xfff6e2) {
      sweeps.slash(at, dir, axis, radius, color);
    },
    trail: (object, color = BONE, width = 0.12) => ribbons.follow(object, color, width),
    shockwave(at, radius, color = BONE, axis = up) {
      from.copy(at).addScaledVector(axis, 0.08); // clear of the floor it runs along
      sweeps.ring(from, axis, radius, color, 0.45);
      sweeps.ring(from, axis, radius * 0.62, color, 0.32);
      const s = sorts.dust[0][0],
        n = Math.min(22, Math.round(8 + radius * 4));
      c.setHex(s.color).lerp(haze, s.local ?? 0).multiply(shade(at, 0));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        o.set(Math.cos(a), 0.12, Math.sin(a));
        if (axis !== up) o.addScaledVector(axis, -o.dot(axis)).normalize();
        bits.throw({ ...s, spread: 0.15 }, at, o, 1, 1.1, radius * 3.4, c, at.y - 1);
      }
    },
    streaks(at, dir, count = 6, color = BONE) {
      bits.throw(streak, at, dir, count, 1, streak.speed, c.setHex(color).multiply(shade(at, 0.6)), at.y - 9);
    },
    blow(at, power) {
      // In a sheltered place it all happens outside.
      if (!game || game.area.sheltered) return;
      game.camera.getWorldDirection(o);
      blast.start(at, power, Math.atan2(o.x, o.z));
    },
    steam(at, dir, size = 1) {
      fling(sorts.steam, at, { dir, size, count: 1 });
    },
    update(dt, g) {
      game = g;
      if (g.area && g.area.palette !== place) {
        // A new place: nothing from the last one follows.
        place = g.area.palette;
        motes.set(place);
        haze.setHex(place.cloud).multiplyScalar(0.72);
        // Unless it is only the next room.
        if (!g.world) {
          bits.clear();
          marks.clear();
          sweeps.clear();
          ribbons.clear();
        }
      }
      motes.update(dt);
      blast.update(dt);
      bits.update(dt);
      sweeps.update(dt);
      marks.update(dt);
      ribbons.update(dt, g.camera.position);
    },
    clear() {
      for (const x of [bits, marks, sweeps, ribbons]) x.clear();
    },
    dispose() {
      for (const x of [bits, sweeps, marks, ribbons, motes]) x.dispose();
      dropSprites();
      game = null;
    },
  };
}
