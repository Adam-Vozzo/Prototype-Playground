/**
 * The three days and what stands in them. Holds the built places, answers "what
 * is under my feet", decides when a shadow touches something, and draws a frame.
 */
import { Box3, CanvasTexture, Frustum, Group, type InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, type Object3D, PerspectiveCamera, PlaneGeometry, Scene, Sphere, Vector3, type ShaderMaterial, type WebGLRenderer } from 'three';
import { createFigure, HEIGHT, RADIUS, type Figure } from './figure';
import { dress, Kit } from './kit';
import { createLand, type Land } from './land';
import { depthOf, mat, packCap, plaster, U, usePalette } from './materials';
import { momentById } from './moments';
import { createSuns, LiveOrb } from './orbs';
import type { Player } from './player';
import type { Save } from './save';
import { createShadowFloors, createShadowMaps, type FloorSource } from './shadows';
import { createSky } from './sky';
import { createTerrain } from './terrain';
import { clock, daylight, hourOf, ROUND, SEA, smooth, SOUTH, sunDir, type Day } from './time';
import type { Builder, Frame, Hull, Lamp, LampSpec, PlaceLive, PlaceSpec, Solid } from './types';

export interface LiveLamp extends Lamp {
  spec: LampSpec;
  color: [number, number, number];
}
interface Built {
  spec: PlaceSpec;
  group: Group;
  live: PlaceLive | null;
  solids: Set<Solid>;
  orbs: LiveOrb[];
  lamps: LiveLamp[];
  caps: { x: number; y: number; z: number; w: number }[];
  hulls: Hull[];
  y: number;
  bound: Sphere;
  /** Everything of it lies within this far of its middle. */
  span: number;
  frame: Frame;
}

export interface WorldEvents {
  /** A sound at a point. */
  sound(name: string, x: number, y: number, z: number, gain?: number, pitch?: number): void;
  say(text: string): void;
  /** One of the thirteen was found. */
  moment(id: string, orb: LiveOrb): void;
  /** First arrival at a place, per day. */
  arrive(spec: PlaceSpec, day: Day): void;
  finish(): void;
  travel(x: number, z: number, yaw: number): void;
}

export interface World {
  scene: Scene;
  camera: PerspectiveCamera;
  land: Land;
  day: Day;
  hour: number;
  figure: Figure;
  places: PlaceSpec[];
  /** Move to a day; builds its places a few per frame. Resolves when all are up. */
  enter(day: Day, x: number, z: number): Promise<void>;
  busy(): number;
  floor(x: number, z: number, max: number): { y: number; on: 'land' | 'solid' | 'shadow' | 'sea'; by?: Solid } | null;
  push(p: Player): void;
  update(p: Player, dt: number, time: number): void;
  render(renderer: WebGLRenderer): void;
  /** Compile every shader this day needs, so that nothing stutters the first time it comes into view. */
  warm(renderer: WebGLRenderer): Promise<unknown>;
  orbs(): LiveOrb[];
  lamps(): LiveLamp[];
  setFlag(flag: string): void;
  /** Days other than the current one will be rebuilt when next entered. */
  stale(): void;
  showSuns(): void;
  onCaught?: () => void;
  /** For tests: every spot (on a grid) within `range` of an orb from which it can be touched. */
  solve(orbId: string, range?: number, step?: number): { x: number; z: number; on: string }[];
  extras: Group;
  /** Things that cast a shadow and have no body. */
  ghosts: Set<Object3D>;
  /** Lamps that belong to no place. */
  loose: LiveLamp[];
  dispose(): void;
}

const tmp = new Vector3(), tmp2 = new Vector3();

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (s: string) => [...s].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261);

export interface WorldOptions {
  places: PlaceSpec[];
  save: Save;
  events: WorldEvents;
  shadowSize: number;
  detail: number;
}

