/** The camera, the light, your hand, and the cat between them. */
import {
  DepthTexture, LessEqualCompare, Matrix4, OrthographicCamera, PerspectiveCamera, Quaternion, Scene, UnsignedIntType, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { hapticTick } from '../../lib/haptics';
import { Body, Path, turn, type Way } from './body';
import { Brain, zoneOf, type Touch, type Zone } from './brain';
import { BREEDS, type Breed } from './breeds';
import { CoatPainter } from './coat';
import { loadCat, type CatData } from './data';
import { Face } from './face';
import { Fur, type Uniforms } from './fur';
import { SUN } from './glsl';
import { Groom, type Stroke } from './groom';
import { Rig } from './rig';
import { standoff } from './furniture';
import { groundAt } from './ground';
import { Room } from './room';
import { Skin, type Dent, type Hit } from './skin';
import type { Sound } from './sound';
import catUrl from './cat.bin?url';

const LEVELS = [
  { dpr: 1, shells: 12, guards: 0.35, taps: 6, samples: 0 },
  { dpr: 1.25, shells: 15, guards: 0.5, taps: 8, samples: 2 },
  { dpr: 1.6, shells: 19, guards: 0.75, taps: 11, samples: 4 },
  { dpr: 2, shells: 24, guards: 1, taps: 14, samples: 4 },
];
const CHEST = 5.8;
/** Out of the room through the doorway, and round the corner. */
const DOOR: Way[] = [{ x: 64, z: -140 }, { x: 67, z: -214 }, { x: 80, z: -280 }, { x: 205, z: -290 }];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Steer from a point and heading through waypoints, never turning tighter than a cat can. */
function route(from: Way, heading: number, via: Way[], radius: number): Path {
  const pts: Way[] = [{ ...from }];
  let { x, z } = from, a = heading, bend = 0, i = 0;
  const step = 2.5;
  for (let n = 0; n < 700 && i < via.length; n++) {
    const last = i === via.length - 1, dx = via[i].x - x, dz = via[i].z - z, d = Math.hypot(dx, dz);
    if (d < (last ? step : 16) || (last && d < 14 && dx * Math.sin(a) + dz * Math.cos(a) < 0)) { i++; continue; }
    const want = clamp(turn(Math.atan2(dx, dz) - a) / Math.max(step, d * 0.35), -1 / radius, 1 / radius);
    bend += clamp(want - bend, -0.028, 0.028);
    a += bend * step;
    x += Math.sin(a) * step;
    z += Math.cos(a) * step;
    pts.push({ x, z });
  }
  return new Path(pts, 3);
}

/** An easy walking pace, cm/s. Big placid cats amble; wiry ones step out a bit more. */
const stroll = (b: Breed) => (58 + b.mood.nerves * 16) * Math.sqrt(b.size);

interface Finger { x: number; y: number }

export interface StageEvents {
  /** How many pixels down the left of the screen are under the controls. */
  covered(): number;
  /** A cat has set off, or a new one has sat down. */
  arrived(b: Breed): void;
  touched(): void;
  lost(): void;
}

export class Stage {
  readonly canvas: HTMLCanvasElement;
  readonly brain: Brain;
  readonly body: Body;
  breed: Breed = BREEDS[0];
  state: 'here' | 'rising' | 'leaving' | 'entering' = 'here';
  private pending: Breed | null = null;

  private gl: WebGLRenderer;
  private cam = new PerspectiveCamera(30, 1, 2, 1500);
  private rig: Rig;
  private skin: Skin;
  private fur: Fur;
  private coat: CoatPainter;
  private groom: Groom;
  private face: Face;
  private scene = new Scene();
  private castScene = new Scene();
  private shadow: WebGLRenderTarget;
  private sunCam = new OrthographicCamera(-44, 44, 44, -44, 1, 220);
  private placeM = new Matrix4();
  private toCat = new Matrix4();
  private level: number;
  private locked: boolean;
  private raf = 0;
  private last = 0;
  private slow = 0;
  private fast = 0;
  private warm = 0;
  private time = 0;

  // camera
  yaw = 0.42;
  pitch = 0.16;
  dist = 80;
  private wish = { yaw: 0.42, pitch: 0.16, dist: 80 };
  private spin = { yaw: 0, pitch: 0 };
  private anchor = new Vector3(0, 15, 0);
  private director: { yaw: number; back: number } | null = null;

  // hand
  private pointers = new Map<number, Finger>();
  private mode: 'none' | 'pet' | 'orbit' | 'pinch' = 'none';
  private finger: Finger = { x: 0, y: 0 };
  private fingerWas: Finger = { x: 0, y: 0 };
  private downAt = { x: 0, y: 0, t: 0 };
  private span = 0;
  private hit: Hit | null = null;
  private held = 0;
  private speed = 0;
  private along = 0;
  private drag = new Vector3();
  private press = 0;
  private hover: { x: number; y: number; t: number } | null = null;
  private keyStroke = -1;
  private stroke: Stroke = { from: new Vector3(), to: new Vector3(), normal: new Vector3(), dir: new Vector3(), radius: 1.6, strength: 0, press: 0 };
  private buzz = 0;

  private life = new AbortController();

  static async create(root: HTMLElement, signal: AbortSignal, sound: Sound, events: StageEvents, first: Breed): Promise<Stage> {
    const shared: Uniforms = { uShadow: { value: null }, uShadowMat: { value: new Matrix4() }, uSun: { value: 1 }, uPixel: { value: 0.001 }, uTime: { value: 0 } };
    const [data, room] = await Promise.all([loadCat(catUrl, signal), Room.load(shared, signal)]);
    if (signal.aborted) {
      room.dispose();
      throw new DOMException('Left before the cat arrived', 'AbortError');
    }
    return new Stage(root, signal, sound, events, first, data, room, shared);
  }

  private constructor(private root: HTMLElement, outer: AbortSignal, private sound: Sound, private events: StageEvents, first: Breed, private data: CatData, private room: Room, private shared: Uniforms) {
    const signal = this.life.signal;
    outer.addEventListener('abort', () => this.life.abort(), { once: true, signal });
    this.canvas = document.createElement('canvas');
    // an opaque canvas, or the soft edges of the fur would let the page show through
    const context = this.canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance' });
    if (!context) throw new Error('WebGL 2 is not available');
    this.gl = new WebGLRenderer({ canvas: this.canvas, context, antialias: true });
    this.canvas.className = 'ptc-canvas';
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'application');
    this.canvas.setAttribute('aria-label', 'The cat. Hold Space to stroke it, use the arrow keys to look around, plus and minus to zoom.');
    root.prepend(this.canvas);

    this.rig = new Rig(data);
    this.skin = new Skin(data, this.rig);
    this.shadow = new WebGLRenderTarget(1024, 1024, { depthTexture: new DepthTexture(1024, 1024, UnsignedIntType) });
    this.shadow.depthTexture!.compareFunction = LessEqualCompare;
    shared.uShadow.value = this.shadow.depthTexture;
    const furU: Uniforms = { ...shared, uGroom: { value: null } };
    this.fur = new Fur(data, this.skin, furU, { tip: null as never, root: null as never }, matchMedia('(pointer: coarse)').matches ? 48000 : 64000);
    this.coat = new CoatPainter(this.fur.geometry, data);
    this.fur.uniforms.uTip.value = this.coat.target.textures[0];
    this.fur.uniforms.uRoot.value = this.coat.target.textures[1];
    this.groom = new Groom(this.skin, this.fur.geometry, data.uvAspect);
    this.face = new Face(data, this.rig, this.skin, shared);
    this.scene.add(this.fur.shells, this.fur.guards, this.face.group);
    this.castScene.add(this.fur.caster);

    this.body = new Body(data);
    this.brain = new Brain(this.body);
    this.brain.face = (x, y, z, out) => {
      const { rig } = this, h = rig.id.head, k = this.skin.headScale, [jx, jy, jz] = rig.J.subarray(h * 3, h * 3 + 3);
      return rig.point(h, jx + (x - jx) * k, jy + (y - jy) * k, jz + (z - jz) * k, out);
    };
    this.body.onStep = (v) => sound.step(v);
    this.brain.say = (v, len) => sound.say(v, len, this.breed.mood.pitch, this.near);
    this.brain.onHuff = () => this.circle();

    const q = new URLSearchParams(location.hash.split('?')[1] ?? '').get('quality');
    this.locked = q !== null && LEVELS[Number(q)] !== undefined;
    this.level = this.locked ? Number(q) : matchMedia('(pointer: coarse)').matches ? 2 : 3;

    this.dress(first);
    this.brain.become(first);
    this.body.set('sit');
    this.resize();
    this.frameUp();
    this.input();
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(root);
    signal.addEventListener('abort', () => ro.disconnect(), { once: true });
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(this.raf); events.lost(); }, { signal });
    document.addEventListener('visibilitychange', () => { this.last = 0; sound.pause(document.hidden); }, { signal });
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  private get still() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  /** 0…1, how close the ear is to the purr. */
  private get near() {
    return 0.45 + 0.55 * ss(120, 30, this.reach);
  }
  /** Nose to nose, for anyone who can't pinch or scroll. */
  closeUp(on: boolean) {
    this.takeOver();
    this.wish.dist = on ? this.view.near : this.view.far;
  }
  get isClose() {
    return this.wish.dist < (this.view.near + this.view.far) / 2;
  }
  /** Distances that fit the whole cat, just its face, or a cat striding past side-on, in what the controls leave free. */
  private view = { near: 34, far: 74, stride: 74 };
  /** How many pixels of the left side are under the list of cats, and how far the picture has moved over. */
  private covered = 0;
  private shift = -1;
  /** How far back the camera really stands once the furniture's been allowed for. */
  private reach = 74;
  /** The default view, framed for the shape of the screen. */
  private frameUp() {
    this.yaw = this.wish.yaw = 0.42;
    this.pitch = this.wish.pitch = 0.13;
    this.dist = this.wish.dist = this.view.far;
  }

  // ------------------------------------------------------------------ cats

  private dress(b: Breed) {
    this.breed = b;
    this.body.size = b.size;
    this.skin.shape(b.shape, b.head, b.ears);
    this.coat.paint(this.gl, b);
    this.fur.breed(b);
    this.face.breed(b);
    this.groom.reset(this.gl);
    this.brain.extra.tail = b.tail;
  }

  /** See this cat off and let another one in. */
  swap(b: Breed) {
    if (b.id === this.breed.id && !this.pending && this.state !== 'leaving') return;
    this.pending = b;
    if (this.state !== 'here' || this.body.walking) return;
    this.leave();
  }

  private leave() {
    this.state = 'rising';
    this.brain.joy *= 0.3;
    this.brain.anger = 0;
    this.body.go('stand', 0.8);
    this.letGo();
    // turn no further than it takes to see the door, stay clear of the armchair, and step back only a little
    const from = turn(this.yaw), to = clamp(from, -0.05, 0.16);
    if (!this.still) this.director = { yaw: this.yaw + turn(to - from), back: this.wish.dist };
  }

  private depart() {
    this.state = 'leaving';
    this.brain.leaving = true;
    const { body, breed } = this, s = breed.size;
    const from = { x: body.x + Math.sin(body.heading) * CHEST * s, z: body.z + Math.cos(body.heading) * CHEST * s };
    // nearly always a saunter; only a nervous cat makes a dash for it
    const bolt = Math.random() < (breed.mood.nerves - 0.55) * 0.5;
    body.follow(route(from, body.heading, DOOR, 14 * s), bolt ? 150 : stroll(breed), false, () => this.arriveNext());
    this.lookBack = !bolt && Math.random() < 0.6;
    if (!bolt && Math.random() < 0.3) this.brain.speak('mew');
  }
  /** One glance over the shoulder from the doorway, then gone. */
  private lookBack = false;

  private arriveNext() {
    const b = this.pending ?? this.breed;
    this.pending = null;
    this.dress(b);
    this.brain.become(b);
    this.state = 'entering';
    this.brain.leaving = false;
    const s = b.size, start = { x: 178, z: -290 };
    this.body.place(start.x + CHEST * s, start.z, -Math.PI / 2);
    // come in, and sit down facing whoever's watching
    const a = clamp(turn(this.director?.yaw ?? this.yaw), -1.1, 1.1) * 0.85, end = { x: Math.sin(a) * CHEST * s, z: Math.cos(a) * CHEST * s };
    const via = [{ x: 82, z: -286 }, { x: 67, z: -214 }, { x: 62, z: -140 }, { x: end.x - Math.sin(a) * 44, z: end.z - Math.cos(a) * 44 }, end];
    this.body.follow(route(start, -Math.PI / 2, via, 15 * s), stroll(b), true, () => {
      this.state = 'here';
      this.events.arrived(b);
      if (this.director) { this.wish.dist = Math.min(this.director.back, this.view.far * 1.15); this.director = null; }
      if (this.pending && this.pending.id !== b.id) this.leave();
      else {
        this.pending = null;
        this.body.go('sit', 0.85);
        if (Math.random() < 0.3 + b.mood.chatty * 0.4) this.brain.speak(Math.random() < 0.5 ? 'trill' : 'meow');
      }
    });
  }

  /** Too much: a turn about the rug to think it over. */
  private async circle() {
    if (this.state !== 'here') return;
    this.body.go('stand', 1.1);
    this.wander = true;
  }
  private wander = false;

  private loop() {
    this.wander = false;
    const { body } = this, s = body.size, h = body.heading, side = Math.random() < 0.5 ? 1 : -1;
    const from = { x: body.x + Math.sin(h) * CHEST * s, z: body.z + Math.cos(h) * CHEST * s };
    const a = clamp(turn(this.yaw), -1.2, 1.2), end = { x: Math.sin(a) * CHEST * s, z: Math.cos(a) * CHEST * s };
    const at = (f: number, r: number): Way => ({ x: from.x + Math.sin(h) * f + Math.cos(h) * r * side, z: from.z + Math.cos(h) * f - Math.sin(h) * r * side });
    const via = [at(16, 14), at(4, 42), at(-34, 40), { x: end.x - Math.sin(a) * 40, z: end.z - Math.cos(a) * 40 }, end];
    body.follow(route(from, h, via, 13 * s), stroll(this.breed), true, () => this.body.go(Math.random() < 0.6 ? 'sit' : 'loaf'));
  }

  // ------------------------------------------------------------------ input

  private input() {
    const { canvas } = this, { signal } = this.life, o = { signal };
    const at = (e: PointerEvent | WheelEvent): Finger => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 };
    };
    const spread = () => {
      const [a, b] = [...this.pointers.values()], k = this.cam.aspect;
      return { d: Math.hypot((a.x - b.x) * k, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    let mid = { x: 0, y: 0 };
    canvas.addEventListener('pointerdown', (e) => {
      this.sound.wake();
      if (this.pointers.size >= 2) return;
      canvas.setPointerCapture(e.pointerId);
      const p = at(e);
      this.pointers.set(e.pointerId, p);
      this.spin.yaw = this.spin.pitch = 0;
      if (this.pointers.size === 2) {
        this.letGo();
        this.mode = 'pinch';
        const s = spread();
        this.span = s.d;
        mid = s;
        this.takeOver();
        return;
      }
      const hit = e.button === 0 && this.state === 'here' ? this.pick(p) : null;
      if (hit) {
        this.mode = 'pet';
        this.finger = p;
        this.fingerWas = { ...p };
        this.hit = null;
        this.held = 0;
        this.press = 0.5;
        this.downAt = { ...p, t: performance.now() };
        this.events.touched();
        hapticTick();
      } else {
        this.mode = 'orbit';
        this.takeOver();
      }
      canvas.classList.toggle('is-orbiting', this.mode === 'orbit');
      canvas.classList.toggle('is-petting', this.mode === 'pet');
    }, o);
    canvas.addEventListener('pointermove', (e) => {
      const p = at(e), was = this.pointers.get(e.pointerId);
      if (!was) {
        if (e.pointerType === 'mouse') this.hover = { ...p, t: this.time };
        return;
      }
      this.pointers.set(e.pointerId, p);
      if (this.mode === 'pet') this.finger = p;
      else if (this.mode === 'orbit') this.orbit(p.x - was.x, p.y - was.y);
      else if (this.mode === 'pinch' && this.pointers.size === 2) {
        const s = spread();
        this.zoom(this.span / Math.max(0.02, s.d));
        this.orbit((s.x - mid.x) * 0.8, (s.y - mid.y) * 0.8);
        this.span = s.d;
        mid = s;
      }
    }, o);
    const up = (e: PointerEvent) => {
      if (!this.pointers.delete(e.pointerId)) return;
      if (this.mode === 'pet') {
        const quick = performance.now() - this.downAt.t < 230 && Math.hypot(this.finger.x - this.downAt.x, this.finger.y - this.downAt.y) < 0.05;
        const hit = this.hit ?? this.pick(this.finger);
        if (quick && hit && e.type === 'pointerup') {
          this.brain.pat(zoneOf(hit, this.isEar(hit)));
          this.patAt = { hit, t: 0 };
        }
        this.letGo();
      }
      // one finger left after a pinch carries on looking around
      this.mode = this.pointers.size ? 'orbit' : 'none';
      canvas.classList.remove('is-orbiting', 'is-petting');
    };
    canvas.addEventListener('pointerup', up, o);
    canvas.addEventListener('pointercancel', up, o);
    canvas.addEventListener('pointerleave', () => (this.hover = null), o);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), o);
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.takeOver();
      this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -120, 120) * 0.0016));
    }, { signal, passive: false });
    canvas.addEventListener('keydown', (e) => {
      const turnBy = 0.09;
      if (e.key === 'ArrowLeft') this.wish.yaw -= turnBy;
      else if (e.key === 'ArrowRight') this.wish.yaw += turnBy;
      else if (e.key === 'ArrowUp') this.wish.pitch = clamp(this.wish.pitch + turnBy, -0.05, 1.35);
      else if (e.key === 'ArrowDown') this.wish.pitch = clamp(this.wish.pitch - turnBy, -0.05, 1.35);
      else if (e.key === '+' || e.key === '=') this.zoom(0.9);
      else if (e.key === '-') this.zoom(1.1);
      else if (e.key === ' ' || e.key === 'Enter') {
        this.sound.wake();
        if (this.keyStroke < 0 && this.state === 'here') { this.keyStroke = 0; this.events.touched(); }
      } else return;
      if (e.key !== ' ' && e.key !== 'Enter') this.takeOver();
      e.preventDefault();
    }, o);
    const stop = () => { if (this.keyStroke >= 0) { this.keyStroke = -1; this.letGo(); } };
    canvas.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }, o);
    canvas.addEventListener('blur', stop, o);
  }
  private patAt: { hit: Hit; t: number } | null = null;

  private takeOver() {
    if (this.director) { this.wish.dist = this.dist; this.wish.yaw = this.yaw; this.director = null; }
  }
  private orbit(dx: number, dy: number) {
    const k = Math.min(1.6, Math.max(0.75, this.cam.aspect));
    this.wish.yaw -= dx * 1.9 * k;
    this.wish.pitch = clamp(this.wish.pitch - dy * 1.25, -0.05, 1.35);
    this.spin.yaw = -dx * 1.9 * k;
    this.spin.pitch = -dy * 1.25;
  }
  private zoom(f: number) {
    // start from where the camera is, not from where it would be if the armchair weren't there
    const from = f < 1 ? Math.min(this.wish.dist, this.reach) : this.wish.dist;
    this.wish.dist = clamp(from * f, 17, 150);
  }
  private letGo() {
    this.hit = null;
    this.held = 0;
    this.speed = 0;
  }
  private isEar(h: Hit) {
    return this.data.kind[h.vertex * 4 + 3] > 40;
  }

  private ray(p: Finger, o: Vector3, d: Vector3) {
    o.setFromMatrixPosition(this.cam.matrixWorld).applyMatrix4(this.toCat);
    d.set(p.x, p.y, 0.5).unproject(this.cam).applyMatrix4(this.toCat).sub(o).normalize();
  }
  private pick(p: Finger): Hit | null {
    const o = new Vector3(), d = new Vector3();
    this.ray(p, o, d);
    return this.skin.cast(o, d, 0.35) ?? this.skin.cast(o, d, 1.3);
  }

  // ------------------------------------------------------------------ hand

  /** Move the hand over the cat for this frame: comb the fur, dent the flesh. */
  private hand(dt: number): { touch: Touch | null; zone: Zone | null; dents: Dent[] } {
    const dents: Dent[] = [], petting = this.mode === 'pet' || this.keyStroke >= 0;
    const radius = clamp(this.reach * 0.026, 0.95, 2.3);
    this.press += ((petting && this.hit ? 1 : 0) - this.press) * (1 - Math.exp(-dt * 14));
    this.drag.multiplyScalar(Math.exp(-dt * 7));
    let combed = false;
    const comb = (from: Hit, to: Hit, time: number) => {
      const s = this.stroke;
      s.from.set(from.x, from.y, from.z);
      s.to.set(to.x, to.y, to.z);
      s.normal.set(to.nx, to.ny, to.nz);
      s.dir.subVectors(s.to, s.from);
      s.dir.addScaledVector(s.normal, -s.dir.dot(s.normal));
      const far = s.dir.length();
      if (far > 0.02) s.dir.divideScalar(far);
      else s.dir.set(0, 0, 0);
      s.radius = radius * 1.5;
      s.strength = far > 0.02 ? clamp(far / (radius * 0.55), 0.12, 0.92) : 0.10;
      s.press = 0.75;
      this.groom.step(this.gl, time, s);
      combed = true;
      return far;
    };

    let zone: Zone | null = null;
    if (petting && this.state === 'here') {
      const steps: Finger[] = [];
      if (this.keyStroke < 0) {
        const px = Math.hypot((this.finger.x - this.fingerWas.x) * this.cam.aspect, this.finger.y - this.fingerWas.y);
        const n = clamp(Math.ceil(px / 0.05), 1, 4);
        for (let i = 1; i <= n; i++) steps.push({ x: this.fingerWas.x + ((this.finger.x - this.fingerWas.x) * i) / n, y: this.fingerWas.y + ((this.finger.y - this.fingerWas.y) * i) / n });
        this.fingerWas = { ...this.finger };
      }
      let moved = 0, dirX = 0, dirY = 0, dirZ = 0, first = true;
      const walk = (h: Hit | null) => {
        if (h && this.hit && Math.hypot(h.x - this.hit.x, h.y - this.hit.y, h.z - this.hit.z) < 7) {
          moved += comb(this.hit, h, first ? dt : 0);
          dirX += this.stroke.dir.x; dirY += this.stroke.dir.y; dirZ += this.stroke.dir.z;
          this.drag.addScaledVector(this.stroke.dir, Math.min(0.5, moved * 0.22));
        } else if (h) comb(h, h, first ? dt : 0);
        this.hit = h;
        first = false;
      };
      if (this.keyStroke >= 0) walk(this.autoStroke(dt));
      else for (const s of steps) walk(this.pick(s));
      if (this.hit) {
        const h = this.hit, l = Math.hypot(dirX, dirY, dirZ);
        this.held += dt;
        zone = zoneOf(h, this.isEar(h));
        const v = moved / Math.max(dt, 0.004);
        this.speed += (v - this.speed) * (1 - Math.exp(-dt * 10));
        if (l > 0.01) {
          const lie = this.skin.lie(h.vertex);
          const a = (dirX * lie[0] + dirY * lie[1] + dirZ * lie[2]) / l;
          this.along += (a - this.along) * (1 - Math.exp(-dt * 12));
        }
      } else this.speed *= 0.8;
    }
    if (this.drag.length() > 0.8) this.drag.setLength(0.8);
    if (this.hit && this.press > 0.02) {
      const h = this.hit, soft = zone === 'forehead' || zone === 'nose' || zone === 'ear' || zone === 'paw' ? 0.28 : zone === 'belly' || zone === 'neck' || zone === 'cheek' ? 0.95 : 0.65;
      dents.push({ x: h.x, y: h.y, z: h.z, nx: h.nx, ny: h.ny, nz: h.nz, radius: radius * 1.1, depth: soft * this.press, sx: this.drag.x * soft, sy: this.drag.y * soft, sz: this.drag.z * soft });
    }
    if (this.patAt) {
      const { hit: h } = this.patAt;
      this.patAt.t += dt;
      const k = Math.sin(Math.min(1, this.patAt.t / 0.28) * Math.PI);
      dents.push({ x: h.x, y: h.y, z: h.z, nx: h.nx, ny: h.ny, nz: h.nz, radius: radius * 1.6, depth: k * 0.7, sx: 0, sy: 0, sz: 0 });
      if (this.patAt.t > 0.28) this.patAt = null;
    }
    if (!combed) this.groom.step(this.gl, dt, null);
    return { touch: this.hit && zone ? { hit: this.hit, speed: this.speed, along: this.along, held: this.held } : null, zone, dents };
  }

  /** Space bar: a hand that strokes from brow to tail, over and over. */
  private autoStroke(dt: number): Hit | null {
    this.keyStroke = (this.keyStroke + dt / 2.6) % 1;
    const u = clamp(this.keyStroke / 0.82, 0, 1);
    if (this.keyStroke > 0.86) return null;
    const { rig } = this, chain: [string, number, number, number][] = [['head', 0, 31.6, 19.6], ['neck1', 0, 28, 14], ['chest', 0, 26, 6], ['lumbar', 0, 26, -4], ['pelvis', 0, 26, -11]];
    const f = u * (chain.length - 1), i = Math.min(chain.length - 2, Math.floor(f)), a = new Vector3(), b = new Vector3();
    rig.point(rig.id[chain[i][0]], chain[i][1], chain[i][2], chain[i][3], a);
    rig.point(rig.id[chain[i + 1][0]], chain[i + 1][1], chain[i + 1][2], chain[i + 1][3], b);
    a.lerp(b, f - i);
    const back = new Vector3().setFromMatrixPosition(this.cam.matrixWorld).applyMatrix4(this.toCat).sub(a).normalize().multiplyScalar(0.35).add(new Vector3(0, 1, 0)).normalize();
    return this.skin.cast(a.clone().addScaledVector(back, 20), back.negate(), 0.35);
  }

  // ------------------------------------------------------------------ every frame

  private tick = (now: number) => {
    if (this.life.signal.aborted) return;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden) return;
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    this.step(clamp(raw, 0.001, 0.05));
    this.adapt(raw);
  };

  step(dt: number) {
    this.time += dt;
    this.shared.uTime.value = this.time;
    const { body, brain, rig, skin } = this;

    if (this.state === 'rising' && body.settled) this.depart();
    if (this.wander && body.settled && this.state === 'here') this.loop();
    if (this.lookBack && this.state === 'leaving' && body.z < -226 && Math.sin(body.heading) > 0.3) {
      this.lookBack = false;
      body.pause(1.6);
      this.brain.regard(1.7);
    }
    body.update(dt);
    this.placeCat();
    const { touch, zone, dents } = this.hand(dt);

    const eye = new Vector3().setFromMatrixPosition(this.cam.matrixWorld).applyMatrix4(this.toCat);
    let pointer: Vector3 | null = null;
    if (this.hover && this.time - this.hover.t < 2.5) {
      const o = new Vector3(), d = new Vector3();
      this.ray(this.hover, o, d);
      pointer = o.addScaledVector(d, (this.dist / body.size) * 0.55);
    }
    brain.update(dt, touch, zone, eye, pointer, this.still);
    rig.solve(brain.pose, brain.extra);
    const head = rig.id.head * 3;
    const hv = new Vector3();
    rig.point(rig.id.head, 0, 29.5, 20.5, hv);
    brain.head(hv.x, hv.y, hv.z);
    const hum = brain.purr * 0.022 * Math.sin(this.time * 157) * (this.still ? 0 : 1);
    skin.update(Object.entries(body.mix) as [string, number][], brain.blinkL, brain.blinkR, brain.breath, hum, dents, brain.habits.raised);
    void head;

    const lag = this.fur.uniforms.uLag.value as Vector4;
    const ease = 1 - Math.exp(-dt * 9);
    lag.x += (0 - lag.x) * ease;
    lag.y += ((body.walking ? Math.sin(body.phase * 12.57) * 0.07 : 0) - lag.y) * ease;
    lag.z += (-Math.min(0.45, body.speed * 0.0022) - lag.z) * ease;
    lag.w = this.fur.droop;
    this.fur.uniforms.uGroom.value = this.groom.texture;
    this.fur.place(this.placeM);
    this.face.pupil = brain.pupil;
    this.face.look.copy(brain.look);
    this.face.sway.set(brain.anger * -0.4 + (touch && zone === 'cheek' ? 0.12 : 0), Math.sin(this.time * 1.7) * 0.03, 0, 0);
    this.face.update(this.placeM, brain.blinkL, brain.blinkR, brain.jaw);

    this.camera(dt);
    this.shade();
    this.draw();

    this.sound.update(brain.purr, this.breed.mood.pitch, touch ? clamp(this.speed / 45, 0, 1) : 0, this.near);
    // feel the purr through the phone while a finger's on the cat
    this.buzz -= dt;
    if (touch && brain.purr > 0.3 && this.buzz < 0 && this.sound.on && typeof navigator.vibrate === 'function' && this.mode === 'pet') {
      this.buzz = 0.4;
      navigator.vibrate(Array.from({ length: 20 }, (_, i) => (i % 2 ? 30 - Math.round(brain.purr * 6) : 10)));
    }
  }

  private placeCat() {
    const { body } = this;
    this.placeM.compose(new Vector3(body.x, groundAt(body.x, body.z), body.z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), body.heading), new Vector3(body.size, body.size, body.size));
    this.toCat.copy(this.placeM).invert();
  }

  private camera(dt: number) {
    const { rig, wish, spin, cam } = this;
    if (this.mode !== 'orbit' && this.mode !== 'pinch') {
      const k = Math.exp(-dt * 5);
      wish.yaw += spin.yaw * dt * 14;
      wish.pitch = clamp(wish.pitch + spin.pitch * dt * 14, -0.05, 1.35);
      spin.yaw *= k;
      spin.pitch *= k;
    }
    const d = this.director;
    if (d) {
      const k = 1 - Math.exp(-dt * 1.7);
      wish.yaw += (d.yaw - wish.yaw) * k;
      const { far, stride } = this.view;
      wish.dist += (Math.max(stride, far * 1.15, Math.min(d.back, far * 1.4)) - wish.dist) * k;
      wish.pitch += (0.2 - wish.pitch) * k;
    }
    const e = 1 - Math.exp(-dt * 13);
    this.yaw += (wish.yaw - this.yaw) * e;
    this.pitch += (wish.pitch - this.pitch) * e;
    this.dist += (wish.dist - this.dist) * e;

    // look at the middle of the cat from afar, and at its face close up
    const h = new Vector3(), c = new Vector3(), p = new Vector3();
    rig.point(rig.id.head, 0, 29.2, 20, h);
    rig.point(rig.id.chest, 0, 21, 5, c);
    rig.point(rig.id.pelvis, 0, 21, -10, p);
    const close = ss(this.view.far * 1.08, this.view.near, this.reach);
    const T = c.lerp(p, 0.35).lerp(h, 0.34 + 0.6 * close).applyMatrix4(this.placeM);
    const away = this.state === 'here' ? 1 : 0.9;
    T.x *= away;
    T.z *= away;
    if (this.state !== 'here') {
      // a cat round the corner can't be seen, so watch the doorway it went through
      T.x = Math.min(T.x, lerp(66, 110, ss(-205, -150, T.z)));
      T.z = Math.max(T.z, -235);
    }
    T.y = Math.max(T.y, 9);
    this.anchor.lerp(T, 1 - Math.exp(-dt * (this.state === 'here' ? 2.6 : 5)));
    const cp = Math.cos(this.pitch), a = this.anchor, r = (this.reach = standoff(a.x, a.y, a.z, this.yaw, this.pitch, this.dist));
    cam.position.set(a.x + Math.sin(this.yaw) * cp * r, a.y + Math.sin(this.pitch) * r, a.z + Math.cos(this.yaw) * cp * r);
    cam.position.set(clamp(cam.position.x, -212, 212), clamp(cam.position.y, 4, 236), clamp(cam.position.z, -116, 172));
    cam.lookAt(a);
    cam.updateMatrixWorld();
    // keep the cat in the middle of what the list leaves free
    if (this.shift !== this.covered) {
      const to = this.covered, near = this.shift < 0 || this.still || Math.abs(to - this.shift) < 0.3;
      this.shift = near ? to : this.shift + (to - this.shift) * (1 - Math.exp(-dt * 9));
      this.aim();
    }
  }
  private aim() {
    const w = Math.max(1, this.root.clientWidth), h = Math.max(1, this.root.clientHeight);
    this.cam.setViewOffset(w, h, Math.max(0, this.shift) * -0.5, h * 0.03, w, h);
  }

  private shade() {
    const { rig, sunCam, room, body } = this;
    const centre = new Vector3(body.x, 14 + groundAt(body.x, body.z), body.z);
    sunCam.position.set(...SUN).multiplyScalar(95).add(centre);
    sunCam.lookAt(centre);
    sunCam.updateMatrixWorld();
    (this.shared.uShadowMat.value as Matrix4).multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
    const ball = (i: number, bone: string, r: number, dy = 0) => {
      const b = rig.id[bone] * 3, v = new Vector3(rig.X[b], rig.X[b + 1] + dy, rig.X[b + 2]).applyMatrix4(this.placeM);
      room.blobs[i].set(v.x, v.y, v.z, r * body.size);
    };
    ball(0, 'pelvis', 5.4, -1); ball(1, 'thorax', 5.0, -3); ball(2, 'chest', 5.2, -3); ball(3, 'head', 4.2);
    ball(4, 'toeFL', 1.9); ball(5, 'toeFR', 1.9); ball(6, 'toeHL', 2.0); ball(7, 'toeHR', 2.0); ball(8, 'tail3', 1.6); ball(9, 'tail7', 1.4);
  }

  private draw() {
    const { gl, cam } = this;
    gl.autoClear = true;
    gl.setRenderTarget(this.shadow);
    gl.clear();
    gl.render(this.castScene, this.sunCam);
    this.room.render(gl, cam, this.focus());
    gl.autoClear = false;
    gl.render(this.scene, cam);
    gl.autoClear = true;
  }
  private focus() {
    return Math.max(12, this.cam.position.distanceTo(this.anchor));
  }

  private resize() {
    const w = Math.max(1, this.root.clientWidth), h = Math.max(1, this.root.clientHeight), q = LEVELS[this.level];
    this.gl.setPixelRatio(Math.min(devicePixelRatio, q.dpr));
    this.gl.setSize(w, h);
    this.cam.aspect = w / h;
    // tall phones get a wider lens, or the cat wouldn't fit across
    this.cam.fov = (Math.atan(clamp(0.205 / this.cam.aspect, 0.27, 0.46)) * 360) / Math.PI;
    this.reframe();
    this.aim();
    this.fur.quality(q.shells, q.guards);
    this.room.quality(q.taps, q.samples);
    const pixel = (2 * Math.tan((this.cam.fov * Math.PI) / 360)) / (h * this.gl.getPixelRatio());
    this.shared.uPixel.value = pixel;
    (this.fur.uniforms.uGuard.value as Vector4).z = pixel;
  }

  /** Work out how far back to stand for the shape of the screen and what's covering it. */
  reframe() {
    const w = Math.max(1, this.root.clientWidth), h = Math.max(1, this.root.clientHeight);
    this.covered = this.events.covered();
    const t = 2 * Math.tan((this.cam.fov * Math.PI) / 360), room = t * Math.max(0.5, (h - 56) / h), across = t * this.cam.aspect * Math.max(0.5, (w - this.covered) / w);
    const was = this.isClose, { near, far } = this.view;
    this.view = { near: Math.min(80, Math.max(19 / room, 14 / across)), far: Math.min(130, Math.max(48 / room, 31 / across)), stride: Math.min(165, 58 / across) };
    // whatever was chosen before stays the same size on screen
    const k = was ? this.view.near / near : this.view.far / far;
    if (this.time > 0) this.wish.dist = clamp(this.wish.dist * k, 17, 150);
    if (this.director) this.director.back *= k;
  }

  /** Trade detail for smoothness if the phone can't keep up. */
  private adapt(raw: number) {
    if (this.locked || raw > 0.25) return;
    if (this.warm < 40) { this.warm++; return; }
    this.slow = raw > 1 / 42 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    this.fast = raw < 1 / 56 ? this.fast + 1 : 0;
    if (this.slow > 24 && this.level > 0) {
      this.level--;
      this.slow = this.fast = this.warm = 0;
      this.capped = true;
      this.resize();
    } else if (this.fast > 420 && this.level < LEVELS.length - 1 && !this.capped) {
      this.level++;
      this.fast = this.warm = 0;
      this.resize();
    }
  }
  private capped = false;

  dispose() {
    this.life.abort();
    cancelAnimationFrame(this.raf);
    if (typeof navigator.vibrate === 'function') navigator.vibrate(0);
    this.room.dispose();
    this.fur.dispose();
    this.coat.dispose();
    this.groom.dispose();
    this.face.dispose();
    this.skin.dispose();
    this.shadow.depthTexture?.dispose();
    this.shadow.dispose();
    this.gl.dispose();
    this.gl.forceContextLoss();
    this.canvas.remove();
  }
}
