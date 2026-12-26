/**
 * Pictures of kit pieces, materials and stand-in rooms, for kit-sheet.mjs. Runs in a page served by Vite, without the game: rooms go
 * through the same bake, air, sky and grade as in play, with the real hero in them and the camera where it would be behind her.
 */
import * as T from 'three';
import { Mason, sceneryMesh } from '../../../src/prototypes/underloom/areas/mason';
import { later, palettes } from '../../../src/prototypes/underloom/areas/palettes';
import { rigs } from '../../../src/prototypes/underloom/fauna/rigs';
import { Bus } from '../../../src/prototypes/underloom/game/bus';
import { fresh } from '../../../src/prototypes/underloom/game/save';
import { solidGeometry } from '../../../src/prototypes/underloom/areas/mason';
import { Solids } from '../../../src/prototypes/underloom/game/solids';
import type { Game, Palette, Player, RigState, Species } from '../../../src/prototypes/underloom/game/types';
import { makeFx } from '../../../src/prototypes/underloom/look/fx';
import { Glows } from '../../../src/prototypes/underloom/look/glow';
import { Light } from '../../../src/prototypes/underloom/look/light';
import { air, setAir } from '../../../src/prototypes/underloom/look/materials';
import { metres, texture } from '../../../src/prototypes/underloom/look/paint';
import { makePost } from '../../../src/prototypes/underloom/look/post';
import { water } from '../../../src/prototypes/underloom/look/water';
import { mist } from '../../../src/prototypes/underloom/look/mist';
import { makeSky } from '../../../src/prototypes/underloom/look/sky';
import { makeHero, type Hero } from '../../../src/prototypes/underloom/player/hero';
import { Atlas } from '../../../src/prototypes/underloom/world/atlas';
import { shapeRoom, type Shaped } from '../../../src/prototypes/underloom/world/bake';
import { regions } from '../../../src/prototypes/underloom/world/plan';
import { makeOutside } from '../../../src/prototypes/underloom/world/vistas';
import { draw } from '../../../src/prototypes/underloom/world/vistas/sketch';
import type { Outside, P3, RegionPlan, Shape } from '../../../src/prototypes/underloom/world/types';

export interface View {
  /** Where the hero stands, the way she faces, and how far the camera looks down. */
  at: P3;
  yaw?: number;
  pitch?: number;
  back?: number;
  /** An animal: which, where, what it is doing. */
  with?: [Species, P3, number, string?][];
  /** Or a free camera: from, to. */
  free?: [P3, P3];
  act?: Partial<Player>;
}
export interface Demo {
  size: P3;
  open?: boolean;
  palette?: string;
  /** As it is once the sun has gone on by a hand. */
  after?: boolean;
  /** Where in the world the middle of its floor would be. With this, the real country stands round it. */
  spot?: P3;
  shape: Shape;
  /** Things that move or hang in the air, as `live` would add them. */
  live?: (m: Mason, s: Shaped, every: (f: (dt: number, t: number) => void) => void) => void;
  views: View[];
  doors?: RegionPlan['doors'];
}
export interface Piece {
  /** What to tell a builder about its size. */
  size: string;
  draw: Shape;
  /** Camera: metres back, turned round it, up, and aimed at this height. */
  far?: number;
  turn?: number;
  up?: number;
  aim?: number;
  /** Drawn hanging over a drop, with no floor under it. */
  bare?: boolean;
}
export interface Book {
  title: string;
  palette: string;
  /** Floor under the pieces. */
  floor?: { tex: string; tint: number };
  pieces: Record<string, Piece>;
  /** Materials, each with a tint it is meant to be used in. */
  paints: [name: string, tint: number][];
  rooms: Record<string, Demo>;
}

const W = 960,
  H = 540;
let renderer: T.WebGLRenderer | null = null;
const gl = () => (renderer ??= new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }));

