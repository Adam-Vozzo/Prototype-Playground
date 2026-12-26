/**
 * The drain is opened, and one stands in the room while it empties. What the worker makes of the drained Red Room is the same room stone for stone in
 * other colours (red.ts), so nothing has to be taken down: every corner of every stone goes from the one colour to the other, each in its own time.
 *
 *   from 0 s   day comes in under the vaults, and the red goes down the walls in front of it like something in a tub, to its line
 *   from 4 s   it runs in from the edges of the floor, along the grooves; the four gratings at the corners go out
 *   from 7 s   what is left goes down the big drain from its edge to its middle, and the lamp in it goes down as well
 *
 * It ends in exactly what one finds on coming back, because that is made from the same arrays.
 */
import * as T from 'three';
import type { Shaped } from '../../bake';
import type { Room } from '../../types';
import { mists } from '../../../look/air';
import { mist } from '../../../look/mist';

/** Where the drain is, in the room, and how wide. */
const [X, Z, R] = [-2, 0, 4.1];
/** Up to here he let it rise, and there it stays on the walls. */
const LINE = 3;
export const SECONDS = 10.4;
const ease = (k: number) => k * k * (3 - 2 * k),
  part = (t: number, from: number, to: number) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))));

/** When a point of the room begins to change, and how long it takes over it. */
function turnOf(x: number, y: number, z: number): [number, number] {
  const r = Math.hypot(x - X, z - Z);
  // The red level sinks, and like all that sinks in a tub it isn't quite flat.
  if (y > LINE) return [0.3 + ((24 - y) / (24 - LINE)) * 4.6 + 0.35 * Math.sin(x * 0.31 + z * 0.17) + 0.35, 1.5];
  if (y > 0.3) return [5.3 + (1 - y / LINE) * 0.6 + Math.max(0, 1 - r / 24) * 1.2, 1.5];
  if (r > R + 0.02) return [4.4 + Math.max(0, 1 - r / 27) * 3.4, 1.1];
  return [7.6 + (1 - r / R) * 1.7, 0.6];
}

export function drains(r: Room) {
  if (r.flag('#dyer')) return;
  const { game } = r;
  let run: ((dt: number) => void) | null = null,
    waited = 0;
  r.every((dt) => {
    if (run) return run(dt);
    if (!r.flag('#dyer') || waited < 0) return;
    // The new colours come from the worker, a moment after the word has been given.
    const shaped = game.world?.works.get(r.id);
    waited += dt;
    if (shaped) run = begin(r, shaped);
    if (shaped && !run) waited = -1;
  });
}

