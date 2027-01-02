import * as THREE from 'three';
import { trafficLamps, type CarModel } from '../cars/cars';
import { LAMPS } from '../core/leg';
import { clamp, damp, lerp, smooth } from '../core/rng';
import type { CarState, PlaceId, RoadFrame, SimEvent } from '../core/types';
import { weatherNow } from '../core/weather';
import { lampLit, shared } from '../paint/materials';
import { crossings } from '../world/road/layout';
import type { Sim } from '../sim/sim';
import { Air } from './air';
import { disposeLayers, fxUniforms, layer, LIGHT_FRAG, S, SOLID_FRAG, SPRITE_VERT, TWOS } from './brush';
import { Marks } from './marks';
import { IN, seekIn, Spec, Sprites } from './sprites';
import { AIR, AIR_POINTS, Trails } from './trails';

/** 0 = every effect off, to compare (GAMEFEEL §2). */
const JUICE = 1;
const R = Math.random, spread = (n: number): number => (Math.random() - 0.5) * 2 * n;
/** What drifts through the air: how much, size, flutter, strength, two colours. */
const WIND: Record<PlaceId, [number, number, number, number, number, number, number, number, number, number]> = {
  inner: [0.24, 0.07, 0.5, 0.9, 1.15, 0.5, 0.62, 1.1, 0.8, 0.84],
  bayshore: [0.3, 0.03, 0.2, 0.55, 0.75, 0.85, 0.95, 0.9, 0.95, 1],
  touge: [0.7, 0.088, 0.6, 1, 0.75, 0.3, 0.08, 0.8, 0.55, 0.14],
  coast: [0.65, 0.1, 0.45, 0.95, 1.2, 0.5, 0.62, 1.15, 0.78, 0.86],
};
interface Point { s: number; d: number; h: number }

/** Tyre smoke, spray, sparks, light trails, speed strokes, skid marks, rain. Reads sim.events and state; never changes them. */
export class Fx {
  readonly root = new THREE.Group();
  /** Reduced motion: no strokes on the picture, no flashes; smoke, sparks and marks stay, smaller. */
  calm = false;
  private solid = new Sprites(360, 130, layer('solids', false, SPRITE_VERT, SOLID_FRAG), 3);
  private light = new Sprites(200, 90, layer('lights', true, SPRITE_VERT, LIGHT_FRAG), 5);
  private trails = new Trails(4); private marks = new Marks(); private air = new Air();
  private q = new Spec(); private p: Point = { s: 0, d: 0, h: 0 }; private f = {} as RoadFrame; private v = new THREE.Vector3();
  private t = 0; private simTime = -1; private rivalId = ''; private debt = new Float32Array(64); private view = new Float32Array(5); private eaves: { s: number; h: number; o: number; a: number }[] = []; private eavesOf: CarState['leg'] | null = null; private turn = 0;
  /** Whose air you're in or near (-1 the rival, -2 nobody), how deep, how near, and where and how big they are. */
  private wake = { id: -2, in: 0, near: 0, gap: 0, d: 0, w: 1.75, len: 4.3, top: 1.2 }; private blown = 0;
  /** Seconds of free boost a frame ago, how long this lot was to begin with, and how brightly the pipes say so. */
  private free = { left: 0, all: 1, lit: 0 }; private tank = { full: true, next: 0 };
  private glowYou = 0; private glowThem = 0; private gold = 0; private punch = 0; private pop = 0; private steam = 0; private beam = 0; private dare = 0; private rush = 0;
  /** The last knock, from the frame of the blow: `t` counts the game's own (slowed) seconds, below 0 there is none. */
  private crash = { t: -1, what: 0, s: 0, d: 0, h: 0, side: 1, seed: 0 };
  /** What was hit in this step, and whether it was the end. */
  private touch = { what: -1, s: 0, d: 0, h: 0, side: 1 }; private fatal = false; private mine: CarModel | null = null;
  private swish = { t: 1, side: 1, power: 0, chain: 0, seed: 0.3 }; private blot = { t: 9, win: true, seed: 0 };

  constructor() {
    // Five draw calls at most. Layer 1: in the picture, never in the road's reflection.
    for (const m of [this.marks.mesh, this.trails.mesh, this.solid.mesh, this.light.mesh, this.air.mesh]) { m.layers.set(1); this.root.add(m); }
  }

  /** A point given in the car's own space (x right, y up, z back), as road space. */
  private on(c: Pick<CarState, 'leg' | 's' | 'd' | 'yaw'>, x: number, y: number, z: number, turn = 0): Point {
    // The car leans with the hill, so its lamps aren't straight above their spot on the road; and in a bend it's straight where the road isn't.
    const cos = Math.cos(c.yaw + turn), sin = Math.sin(c.yaw + turn), p = this.p, f = c.leg.at(c.s, this.f), curv = f.curv, along = -z * cos - x * sin, across = -z * sin + x * cos;
    p.s = c.s + (along - f.slope * y) / Math.max(0.4, 1 - (c.d + across) * curv); p.d = c.d + across + f.bank * y - 0.5 * curv * along * along; p.h = y; return p;
  }
  /** A point of a car's body as it's drawn this frame, leaning and squatting, as road space. */
  private from(c: Pick<CarState, 'leg' | 's'>, m: CarModel, at: THREE.Vector3): Point { return this.sought(c, m.spot(at, W3)); }
  private sought(c: Pick<CarState, 'leg' | 's'>, w: THREE.Vector3): Point { IN[0] = c.s; seekIn(c.leg, w); const p = this.p; p.s = IN[0]!; p.d = IN[1]!; p.h = IN[2]!; return p; }
  /** How squarely a car coming at you shines in your eyes, 0 beside you: no glow hangs in the air past its nose. */
  private facing(c: CarState, t: { s: number; d: number }): number { const a = t.s - c.s, b = t.d - c.d; return smooth(0.55, 0.95, a / Math.sqrt(a * a + b * b + 1)); }
  /** How many to throw this frame for a steady `rate` a second. `slot` keeps the change. */
  private due(slot: number, rate: number, dt: number): number { const n = (this.debt[slot] = this.debt[slot]! + rate * dt); const w = Math.floor(n); this.debt[slot] = n - w; return Math.min(w, 6); }

  update(sim: Sim, you: CarModel, rival: CarModel | null, camera: THREE.PerspectiveCamera, dt: number, rate = 1): void {
    // Everything here keeps the game's time, so what's in the air hangs when the road slows down. Shapes are still redrawn 12 times one of your seconds.
    dt *= rate; const twos = TWOS / clamp(rate, 0.2, 1);
    const c = sim.car, r = sim.rival, W = weatherNow(sim), eye = this.v.setFromMatrixPosition(camera.matrixWorld), size = this.calm ? 0.75 : 1;
    this.t += dt; fxUniforms.uFrame.value = Math.floor(this.t * TWOS); fxUniforms.uAspect.value = camera.aspect;
    if (sim.time !== this.simTime && JUICE) { this.simTime = sim.time; this.touch.what = -1; this.fatal = false; for (const e of sim.events) if (e.t === 'wrecked') this.fatal = true; for (const e of sim.events) this.event(e, sim, you, size); }
    const open = 1 - shared.uTunnel.value; this.solid.begin(); this.light.begin();
    if (dt > 0) {
      this.tyres(c, you, 0, size, dt); if (r && rival) this.tyres(r, rival, 8, size, dt);
      if (this.crash.t < 0) { this.engine(c, 16, size, dt); this.breath(c, you, size, dt); }
      this.scrape(c, dt);
      if (W.rain * open > 0.1) this.rings(c, W.rain, dt);
    }
    // Drawn afresh every frame, so these are there on a paused one too.
    this.spray(sim, you, rival, W.wet, W.rain * open, size, dt); if (W.rain * open > 0.1) this.drips(c, W.rain);
    this.wreckage(c, you, size, dt);
    this.solid.step(dt, eye, c.vs, c.vd, twos); this.light.step(dt, eye, c.vs, c.vd, twos);
    this.trails.begin(); this.slip(sim, you.tall, eye, dt); this.lamps(sim, you, rival, W.rain, W.fog, open, eye, dt);
    this.exhaust(c, you, dt); this.gift(c, you, sim.rig.free, size, dt); if (r && rival && r.boosting) this.flame(r, rival, 0);
    this.moths(c, W.rain);
    const w = WIND[c.leg.spec.place]; this.air.carry(w[0] * (1 - W.rain * 0.8) * open, w[1], w[2], w[3], w[4], w[5], w[6], w[7], w[8], w[9], dt);
    this.ahead(sim, camera); this.air.clearing(this.view[0]!, this.view[1]!, this.view[2]!, this.view[3]!);
    this.air.update(camera, clamp(W.rain * 1.05, 0, 1) * open * (this.calm ? 0.55 : 1), c.s - 5, c.d, 1.2, dt);
    this.picture(sim, camera, dt);
    this.solid.flush(); this.light.flush(); this.marks.flush();
  }

  // ───────── things that happen: everything lands on this frame ─────────