/** Room `id` made exactly as the game makes one. */
export function make(palette: Palette, d: { size: P3; open?: boolean; shape: Shape; doors?: RegionPlan['doors'] }) {
  const region: RegionPlan = {
    id: 'x', title: '', subtitle: '', palette: '', music: '', box: { min: [0, 0, 0], max: [0, 0, 0] }, tint: 0, rule: '', was: '', mood: '', flip: '', sees: [],
    rooms: { a: { name: '', role: 'way', idea: '', at: [0, 0, 0], size: d.size, open: d.open, mins: 1 }, b: { name: '', role: 'way', idea: '', at: [0, 0, -500], size: [1, 1, 1], mins: 1 } },
    doors: d.doors ?? [],
  };
  const run = shapeRoom(new Atlas([region]), 'x.a', d.shape, palette);
  let step = run.next();
  while (!step.done) step = run.next();
  return step.value;
}
const said = (s: Shaped) =>
  `${s.tris} triangles, ${s.meshes.length} draws, shape ${s.ms.shape.toFixed(0)} tree ${s.ms.tree.toFixed(0)} light ${s.ms.light.toFixed(0)} ms${s.broken ? '\n' + s.broken : ''}`;

let country: Outside | null = null,
  moved: P3 = [0, 0, 0];
/** The whole valley, made once, without the outsides of the real rooms that stand where the stand-in one does. */
function outside(spot: P3) {
  const atlas = new Atlas(regions);
  if (!country) {
    const run = makeOutside(null, atlas, draw);
    let step = run.next();
    while (!step.done) step = run.next();
    country = step.value;
  }
  const near = [...atlas.rooms.values()].filter((r) => Math.hypot(...r.plan.at.map((q, i) => q - spot[i])) < 55 + Math.max(...r.plan.size!) / 2);
  // Rooms that are open to the sky are taken away when they are shown for real; here every one is.
  const was = near.map((r) => r.plan.open);
  for (const r of near) r.plan.open = true;
  country.real(new Set(near.map((r) => r.id)), '');
  near.forEach((r, i) => (r.plan.open = was[i]));
  return country;
}

