/**
 * A bare floor to look at Ravel on, for review sheets. Not part of the game. From a shot.mjs script:
 *   const s = await import('/tools/underloom/Ravel/stage.ts'); await s.turnaround(g);
 */
import * as T from 'three';
import type { Loom } from '../../../src/prototypes/underloom/game/game.ts';
import { air, Skin } from '../../../src/prototypes/underloom/look/materials.ts';
import { body, type Joints } from '../../../src/prototypes/underloom/player/hero/model.ts';
import { fuse } from '../../../src/prototypes/underloom/player/hero/fuse.ts';
import { makeHero, type Hero } from '../../../src/prototypes/underloom/player/hero.ts';
import type { Game, Player } from '../../../src/prototypes/underloom/game/types.ts';

/** Just enough of the game to draw with, so the sheets don't depend on the rest of it running. */
export function studio(w: number, h: number): Loom {
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true });
  renderer.setSize(w, h);
  const g = {
    renderer,
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(20, w / h, 0.05, 400),
    draw: () => renderer.render(g.scene, g.camera),
  };
  return g as unknown as Loom;
}
export function stage(g: Loom, color = 0x8c8698) {
  const scene = new T.Scene();
  scene.background = new T.Color(color);
  g.scene = scene;
  air.uFogRange.value.set(900, 1000);
  g.camera.near = 0.05;
  return scene;
}
export function shoot(g: Loom, from: number[], to: number[], fov = 20) {
  g.camera.fov = fov;
  g.camera.position.fromArray(from);
  g.camera.lookAt(to[0], to[1], to[2]);
  g.camera.updateProjectionMatrix();
  g.camera.updateMatrixWorld();
}
export function daylight(skin: Skin) {
  skin.uniforms.uAmbient.value.setRGB(0.5, 0.48, 0.52);
  skin.uniforms.uKey.value.setRGB(0.75, 0.7, 0.62);
  skin.uniforms.uKeyDir.value.set(0.5, 0.72, 0.38).normalize();
}
/** The rest pose from several sides in a row. */
interface Turnaround {
  yaws?: number[];
  at?: number;
  gap?: number;
  dist?: number;
  up?: number;
  fov?: number;
  hide?: string[];
  pose?: (j: Joints) => void;
}
export async function turnaround(g: Loom, opts: Turnaround = {}) {
  const { yaws = [0, 45, 90, 180, 225, 270], at = 0.7, gap = 0.95, dist = 9, up = 0.4, fov = 18 } = opts;
  const scene = stage(g);
  for (const [i, yaw] of yaws.entries()) {
    const skin = new Skin();
    daylight(skin);
    const { root, joints } = await body();
    for (const h of opts.hide ?? []) joints[h as 'hat'].visible = false;
    joints.crook.position.set(-0.27, 0.52, 0.1);
    joints.lidL.scale.y = joints.lidR.scale.y = 0.001;
    joints.lens.scale.setScalar(0.001);
    opts.pose?.(joints);
    skin.dress(root);
    const node = new T.Group();
    node.add(root);
    fuse(root);
    node.rotation.y = (yaw * Math.PI) / 180;
    node.position.x = (i - (yaws.length - 1) / 2) * gap;
    scene.add(node);
  }
  shoot(g, [0, at + up, dist], [0, at, 0], fov);
}

/* ---------- the pose sheet ---------- */