  private event(e: SimEvent, sim: Sim, you: CarModel, size: number): void {
    const c = sim.car, L = c.leg;
    switch (e.t) {
      case 'wall': this.contact(WALL, e.s, e.d, 0.6, e.side); this.hit(c, e.s, e.d + e.side * 0.92, 0.55, e.side, e.power, size, true); break;
      case 'bump': this.met(sim, e.id, e.s, e.d, e.side); this.hit(c, e.s + (e.power > 0.13 ? 1.7 : 0), e.d + e.side * 0.95, 0.75, e.side, e.power, size, false); break;
      case 'near': {
        const n = Math.min(e.chain, 5), w = this.swish; w.t = 0; w.side = e.side; w.power = clamp(0.4 + e.power * 0.4 + n * 0.09, 0, 1); w.chain = n; w.seed = 0.15 + R() * 0.8;
        // The air between the two cars, and what it tears off the road.
        for (let i = 0; i < 2 + n; i++) { const k = this.q.at(L, c.s + 1.5 - i * 0.7, c.d + e.side * (1.05 + R() * 0.3), 0.35 + R() * 0.9).go(c.vs * 0.55, c.vd + e.side * 0.6, spread(0.4)).look(S.SWISH, 0.05 + 0.05 * w.power, 1.4, 0.2 + 0.05 * i, 0.75).feel(0.5, 0, 0, 0.11); this.warm(k, n); this.light.add(k); }
        break;
      }
      case 'shift': if (e.up && c.rev > 0.5) this.pop = 0.1; break;
      case 'boost': if (e.on) {
        this.punch = 1; this.rush = 1;
        for (const x of you.points.exhaust) { const p = this.from(c, you, x); p.s -= 0.35; this.light.add(this.q.at(L, p.s, p.d, p.h).go(c.vs, c.vd, 0).look(S.STAR, 0.75 * size, 0.5, 0.13).tint(1.8, 0.55, 0.2)); }
        for (let i = 0; i < 9; i++) { const p = this.on(c, spread(0.8), 0.25, 2.2); this.solid.add(this.q.at(L, p.s, p.d, p.h).go(c.vs * 0.86 - R() * 3, spread(5), R() * 1.2).look(S.PUFF, 0.26 * size, 3, 0.4 + R() * 0.2, 0.8).tint(0.95, 0.9, 0.92).feel(0.3)); }
      } break;
      case 'slide': if (e.on) for (let i = 0; i < 4; i++) this.puff(c, you.points.tyres[2 + (i & 1)], (0.75 + i * 0.1) * size, 0.95, i * 0.045);
        else if (e.time > 0.8) { const n = Math.min(18, 6 + e.time * 5); for (let i = 0; i < n; i++) { const p = this.on(c, spread(0.8), 0.15, 1.6); this.drop(p, c, spread(4), 1.5 + R() * 2.5, 0.018, shared.uWet.value > 0.4); } }
        break;
      case 'overheat': this.steam = 1.6; for (let i = 0; i < 8; i++) this.vapour(c, 0.95, 0.9, 1.4 * size, 0.8, i * 0.02); break;
      case 'flash': this.beam = 1; break;
      case 'duel': if (e.phase === 'start') { this.gold = 0.5; break; }
        this.blot.t = 0; this.blot.win = e.phase === 'win'; this.blot.seed = R();
        if (e.phase === 'win') this.splash(c, size); break;
      case 'pass': if (e.you) { for (const side of [-1, 1]) for (let i = 0; i < 4; i++) this.light.add(this.q.at(L, c.s + 2 - i, c.d + side * 1.2, 0.3 + i * 0.3).go(c.vs * 0.5, side * 0.8, 0).look(S.SWISH, 0.07, 1.3, 0.28, 0.7).tint(1.5, 1.2, 0.9).feel(0.5, 0, 0, 0.12)); this.rush = Math.max(this.rush, 0.6); } break;
      case 'kick': this.rush = Math.max(this.rush, 0.35 + e.power * 0.5); if (e.why !== 'boost') this.pop = 0.12 + 0.1 * e.power; break;
      case 'joint': if (shared.uWet.value > 0.4) for (let i = 0; i < 2 + e.power * 3; i++) { const p = this.on(c, i & 1 ? 0.8 : -0.8, 0.05, 1.3); this.drop(p, c, i & 1 ? 1.6 : -1.6, 0.8 + R() * 1.6, 0.015, true); } break;
      case 'challenge': this.dare = 0.6; break;
      case 'guard': this.light.add(this.q.at(L, c.s + 0.4, c.d, 0.7).go(c.vs, c.vd, 0).look(S.STAR, 1.5 * size, 0.7, 0.18).tint(0.35, 0.9, 1.5)); break;
      case 'round': this.dare = 0.6; break; // their lights, and that's all: only winning may look like winning
      case 'parcel': if (!e.in && e.health > 5) { this.blot.t = 0; this.blot.win = true; this.blot.seed = R(); this.splash(c, size * 0.8); } break; // paid: as good as a race won
      case 'charm': case 'gift': { // a gold star where it hung, and flecks of brocade thrown back past you
        const on = e.t === 'gift' ? 6 : 0, to = e.t === 'gift' ? e.side * 1.5 : 0;
        this.gold = Math.max(this.gold, 0.45); this.light.add(this.q.at(L, c.s + 1 + on, c.d + to, 1 + on * 0.1).go(c.vs * 0.96, c.vd, 0.4).look(S.STAR, 1.5 * size, 0.7, 0.22).tint(1.7, 1.15, 0.4));
        for (let i = 0, n = this.calm ? 6 : 14; i < n; i++) this.solid.add(this.q.at(L, c.s + 1.4 + on, c.d + to + spread(0.5), 1 + on * 0.1 + spread(0.4)).go(c.vs * (0.82 + R() * 0.2), spread(4.5), 1 + R() * 3).look(S.CHIP, 0.03 + R() * 0.045, 1, 0.45 + R() * 0.4).tint(i % 3 ? 1 : 0.86, i % 3 ? 0.72 : 0.14, i % 3 ? 0.2 : 0.1).feel(0.6, 9, 0.3));
        break;
      }
      case 'saved': this.gold = 1; this.light.add(this.q.at(L, c.s + 0.4, c.d, 0.8).go(c.vs, c.vd, 0).look(S.STAR, 2.6 * size, 0.8, 0.3).tint(1.7, 1.2, 0.5)); this.rush = 1; break;
      case 'cooled': for (let i = 0; i < 4; i++) this.vapour(c, 0.95, 0.95, 0.9 * size, 0.5, i * 0.04); break;
      case 'knock': { // a light crack: a white star where it was hit, and flecks of its own orange
        if (!e.you) break; const n = Math.round((e.board ? 14 : 5) * (this.calm ? 0.5 : 1)), h = e.board ? 0.9 : 0.5; this.light.add(this.q.at(L, e.s, e.d, h).go(c.vs * 0.95, 0, 0).look(S.STAR, (e.board ? 1.3 : 0.55) * size, 0.45, 0.1).tint(1.7, 1, 0.5));
        for (let i = 0; i < n; i++) { const o = i % 3; this.solid.add(this.q.at(L, e.s + spread(0.2), e.d + spread(e.board ? 0.5 : 0.1), h + spread(0.3)).go(c.vs * (0.75 + R() * 0.4), e.side * R() * 4 + spread(1.5), 1.5 + R() * 3.5).look(S.CHIP, 0.03 + R() * 0.05, 1, 0.5 + R() * 0.5).tint(0.95, o ? 0.3 : 0.9, o ? 0.06 : 0.86).feel(0.9, 14, 0.35)); }
        break;
      }
      case 'wrecked': this.wreck(c, size); break;
    }
  }
  /** A near-miss chain warms from lamplight through gold to ember red. */
  private warm(k: Spec, n: number): Spec { return n < 2 ? k.tint(1.15, 0.82, 0.5) : n < 4 ? k.tint(1.35, 0.8, 0.26) : k.tint(1.35, 0.3, 0.32); }

  /** Metal against something hard. Every number below comes from `power`. */
  private hit(c: CarState, s: number, d: number, h: number, side: number, power: number, size: number, wall: boolean): void {
    const L = c.leg, V = Math.max(8, c.vs), n = Math.round((5 + power * 34) * (this.calm ? 0.5 : 1)), far = this.fatal || this.crash.t >= 0 ? 1 : 0;
    this.q.at(L, s, d - side * 0.05, h).go(V * 0.92, 0, 0).look(S.STAR, (0.4 + power * 1.25) * size, 0.45, 0.12 + power * 0.07).tint(1.9, 0.8, 0.22); this.q.glow = 0.3 * far; this.light.add(this.q); // `far`: the last knock, which never throws anything over your car
    for (let i = 0; i < n; i++) {
      const fast = R(); this.q.at(L, s + spread(0.3), d - side * 0.08, h + spread(0.25)).go(V * (0.45 + 0.6 * fast), -side * (0.6 + R() * (3 + power * 6)), 0.6 + R() * (2.2 + power * 4.2))
        .look(S.SPARK, 0.011 + 0.012 * R() + power * 0.008, 0.6, 0.28 + R() * (0.3 + power * 0.5)).tint(1.9, 0.62 + R() * 0.3, 0.12).feel(1.1, 13, 0.46, 0.028); this.q.glow = 0.3 * far; this.light.add(this.q);
    }
    const chips = Math.round(2 + power * 9); for (let i = 0; i < chips; i++) { const pale = R() < 0.5 && wall; this.q.at(L, s + spread(0.5), d - side * 0.1, h + spread(0.3)).go(V * (0.6 + R() * 0.35), -side * (0.5 + R() * 3.5), 1.5 + R() * 3.5).look(S.CHIP, 0.03 + R() * 0.045, 1, 0.7 + R() * 0.5).tint(pale ? 0.6 : 0.95, pale ? 0.6 : 0.92, pale ? 0.66 : 0.86).feel(0.9, 14, 0.35); this.q.glow = 0.02 * far; this.solid.add(this.q); }
    const dust = Math.round(1 + power * 7); for (let i = 0; i < dust; i++) { this.q.at(L, s - R() * 1.6, d - side * 0.45, 0.3 + R() * 0.6).go(V * (0.55 + 0.25 * R()), -side * R() * 2, 0.6 + R()).look(S.PUFF, (0.2 + power * 0.22) * size, 3, 0.35 + R() * 0.4, 0.8).tint(0.8, 0.78, 0.8).feel(0.35); this.q.glow = -0.05 * far; this.solid.add(this.q); }
  }