class Stage {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(60, W / H, 0.08, 6000);
  solids = new Solids();
  light = new Light(this.solids);
  mason = new Mason(this.solids, this.light);
  sky = makeSky();
  post = makePost(gl());
  fx = makeFx(this.scene, this.light);
  steps: ((dt: number, t: number) => void)[] = [];
  game: Game;
  time = 0;
  hero: Hero | null = null;
  constructor(p: Palette) {
    air.uKiln.value = air.uBolt.value = 0;
    this.scene.add(this.sky.mesh, this.mason.group);
    this.light.set(p);
    setAir(p);
    this.sky.set(p);
    this.game = {
      scene: this.scene,
      camera: this.camera,
      solids: this.solids,
      light: this.light,
      bus: new Bus(),
      save: fresh(),
      things: { near: () => [], all: [] },
      area: { palette: p },
      fx: this.fx,
      time: 0,
      player: null,
    } as unknown as Game;
  }
  /** Put in a finished room. */
  take(s: Shaped) {
    for (const b of s.meshes) this.mason.group.add(sceneryMesh(b));
    if (s.solid) this.solids.setStatic(solidGeometry(s.solid));
    for (const l of s.lamps) {
      const lamp = this.light.lamp(new T.Vector3(...l.at), 0xffffff, l.radius, l.power);
      lamp.color.setRGB(...l.color);
    }
    for (const z of s.zones) this.solids.zones.push({ ...z, box: new T.Box3(new T.Vector3(...z.min), new T.Vector3(...z.max)) });
    for (const [x, y, z, w, d, deep, color, look] of s.waters) water(this.mason, x, y, z, w, d, deep, color, { ...look, shallow: true });
    for (const args of s.mists) mist(this.mason, ...args);
    if (s.halos.length) {
      const g = new Glows();
      for (const h of s.halos) g.add(new T.Vector3(...h.at), h.color, h.size, h.level, h.waver);
      g.show(this.mason.group);
    }
  }
  run(seconds: number) {
    for (let t = 0; t < seconds; t += 1 / 60) {
      this.time += 1 / 60;
      air.uTime.value = this.time;
      (this.game as { time: number }).time = this.time;
      for (const f of this.steps) f(1 / 60, this.time);
    }
  }
  draw(w: number, h: number) {
    const r = gl();
    r.setPixelRatio(1);
    r.setSize(w, h, false);
    this.post.size(w, h, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.fx.update(1 / 60, this.game);
    this.sky.update(this.camera);
    this.scene.updateMatrixWorld(true);
    r.info.autoReset = false;
    r.info.reset();
    this.post.render(this.game);
    return r.domElement;
  }
  async put(at: P3, yaw: number, more: Partial<Player> = {}) {
    const hero = (this.hero ??= await makeHero());
    this.scene.add(hero.node);
    const zero = () => new T.Vector3(),
      from = new T.Vector3(...at).setY(at[1] + 1.5),
      ground = this.solids.ray(from, new T.Vector3(0, -1, 0), 6),
      p = {
        move: 'ground', moveTime: 1, grounded: true, groundSurface: 'stone', groundNormal: new T.Vector3(0, 1, 0), wallNormal: null, wish: zero(), attack: null, aiming: false, aim: zero(), lens: false,
        lock: null, line: null, carrying: null, crouch: false, visibility: 1, landed: 0, hp: 5, hpMax: 5, notions: new Map(), vel: zero(), pos: ground && !more.move ? ground.point.clone() : new T.Vector3(...at), yaw,
        seizedBy: null, tags: new Set(), ...more,
        stitches: new Set(),
      } as unknown as Player;
    (this.game as { player: Player }).player = p;
    for (let i = 0; i < 90; i++) hero.update(1 / 60, p, this.game);
    hero.skin.light(this.light, p.pos.clone().setY(p.pos.y + 0.8), 9);
    air.uHero.value.copy(p.pos).y += 0.7;
    return p.pos;
  }
  async animal(kind: Species, at: P3, yaw: number, act = 'idle') {
    const rig = await rigs[kind](7);
    rig.world?.(this.solids);
    const pos = new T.Vector3(...at),
      hit = this.solids.ray(pos.clone().setY(at[1] + 1), new T.Vector3(0, -1, 0), 6);
    if (hit) pos.copy(hit.point);
    this.scene.add(rig.node);
    const vel = new T.Vector3();
    for (let i = 0; i < 70; i++) {
      rig.node.position.copy(pos);
      rig.node.rotation.y = yaw;
      const s: RigState = { dt: 1 / 60, time: i / 60, pos, vel, yaw, up: new T.Vector3(0, 1, 0), grounded: true, act, actPhase: 0.4, actTime: i / 60, look: null, mood: 0, dead: false, carrying: false };
      rig.update(s);
    }
    rig.skin.light(this.light, pos.clone().setY(pos.y + rig.size.height / 2), 9);
    return rig;
  }
  /** The camera where the game would have it: behind her shoulder, stopped by walls. */
  behind(pos: T.Vector3, yaw: number, pitch: number, back: number) {
    const pivot = pos.clone();
    pivot.y += 1.55;
    pivot.x += -Math.cos(yaw) * -0.35;
    pivot.z += Math.sin(yaw) * -0.35;
    const d = new T.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)),
      far = this.solids.sweep(pivot, d, back, 0.22);
    this.camera.position.copy(pivot).addScaledVector(d, far);
    this.camera.lookAt(pivot.addScaledVector(d, -20));
  }
  dispose() {
    this.hero?.dispose();
    this.fx.dispose();
    this.post.dispose();
    this.sky.dispose();
    this.mason.dispose();
  }
}