export function createWorld({ places, save, events, shadowSize, detail }: WorldOptions): World {
  const scene = new Scene();
  scene.matrixWorldAutoUpdate = true;
  const camera = new PerspectiveCamera(66, 1, 0.12, 2600);
  camera.rotation.order = 'YXZ';
  const land = createLand(places);
  const terrain = createTerrain(land, places.flatMap((p) => p.pits ?? []), detail);
  const sky = createSky();
  const maps = createShadowMaps(shadowSize, shadowSize > 1024 ? 2 : 3);
  const floors = createShadowFloors();
  const figure = createFigure();
  const suns = createSuns();
  const extras = new Group();
  const ghosts = new Set<Object3D>();
  const root = new Group();
  scene.add(sky, terrain.group, floors.mesh, figure.group, suns.mesh, extras, root);

  const cache = new Map<Day, Map<string, Built>>();
  let built = new Map<string, Built>();
  let queue: PlaceSpec[] = [];
  let settle: (() => void) | null = null;
  const texts: { dispose(): void }[] = [];
  const word = new Map<string, CanvasTexture>();

  function wordTexture(text: string): { tex: CanvasTexture; w: number } {
    const S = 128, c = document.createElement('canvas'), g = c.getContext('2d')!;
    const font = `500 ${S}px Jost, sans-serif`;
    g.font = font;
    (g as unknown as { letterSpacing: string }).letterSpacing = '6px';
    const lines = text.split('\n');
    const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 24;
    c.width = Math.min(4096, w);
    c.height = Math.ceil(S * 1.15 * lines.length + 20);
    g.font = font;
    (g as unknown as { letterSpacing: string }).letterSpacing = '6px';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    lines.forEach((l, i) => g.fillText(l, c.width / 2 + 3, 12 + S * 1.15 * (i + 0.5)));
    let tex = word.get(text);
    if (!tex) {
      tex = new CanvasTexture(c);
      tex.generateMipmaps = true;
      tex.minFilter = LinearMipmapLinearFilter;
      tex.anisotropy = 8;
      word.set(text, tex);
      texts.push(tex);
    }
    return { tex, w: c.width / S };
  }

  function build(spec: PlaceSpec, day: Day): Built {
    const group = new Group();
    const b: Built = {
      spec, group, live: null, solids: new Set(), orbs: [], lamps: [], caps: [], hulls: [], y: land.pads.get(spec.id) ?? land.height(spec.x, spec.z), bound: new Sphere(new Vector3(spec.x, 0, spec.z), spec.r), span: spec.r, frame: {} as Frame,
    };
    const rand = mulberry(seedOf(spec.id) + day * 7919);
    const api: Builder = {
      day, spec, y: b.y,
      ground: (x, z) => land.height(x, z),
      kit: () => new Kit(),
      add(what, material = plaster) {
        if (what instanceof Kit) {
          const at = new Vector3(spec.x, b.y, spec.z);
          const m = new Mesh(what.build(at), material);
          m.position.copy(at);
          group.add(m);
          return m;
        }
        if (material !== plaster && (what as Mesh).isMesh) (what as Mesh).material = material;
        group.add(what);
        return what;
      },
      solid(s) {
        b.solids.add(s);
        return s;
      },
      unsolid: (s) => void b.solids.delete(s),
      orb(o) {
        const orb = new LiveOrb(o, momentById.has(o.id) ? save.found.some((f) => f.id === o.id) : save.flags.includes(o.id));
        b.orbs.push(orb);
        group.add(orb.mesh);
        return orb;
      },
      lamp(l) {
        const [r, g, bl] = [1, 3, 5].map((i) => (parseInt(l.color.slice(i, i + 2), 16) / 255) ** 2.2);
        const lamp: LiveLamp = { pos: new Vector3(l.x, l.y, l.z), power: l.power ?? 1, spec: l, color: [r, g, bl] };
        b.lamps.push(lamp);
        return lamp;
      },
      lampCaster: (x, y, z, height, radius) => void b.caps.push({ x, y, z, w: packCap(height, radius) }),
      caster(h) {
        b.hulls.push(h);
        return h;
      },
      words(text, o) {
        const { tex, w } = wordTexture(text);
        const size = o.size ?? 1.2, lines = text.split('\n').length;
        const g = new PlaneGeometry(w * size, size * (1.15 * lines + 0.16));
        if (o.flat) g.rotateX(-Math.PI / 2);
        const m = mat({
          head: 'uniform sampler2D uWord;',
          uniforms: { uWord: { value: tex } },
          vertex: 'col=vec3(uv,0.);',
          fragment: `alpha=smoothstep(.3,.7,texture(uWord,vC.xy).r);if(alpha<.01)discard;
            {float hh=hourAt(P.x);float ng=1.-smoothstep(4.3,5.6,hh)*(1.-smoothstep(18.6,20.2,hh));
            ${o.ink ? `alb=vec3(${[1, 3, 5].map((i) => ((parseInt(o.ink!.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join(',')});` : 'alb=pal(INK,hh)*mix(.8,1.,ng);'}emi=alb*ng*.55;alpha*=.92;}`,
          transparent: true,
        });
        const mesh = new Mesh(dress(g, '#000000'), m);
        mesh.position.set(o.x, o.y + (o.flat ? 0.03 : 0), o.z);
        mesh.rotation.y = o.rot ?? 0;
        mesh.userData.noShadow = true;
        mesh.renderOrder = 2;
        group.add(mesh);
        return mesh;
      },
      found: (id) => save.found.some((f) => f.id === id),
      has: (f) => save.flags.includes(f),
      set: (f) => world.setFlag(f),
      rand,
      sound: (n, x, y, z, g, p) => events.sound(n, x, y, z, g, p),
      say: (t) => events.say(t),
      travel: (x, z, yaw) => events.travel(x, z, yaw),
      finish: () => events.finish(),
    };
    b.live = spec.build(api) ?? null;
    group.updateMatrixWorld(true);
    const box = new Box3();
    group.traverse((o) => {
      const m = o as Mesh;
      m.frustumCulled = false; // the bend moves things; we cull whole places ourselves
      if (m.isMesh) box.expandByObject(m);
    });
    if (!box.isEmpty()) box.getBoundingSphere(b.bound);
    b.span = b.bound.radius + Math.hypot(b.bound.center.x - spec.x, b.bound.center.z - spec.z);
    return b;
  }

  function wanted(day: Day): PlaceSpec[] {
    return places.filter((p) => {
      if (p.days ? !p.days.includes(day) : day === 3) return false;
      // Tomorrow keeps only what you went to today.
      if (day === 2 && !(p.days?.length === 1) && !save.seen.includes(`1:${p.id}`)) return false;
      return true;
    });
  }

  function drop(day: Day) {
    for (const b of cache.get(day)?.values() ?? []) discard(b);
    cache.delete(day);
  }
  function discard(b: Built) {
    b.group.removeFromParent();
    b.group.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && !b.orbs.some((x) => x.mesh === m)) m.geometry.dispose();
    });
    b.orbs.forEach((o) => o.dispose());
  }

  function finish(spec: PlaceSpec) {
    if (built.has(spec.id)) return;
    const b = build(spec, world.day);
    built.set(spec.id, b);
    root.add(b.group);
  }

  // ---- shadow touching -------------------------------------------------
  /** Distance between the player's upright axis and the line from an orb towards a light. */
  function reachOf(p: Player, at: Vector3, toLight: Vector3, maxT: number): number {
    // Segment axis: (p.x, p.y+r .. p.y+HEIGHT-r, p.z). Ray: at + t*toLight, t in 0..maxT.
    const wx = at.x - p.x, wz = at.z - p.z, a = toLight.x * toLight.x + toLight.z * toLight.z;
    let t = a > 1e-6 ? -(wx * toLight.x + wz * toLight.z) / a : 0;
    t = Math.max(0, Math.min(maxT, t));
    const y = at.y + t * toLight.y, lo = p.y + RADIUS, hi = p.y + HEIGHT - RADIUS;
    const dy = y < lo ? lo - y : y > hi ? y - hi : 0;
    return Math.hypot(wx + t * toLight.x, wz + t * toLight.z, dy);
  }

  function touching(p: Player, o: LiveOrb): number {
    let d = Infinity;
    if (U.uSun.value.y > 0.012) d = reachOf(p, o.pos, U.uSun.value, 62);
    for (const b of built.values())
      for (const l of b.lamps) {
        if (l.power <= 0.05) continue;
        tmp.copy(l.pos).sub(o.pos);
        const len = tmp.length();
        if (len > l.spec.r) continue;
        tmp.divideScalar(len);
        d = Math.min(d, reachOf(p, o.pos, tmp, len * 0.98));
      }
    if (o.spec.byHand !== false) d = Math.min(d, Math.hypot(p.x - o.pos.x, p.z - o.pos.z, Math.max(0, Math.abs(p.y + 1.1 - o.pos.y) - 0.9)) - 0.75);
    return d - o.r;
  }

  const allOrbs = () => [...built.values()].flatMap((b) => b.orbs);
  const allLamps = () => [...built.values()].flatMap((b) => b.lamps).concat(world.loose);

  const frustum = new Frustum(), pm = new Matrix4(), ball = new Sphere();
  const caps = U.uCap.value;
  const look = new Vector3();
  let sinceFlush = 0;
  const wave = { t: -1, x: 0, z: 0 };

  const world: World = {
    scene, camera, land, figure, places, extras, ghosts, loose: [],
    day: save.day,
    hour: 12,
    async enter(day, x, z) {
      for (const b of built.values()) b.group.removeFromParent();
      world.day = land.day = day;
      U.uDay.value = day;
      U.uSeam.value = day === 3 ? 0 : 1;
      // Yesterday curves away like a drop of water; tomorrow curls up into a ring.
      U.uCurl.value = day === 0 ? 1 / 1500 : day === 1 ? 1 / 1900 : day === 2 ? (-2 * Math.PI) / ROUND : 1 / 900;
      U.uFar.value = day === 0 ? 640 : day === 1 ? 700 : day === 2 ? 2100 : 260;
      usePalette(day);
      terrain.setDay(day);
      built = cache.get(day) ?? new Map();
      cache.set(day, built);
      for (const b of built.values()) root.add(b.group);
      queue = wanted(day).filter((s) => !built.has(s.id)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      if (!queue.length) return;
      await new Promise<void>((r) => (settle = r));
    },
    busy: () => queue.length,
    stale() {
      for (const d of [...cache.keys()]) if (d !== world.day) drop(d);
    },
    setFlag(flag) {
      if (save.flags.includes(flag)) return;
      save.flags.push(flag);
      world.stale();
    },
    showSuns() {
      suns.set(save.found.map((f) => ({ x: f.x, y: f.y, z: f.z, born: U.uTime.value - (f.at < 0 ? 0 : 5) })));
    },
    orbs: allOrbs,
    solve(id, range = 40, stepSize = 0.5) {
      const o = allOrbs().find((q) => q.id === id), out: { x: number; z: number; on: string }[] = [];
      if (!o) return out;
      const sun = U.uSun.value, keep = sun.clone();
      const src: FloorSource[] = [...built.values()].filter((b) => b.hulls.length && b.spec.pits).map((b) => ({ y: b.y, pits: b.spec.pits!, hulls: b.hulls }));
      for (let x = o.pos.x - range; x <= o.pos.x + range; x += stepSize) {
        sunDir(hourOf(x), sun);
        floors.update(src, sun, sun.y > 0.012);
        for (let z = o.pos.z - range; z <= o.pos.z + range; z += stepSize) {
          const f = world.floor(x, z, 1e3);
          if (!f || (f.on !== 'shadow' && land.inPit(x, z) && f.y < land.height(x, z) - 2)) continue;
          if (touching({ x, y: f.y, z } as Player, o) < 0.1) out.push({ x, z, on: f.on });
        }
      }
      sun.copy(keep);
      return out;
    },
    lamps: allLamps,
    floor(x, z, max) {
      let y = -Infinity;
      let on: 'land' | 'solid' | 'shadow' | 'sea' = 'land', by: Solid | undefined;
      const pit = land.inPit(x, z);
      if (world.day === 3) y = 0;
      else if (!pit && Math.abs(z) <= SOUTH && (world.day !== 2 || land.kept(x, z) > 0.5)) y = land.height(x, z);
      if (y > max) y = max; // never below the ground itself
      if (world.day === 0 && SEA > y && SEA <= max + 40) {
        y = SEA;
        on = 'sea';
      }
      const s = floors.at(x, z);
      if (s !== null && pit && s <= max && s > y) {
        y = s;
        on = 'shadow';
      }
      for (const b of built.values()) {
        if ((x - b.spec.x) ** 2 + (z - b.spec.z) ** 2 > (b.span + 60) ** 2) continue;
        for (const q of b.solids) {
          let top: number;
          if (q.kind === 'cyl') {
            if ((x - q.x) ** 2 + (z - q.z) ** 2 > q.r * q.r) continue;
            top = q.y1;
          } else {
            const c = Math.cos(q.rot ?? 0), sn = Math.sin(q.rot ?? 0), dx = x - q.x, dz = z - q.z;
            const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
            if (Math.abs(lx) > q.hw || Math.abs(lz) > q.hd) continue;
            top = q.y2 === undefined ? q.y1 : q.y1 + ((q.y2 - q.y1) * (lz + q.hd)) / (2 * q.hd);
          }
          if (top <= max && top > y) {
            y = top;
            on = 'solid';
            by = q;
          }
        }
      }
      return y === -Infinity ? null : { y, on, by };
    },
    push(p) {
      const R = 0.42;
      for (const b of built.values()) {
        if ((p.x - b.spec.x) ** 2 + (p.z - b.spec.z) ** 2 > (b.span + 60) ** 2) continue;
        for (const q of b.solids) {
          if (p.y + 1.9 < q.y0) continue;
          if (q.kind === 'cyl') {
            if (p.y + 0.6 >= q.y1) continue;
            const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
            if (d < q.r + R && d > 1e-4) {
              p.x = q.x + (dx / d) * (q.r + R);
              p.z = q.z + (dz / d) * (q.r + R);
            }
          } else {
            const c = Math.cos(q.rot ?? 0), sn = Math.sin(q.rot ?? 0), dx = p.x - q.x, dz = p.z - q.z;
            let lx = dx * c - dz * sn, lz = dx * sn + dz * c;
            const top = q.y2 === undefined ? q.y1 : q.y1 + ((q.y2 - q.y1) * (Math.max(-q.hd, Math.min(q.hd, lz)) + q.hd)) / (2 * q.hd);
            if (p.y + 0.6 >= top) continue;
            const ox = q.hw + R - Math.abs(lx), oz = q.hd + R - Math.abs(lz);
            if (ox <= 0 || oz <= 0) continue;
            if (ox < oz) lx += Math.sign(lx || 1) * ox;
            else lz += Math.sign(lz || 1) * oz;
            p.x = q.x + lx * c + lz * sn;
            p.z = q.z - lx * sn + lz * c;
          }
        }
      }
    },
    update(p, dt, time) {
      const hour = hourOf(p.x), dHour = Math.abs(hour - world.hour) > 12 ? 0 : hour - world.hour;
      world.hour = hour;
      U.uTime.value = time;
      U.uHour.value = world.day === 3 ? 12 : hour;
      U.uShift.value = world.day === 3 ? 0 : clock.shift;
      sunDir(world.day === 3 ? 9 : hour, U.uSun.value);
      U.uSunOn.value = world.day === 3 ? 1 : daylight(hour);
      if (world.day === 1) {
        // Climb, and the day unrolls: flatter, clearer, and marked with where you have been.
        // Just after arriving the height is not known yet, and one NaN here would stay for good.
        const high = Number.isFinite(p.y) ? smooth(14, 92, p.y - land.height(p.x, p.z)) : U.uHigh.value;
        U.uHigh.value += (high - U.uHigh.value) * Math.min(1, dt * 4);
        U.uCurl.value = (1 - 0.8 * U.uHigh.value) / 1900;
        U.uFar.value = 700 + 1500 * U.uHigh.value;
      } else U.uHigh.value = 0;
      // Build what is still waiting, nearest first.
      if (queue.length) {
        finish(queue.shift()!);
        if (!queue.length) {
          settle?.();
          settle = null;
        }
      }
      for (const b of built.values()) {
        const near = Math.hypot(p.x - b.spec.x, p.z - b.spec.z);
        if (near < b.spec.r && !save.seen.includes(`${world.day}:${b.spec.id}`)) {
          save.seen.push(`${world.day}:${b.spec.id}`);
          if (world.day === 1) land.keep(b.spec.x, b.spec.z, b.spec.r);
          if (!b.spec.quiet) events.arrive(b.spec, world.day);
        }
        if (near < (b.live?.reach ?? b.spec.r + 260)) {
          const f = Object.assign(b.frame, { hour, dHour, time, dt, day: world.day, x: p.x, y: p.y, z: p.z, yaw: p.yaw, still: p.still, near, sun: U.uSun.value });
          b.live?.update?.(f);
          for (const o of b.orbs) {
            if (!o.found) {
              const ok = !o.spec.enabled || o.spec.enabled(f);
              const d = ok ? touching(p, o) : 9;
              o.heat = 1 - smooth(0, 3.2, d);
              o.hold = d < 0.12 && !p.caught ? o.hold + dt : 0;
              if (o.hold > 0.12) {
                o.found = true;
                o.age = 0;
                wave.t = 0;
                wave.x = o.pos.x;
                wave.z = o.pos.z;
                if (momentById.has(o.id)) events.moment(o.id, o);
                else {
                  world.setFlag(o.id);
                  events.sound('switch', o.pos.x, o.pos.y, o.pos.z);
                }
                o.spec.onTouch?.();
              }
            }
            o.update(dt, time);
          }
        }
      }
      if (wave.t >= 0) {
        wave.t += dt;
        U.uWave.value.set(wave.x, wave.z, wave.t * 62, Math.max(0, 1 - wave.t / 6));
        if (wave.t > 6) {
          wave.t = -1;
          U.uWave.value.w = 0;
        }
      }
      // Lamps: the four nearest, and the upright things around them.
      const L = allLamps().filter((l) => l.power > 0.01).map((l) => ({ l, d: l.pos.distanceTo(tmp.set(p.x, p.y, p.z)) - l.spec.r })).sort((a, b) => a.d - b.d);
      for (let i = 0; i < 4; i++) {
        const l = L[i]?.l;
        if (l && L[i].d < 260) {
          U.uLamp.value[i].set(l.pos.x, l.pos.y, l.pos.z, l.spec.r);
          U.uLampC.value[i].set(l.color[0], l.color[1], l.color[2]).multiplyScalar(l.power * 6);
        } else U.uLamp.value[i].w = 0;
      }
      caps[0].set(p.x, p.y, p.z, L.length ? packCap(HEIGHT, RADIUS) : 0);
      let n = 1;
      if (L.length && L[0].d < 60)
        for (const b of built.values()) if (Math.hypot(b.spec.x - p.x, b.spec.z - p.z) < 260) for (const c of b.caps) if (n < 10) caps[n++].set(c.x, c.y, c.z, c.w);
      for (; n < 10; n++) caps[n].w = 0;

      // Shadows you can stand on.
      const src: FloorSource[] = [];
      for (const b of built.values()) if (land.day === 1 && b.hulls.length && b.spec.pits && Math.hypot(b.spec.x - p.x, b.spec.z - p.z) < 420) src.push({ y: b.y, pits: b.spec.pits, hulls: b.hulls });
      floors.update(src, U.uSun.value, U.uSun.value.y > 0.012);

      figure.place(tmp.set(p.x, p.y, p.z), p.yaw, time, Math.min(1, p.pace));
      terrain.update(p.x, p.z);
      sinceFlush += dt;
      if (sinceFlush > 0.6) {
        sinceFlush = 0;
        land.flush();
      }
    },
    warm(renderer) {
      const aside = renderer.extensions.has('KHR_parallel_shader_compile');
      const make = (what: Object3D) => (aside ? renderer.compileAsync(what, camera, scene) : void renderer.compile(what, camera, scene));
      const color = make(scene), swapped: [Mesh, Mesh['material']][] = [];
      scene.traverse((o) => {
        const m = o as Mesh;
        if (m.isMesh && !m.userData.noShadow && (m.material as ShaderMaterial).userData.vertex !== undefined) swapped.push([m, m.material]);
      });
      for (const [m, was] of swapped) m.material = depthOf(was as ShaderMaterial);
      const depth = make(scene), ground = make(terrain.shadow);
      for (const [m, was] of swapped) m.material = was;
      return Promise.all([color, depth, ground]).catch(() => {});
    },
    render(renderer) {
      U.uCam.value.copy(camera.position);
      camera.updateMatrixWorld();
      camera.getWorldDirection(look);
      const px = camera.position.x, pz = camera.position.z;
      // Shadow pass: whatever stands near enough to throw one here.
      const close = [...built.values()].filter((b) => (b.group.visible = Math.hypot(b.bound.center.x - px, b.bound.center.z - pz) - b.bound.radius < 330));
      figure.group.visible = true;
      for (const g of ghosts) g.visible = true;
      tmp2.set(look.x, 0, look.z).normalize();
      tmp.set(px, camera.position.y - 1.7, pz);
      maps.render(renderer, scene, terrain.shadow, tmp, tmp2, (at, right, up, half) => {
        for (const b of close) {
          const c = b.bound.center, r = b.bound.radius * 1.15 + 4 + half;
          const dx = c.x - at.x, dy = c.y - at.y, dz = c.z - at.z;
          b.group.visible = Math.abs(dx * right.x + dy * right.y + dz * right.z) < r && Math.abs(dx * up.x + dy * up.y + dz * up.z) < r;
        }
      });
      figure.group.visible = false;
      for (const g of ghosts) g.visible = false;
      // Colour pass: whatever the bent world puts in view.
      frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const curl = U.uCurl.value, R = 1 / curl;
      for (const b of built.values()) {
        const c = b.bound.center, a = (c.x - px) * curl;
        ball.center.set(px + (R + c.y) * Math.sin(a), (R + c.y) * Math.cos(a) - R - (curl > 0 ? ((c.z - pz) ** 2 * curl) / 2 : 0), c.z);
        ball.radius = b.bound.radius * 1.12 + 2;
        b.group.visible = frustum.intersectsSphere(ball) && ball.center.distanceTo(camera.position) - ball.radius < U.uFar.value * 2.2;
      }
      renderer.render(scene, camera);
    },
    dispose() {
      for (const d of [...cache.keys()]) drop(d);
      // Everything else that was hung in the scene: walkers, fish, litter, the figure.
      scene.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose();
        if (m.material !== plaster) (m.material as ShaderMaterial).dispose();
      });
      terrain.dispose();
      maps.dispose();
      floors.dispose();
      suns.dispose();
      land.tex.dispose();
      land.walked.dispose();
      texts.forEach((t) => t.dispose());
      sky.geometry.dispose();
      (sky.material as ShaderMaterial).dispose();
    },
  };
  return world;
}