type Fake = Player & { yaw: number };
interface Act {
  /** Seconds to play before looking. */
  t: number;
  /** Set the player's fields at each moment. `run` moves them along at their speed. */
  set(p: Fake, t: number): void;
}
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
function fake(pos: T.Vector3): Fake {
  return {
    pos,
    vel: v(0, 0, 0),
    wish: v(0, 0, 0),
    aim: pos.clone().add(v(0, 1, 8)),
    yaw: 0,
    radius: 0.28,
    height: 1.4,
    move: 'ground',
    moveTime: 0,
    grounded: true,
    stepped: 0,
    landed: 0,
    mending: 0,
    struggle: 0,
    crouch: false,
    aiming: false,
    lens: false,
    attack: null,
    lock: null,
    line: null,
    pole: null,
    ledge: null,
    carrying: null,
    seizedBy: null,
    notions: new Map(),
    stitches: new Set(),
    crook: 'plain',
  } as unknown as Fake;
}
const run = (speed: number, extra: Partial<Player> = {}) => (p: Fake) => {
  Object.assign(p, extra);
  p.vel.set(0, 0, speed);
};
const flying = (vy: number, vz = 5, move: Player['move'] = 'air') => (p: Fake, t: number) => {
  p.move = move;
  p.grounded = false;
  p.moveTime = t;
  p.vel.set(0, vy, vz);
};
const blow = (kind: 'slash1' | 'slash2' | 'slash3' | 'rise' | 'throw', hitAt: number, from: number) => (p: Fake, t: number) => {
  p.attack = t > from ? { kind, t: t - from, dur: 1, hitAt } : null;
};
const at = (p: Fake, x: number, y: number, z: number) => p.pos.clone().add(v(x, y, z));
type Spot = [number, number, number];
const bar = (stance: 'stand' | 'hang' | 'climb', a: Spot, b: Spot) => (p: Fake, t: number) => {
  flying(0, 0, 'pole')(p, t);
  p.grounded = stance === 'stand';
  p.pole = { a: at(p, ...a), b: at(p, ...b), stance, turn: 0 };
};
export const acts: Record<string, Act> = {
  idle: { t: 1.2, set: run(0) },
  pocket: { t: 4, set: run(0) },
  hat: { t: 11, set: run(0) },
  walk: { t: 1.35, set: run(1.8) },
  run: { t: 1.2, set: run(6) },
  runB: { t: 1.32, set: run(6) },
  sprint: { t: 1.2, set: run(9.5, { sprint: true }) },
  land: {
    t: 0.56,
    set(p, t) {
      if (t < 0.5) return flying(-14, 3)(p, t);
      run(0, { move: 'ground', grounded: true })(p);
      p.landed = t < 0.52 ? 18 : 0;
    },
  },
  crouch: { t: 1, set: run(0, { crouch: true }) },
  sneak: { t: 1.3, set: run(2.4, { crouch: true }) },
  mend: { t: 1.1, set: run(0, { mending: 0.5 }) },
  slide: { t: 0.3, set(p, t) { p.move = 'slide'; p.moveTime = t; p.vel.set(0, 0, 11); } },
  rise1: { t: 0.5, set: flying(10) },
  apex: { t: 0.5, set: flying(0) },
  fall: { t: 0.5, set: flying(-13) },
  dash: { t: 0.12, set: flying(0, 19, 'dash') },
  glide: { t: 0.8, set: flying(-2.6, 5, 'glide') },
  plunge: { t: 0.3, set: flying(-22, 1, 'plunge') },
  cling: { t: 0.6, set(p, t) { flying(-1, 0, 'cling')(p, t); p.wallNormal = v(0, 0, -1); } },
  ledge: { t: 0.8, set(p, t) { flying(0, 0, 'ledge')(p, t); p.ledge = { lip: at(p, 0, 1.35, 0.3), climb: 0 }; } },
  mantle: { t: 0.6, set(p, t) { flying(0, 0, 'ledge')(p, t); p.ledge = { lip: at(p, 0, 0.85, 0.24), climb: 0.5 }; } },
  poleStand: { t: 0.8, set: bar('stand', [-0.6, 0, 0], [0.6, 0, 0]) },
  poleHang: { t: 0.8, set: bar('hang', [-0.6, 1.5, 0], [0.6, 1.5, 0]) },
  poleClimb: { t: 0.8, set: bar('climb', [0, -1, 0.26], [0, 3, 0.26]) },
  swing: { t: 0.8, set(p, t) { flying(0, 8, 'swing')(p, t); p.line = { to: at(p, 0, 7, 3), taut: 1, target: null, mode: 'swing' }; } },
  zip: { t: 0.8, set(p, t) { flying(6, 14, 'swing')(p, t); p.line = { to: at(p, 0, 5, 8), taut: 1, target: null, mode: 'zip' }; } },
  swim: { t: 1.1, set: flying(0, 3.5, 'swim') },
  s1wind: { t: 0.52, set: blow('slash1', 0.06, 0.5) },
  s1hit: { t: 0.565, set: blow('slash1', 0.06, 0.5) },
  s1end: { t: 0.68, set: blow('slash1', 0.06, 0.5) },
  s2wind: { t: 0.52, set: blow('slash2', 0.06, 0.5) },
  s2hit: { t: 0.565, set: blow('slash2', 0.06, 0.5) },
  s2end: { t: 0.68, set: blow('slash2', 0.06, 0.5) },
  s3wind: { t: 0.54, set: blow('slash3', 0.1, 0.5) },
  s3hit: { t: 0.605, set: blow('slash3', 0.1, 0.5) },
  s3end: { t: 0.76, set: blow('slash3', 0.1, 0.5) },
  rwind: { t: 0.52, set: blow('rise', 0.07, 0.5) },
  rhit: { t: 0.575, set: blow('rise', 0.07, 0.5) },
  rend: { t: 0.7, set: blow('rise', 0.07, 0.5) },
  aim: { t: 0.8, set: run(0, { aiming: true }) },
  throw: { t: 0.59, set(p, t) { p.aiming = t < 0.5; blow('throw', 0.04, 0.5)(p, t); } },
  line: { t: 0.8, set(p) { p.line = { to: at(p, 0, 4, 6), taut: 0, target: null, mode: 'fire' }; } },
  lens: { t: 0.8, set: run(0, { lens: true }) },
  carry: { t: 0.8, set(p) { p.carrying = { pos: at(p, 0, 0.6, 0.4), radius: 0.2, height: 0.4 } as Player; } },
  stagger: { t: 0.1, set(p, t) { p.move = 'stagger'; p.moveTime = t; } },
  seized: { t: 0.9, set(p, t) { flying(0, 0, 'ground')(p, t); p.struggle = 0.5; p.seizedBy = p; } },
  sit: { t: 1.4, set(p, t) { p.move = 'sit'; p.moveTime = t; } },
  sleep: { t: 6, set(p, t) { p.move = 'sit'; p.moveTime = t; } },
  dead: { t: 1.2, set(p, t) { p.move = 'dead'; p.moveTime = t; } },
};
/** Enough of a game for a hero to stand in: a flat floor at `y`. */
export function nowhere(scene: T.Scene, y: number) {
  const listeners: ((e: never) => void)[] = [];
  return {
    scene,
    time: 0,
    solids: {
      ray(o: T.Vector3, d: T.Vector3, far: number) {
        const distance = (o.y - y) / -d.y;
        if (d.y >= 0 || o.y < y || distance > far) return null;
        return { point: o.clone().addScaledVector(d, distance), normal: v(0, 1, 0), distance };
      },
    },
    things: { near: () => [] },
    bus: {
      on: (_: string, f: (e: never) => void) => (listeners.push(f), () => {}),
      emit: (e: unknown) => listeners.forEach((f) => f(e as never)),
    },
  } as unknown as Game;
}
/** Plays an act up to its moment (or 'act@seconds') and leaves the hero there. */
export async function perform(
  scene: T.Scene,
  name: string,
  pos: T.Vector3,
  yaw: number,
  notions: Record<string, number> = {},
): Promise<{ hero: Hero; p: Fake }> {
  const hero = await makeHero();
  scene.add(hero.node);
  daylight(hero.skin);
  const p = fake(pos.clone()),
    [act, when] = name.split('@'),
    { t, set } = acts[act],
    end = when ? +when : t,
    dt = 1 / 60;
  for (const [k, n] of Object.entries(notions)) p.notions.set(k, n);
  const g = nowhere(scene, pos.y);
  // Played facing +Z and moving away from the spot, then stood back on it and turned.
  const spot = new T.Group();
  scene.add(spot);
  for (let t = 0; t <= end + 1e-6; t += dt) {
    p.landed = 0;
    set(p, t);
    p.pos.addScaledVector(p.vel, dt);
    hero.update(dt, p, g);
  }
  spot.position.copy(pos);
  spot.rotation.y = (yaw * Math.PI) / 180;
  spot.updateMatrixWorld(true);
  const back = new T.Matrix4().makeTranslation(-p.pos.x, -p.pos.y, -p.pos.z);
  hero.node.updateMatrixWorld(true);
  // The scarf is placed in the world, so its bones are moved by hand.
  const move = new T.Matrix4().multiplyMatrices(spot.matrixWorld, back);
  hero.node.traverse((o) => {
    if (!o.matrixWorldAutoUpdate) o.matrixWorld.premultiply(move);
  });
  hero.node.applyMatrix4(move);
  return { hero, p };
}
/** Plays an act and reports where a joint is in the hero's own space at every step. */
export async function trace(set: Act['set'], end: number, joint: string, offset = [0, 0, 0], world = false) {
  const scene = new T.Scene(),
    hero = await makeHero(),
    p = fake(v(0, 0, 0)),
    g = nowhere(scene, 0),
    o = hero.node.getObjectByName(joint)!,
    out: number[][] = [];
  scene.add(hero.node);
  for (let t = 0; t <= end; t += 1 / 60) {
    p.landed = 0;
    set(p, t);
    p.pos.addScaledVector(p.vel, 1 / 60);
    hero.update(1 / 60, p, g);
    hero.node.updateMatrixWorld(true);
    const at = new T.Vector3().fromArray(offset).applyMatrix4(o.matrixWorld);
    out.push((world ? at : hero.node.worldToLocal(at)).toArray());
  }
  hero.dispose();
  return out;
}
/** One act, close up: `at` is what to look at and `from` where from, both in the hero's own space. */
export async function close(g: Loom, name: string, at: number[], from: number[], fov = 20, notions?: Record<string, number>) {
  const scene = stage(g);
  await perform(scene, name, v(0, 0, 0), 0, notions);
  shoot(g, from, at, fov);
}
/** Rows of acts, each seen from several sides. */
interface Sheet {
  yaws?: number[];
  cols?: number;
  cell?: [number, number];
  notions?: Record<string, number>;
  pitch?: number;
}
export async function sheet(g: Loom, names: string[], opts: Sheet = {}) {
  const { yaws = [180, 90, 20], cols = 4, cell = [1.15, 2], pitch = 0.22 } = opts;
  const scene = stage(g);
  const rows = Math.ceil(names.length / cols),
    wide = (Math.min(cols, names.length) * (yaws.length + 0.12)) * cell[0];
  for (const [n, name] of names.entries())
    for (const [k, yaw] of yaws.entries()) {
      const x = ((n % cols) * (yaws.length + 0.12) + k + 0.5) * cell[0] - wide / 2;
      await perform(scene, name, v(x, -Math.floor(n / cols) * cell[1], 0), yaw, opts.notions);
    }
  scene.getObjectByName('shadows')!.visible = false;
  const aspect = g.camera.aspect,
    tall = Math.max(rows * cell[1], (wide * 1.03) / aspect),
    fov = 10,
    dist = tall / 2 / Math.tan((fov * Math.PI) / 360);
  const mid = -((rows - 1) * cell[1]) / 2 + 0.75;
  shoot(g, [0, mid + Math.sin(pitch) * dist, Math.cos(pitch) * dist], [0, mid, 0], fov);
}