/** What research-art.md measures: luma at the 2nd, 50th and 98th percentile, median saturation, share of strong bright pixels. */
function measure(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const d = c.getImageData(x, y, w, h).data,
    L: number[] = [],
    S: number[] = [];
  let hot = 0;
  for (let k = 0; k < d.length; k += 16) {
    const l = d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114,
      hi = Math.max(d[k], d[k + 1], d[k + 2]),
      s = hi ? (hi - Math.min(d[k], d[k + 1], d[k + 2])) / hi : 0;
    L.push(l);
    S.push(s);
    if (s > 0.5 && l > 40) hot++;
  }
  L.sort((a, b) => a - b);
  S.sort((a, b) => a - b);
  const at = (a: number[], p: number) => a[Math.floor((a.length - 1) * p)];
  return `L ${at(L, 0.02).toFixed(0)}/${at(L, 0.5).toFixed(0)}/${at(L, 0.98).toFixed(0)}  sat ${at(S, 0.5).toFixed(2)}  hot ${((hot / L.length) * 100).toFixed(1)}%`;
}
const canvas = (w: number, h: number, ink = '#14110f') => {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = ink;
  c.fillRect(0, 0, w, h);
  return { el, c };
};
const book = async (region: string): Promise<Book> => (await import(/* @vite-ignore */ `/tools/underloom/kits/${region}.ts`)).default;

/** Every view of a region's stand-in rooms. `thumb` adds a row 200 px wide: would you know the place from that? */
export async function rooms(region: string, only?: string, cols = 2, pick?: number[]) {
  const b = await book(region),
    shots: { name: string; room: Demo; view: View }[] = [],
    log: string[] = [];
  for (const [name, room] of Object.entries(b.rooms)) if (!only || only === name) room.views.forEach((view, i) => (!pick || pick.includes(i)) && shots.push({ name: `${name} ${i}`, room, view }));
  cols = Math.min(cols, shots.length);
  const rows = Math.ceil(shots.length / cols),
    { el, c } = canvas(W * cols, (H + 22) * rows);
  c.font = '14px monospace';
  let stage: Stage | null = null,
    made: Demo | null = null;
  for (const [i, s] of shots.entries()) {
    if (made !== s.room) {
      stage?.dispose();
      const first: Palette = palettes[(s.room.palette ?? b.palette) as keyof typeof palettes],
        own = s.room.after ? later(first) : first,
        seen = { ...own, ...own.out },
        p: Palette = s.room.spot ? { ...seen, fogNear: seen.vista?.[0] ?? 16, fogFar: seen.vista?.[1] ?? 330 } : own;
      stage = new Stage(p);
      if (s.room.spot) {
        const o = outside(s.room.spot);
        // Its shaders take corners as world metres and know no matrix, so the corners themselves are moved.
        const by = s.room.spot.map((q, i) => moved[i] - q) as P3;
        // Pieces of it share their corners: each set is moved once.
        const done = new Set<unknown>();
        o.group.traverse((mesh) => {
          const g = (mesh as T.Mesh).geometry,
            at = g?.getAttribute('position');
          if (!at) return;
          if (!done.has(at)) (at as T.BufferAttribute).applyMatrix4(new T.Matrix4().makeTranslation(...by)), (at.needsUpdate = true);
          done.add(at);
          g.boundingSphere?.center.add(new T.Vector3(...by));
          g.boundingBox?.translate(new T.Vector3(...by));
        });
        moved = s.room.spot;
        o.update?.(0, stage.camera, p);
        stage.scene.add(o.group);
      }
      const t = performance.now(),
        shaped = make(p, s.room);
      log.push(`${s.name}: ${said(shaped)} (${(performance.now() - t).toFixed(0)} ms)`);
      stage.take(shaped);
      s.room.live?.(stage.mason, shaped, (f) => stage!.steps.push(f));
      stage.run(2);
      made = s.room;
    }
    const st = stage!,
      v = s.view,
      yaw = v.yaw ?? 0,
      pos = await st.put(v.at, yaw, v.act);
    const herd = await Promise.all((v.with ?? []).map(([k, at, y, act]) => st.animal(k, at, y, act)));
    if (v.free) {
      st.camera.position.set(...v.free[0]);
      st.camera.lookAt(...v.free[1]);
    } else st.behind(pos, yaw, v.pitch ?? 0.2, v.back ?? 5);
    st.run(0.1);
    const x = (i % cols) * W,
      y = Math.floor(i / cols) * (H + 22);
    c.drawImage(st.draw(W, H), x, y);
    const info = gl().info.render,
      text = `${s.name}   ${measure(c, x, y, W, H)}   ${info.calls} draws ${info.triangles} tris`;
    c.fillStyle = '#ddd';
    c.fillText(text, x + 8, y + H + 16);
    log.push(text);
    for (const r of herd) {
      r.node.removeFromParent();
      r.dispose();
    }
  }
  stage?.dispose();
  return { url: el.toDataURL('image/png'), log };
}