  private contact(what: number, s: number, d: number, h: number, side: number): void { const T = this.touch; T.what = what; T.s = s; T.d = d; T.h = h; T.side = side; }
  private met(sim: Sim, id: number, s: number, d: number, side: number): void {
    const front = s > sim.car.s + 1.2; let what = front ? BACK : SIDE;
    for (const t of sim.traffic) if (id && t.id === id) { if (t.dir < 0) what = HEAD; else if (front && (t.kind === 'truck' || t.kind === 'bus')) what = LORRY; }
    this.contact(what, s + (front ? 0.1 : 0), d, what === LORRY ? 0.95 : 0.7, side);
  }
  /** The blow that ends the night, on its own frame: one hard mark where it landed, then whatever broke, thrown the way it would go. */
  private wreck(c: CarState, size: number): void {
    const L = c.leg, T = this.touch, K = this.crash; if (T.what < 0) this.contact(BACK, c.s + 2.1, c.d, 0.7, 1);
    const flank = T.what === WALL || T.what === SIDE; // from behind, a blow along the side is seen at the front corner
    K.t = 0; K.what = T.what; K.s = T.s - c.s + (flank ? 1.6 : 0); K.d = T.d - c.d; K.h = T.h + (flank ? 0.3 : 0); K.side = T.side; K.seed = R();
    this.trails.drop(0, 2); this.swish.t = 9; this.glowYou = this.rush = this.pop = this.punch = this.steam = 0;
    const B = BLOWS[K.what]!, V = c.vs, few = this.calm ? 0.45 : 1, soft = this.calm ? 0.6 : 1, wall = K.what === WALL, open = flank;
    // Pigment on the road under it.
    this.solid.add(this.q.at(L, T.s - 0.4, T.d - (wall ? T.side * 0.9 : 0), 0.04).go(V * 0.9, 0, 0).look(S.SHEET, B.ink * size, 1.3, 0.75, 0.75).tint(0.03, 0.05, 0.17));
    for (let i = Math.round(B.glass * few); i > 0; i--) {
      // Glass leaves both ways past the car from a nose-on blow, and off the wall from a glancing one.
      const way = open ? -T.side : i & 1 ? 1 : -1, C = B.hues[i % B.hues.length]!, out = 0.8 + R() * R() * 6.5;
      this.solid.add(this.q.at(L, T.s + spread(0.25), T.d + (open ? 0 : way * R() * 1.2), T.h + 0.2 + spread(0.4)).go(V * (0.72 + 0.28 * R()) + B.throw * R(), way * out * soft, (1.5 + R() * 6.5) * soft).look(S.GLASS, (0.055 + R() * R() * 0.12) * size, 1, 1 + R() * 0.9).tint(C[0]!, C[1]!, C[2]!).feel(2.2, 10, 0.28));
    }
    for (let i = Math.round(B.sparks * few); i > 0; i--) {
      const way = open ? -T.side : i & 1 ? 1 : -1, fast = R(); this.q.at(L, T.s + spread(0.3), T.d + (open ? 0 : way * (0.4 + R() * 0.8)), T.h + spread(0.35)).go(V * (0.6 + 0.35 * R()) + (wall ? 9 * fast : 0), way * (2.5 + fast * 11) * soft, (1 + R() * 8) * soft)
        .look(S.SPARK, 0.012 + 0.016 * R(), 0.6, 0.5 + R() * 0.7).tint(1.9, 0.6 + R() * 0.35, 0.14).feel(1.3, 9, 0.4, 0.034); this.q.glow = 0.3; this.light.add(this.q);
    }
    for (let i = Math.round(B.cloud * few); i > 0; i--) {
      const way = open ? -T.side : i & 1 ? 1 : -1, t = B.dust; this.q.at(L, T.s - R() * (wall ? 1.6 : 0.4), T.d + way * (open ? 0.2 : 0.5 + R() * 0.7), 0.3 + R() * (K.what === HEAD ? 0.9 : 0.4)).go(V * (wall ? 0.6 + 0.5 * R() : 0.95), way * (0.8 + R() * 3), 0.5 + R() * 1.4)
        .look(S.PUFF, (0.3 + R() * 0.24) * size, 3, 0.7 + R() * 0.5, 0.85).tint(t[0]!, t[1]!, t[2]!).feel(0.6); this.q.glow = -0.05; this.solid.add(this.q);
    }
  }
  /** While the car slews to a halt and the words come up: the mark dries, the bonnet steams, the last lamp gives out. */
  private wreckage(c: CarState, you: CarModel, size: number, dt: number): void {
    const K = this.crash; this.mine = you; if (K.t < 0) return;
    const B = BLOWS[K.what]!, L = c.leg, u = K.t / 0.13;
    if (u < 1) {
      // Dark strokes first and wider, the bright ones on top. Reduced motion keeps only the dark, smaller.
      const way = K.what === WALL || K.what === SIDE ? (K.side > 0 ? 0.42 : 0.08) : 0.25, s = c.s + K.s, d = c.d + K.d, C = B.mark;
      this.solid.draw(S.BURST, L, s, d, K.h, B.size * (this.calm ? 0.75 : 1.12), 0, 0, 0, 0.025, 0.035, 0.12, this.calm ? 0.6 : 0.92, way + 1.013 + Math.floor(K.seed * 20), u, B.lean);
      if (!this.calm) this.solid.draw(S.BURST, L, s, d, K.h, B.size * 0.92, 0, 0, 0, C[0]!, C[1]!, C[2]!, 0.95, way + Math.floor(K.seed * 20), u, B.lean);
    }
    K.t += dt;
    const t = K.t, side = Math.sin(K.seed * 40) > 0 ? 1 : -1;
    if (t > 0.1 && t < 3) for (let n = this.due(18, 34 * smooth(0.1, 0.3, t) * smooth(3, 2, t) * (this.calm ? 0.6 : 1), dt); n > 0; n--) {
      // Out from under the bonnet's edges, up, and away on whatever air there is.
      const e = R() < 0.6 ? side : -side, p = this.on(c, e * (0.35 + R() * 0.45), 0.85, -1.3 + spread(0.5)), dark = R() < 0.16;
      this.q.at(L, p.s, p.d, p.h).go(c.vs * 0.94, c.vd * 0.8 + e * (0.5 + R() * 0.8) + side * 0.5, 1.1 + R() * 0.9).look(S.PUFF, (0.2 + R() * 0.12) * size, 3.4, 0.9 + R() * 0.7, dark ? 0.5 : 0.9).tint(dark ? 0.4 : 1.9, dark ? 0.44 : 2, dark ? 0.55 : 2.2).feel(1.6); this.q.glow = -0.05; this.solid.add(this.q);
    }
    // The lamps left alive stutter and go. With reduced motion they only fade.
    let on = 1; if (this.calm) on = smooth(0.9, 0.2, t); else for (let i = 0; i < DYING.length; i += 2) if (t > DYING[i]!) on = DYING[i + 1]!;
    you.power = on; shared.uBeam.value *= on;
  }

