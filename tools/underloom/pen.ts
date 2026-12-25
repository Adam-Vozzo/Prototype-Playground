/**
 * An empty place to put an animal and watch it, for the checks and for film strips. Served by Vite; scripts run by
 * shot.mjs import it from '/tools/underloom/pen.ts'.
 */
import * as T from 'three';
import type { Loom } from '../../src/prototypes/underloom/game/game';
import type { Coat, Mason } from '../../src/prototypes/underloom/areas/mason';
import { Mason as Builder } from '../../src/prototypes/underloom/areas/mason';
import { societyOf } from '../../src/prototypes/underloom/fauna/society';
import { palettes } from '../../src/prototypes/underloom/areas/palettes';
import { setAir } from '../../src/prototypes/underloom/look/air';

export const stone: Coat = { tex: 'sm-wall', uv: 8, cell: 9 };
export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/** A bare floor with walls, everything else thrown away. `build` adds to it. The hero stands far off unless placed. */
export async function pen(g: Loom, opts: { half?: number; high?: number; build?: (m: Mason) => void } = {}) {
  const half = opts.half ?? 20,
    high = opts.high ?? 14;
  g.things.clear(g.player);
  g.mason.dispose();
  g.solids.clear();
  g.light.lamps = [];
  const m = (g.mason = new Builder(g.solids, g.light));
  g.scene.add(m.group);
  m.box(0, -1, 0, half * 2, 1, half * 2, stone);
  for (const s of [-1, 1]) {
    m.box(s * half, 0, 0, 1, 6, half * 2, stone);
    m.box(0, 0, s * half, half * 2, 6, 1, stone);
  }
  opts.build?.(m);
  await m.finish();
  g.area = { ...g.area, sheltered: true, calm: 0, floor: -14, update: undefined, dispose: undefined, bounds: new T.Box3(V(-half, -2, -half), V(half, high, half)) };
  g.solids.tick(1 / 60);
  g.bus.emit('area', { id: 'sampler' }); // fires out, bells quiet
  return societyOf(g);
}
/** Somewhere else's light and air. */
export function under(g: Loom, name: keyof typeof palettes) {
  const p = palettes[name];
  g.light.set(p);
  setAir(p);
  g.sky.set(p);
}
const away = V(0, 300, 0);
/** Run on with the hero out of it (or at `hero`), calling `look` four times a second. */
export async function run(g: Loom, seconds: number, look?: (t: number) => void | boolean, hero: T.Vector3 | null = away) {
  for (let t = 0; t < seconds; t += 0.25) {
    g.run(0.25, () => hero && g.player.pos.distanceTo(hero) > 0.4 && g.player.place(hero, 0));
    if (look?.(t)) return true;
    if (t % 10 === 0) await new Promise((r) => setTimeout(r));
  }
  return false;
}

/** Pictures side by side. */
export class Film {
  private frames: HTMLCanvasElement[] = [];
  private g: Loom;
  private wide: number;
  constructor(g: Loom, wide = 480) {
    this.g = g;
    this.wide = wide;
  }
  take(from: T.Vector3, at: T.Vector3, label = '') {
    const { g } = this,
      { camera } = g;
    camera.position.copy(from);
    camera.up.set(0, 1, 0);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    g.draw();
    const src = g.renderer.domElement,
      c = document.createElement('canvas');
    c.width = this.wide;
    c.height = Math.round((this.wide * src.height) / src.width);
    const k = c.getContext('2d')!;
    k.drawImage(src, 0, 0, c.width, c.height);
    k.font = '14px monospace';
    k.fillStyle = '#fff';
    k.fillText(label, 6, 16);
    this.frames.push(c);
  }
  sheet(cols = 4) {
    const [f] = this.frames,
      c = document.createElement('canvas');
    c.width = f.width * Math.min(cols, this.frames.length);
    c.height = f.height * Math.ceil(this.frames.length / cols);
    const k = c.getContext('2d')!;
    this.frames.forEach((p, i) => k.drawImage(p, (i % cols) * f.width, Math.floor(i / cols) * f.height));
    return c.toDataURL('image/jpeg', 0.9);
  }
}
/** What the animals of one kind cost, milliseconds a step each. Reset with `societyOf(g).tally.ms = .steps = 0`. */
export const cost = (g: Loom) => {
  const { tally } = societyOf(g);
  return +(tally.ms / Math.max(1, tally.steps)).toFixed(3);
};

/** What is in the scene that wasn't in `before` (a Set of `g.scene.children`): there should be nothing once an animal has gone. */
export const leftover = (g: Loom, before: Set<T.Object3D>) => g.scene.children.filter((o) => !before.has(o) && o.type !== 'Object3D').map((o) => o.name || o.type);