function begin(r: Room, made: Shaped): ((dt: number) => void) | null {
  const { game } = r,
    group = r.m.group,
    walls = group.children.filter((o): o is T.Mesh => o.name.startsWith('scenery:')),
    same = walls.length === made.meshes.length && walls.every((o, i) => o.name === 'scenery:' + made.meshes[i].tex && o.geometry.getAttribute('color').count * 3 === made.meshes[i].rgb.length);
  if (!same) {
    console.error(`underloom ${r.id}: drained, it isn't the same room stone for stone, so it can't change before one's eyes (red.ts)`);
    return null;
  }
  const o = r.p(0, 0, 0),
    sheets = walls.map((mesh, i) => {
      const at = mesh.geometry.getAttribute('position'),
        color = mesh.geometry.getAttribute('color') as T.BufferAttribute,
        when = new Float32Array(at.count),
        long = new Float32Array(at.count);
      let [first, last] = [Infinity, 0];
      for (let k = 0; k < at.count; k++) {
        [when[k], long[k]] = turnOf(at.getX(k) - o.x, at.getY(k) - o.y, at.getZ(k) - o.z);
        first = Math.min(first, when[k]);
        last = Math.max(last, when[k] + long[k]);
      }
      // The arrays of the room as it was may be asked for again, so it gets its own to be painted over.
      const from = color.array as Float32Array,
        now = from.slice(),
        own = new T.BufferAttribute(now, 3).setUsage(T.DynamicDrawUsage);
      mesh.geometry.setAttribute('color', own);
      return { from, to: made.meshes[i].rgb, now, own, when, long, first, last, done: false };
    });

  /* What people and things are lit by, and what hangs in the air. */
  const old = game.light.lamps.filter((l) => r.box.containsPoint(l.at) && !l.live),
    kept = (l: { at: T.Vector3; radius: number; power: number }) => made.lamps.some((n) => near(n.at, l.at) && n.radius === l.radius && n.power === l.power),
    gone = old.filter((l) => !kept(l)).map((l) => ({ l, power: l.power, y: l.at.y, main: Math.hypot(l.at.x - o.x - X, l.at.z - o.z - Z) < 1, high: l.at.y - o.y > 5 })),
    come = made.lamps
      .filter((n) => !old.some((l) => near(n.at, l.at) && n.radius === l.radius && n.power === l.power))
      .map((n) => {
        const l = game.light.lamp(new T.Vector3(...n.at), 0, n.radius, 0);
        l.color.setRGB(...n.color);
        return { l, power: n.power };
      }),
    airs = [...(r.m.mists ?? [])].map((m) => ({ m, top: m.box.max.y, amount: m.amount, box: m.box.clone() })),
    pale = made.mists.map((args) => {
      const m = mist(r.m, ...args);
      if (!mists.includes(m)) mists.push(m);
      return { m, amount: m.amount };
    });
  for (const p of pale) p.m.amount = 0;
  const glows = group.children.find((c) => c.name === 'glows') as T.Mesh | undefined,
    ink = glows?.geometry.getAttribute('aInk') as T.InstancedBufferAttribute | undefined,
    spot = glows?.geometry.getAttribute('aAt') as T.InstancedBufferAttribute | undefined,
    out: { i: number; level: number; main: boolean }[] = [];
  if (ink && spot)
    for (let i = 0; i < ink.count; i++) {
      const [x, y, z] = [spot.getX(i), spot.getY(i), spot.getZ(i)];
      if (!made.halos.some((h) => near(r.p(...h.at).toArray(), new T.Vector3(x, y, z)))) out.push({ i, level: ink.getW(i), main: Math.hypot(x - o.x - X, z - o.z - Z) < 1 });
    }

  const mouth = r.p(X, 0.2, Z);
  game.sound.play('water.down', mouth);
  let t = 0,
    gurgle = false;
  return (dt) => {
    if (t >= SECONDS) return;
    t = Math.min(SECONDS, t + dt);
    for (const s of sheets) {
      if (s.done || t < s.first) continue;
      const { from, to, now, when, long } = s;
      s.done = t >= s.last;
      if (s.done) now.set(to);
      else
        for (let k = 0, i = 0; k < when.length; k++, i += 3) {
          const w = (t - when[k]) / long[k];
          if (w <= 0) continue;
          const e = w >= 1 ? 1 : ease(w);
          now[i] = from[i] + (to[i] - from[i]) * e;
          now[i + 1] = from[i + 1] + (to[i + 1] - from[i + 1]) * e;
          now[i + 2] = from[i + 2] + (to[i + 2] - from[i + 2]) * e;
        }
      s.own.needsUpdate = true;
    }
    for (const g of gone) {
      const k = g.main && !g.high ? part(t, 6.6, 9.8) : g.high ? part(t, 0.6, 5.4) : part(t, 4.4, 6.6);
      g.l.power = g.power * (1 - k);
      if (g.main && !g.high) g.l.at.y = g.y - 2.4 * k;
    }
    for (const c of come) c.l.power = c.power * part(t, 1, 8.4);
    // The red in the air sinks with the red on the walls, and the last of it is drawn together over the drain.
    for (const { m, top, amount, box } of airs) {
      const down = part(t, 0.4, 6.6),
        inn = part(t, 5.6, 9.2);
      m.box.max.y = top + (o.y + 1 - top) * down;
      for (const c of ['x', 'z'] as const) {
        const mid = (box.min[c] + box.max[c]) / 2,
          half = ((box.max[c] - box.min[c]) / 2) * (1 - inn) + 2 * inn;
        [m.box.min[c], m.box.max[c]] = [mid - half, mid + half];
      }
      m.amount = amount * (1 + 1.6 * down) * (1 - part(t, 7.2, 9.8));
    }
    for (const p of pale) p.m.amount = p.amount * part(t, 1.6, 8.6);
    if (ink && out.length) {
      for (const h of out) ink.setW(h.i, h.level * (1 - (h.main ? part(t, 7.6, 9.8) : part(t, 4.6, 6.4))));
      ink.needsUpdate = true;
    }
    if (!gurgle && t > 7.8) {
      gurgle = true;
      game.sound.play('water.down', mouth, { pitch: 1.5, gain: 0.5 });
    }
    if (t < SECONDS) return;
    for (const g of gone) game.light.lamps = game.light.lamps.filter((l) => l !== g.l);
    for (const { m } of airs) for (const list of [mists, r.m.mists ?? []]) if (list.includes(m)) list.splice(list.indexOf(m), 1);
  };
}
const near = (a: readonly number[], b: T.Vector3) => Math.abs(a[0] - b.x) + Math.abs(a[1] - b.y) + Math.abs(a[2] - b.z) < 0.02;