  /** Winning: a held breath let go. Water thrown out in a crown, ink opening behind it, one slow second long. */
  private splash(c: CarState, size: number): void {
    const L = c.leg; this.gold = 1;
    // Ink opens on the wet road under the car and slides along with it; fine drops rise in a ring; petals take their time.
    for (let i = 0; i < 3; i++) { const C = WIN[i]!; this.solid.add(this.q.at(L, c.s + [0, -1.4, 1.2][i]!, c.d + [0, 1.3, -1.4][i]!, 0.04).go(c.vs * (1 - 0.02 * i), 0, 0).look(S.SHEET, [4.2, 3.4, 2][i]! * size, 1.25, 1.0 + i * 0.06, [0.7, 0.6, 0.6][i]!).tint(C[0]!, C[1]!, C[2]!)); }
    for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.28 + spread(0.08), out = 3 + R() * 2.5; this.solid.add(this.q.at(L, c.s + Math.cos(a) * 2.3, c.d + Math.sin(a) * 1.1, 0.1).go(c.vs + Math.cos(a) * out, Math.sin(a) * out, 3.5 + R() * 3).look(S.DROP, (0.012 + R() * 0.022) * size, 1, 0.75 + R() * 0.3, 0.9).tint(1.2, 1.25, 1.4).feel(0, 9)); }
    for (let i = 0; i < 18; i++) { const side = i & 1 ? 1 : -1, warm = i % 3; this.solid.add(this.q.at(L, c.s + spread(3), c.d + side * (1 + R()), 0.6 + R()).go(c.vs * 0.985 + spread(3), side * (1 + R() * 4), 2.5 + R() * 2.5).look(S.PETAL, (0.06 + R() * 0.05) * size, 1, 1.2 + R() * 0.8).tint(1.6, warm ? 0.8 : 1.2, warm ? 1 : 0.6).feel(0, 4)); }
  }

  // ───────── what the car leaves behind ─────────

  private puff(c: CarState, tyre: THREE.Vector3 | undefined, size: number, a: number, wait = 0): void {
    if (!tyre) return; const p = this.on(c, tyre.x, 0.1, tyre.z + 0.4), back = R() * 0.016 * c.speed;
    this.q.at(c.leg, p.s - back, p.d + spread(0.12), 0.15).go(c.vs * (0.82 + R() * 0.1), c.vd * 0.55 + Math.sin(c.yaw) * -2.2 + spread(0.8), 0.25 + R() * 0.75)
      .look(S.PUFF, (0.27 + R() * 0.13) * size, 2.8 + R() * 1.2, 0.55 + R() * 0.45, a).tint(0.82, 0.88, 1.06).feel(1.1);
    this.q.glow = 1; this.q.wait = wait; this.solid.add(this.q);
  }
  private drop(p: Point, c: CarState, vd: number, vh: number, size: number, wet: boolean): void {
    this.solid.add(this.q.at(c.leg, p.s, p.d, p.h).go(c.vs * (0.7 + R() * 0.3), vd, vh).look(wet ? S.DROP : S.CHIP, size * (0.6 + R()), 1, 0.45 + R() * 0.3).tint(wet ? 0.95 : 0.3, wet ? 1 : 0.28, wet ? 1.1 : 0.32).feel(0, 11, 0.2));
  }

  private tyres(c: CarState, m: CarModel, slot: number, size: number, dt: number): void {
    const wet = shared.uWet.value, T = m.points.tyres, dead = slot === 0 && this.crash.t >= 0 && this.crash.t < 2 ? 0.8 * smooth(1, 4, c.speed) : 0, hard = c.braking && c.ax < -13 && c.speed > 12 ? 0.4 : 0, I = Math.max(dead, c.slide * smooth(7, 20, c.speed), hard, (c.bite - 0.86) * 2 * smooth(12, 24, c.speed));
    if (I > 0.14) {
      const n = this.due(slot, 27 * I * lerp(1, 0.4, wet) * (this.calm ? 0.6 : 1), dt);
      for (let i = 0; i < n; i++) this.puff(c, T[2 + ((this.debt[slot + 1]! += 1) & 1)] ?? T[0], size * (0.45 + 0.75 * I) * lerp(1, 0.75, wet), (0.3 + 0.65 * I) * lerp(1, 0.6, wet));
      // Rubber stays on the road.
      const a = clamp(I * 1.1, 0, 1) * lerp(0.8, 0.5, wet);
      for (let i = (hard && I === hard) || dead ? 0 : 2; i < 4; i++) { const t = T[i]; if (!t) continue; const p = this.on(c, t.x, 0, t.z); this.marks.drag(slot * 10 + i, c.leg, p.s, p.d, 0.018, 0.2 + 0.1 * Math.abs(Math.sin(c.yaw)), 0, 0.045, 0.04, 0.1, Math.min(1, a * 1.25), this.t); }
    }
  }

  /** The wall takes your paint, all along where you leaned on it. */
  private scrape(c: CarState, dt: number): void {
    if (!c.scrape || c.speed < 6) return; c.leg.at(c.s, this.f); const side = c.scrape;
    const I = smooth(6, 40, c.speed), d = side * (this.f.half - 0.03);
    for (let i = 0; i < 3; i++) this.marks.drag(200 + i + (side > 0 ? 4 : 0), c.leg, c.s + 1.2 - i * 1.1, d, 0.48 + i * 0.17, 0.09 + 0.05 * i, side, 0.92, 0.9, 0.86, 0.85, this.t);
    const n = this.due(20, 70 * I * (this.calm ? 0.4 : 1), dt);
    for (let i = 0; i < n; i++) this.light.add(this.q.at(c.leg, c.s + spread(1.8), d - side * 0.05, 0.35 + R() * 0.4).go(c.vs * (0.4 + 0.5 * R()), -side * (0.4 + R() * 3), 0.5 + R() * 2.4).look(S.SPARK, 0.008 + 0.01 * R(), 0.6, 0.22 + R() * 0.35).tint(1.8, 0.6 + R() * 0.3, 0.1).feel(1, 13, 0.4, 0.026));
  }

  private vapour(c: CarState, tone: number, blue: number, size: number, a: number, wait = 0): void {
    // Out of the seams of the bonnet and off to both sides: the road ahead stays clear.
    const side = R() < 0.5 ? -1 : 1, p = this.on(c, side * (0.45 + R() * 0.3), 0.8, -1.2 + spread(0.4)); this.q.at(c.leg, p.s, p.d, p.h).go(c.vs * 0.86, c.vd * 0.8 + side * (1.6 + R() * 1.6), 0.5 + R() * 0.8).look(S.PUFF, 0.1 * size, 3.6, 0.4 + R() * 0.35, a).tint(tone, tone * 0.98, blue + tone * 0.02).feel(0.5); this.q.wait = wait; this.solid.add(this.q);
  }
  /** Steam when it's hot, dark wisps when it's hurt. */
  private engine(c: CarState, slot: number, size: number, dt: number): void {
    const hot = smooth(76, 100, c.heat), hurt = smooth(0.42, 0.08, c.body / Math.max(1, c.stats.bodyMax)) || (c.body / Math.max(1, c.stats.bodyMax) < 0.08 ? 1 : 0); this.steam = Math.max(0, this.steam - dt);
    for (let n = this.due(slot, hot * 11 + (this.steam > 0 ? 20 : 0), dt); n > 0; n--) this.vapour(c, 0.95, 0.95, (0.8 + hot * 0.5) * size, 0.5 + 0.3 * hot);
    for (let n = this.due(slot + 1, hurt * 13 + (this.steam > 0 ? 6 : 0), dt); n > 0; n--) this.vapour(c, 0.2, 0.25, (0.8 + hurt * 0.5) * size, 0.6 + 0.25 * hurt);
  }

  /** The Boost tank is full: a hard white breath out of each side, behind the back wheels, and a smaller one every so often while it stays that way. An engine that's cooked coughs soot until it will boost again. */
  private breath(c: CarState, m: CarModel, size: number, dt: number): void {
    const K = this.tank, full = c.nerve > c.stats.nerveMax - 0.5; if (c.nerve < c.stats.nerveMax * 0.94) K.full = false; K.next -= dt;
    if (full && c.speed > 8 && !c.boosting && (!K.full || K.next <= 0)) {
      const big = K.full ? 0.5 : 1, n = Math.round((big === 1 ? 7 : 3) * (this.calm ? 0.6 : 1)); K.full = true; K.next = 2.6 + R() * 1.2;
      for (let j = 2; j < 4; j++) { const t = m.points.tyres[j]!, side = Math.sign(t.x); for (let i = 0; i < n; i++) { const p = this.on(c, t.x + side * (0.1 + 0.09 * i), 0.4 + 0.03 * i, t.z + 0.4); this.q.at(c.leg, p.s, p.d, p.h).go(c.vs * 0.97, c.vd + side * (2.6 + R() * 1.2) * (0.6 + 0.4 * big), 1.3 + R() * 0.6).look(S.PUFF, (0.13 + 0.05 * R()) * size * (0.7 + 0.3 * big), 2.6, 0.34 + R() * 0.14, 0.95).tint(1.15, 1.35, 1.6).feel(0.12); this.solid.add(this.q); } }
    }
    if (c.cooked) for (let n = this.due(26, 7, dt); n > 0; n--) for (const x of m.points.exhaust) { const p = this.from(c, m, x); for (let i = 0; i < 2; i++) this.solid.add(this.q.at(c.leg, p.s - 0.1, p.d, p.h).go(c.vs * 0.98 - R() * 1.2, c.vd + spread(1), 1.7 + R() * 1.1).look(S.PUFF, (0.17 + 0.07 * R()) * size, 2.8, 0.45 + R() * 0.25, 0.95).tint(0.46, 0.42, 0.46).feel(0.08)); }
  }

  private mist(leg: CarState['leg'], s: number, d: number, vs: number, vd: number, big: number, a: number, size: number): void {
    this.solid.add(this.q.at(leg, s - R() * vs * 0.016, d + spread(0.12), 0.1).go(vs * (0.6 + R() * 0.15), vd + spread(0.7), 0.2 + R() * 0.5).look(S.SPRAY, big * 0.34 * size, 2.6, 0.3 + R() * 0.24, a).tint(0.95, 1.04, 1.22).feel(0.5));
  }
  /** Water off the tyres of everything that moves fast on a wet road: a low fan of dry brush behind each wheel, redrawn on twos, and a little mist where it falls. */
  private spray(sim: Sim, you: CarModel, rival: CarModel | null, wet: number, rain: number, size: number, dt: number): void {
    const W = smooth(0.4, 0.95, wet); if (W <= 0) return; const c = sim.car, G = this.solid, thick = 0.52 + 0.24 * rain;
    for (let j = 0; j < 2; j++) {
      const k = j ? sim.rival : c, m = j ? rival : you; if (!k || !m) continue; const I = W * smooth(12, 46, k.speed); if (I < 0.02) continue;
      for (let i = 0; i < 4; i++) {
        const t = m.points.tyres[2 + (i & 1)]; if (!t) continue; const p = this.on(k, t.x, 0.03, t.z + 0.22), out = Math.sign(t.x), near = i < 2, L = (0.7 + 0.034 * k.speed) * (near ? 0.62 : 1);
        G.draw(S.FAN, k.leg, p.s, p.d, 0.03, (near ? 0.26 : 0.42) * size, -L, (out * (near ? 0.05 : 0.16) + k.slide * k.vd * 0.03) * L, 0.05, 1.05, 1.15, 1.36, I * thick * (near ? 0.95 : 0.6), 0.13 + i * 0.21 + j * 0.05, 0, (near ? 0.06 : 0.14) * (0.4 + 0.6 * I));
      }
      for (let n = this.due(24 + j, 10 * I * (1 + 2 * k.slide), dt); n > 0; n--) { const t = m.points.tyres[2 + (++this.turn & 1)] ?? m.points.tyres[0]!, p = this.on(k, t.x, 0.1, t.z + 1.2); this.mist(k.leg, p.s, p.d, k.vs, k.vd * 0.6 + Math.sign(t.x) * (0.5 + k.slide * 2), 1, 0.8 * thick, size); if (this.turn & 1) this.drop(p, k, k.vd + Math.sign(t.x) * R() * 2, 0.6 + R() * 1.4, 0.014, true); }
    }
    for (let i = 0; i < sim.traffic.length; i++) {
      const t = sim.traffic[i]!, gap = t.leg === c.leg ? t.s - c.s : 200; if (gap < -14 || gap > 120) continue;
      const tall = t.kind === 'truck' || t.kind === 'bus', I = W * smooth(8, 26, t.speed) * (1 - gap / 150); if (I < 0.03) continue; const L = tall ? 3.6 : 1.7, seed = (t.id * 0.317) % 0.8;
      for (let side = -1; side < 2; side += 2) {
        // A lorry throws a wall up each side of itself; it rolls out, hangs, and closes behind it.
        G.draw(S.FAN, t.leg, t.s - t.dir * (t.length / 2 - 0.5), t.d + side * t.width * 0.42, 0.04, tall ? 0.8 : 0.32, -t.dir * L, side * (tall ? 0.9 : 0.25), tall ? 0.5 : 0.05, 1.05, 1.15, 1.36, I * thick * 0.95, seed + side * 0.07 + 0.1, 0, tall ? 0.7 : 0.25);
        if (tall) G.draw(S.FAN, t.leg, t.s + t.dir * (t.length / 2 - 1.5), t.d + side * (t.width * 0.5 + 0.05), 0.04, 0.62, -t.dir * 4.4, side * 0.9, 0.3, 1.05, 1.15, 1.36, I * thick * 0.85, seed + side * 0.05 + 0.15, 0, 0.55);
      }
      for (let n = this.due(32 + (t.id & 31), (tall ? 20 : 4) * I, dt); n > 0; n--) {
        const o = ++this.turn, side = o & 1 ? 1 : -1, back = t.dir * (t.length / 2 + (tall && (o & 2) ? -3 : 0.2)); this.q.glow = 0;
        if (!tall) { this.mist(t.leg, t.s - back, t.d + side * t.width * 0.5, t.vs * t.dir, side * 0.8, 1, 0.7, size); continue; }
        G.add(this.q.at(t.leg, t.s - back - R() * t.vs * 0.016 * t.dir, t.d + side * (t.width * 0.5 + 0.35), 0.35).go(t.vs * t.dir * (0.66 + R() * 0.14), side * (1.4 + R() * 1.6), 0.6 + R() * 1.1).look(S.SPRAY, (0.75 + R() * 0.35) * size, 2.4, 0.5 + R() * 0.35, 1).tint(1.05, 1.15, 1.36).feel(0.55, 1.5));
      }
    }
  }

  private rings(c: CarState, rain: number, dt: number): void {
    for (let n = this.due(21, 460 * rain, dt); n > 0; n--) { const ahead = 1 + 32 * R() ** 1.4, s = c.s + c.vs * 0.12 + ahead, d = c.d + spread(2.5 + ahead * 0.28); if (Math.abs(d) > c.leg.at(s, this.f).half - 0.3) continue; // on the road, never up the wall
      this.solid.add(this.q.at(c.leg, s, d, 0.03).look(S.RING, 0.016 + R() * 0.02 + ahead * 0.0022, 1.8, 0.22 + R() * 0.12, 0.6).go(0, 0, 0).tint(1, 1.05, 1.2)); }
  }

  /** Whatever hangs over the road lets go of its water: decks, gantries, the lips of tunnels. */
  private drips(c: CarState, rain: number): void {
    const L = c.leg; if (this.eavesOf !== L) {
      this.eavesOf = L; this.eaves.length = 0;
      for (const x of crossings(L)) if (x.h > 0) for (const e of [-1, 1]) this.eaves.push({ s: x.s, h: x.h - 1.5, o: e * (x.half + 0.35), a: x.angle });
      for (const [a, b] of L.spec.tunnels) this.eaves.push({ s: a, h: 5.6, o: 0, a: 1.571 }, { s: b, h: 5.6, o: 0, a: 1.571 });
      if (L.next.length > 1) for (const at of [500, 250, 16]) this.eaves.push({ s: L.length - at, h: 6, o: 0, a: 1.571 });
    }
    for (const e of this.eaves) {
      if (e.s < c.s - 12 || e.s > c.s + 75) continue; const half = L.at(e.s, this.f).half, n = 13;
      for (let i = 0; i < n; i++) {
        const j = noise(i, Math.floor(e.s) + e.o), d = ((i + j) / n * 2 - 1) * half, t = (d - e.o * Math.cos(e.a)) / Math.sin(e.a), s = e.s + t * Math.cos(e.a) - e.o * Math.sin(e.a), gap = s - c.s;
        if (gap < 1 && gap > -8 && Math.abs(d - c.d) < 1.6) continue;
        this.solid.draw(S.DRIP, L, s, d, e.h, 0.026 + 0.022 * j + Math.max(0, gap) * 0.0016, 0, 0.25, -e.h * (0.75 + 0.25 * j), 1.9, 2.1, 2.45, (0.5 + 0.4 * j) * rain, j);
      }
    }
  }
  /** Where the road goes, where the car ahead is and where yours is, on the picture: strokes lean away from the first, rain keeps off two, nothing is drawn over the last. */
  private ahead(sim: Sim, camera: THREE.PerspectiveCamera): void {
    const c = sim.car, r = sim.rival, ax = Math.max(1, camera.aspect), ay = Math.max(1, 1 / camera.aspect), V = this.view;
    c.leg.place(c.s + 70, c.d * 0.7, 1, spotP); vp.set(spotP[0]!, spotP[1]!, spotP[2]!).project(camera); V[0] = clamp(vp.x, -0.6, 0.6) * ax; V[1] = clamp(vp.y, -0.4, 0.5) * ay; V[2] = V[3] = 99; c.leg.place(c.s, c.d, 0.6, spotP); V[4] = vp.set(spotP[0]!, spotP[1]!, spotP[2]!).project(camera).x * ax;
    if (r && r.leg === c.leg && r.s > c.s) { r.leg.place(r.s, r.d, 0.8, spotP); vp.set(spotP[0]!, spotP[1]!, spotP[2]!).project(camera); V[2] = vp.x * ax; V[3] = vp.y * ay; }
  }

  // ───────── light ─────────

  /** How brightly a car's tail lamps paint. Nothing on a straight: it's a slide, a hard bend or a boost that draws. */
  private want(k: CarState): number { return clamp(k.slide * 0.95 + (k.boosting ? 0.7 : 0) + smooth(7, 15, Math.abs(k.ay)) * 0.5, 0, 1) * smooth(6, 16, k.speed); }
  private tail(i: number, k: CarState, m: CarModel, j: number, power: number, warm: number, hold: number, life: number, eye: THREE.Vector3, dt: number): void {
    const side = j ? 1 : -1, alive = m.lamp(j as 0 | 1, W3), p = this.sought(k, W3); // from the middle of the glass, wherever the body has got to
    // Paint leaves along the car's own back, then bends to follow the road: that's what draws the curve in a slide.
    // When the car slips the other way than its tail points, or barely grips a wet road, that bend would double back as a hook: ease it out.
    const back = -Math.sin(k.yaw), agree = smooth(-2.5, 0.5, -k.vd * Math.sign(back)) * 0.6 * (1 - 0.6 * k.leg.spec.weather.wet);
    this.trails.lamp(i, k.leg, p.s, p.d, p.h, power * alive * JUICE, warm, k.vs, hold, life, 0.09, back * agree * k.speed * (1 - hold) * (0.4 + k.slide * 1.3) + k.vd * hold * 0.8 + side * 0.8 * (1 - 0.7 * k.slide), i < 2 && this.crash.t >= 0 ? 0 : 0.3 * smooth(12, 50, k.speed) + (k.braking ? 0.25 : 0), eye, dt);
  }
  private lamps(sim: Sim, you: CarModel, rival: CarModel | null, rain: number, fog: number, open: number, eye: THREE.Vector3, dt: number): void {
    const c = sim.car, r = sim.rival, T = this.trails; this.gold = Math.max(0, this.gold - dt / 1.8);
    const g = this.crash.t < 0 ? Math.max(this.want(c), this.gold) : 0; this.glowYou = damp(this.glowYou, g, g > this.glowYou ? 0.07 : 0.45, dt);
    for (let j = 0; j < 2; j++) this.tail(j, c, you, j, this.glowYou, Math.max(c.boosting ? 0.45 : 0, this.gold), 0.84, 0.3 + 0.55 * this.glowYou, eye, dt);
    if (r && rival) {
      if (r.id !== this.rivalId) { this.rivalId = r.id; T.drop(2, 4); }
      const h = Math.max(this.want(r), sim.duel.on ? 0.3 : 0); this.glowThem = damp(this.glowThem, h, h > this.glowThem ? 0.07 : 0.45, dt);
      for (let j = 0; j < 2; j++) this.tail(2 + j, r, rival, j, this.glowThem, r.boosting ? 0.45 : 0, 0.45, 0.32 + 0.48 * this.glowThem, eye, dt);
    } else if (this.rivalId) { this.rivalId = ''; T.drop(2, 4); }
    T.flush();
    // Headlights lying in wet air.
    this.beam = c.flash > 0 ? Math.min(1, c.flash / 0.35) : 0;
    const haze = clamp(fog * 0.9 + rain * 0.55, 0, 1) * open, theirs = r ? Math.min(1, r.flash / 0.35) : 0, air = haze + Math.max(this.beam, theirs) * 0.55, el = shared.uElectric.value;
    if (air > 0.04) {
      for (let j = 0; j < 2; j++) { const k = j ? r : c, m = j ? rival : you, hi = j ? theirs : this.beam, wet = haze + hi * 0.55; if (!k || !m || wet < 0.04) continue; for (let i = 0; i < 2; i++) { const q = m.points.head[i ? m.points.head.length - 1 : 0]; if (!q) continue; const p = this.from(k, m, q), L = 13 + hi * 9; this.light.draw(S.CONE, k.leg, p.s, p.d, p.h, 1.7, Math.cos(k.yaw) * L, Math.sin(k.yaw) * L, -0.35, 0.95 * el, 0.86 * el, 0.62 * el, (j ? 0.3 : 0.24) * wet * (1 + hi), 0.2 + i * 0.4); this.light.draw(S.HALO, k.leg, p.s, p.d, p.h, 0.8 + 0.5 * hi, 0, 0, 0, 1.2, 1.05, 0.75, 0.8 * wet, 0.2 + i * 0.4); } }
      if (haze > 0.04) for (const t of sim.traffic) if (t.leg === c.leg && t.s > c.s && t.s < c.s + 90) {
        // Seen from in front, a headlight in wet air is a flare at the lamp, not a wash over the car.
        const q = trafficLamps(t.kind, t.tint).head, back = t.dir < 0 ? Math.PI : 0, seed = (t.id % 7) / 9 + 0.1, a = haze * (back ? this.facing(c, t) : 1);
        for (let i = -1; i < 2; i += 2) { const p = this.on(t, i * q[0]!, q[1]!, q[2]! - 0.03, back); if (back) this.light.draw(S.HALO, t.leg, p.s, p.d, p.h, 0.7, 0, 0, 0, 1.2 * el, 1.05 * el, 0.75 * el, a, seed + i * 0.07); else this.light.draw(S.CONE, t.leg, p.s, p.d, p.h, 1.3, 10, 0, -0.3, 0.9 * el, 0.8 * el, 0.6 * el, 0.22 * a, seed + i * 0.07); }
      }
    }
    // A siren's two beams going round, seen in the air: a breath of red on a dry night, long arms of it in rain and fog. With reduced motion there are none.
    if (shared.uBeacon.value.x > 0.05 && !this.calm) for (const t of sim.traffic) if (t.siren && t.leg === c.leg && Math.abs(t.s - c.s) < 90) for (let i = 1; i > -2; i -= 2) {
      const a = shared.uBeacon.value.y, way = (i > 0 ? a : Math.PI - a) + t.yaw, L = 6 + 7 * haze, p = this.on(t, 0.39 * i, 1.5, 0.31); this.light.draw(S.CONE, t.leg, p.s, p.d, p.h, 1.5, Math.cos(way) * L, Math.sin(way) * L, -0.25, 1.7, 0.1, 0.1, (0.1 + 0.42 * haze) * (0.5 + 0.5 * el), 0.4 + i * 0.2);
    }
    // Rain and mist hang in the light of the street lamps.
    const wetAir = Math.max(rain * 0.9, fog * 0.5) * el;
    if (wetAir > 0.05) {
      const P = LAMPS[c.leg.spec.place], end = c.leg.length - Math.max(22, P.gap * 0.5);
      for (let k = Math.max(1, Math.ceil((c.s + 3) / P.gap)), n = 0; n < 3; k++, n++) {
        const s = k * P.gap; if (s > end || s > c.s + 130) break; if (c.leg.inTunnel(s - 6) || c.leg.inTunnel(s + 6) || (c.leg.twin && s < 28)) continue; const at = c.leg.at(s, this.f).half - P.d - 1.4;
        for (let side = -1; side < (P.both ? 2 : 0); side += 2) {
          const lit = lampLit(k) * (1 - (s - c.s) / 170); if (rain * el > 0.08) this.light.draw(S.POUR, c.leg, s, side * at, P.h - 0.1, 2.2 + P.h * 0.34, 0, side * -0.12 * P.h, -P.h, 1.25, 0.8, 0.44, el * lit * 1.5, (k * 0.29 + side * 0.17 + 1) % 1, rain);
          this.light.draw(S.HALO, c.leg, s, side * at, P.h - 0.15, 1.2 + P.h * 0.5, 0, 0, 0, 1.25, 0.72, 0.34, wetAir * 1.15 * lit, (k * 0.37 + side * 0.11 + 1) % 1);
        }
      }
    }
    // In fog a car ahead is two soft red discs long before it is a car.
    const thick = smooth(0.25, 0.75, fog) * open * el;
    if (thick > 0.02) {
      if (r && rival && r.leg === c.leg && r.s > c.s) { const gap = r.s - c.s, a = thick * smooth(5, 22, gap) * smooth(230, 120, gap); for (let i = 0; i < 2; i++) { const q = rival.points.tail[i ? rival.points.tail.length - 1 : 0]; if (!q) continue; const p = this.from(r, rival, q); p.s -= 0.35; this.light.draw(S.DISC, r.leg, p.s, p.d, p.h, 0.5 + gap * 0.014, 0, 0, 0, 2.1, 0.17, 0.1, a, 0.3 + i * 0.4); } }
      for (const t of sim.traffic) { const gap = t.s - c.s; if (t.dir < 0 || t.leg !== c.leg || gap < 8 || gap > 150) continue; const a = thick * 0.6 * smooth(8, 26, gap) * smooth(150, 90, gap), q = trafficLamps(t.kind, t.tint).tail; for (let i = -1; i < 2; i += 2) { const p = this.on(t, i * q[0]!, q[1]!, q[2]! + 0.35); this.light.draw(S.DISC, t.leg, p.s, p.d, p.h, 0.32 + gap * 0.007, 0, 0, 0, 1.6, 0.14, 0.08, a, 0.5 + i * 0.2); } }
    }
    // An oncoming car telling you off with its high beams.
    if (!this.calm) for (const t of sim.traffic) if (t.flash && t.dir < 0 && t.leg === c.leg && t.s > c.s + 4 && t.s < c.s + 140) { const a = Math.min(1, t.flash / 0.25); const q = trafficLamps(t.kind, t.tint).head; for (let i = -1; i < 2; i += 2) { const p = this.on(t, i * q[0]!, q[1]!, q[2]! - 0.05, Math.PI); this.light.draw(S.BEAM, t.leg, p.s, p.d, p.h, (0.5 + (t.s - c.s) * 0.013) * a, 0, 0, 0, 1.4, 1.2, 0.85, a * 0.85 * this.facing(c, t), 0.3 + i * 0.2); } }
    this.dare = Math.max(0, this.dare - dt);
    if (this.dare > 0 && r && !this.calm) this.light.draw(S.BEAM, r.leg, r.s - 2.3, r.d, 0.8, 1.6 * Math.min(1, this.dare / 0.3), 0, 0, 0, 1.6, 0.9, 0.4, Math.min(1, this.dare / 0.3), 0.7);
    if (this.beam > 0 && !this.calm) {
      // High beams burst on the glass of whoever is in front.
      let s = 1e9, d = 0, leg = c.leg, len = 4.4; for (const t of sim.traffic) if (t.leg === c.leg && t.dir > 0 && t.s > c.s + 3 && t.s < s && t.s < c.s + 70 && Math.abs(t.d - c.d) < 3) { s = t.s; d = t.d; len = t.length; }
      if (r && r.leg === c.leg && r.s > c.s && r.s < Math.min(s + 30, c.s + 80)) { s = r.s; d = r.d; leg = r.leg; len = 4.3; }
      if (s < 1e8) this.light.draw(S.BEAM, leg, s - len / 2 - 0.15, d, 0.95, (1.7 + (s - c.s) * 0.04) * (0.6 + 0.4 * this.beam), 0, 0, 0, 1.5, 1.35, 1.0, this.beam, 0.5);
    }
  }

  private flame(c: CarState, m: CarModel, punch: number): void {
    const fr = fxUniforms.uFrame.value, X = m.points.exhaust;
    for (let i = 0; i < X.length; i++) { const x = X[i]!, p = this.from(c, m, x), j = Math.sin(fr * 12.9 + i * 4) * 0.5 + 0.5, len = 0.62 + j * 0.42 + punch * 1.3; this.light.draw(S.FLAME, c.leg, p.s, p.d, p.h, 0.13 + punch * 0.12, -Math.cos(c.yaw) * len, -Math.sin(c.yaw) * len, 0.05 + 0.05 * j, 1.7, 0.16, 0.3, 1, 0.3 + i * 0.31); }
  }
  private exhaust(c: CarState, m: CarModel, dt: number): void {
    this.punch *= Math.exp(-dt / 0.12); this.pop = Math.max(0, this.pop - dt);
    if (c.boosting) this.flame(c, m, this.punch); else if (this.pop > 0) this.flame(c, m, -0.25);
  }

  /** Boost costs nothing just now: the ends of the pipes glow and a small blue flame sits on them, tall at first and dying as the seconds run out. Nothing like the long red one of boosting. */
  private gift(c: CarState, m: CarModel, left: number, size: number, dt: number): void {
    const G = this.free, X = m.points.exhaust, soft = this.calm ? 0.6 : 1; if (left > G.left + 0.05 && this.crash.t < 0) {
      G.all = Math.max(0.4, left);
      for (const x of X) { const p = this.from(c, m, x); this.light.add(this.q.at(c.leg, p.s - 0.1, p.d, p.h).go(c.vs, c.vd, 0).look(S.STAR, 0.6 * size * soft, 0.5, 0.16).tint(0.3, 0.75, 2)); for (let i = 0; i < 4 * soft; i++) this.light.add(this.q.at(c.leg, p.s, p.d, p.h).go(c.vs * (0.9 - 0.12 * R()), c.vd + spread(2.2), 0.6 + R() * 2).look(S.SPARK, 0.011, 0.6, 0.2 + R() * 0.2).tint(0.35, 0.8, 2).feel(1, 12, 0.3, 0.03)); }
    }
    G.left = left; const u = this.crash.t < 0 ? clamp(left / G.all, 0, 1) : 0, last = left < 0.4 && !this.calm ? (fxUniforms.uFrame.value % 3 ? 1 : 0.45) : 1; // it gutters before it goes
    const want = u > 0 ? (0.45 + 0.55 * u) * last : 0; G.lit = damp(G.lit, want, want > G.lit ? 0.03 : 0.09, dt); if (G.lit < 0.02) return;
    const a = G.lit, along = -Math.cos(c.yaw), across = -Math.sin(c.yaw);
    for (let i = 0; i < X.length; i++) {
      const p = this.from(c, m, X[i]!), s = p.s, d = p.d, h = p.h, len = (0.3 + 0.42 * u) * (c.boosting ? 0.6 : 1);
      this.light.draw(S.POOL, c.leg, s - 0.2, d, 0.035, 0.42 + 0.16 * u, 1, 0, 0, 0.1, 0.3, 0.95, (0.42 * a) / X.length, 0.2 + i * 0.3, 0, 1.25);
      this.light.draw(S.HALO, c.leg, s + 0.02, d, h, 0.5, 0, 0, 0, 0.25, 0.6, 1.7, (0.5 * a) / X.length, 0.4 + i * 0.2);
      if (u > 0) this.light.draw(S.PILOT, c.leg, s, d, h, 0.13 + 0.05 * u, along * len, across * len, 0.02 + 0.06 * u, 1, 1, 1, Math.min(1, a * 1.5), 0.3 + i * 0.31, 1 - u);
      this.light.draw(S.EMBER, c.leg, s - 0.03, d, h, 0.15, 0, 0, 0, 1.9, 0.62, 0.16, Math.min(1, a * 1.3), 0.1 + i * 0.4);
    }
  }

  /**
   * You in somebody's slipstream: the air they've torn open comes back along both your flanks and over your roof, and you're inside it. Near it but not in it, only
   * their wake shows, two faint lines down its edges, so there's something to steer into. It follows the road, keeps out of the lane ahead, and lets go of you gently.
   */
  private slip(sim: Sim, tall: number, eye: THREE.Vector3, dt: number): void {
    const c = sim.car, K = this.wake, r = sim.rival, far = sim.mods.draftReach, wide = sim.mods.draftWide; if (this.crash.t >= 0) { K.in = K.near = 0; return; }
    let best = 1e9, id = -2, gap = 0, d = 0, w = 0, top = 0, len = 0, reach = 0;
    for (let i = -1; i < sim.traffic.length; i++) {
      const t = i < 0 ? null : sim.traffic[i]!, b = t ?? r; if (!b || b.leg !== c.leg || (t && t.dir < 0)) continue; const g = b.s - c.s, L = t ? t.length : 4.3, room = g - L / 2 - 2.1, to = (t ? (L > 8 ? 46 : 38) : 52) * far, off = Math.abs(b.d - c.d);
      if (room < 0.4 || room > to || off > 5.4 || room + off * 9 > best) continue; best = room + off * 9; id = t ? t.id : -1; gap = g; d = b.d; w = t ? t.width : 1.75; len = L; top = L > 6 ? 2.5 : 1.2; reach = to;
    }
    if (id !== -2 && (id === K.id || K.in + K.near < 0.03)) { K.id = id; K.gap = gap; K.d = d - c.d; K.w = w; K.len = len; K.top = top; } // one car at a time: the last one's air dies away first
    const mine = id !== -2 && id === K.id, off = Math.abs(K.d), edge = (0.55 + K.w * 0.42) * wide, kerb = c.leg.at(c.s, this.f).half - 0.35;
    K.in = damp(K.in, mine ? c.draft : 0, 0.12, dt); K.near = damp(K.near, mine ? smooth(22, 32, c.speed) * smooth(0.45, 0.1, c.draft) * smooth(edge + 3.4, edge + 0.9, off) * smooth(reach, reach * 0.55, gap - K.len / 2 - 2.1) : 0, 0.2, dt);
    const T = this.trails, L = c.leg, slow = this.calm ? 0.45 : 1, from = c.s + K.gap - K.len / 2, clear = 1 - 0.35 * shared.uRain.value, n = AIR_POINTS; this.blown += dt * slow * (1 + 0.35 * K.in);
    if (K.in > 0.04) {
      const end = c.s - 4, all = from - end, long = clamp(all * 0.42, 4.2, 10), many = this.calm ? 5 : 10;
      for (let i = 0; i < many; i++) {
        const go = this.blown * (1.15 + 0.3 * noise(i, 1)) + i * 0.381, pass = Math.floor(go) % 89, u = go - Math.floor(go), a = noise(i, pass), b = noise(i + 30, pass), side = i & 1 ? 1 : -1, head = from - u * (all + long * 0.6), s0 = Math.max(end, head), s1 = Math.min(from, head + long); if (s1 - s0 < 0.6) continue;
        for (let k = 0; k < n; k++) {
          // Off its shoulder, out round yours, and in again behind you with a curl.
          const s = s0 + ((s1 - s0) * k) / (n - 1), q = smooth(0, 1, (from - s) / Math.max(1, from - c.s - 1.7)), past = smooth(c.s - 0.8, c.s - 5.2, s), o = k * 3;
          AIR[o] = s; AIR[o + 1] = clamp(c.d + lerp(K.d + side * K.w * (0.38 + 0.12 * a), side * (1.05 + 0.24 * a + 0.16 * Math.abs(Math.sin(c.yaw)) * 4), q) - side * past * (0.1 + 0.35 * b) + 0.05 * Math.sin(s * 1.3 + i * 2 + this.t * 3 * slow), -kerb, kerb); AIR[o + 2] = lerp(0.3 + b * (K.top - 0.4), 0.34 + b * Math.min(0.85, tall - 0.5), q) + past * 0.22 * (a - 0.3);
        }
        T.air(L, Math.min(1, K.in * 1.15) * (0.55 + 0.45 * a) * smooth(0, 0.12, u) * smooth(1, 0.8, u) * clear, a, 0.028 + 0.026 * b, head * 0.6, eye);
      }
      for (let i = 0; i < (this.calm ? 1 : 2); i++) { // over the roof, close to it: nothing in front of the windscreen
        const go = this.blown * (1.5 + 0.3 * noise(i, 2)) + i * 0.37, pass = Math.floor(go) % 89, u = go - Math.floor(go), a = noise(i + 60, pass), x = ((i + pass) & 1 ? 1 : -1) * (0.34 + 0.24 * a), s1 = c.s + 0.75 - u * 1.6, s0 = s1 - 1.9;
        for (let k = 0; k < n; k++) { const s = s0 + ((s1 - s0) * k) / (n - 1), q = smooth(c.s - 0.5, c.s - 2.6, s), o = k * 3; AIR[o] = s; AIR[o + 1] = c.d + x * (1 + 0.35 * q) + Math.sin(c.yaw) * (s - c.s); AIR[o + 2] = tall + 0.08 - q * 0.34 + 0.02 * Math.sin(s * 3 + this.t * 5 * slow); }
        T.air(L, smooth(0.25, 0.8, K.in) * 0.8 * smooth(0, 0.15, u) * smooth(1, 0.7, u) * clear, a, 0.026, s0 * 0.6, eye);
      }
    }
    if (K.near > 0.03) {
      const all = Math.min(16, reach * 0.5), long = 5.5, many = this.calm ? 3 : 7;
      for (let i = 0; i < many; i++) {
        const go = this.blown * 0.8 + i * 0.5 + noise(i, 4) * 0.2, pass = Math.floor(go) % 89, u = go - Math.floor(go), a = noise(i + 90, pass), side = i & 1 ? 1 : -1, head = from - u * all, s0 = Math.max(from - all, head - long * 0.5), s1 = Math.min(from, head + long * 0.5); if (s1 - s0 < 0.6) continue;
        for (let k = 0; k < n; k++) { const s = s0 + ((s1 - s0) * k) / (n - 1), q = (from - s) / all, o = k * 3; AIR[o] = s; AIR[o + 1] = clamp(c.d + K.d + side * lerp(K.w * 0.46, edge, smooth(0, 0.6, q)) + 0.16 * q * Math.sin(s * 0.9 + i * 2.4 + this.t * 2 * slow), -kerb, kerb); AIR[o + 2] = 0.24 + 0.4 * a * (1 - 0.4 * q); }
        T.air(L, K.near * (0.5 + 0.3 * a) * smooth(0, 0.15, u) * smooth(1, 0.7, u) * clear, a, 0.034 + 0.02 * a, head * 0.6, eye);
      }
    }
  }

  private moths(c: CarState, rain: number): void {
    const P = c.leg.spec.place; if (rain > 0.2 || (P !== 'touge' && P !== 'coast') || shared.uElectric.value < 0.5) return; const L = LAMPS[P];
    for (let k = Math.ceil((c.s - 2) / L.gap), n = 0; n < 2; k++, n++) { const s = k * L.gap; if (c.leg.inTunnel(s) || s > c.leg.length) continue; c.leg.at(s, this.f); for (let i = 0; i < 5; i++) { const a = this.t * (1.6 + i * 0.37) + i * 1.9 + k, q = 0.35 + 0.3 * Math.sin(a * 1.7 + i); this.light.draw(S.MOTH, c.leg, s + Math.cos(a) * q, -(this.f.half - 1.4) + Math.sin(a * 1.3) * q, L.h - 0.15 + Math.sin(a * 2.1) * 0.35, 0.075, 0, 0, 0, 1.5, 1.2, 0.8, 0.95, (i * 0.23) % 1); } }
  }

  // ───────── strokes on the picture ─────────

  private picture(sim: Sim, camera: THREE.PerspectiveCamera, dt: number): void {
    const g = this.solid, c = sim.car, ax = Math.max(1, camera.aspect), ay = Math.max(1, 1 / camera.aspect);
    this.swish.t += dt; this.blot.t += dt; this.rush = damp(this.rush, c.boosting ? 0.8 : smooth(0.9, 1.06, c.speed / c.stats.top) * 0.3, c.boosting ? 0.25 : 0.4, dt);
    if (this.calm) return;
    const vx = this.view[0]!, vy = this.view[1]!, me = this.view[4]!, fr = fxUniforms.uFrame.value;
    const many = this.rush * 24;
    for (let i = 0; i < many; i++) {
      // Each stroke runs outwards along its own line, a little further every frame, and dries before it starts again somewhere else. Only its bristles are redrawn on twos.
      const run = this.t / (0.34 + 0.2 * noise(i, 3)) + noise(i, 9), id = Math.floor(run) % 997, u = run - Math.floor(run), wet = Math.min(1, u / 0.2) * Math.min(1, (1 - u) / 0.35) * Math.min(1, many - i);
      // Mostly to the sides, some above, none straight below: that's road.
      const n0 = noise(i, id) * 2 - 1, a = (i & 1 ? 0 : Math.PI) + (i & 1 ? 1 : -1) * (n0 * Math.abs(n0) * 1.2 + 0.22), dx = Math.cos(a), dy = Math.sin(a);
      const R0 = Math.min(((dx > 0 ? ax : -ax) - vx) / (dx || 1e-3), ((dy > 0 ? ay : -ay) - vy) / (dy || 1e-3)), from = R0 * (0.54 + 0.16 * noise(i + 50, id) + u * (0.1 + 0.16 * u));
      const x0 = vx + dx * from, x1 = vx + dx * R0 * 1.06; if (vy + dy * R0 < 0.05 && Math.min(x0, x1) < me + 0.5 && Math.max(x0, x1) > me - 0.5) continue; // never across your own car
      g.stroke(S.SPEED, x0, vy + dy * from, x1, vy + dy * R0 * 1.06, 0.012 + 0.055 * noise(i + 90, id) ** 2 * (0.4 + this.rush), noise(i + 7, id) + 0.005 * noise(i, fr), 0, 1.25, 1.2, 1.15, (0.2 + 0.38 * this.rush) * wet * 1.25);
    }
    const w = this.swish; if (w.t < 0.24) {
      const u = w.t / 0.24, many = 2 + Math.min(3, w.chain >> 1), C = w.chain < 2 ? PALE : w.chain < 4 ? AMBER : PINK;
      // Along the line the other car takes out of the picture.
      for (let i = 0; i < many; i++) { const lean = 0.95 - i * 0.24, x0 = w.side > 0 ? Math.max(vx + 0.42 * ax, me + 0.5) : Math.min(vx - 0.42 * ax, me - 0.5), y0 = vy - 0.1 - 0.3 * lean, k = 1 + 0.05 * noise(i, 5); g.stroke(S.STREAK, x0, y0, w.side * Math.max(ax * 1.12 * k, w.side * x0 + 0.3), y0 - (ax * 0.62) * lean, (0.02 + 0.034 * w.power) * (1 - i * 0.12), w.side * (((w.seed + i * 0.37) % 0.9) + 0.05), u, C[0]!, C[1]!, C[2]!, 0.45 + 0.3 * w.power); }
    }
    const B = this.blot; if (B.t < 1.25) {
      // Ink let go at the top of the paper: it opens downwards at both sides, and is gone in a second.
      const u = B.t / 1.25, set = B.win ? WIN : LOSE, wide = Math.min(1, 0.6 + ax * 0.25);
      for (let i = 0; i < 4; i++) {
        const side = i & 1 ? 1 : -1, low = i >> 1, C = set[[0, 1, 1, 2][i]!]!, j = noise(i, B.seed), v = clamp(u * 1.1 - low * 0.06, 0, 1), sink = (1 - (1 - v) ** 2) * 0.22;
        g.stroke(S.BLOT, side * (ax * (low ? 1.02 : 0.86) - 0.12 * j), ay * (low ? 0.32 - 0.2 * j : 0.98) - sink, 0, 0, (low ? 0.5 : 0.85) * wide * (0.9 + 0.2 * j), (B.seed + i * 0.23) % 1, v, C[0]!, C[1]!, C[2]!, i === 3 ? 0.4 : 0.7);
      }
    }
  }

  clear(): void { this.solid.clear(); this.light.clear(); this.trails.clear(); this.marks.clear(); this.air.clear(); this.swish.t = this.blot.t = 9; this.gold = this.punch = this.pop = this.steam = this.rush = this.glowYou = this.glowThem = 0; this.wake.id = -2; this.wake.in = this.wake.near = this.free.left = this.free.lit = 0; this.tank.full = true; this.rivalId = ''; this.crash.t = this.touch.what = -1; if (this.mine) this.mine.power = 1; this.mine = null; }
  dispose(): void { this.solid.dispose(); this.light.dispose(); this.trails.dispose(); this.marks.dispose(); this.air.dispose(); disposeLayers(); }
}
const vp = new THREE.Vector3(), W3 = new THREE.Vector3(), spotP = [0, 0, 0];
const PALE = [0.95, 0.68, 0.42], AMBER = [1.15, 0.68, 0.22], PINK = [1.15, 0.26, 0.28];
/** What ended the night. */
const WALL = 0, BACK = 1, LORRY = 2, HEAD = 3, SIDE = 4;
const CLEAR = [0.75, 0.95, 1.1], RED = [1.3, 0.16, 0.12], AMBER_GLASS = [1.3, 0.62, 0.14];
/**
 * How each blow is painted: the mark's colour, metres and how much it leans one way; ink on the road; how much glass, of what, thrown how hard; sparks; and the cloud.
 * A wall is long and hot and all to one side; a lorry's back is a dull, wide thud with its red lamps in it; an oncoming car is white and the most glass.
 */