/** Each piece on a floor of its region, in its region's light and nearly no fog, with the hero beside it for size. */
export async function pieces(region: string, only?: string[], cols = 4, size = 420) {
  const b = await book(region),
    p: Palette = { ...palettes[b.palette as keyof typeof palettes], fogNear: 40, fogFar: 900, low: { y: -999, color: 0, thickness: 0, soften: 1 } },
    list = Object.entries(b.pieces).filter(([n]) => !only?.length || only.includes(n)),
    log: string[] = [];
  cols = Math.min(cols, list.length);
  const { el, c } = canvas(size * cols, (size * 0.75 + 34) * Math.ceil(list.length / cols));
  // Small things need daylight whatever their home is like: the light is the region's, a stop brighter in the dark ones.
  const dim = (hex: number, to: number) => {
    const k = new T.Color(hex),
      l = k.r * 0.3 + k.g * 0.59 + k.b * 0.11;
    return l < to ? k.multiplyScalar(to / l).getHex() : hex;
  };
  p.ambient = dim(p.ambient, 0.32);
  p.ground = dim(p.ground, 0.14);
  p.sun = dim(p.sun, 0.7);
  p.sunPower = Math.max(p.sunPower, 0.9);
  p.fog = dim(p.fog, 0.1);
  for (const [i, [name, piece]] of list.entries()) {
    const stage = new Stage(p);
    let bare = 0;
    const s = make(p, {
      size: [60, 40, 60],
      open: true,
      shape: (m, r) => {
        piece.draw(m, r);
      },
    });
    bare = s.tris;
    const draws = s.meshes.length;
    const full = make(p, {
      size: [60, 40, 60],
      open: true,
      shape: (m, r) => {
        const f = b.floor ?? { tex: 'slab', tint: 0x9a9488 };
        if (!piece.bare) m.quad([-30, 0, 30], [30, 0, 30], [30, 0, -30], [-30, 0, -30], { ...f, cell: 2.5 });
        piece.draw(m, r);
      },
    });
    stage.take(full);
    stage.run(0.2);
    const box = new T.Box3();
    for (const b of s.meshes) for (let k = 0; k < b.pos.length; k += 3) box.expandByPoint(new T.Vector3(b.pos[k], b.pos[k + 1], b.pos[k + 2]));
    const size3 = box.getSize(new T.Vector3()),
      mid = box.getCenter(new T.Vector3()),
      a = ((piece.turn ?? 28) * Math.PI) / 180,
      e = ((piece.up ?? 14) * Math.PI) / 180,
      far = piece.far ?? Math.max(4, size3.length() * 0.95);
    // Beside it, on the side away from the light.
    if (!piece.bare) await stage.put([box.max.x + 0.7, 0, box.max.z * 0.5], 0.4);
    if (piece.aim !== undefined) mid.y = piece.aim;
    stage.camera.fov = 45;
    stage.camera.position.set(mid.x + Math.sin(a) * Math.cos(e) * far, mid.y + Math.sin(e) * far, mid.z + Math.cos(a) * Math.cos(e) * far);
    if (!piece.bare) stage.camera.position.y = Math.max(0.4, stage.camera.position.y);
    stage.camera.lookAt(mid);
    const x = (i % cols) * size,
      y = Math.floor(i / cols) * (size * 0.75 + 34);
    c.drawImage(stage.draw(size, size * 0.75), x, y);
    c.fillStyle = '#f0e8d8';
    c.font = 'bold 15px monospace';
    c.fillText(name, x + 6, y + size * 0.75 + 14);
    c.fillStyle = '#a89f90';
    c.font = '11px monospace';
    c.fillText(`${piece.size}  ${bare}t ${draws}d`, x + 6, y + size * 0.75 + 28);
    log.push(`${name}: ${size3.toArray().map((v) => v.toFixed(1)).join(' x ')} m, ${bare} triangles, ${draws} draws${s.broken ? ' BROKEN ' + s.broken : ''}`);
    stage.dispose();
  }
  return { url: el.toDataURL('image/png'), log };
}

/** The sheets themselves, flat, twice over each way and in their usual colour. */
export async function paints(region: string, only?: string[], cols = 5) {
  const b = await book(region),
    list = b.paints.filter(([n]) => !only?.length || only.includes(n)),
    S = 300,
    log: string[] = [];
  cols = Math.min(cols, list.length);
  const { el, c } = canvas(S * cols, (S + 22) * Math.ceil(list.length / cols), '#4a5058');
  c.imageSmoothingEnabled = false;
  for (const [i, [name, tint]] of list.entries()) {
    const t0 = performance.now(),
      { data, width: w, height: h } = texture(name).image as { data: Uint8Array; width: number; height: number },
      ms = performance.now() - t0,
      k = new T.Color(tint),
      one = canvas(w, h),
      im = one.c.createImageData(w, h);
    let n = 0,
      sum = 0,
      sq = 0;
    const toS = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
      toL = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = ((h - 1 - y) * w + x) * 4,
          d = (y * w + x) * 4;
        for (let q = 0; q < 3; q++) im.data[d + q] = toS(toL(data[s + q] / 255) * [k.r, k.g, k.b][q]) * 255;
        im.data[d + 3] = data[s + 3];
        if (data[s + 3] < 128) continue;
        const l = data[s] * 0.299 + data[s + 1] * 0.587 + data[s + 2] * 0.114;
        n++;
        sum += l;
        sq += l * l;
      }
    one.c.clearRect(0, 0, w, h);
    one.c.putImageData(im, 0, 0);
    const x0 = (i % cols) * S,
      y0 = Math.floor(i / cols) * (S + 22),
      m = metres[name],
      reps = m ? 2 : 1,
      z = (S - 6) / Math.max(w, h) / reps;
    for (let v = 0; v < Math.ceil(((S - 6) / h) / z) && v < reps * 4; v++)
      for (let u = 0; u < Math.ceil(((S - 6) / w) / z) && u < reps * 4; u++) {
        c.save();
        c.beginPath();
        c.rect(x0 + 3, y0 + 3, S - 6, S - 6);
        c.clip();
        if (m || (!u && !v)) c.drawImage(one.el, x0 + 3 + u * w * z, y0 + 3 + v * h * z, w * z, h * z);
        c.restore();
      }
    const text = `${name}  ${m ? m + ' m' : 'fitted'}  ${w}x${h}  L${(sum / n).toFixed(0)} ±${Math.sqrt(sq / n - (sum / n) ** 2).toFixed(0)}  ${ms.toFixed(0)}ms`;
    c.fillStyle = '#eee';
    c.font = '12px monospace';
    c.fillText(text, x0 + 5, y0 + S + 14);
    log.push(text);
  }
  return { url: el.toDataURL('image/png'), log };
}