const BLOWS = [
  { mark: [1.05, 0.3, 0.05], size: 3.4, lean: 0.6, ink: 2.4, glass: 14, throw: 5, hues: [CLEAR, CLEAR, AMBER_GLASS], sparks: 30, cloud: 9, dust: [0.85, 0.82, 0.8] },
  { mark: [0.95, 0.3, 0.14], size: 2.4, lean: 0, ink: 2.6, glass: 30, throw: 0, hues: [CLEAR, RED, CLEAR, AMBER_GLASS], sparks: 16, cloud: 5, dust: [0.8, 0.8, 0.84] },
  { mark: [0.72, 0.07, 0.05], size: 3.2, lean: 0, ink: 3.4, glass: 36, throw: 0, hues: [RED, CLEAR, RED, AMBER_GLASS], sparks: 20, cloud: 12, dust: [0.62, 0.55, 0.5] },
  { mark: [1.1, 1.05, 0.9], size: 3.6, lean: 0, ink: 3, glass: 46, throw: -9, hues: [CLEAR, CLEAR, [1.2, 1.15, 0.95]], sparks: 24, cloud: 8, dust: [1.05, 1.08, 1.15] },
  { mark: [0.95, 0.3, 0.14], size: 2.2, lean: 0.7, ink: 2, glass: 14, throw: 3, hues: [CLEAR, RED], sparks: 22, cloud: 3, dust: [0.8, 0.8, 0.84] },
];
/** A lamp giving out: from this second, this bright. Fewer than three flashes in any second of yours. */
const DYING = [0.24, 0.15, 0.3, 0.75, 0.42, 0, 0.47, 0.55, 0.72, 0.1, 0.95, 0.3, 1.1, 0];
/** Indigo, rose, gold. */
const WIN = [[0.05, 0.12, 0.62], [0.95, 0.2, 0.42], [1.15, 0.62, 0.2]], LOSE = [[0.03, 0.05, 0.16], [0.05, 0.08, 0.24], [0.1, 0.05, 0.16]];
/** The same scribble for the length of one drawing. */
const noise = (i: number, frame: number): number => { const v = Math.sin(i * 127.1 + frame * 311.7) * 43758.5453; return v - Math.floor(v); };
