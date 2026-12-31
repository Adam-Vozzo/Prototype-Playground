import * as THREE from 'three';
import type { CarModel } from '../cars/cars';
import { LAMPS } from '../core/leg';
import { clamp, damp, lerp, smooth } from '../core/rng';
import type { CarState, PlaceId, RoadFrame, SimEvent } from '../core/types';
import { shared } from '../paint/materials';
import type { Sim } from '../sim/sim';
import { Air } from './air';
import { disposeLayers, fxUniforms, layer, LIGHT_FRAG, S, SOLID_FRAG, SPRITE_VERT, TWOS } from './brush';
import { E, Edge } from './edge';
import { Marks } from './marks';
import { Spec, Sprites } from './sprites';
import { Trails } from './trails';

/** 0 = every effect off, to compare (GAMEFEEL §2). */
const JUICE = 1;
const R = Math.random, spread = (n: number): number => (Math.random() - 0.5) * 2 * n;
/** What drifts through the air: how much, size, flutter, strength, two colours. */
const WIND: Record<PlaceId, [number, number, number, number, number, number, number, number, number, number]> = {
  inner: [0.22, 0.045, 0.5, 0.9, 0.95, 0.55, 0.62, 1, 0.82, 0.84],
  bayshore: [0.3, 0.03, 0.2, 0.55, 0.75, 0.85, 0.95, 0.9, 0.95, 1],
  touge: [0.75, 0.075, 0.6, 1, 0.75, 0.3, 0.08, 0.8, 0.55, 0.14],
  coast: [0.55, 0.045, 0.45, 0.9, 0.95, 0.62, 0.68, 0.85, 0.92, 1],
};
interface Point { s: number; d: number; h: number }

/** Tyre smoke, spray, sparks, light trails, speed strokes, skid marks, rain. Reads sim.events and state; never changes them. */
export class Fx {
  readonly root = new THREE.Group();
  /** Reduced motion: no strokes on the picture, no flashes; smoke, sparks and marks stay, smaller. */
  calm = false;
  private solid = new Sprites(280, 40, layer('solids', false, SPRITE_VERT, SOLID_FRAG), 3);
  private light = new Sprites(200, 90, layer('lights', true, SPRITE_VERT, LIGHT_FRAG), 5);
  private trails = new Trails(4); private marks = new Marks(); private air = new Air(); private edge = new Edge();
  private q = new Spec(); private p: Point = { s: 0, d: 0, h: 0 }; private f = {} as RoadFrame; private v = new THREE.Vector3();
  private t = 0; private simTime = -1; private rivalId = ''; private debt = new Float32Array(64);
  private glowYou = 0; private glowThem = 0; private gold = 0; private punch = 0; private pop = 0; private steam = 0; private beam = 0; private dare = 0; private rush = 0;
  private swish = { t: 1, side: 1, power: 0, chain: 0, seed: 0.3 }; private blot = { t: 9, win: true, seed: 0 };

  constructor() {
    // Layer 1: in the picture, not in the road's reflection. Light joins the reflection only on a wet road (update).
    for (const m of [this.marks.mesh, this.solid.mesh, this.air.mesh, this.edge.mesh]) m.layers.set(1);
    this.root.add(this.marks.mesh, this.trails.mesh, this.solid.mesh, this.light.mesh, this.air.mesh, this.edge.mesh);
  }

  /** A point given in the car's own space (x right, y up, z back), as road space. */
  private on(c: CarState, x: number, y: number, z: number): Point {
    const cos = Math.cos(c.yaw), sin = Math.sin(c.yaw), p = this.p;
    p.s = c.s - z * cos - x * sin; p.d = c.d - z * sin + x * cos; p.h = y; return p;
  }
  /** How many to throw this frame for a steady `rate` a second. `slot` keeps the change. */
  private due(slot: number, rate: number, dt: number): number { const n = (this.debt[slot] = this.debt[slot]! + rate * dt); const w = Math.floor(n); this.debt[slot] = n - w; return Math.min(w, 6); }

  update(sim: Sim, you: CarModel, rival: CarModel | null, camera: THREE.PerspectiveCamera, dt: number): void {
    const c = sim.car, r = sim.rival, W = c.leg.spec.weather, eye = this.v.setFromMatrixPosition(camera.matrixWorld), size = this.calm ? 0.75 : 1;
    this.t += dt; fxUniforms.uFrame.value = Math.floor(this.t * TWOS); fxUniforms.uAspect.value = camera.aspect;
    if (sim.time !== this.simTime && JUICE) { this.simTime = sim.time; for (const e of sim.events) this.event(e, sim, you, size); }
    const open = 1 - shared.uTunnel.value, mirrored = W.wet > 0.25 ? 0 : 1; this.trails.mesh.layers.set(mirrored); this.light.mesh.layers.set(mirrored);
    if (dt > 0) {
      this.tyres(c, you, 0, size, dt); if (r && rival) this.tyres(r, rival, 8, size, dt);
      this.engine(c, 16, size, dt);
      this.spray(sim, you, rival, W.wet, W.rain * open, size, dt);
      this.scrape(c, dt);
      if (W.rain * open > 0.1) this.rings(c, W.rain, dt);
    }
    this.solid.step(dt, eye, c.vs, c.vd, TWOS); this.light.step(dt, eye, c.vs, c.vd, TWOS);
    this.lamps(sim, you, rival, W.rain, W.fog, open, eye, dt);
    this.exhaust(c, you, dt); if (r && rival && r.boosting) this.flame(r, rival, 0);
    this.slip(sim); this.moths(c, W.rain);
    const w = WIND[c.leg.spec.place]; this.air.carry(w[0] * (1 - W.rain * 0.8) * open, w[1], w[2], w[3], w[4], w[5], w[6], w[7], w[8], w[9]);
    this.air.update(camera, clamp(W.rain * 1.05, 0, 1) * open * (this.calm ? 0.55 : 1), c.s - 5, c.d, 1.2, dt);
    this.picture(sim, camera, dt);
    this.solid.flush(); this.light.flush(); this.marks.flush();
  }

  // ───────── things that happen: everything lands on this frame ─────────

  private event(e: SimEvent, sim: Sim, you: CarModel, size: number): void {
    const c = sim.car, L = c.leg;
    switch (e.t) {
      case 'wall': this.hit(c, e.s, e.d + e.side * 0.92, 0.55, e.side, e.power, size, true); break;
      case 'bump': this.hit(c, e.s + (e.power > 0.13 ? 1.7 : 0), e.d + e.side * 0.95, 0.75, e.side, e.power, size, false); break;
      case 'near': {
        const n = Math.min(e.chain, 5), w = this.swish; w.t = 0; w.side = e.side; w.power = clamp(0.4 + e.power * 0.4 + n * 0.09, 0, 1); w.chain = n; w.seed = 0.15 + R() * 0.8;
        // The air between the two cars, and what it tears off the road.
        for (let i = 0; i < 2 + n; i++) { const k = this.q.at(L, c.s + 1.5 - i * 0.7, c.d + e.side * (1.05 + R() * 0.3), 0.35 + R() * 0.9).go(c.vs * 0.55, c.vd + e.side * 0.6, spread(0.4)).look(S.SWISH, 0.05 + 0.05 * w.power, 1.4, 0.2 + 0.05 * i, 0.75).feel(0.5, 0, 0, 0.11); this.warm(k, n); this.light.add(k); }
        break;
      }
      case 'shift': if (e.up && c.rev > 0.5) this.pop = 0.1; break;
      case 'boost': if (e.on) {
        this.punch = 1; this.rush = 1;
        for (const x of you.points.exhaust) { const p = this.on(c, x.x, x.y, x.z + 0.35); this.light.add(this.q.at(L, p.s, p.d, p.h).go(c.vs, c.vd, 0).look(S.STAR, 0.75 * size, 0.5, 0.13).tint(1.8, 0.55, 0.2)); }
        for (let i = 0; i < 9; i++) { const p = this.on(c, spread(0.8), 0.25, 2.2); this.solid.add(this.q.at(L, p.s, p.d, p.h).go(c.vs * 0.86 - R() * 3, spread(5), R() * 1.2).look(S.PUFF, 0.26 * size, 3, 0.4 + R() * 0.2, 0.8).tint(0.95, 0.9, 0.92).feel(0.3)); }
      } break;
      case 'slide': if (e.on) for (let i = 0; i < 8; i++) this.puff(c, you.points.tyres[2 + (i & 1)], 1.25 * size, 0.95, i * 0.012);
        else if (e.time > 0.8) { const n = Math.min(18, 6 + e.time * 5); for (let i = 0; i < n; i++) { const p = this.on(c, spread(0.8), 0.15, 1.6); this.drop(p, c, spread(4), 1.5 + R() * 2.5, 0.035, L.spec.weather.wet > 0.4); } }
        break;
      case 'overheat': this.steam = 1.6; for (let i = 0; i < 8; i++) this.vapour(c, 0.95, 0.9, 1.4 * size, 0.8, i * 0.02); break;
      case 'flash': this.beam = 1; break;
      case 'duel': if (e.phase === 'start') { this.gold = 0.5; break; }
        this.blot.t = 0; this.blot.win = e.phase === 'win'; this.blot.seed = R();
        if (e.phase === 'win') this.splash(c, size); break;
      case 'pass': if (e.you) { for (const side of [-1, 1]) for (let i = 0; i < 4; i++) this.light.add(this.q.at(L, c.s + 2 - i, c.d + side * 1.2, 0.3 + i * 0.3).go(c.vs * 0.5, side * 0.8, 0).look(S.SWISH, 0.07, 1.3, 0.28, 0.7).tint(1.5, 1.2, 0.9).feel(0.5, 0, 0, 0.12)); this.rush = Math.max(this.rush, 0.6); } break;
      case 'kick': this.rush = Math.max(this.rush, 0.35 + e.power * 0.5); if (e.why !== 'boost') this.pop = 0.12 + 0.1 * e.power; break;
      case 'joint': if (L.spec.weather.wet > 0.4) for (let i = 0; i < 2 + e.power * 3; i++) { const p = this.on(c, i & 1 ? 0.8 : -0.8, 0.05, 1.3); this.drop(p, c, i & 1 ? 1.6 : -1.6, 0.8 + R() * 1.6, 0.03, true); } break;
      case 'challenge': this.dare = 0.6; break;
      case 'guard': this.light.add(this.q.at(L, c.s + 0.4, c.d, 0.7).go(c.vs, c.vd, 0).look(S.STAR, 1.5 * size, 0.7, 0.18).tint(0.35, 0.9, 1.5)); break;
      case 'round': this.gold = 1; this.blot.t = 0.25; this.blot.win = true; this.blot.seed = R(); break;
      case 'cooled': for (let i = 0; i < 4; i++) this.vapour(c, 0.95, 0.95, 0.9 * size, 0.5, i * 0.04); break;
      case 'wrecked': this.hit(c, c.s + 1.5, c.d, 0.7, 1, 1, size * 1.3, false); for (let i = 0; i < 16; i++) this.vapour(c, 0.2, 0.24, 1.8, 1.6, i * 0.05); break;
    }
  }
  /** A near-miss chain warms from paper white through gold to hot pink. */
  private warm(k: Spec, n: number): Spec { return n < 2 ? k.tint(1.25, 1.3, 1.45) : n < 4 ? k.tint(1.8, 1.25, 0.5) : k.tint(2, 0.5, 0.62); }

  /** Metal against something hard. Every number below comes from `power`. */
  private hit(c: CarState, s: number, d: number, h: number, side: number, power: number, size: number, wall: boolean): void {
    const L = c.leg, V = Math.max(8, c.vs), n = Math.round((5 + power * 34) * (this.calm ? 0.5 : 1));
    this.light.add(this.q.at(L, s, d - side * 0.05, h).go(V * 0.92, 0, 0).look(S.STAR, (0.4 + power * 1.25) * size, 0.45, 0.12 + power * 0.07).tint(1.9, 0.8, 0.22));
    for (let i = 0; i < n; i++) {
      const fast = R(); this.light.add(this.q.at(L, s + spread(0.3), d - side * 0.08, h + spread(0.25)).go(V * (0.45 + 0.6 * fast), -side * (0.6 + R() * (3 + power * 6)), 0.6 + R() * (2.2 + power * 4.2))
        .look(S.SPARK, 0.011 + 0.012 * R() + power * 0.008, 0.6, 0.28 + R() * (0.3 + power * 0.5)).tint(1.9, 0.62 + R() * 0.3, 0.12).feel(1.1, 13, 0.46, 0.028));
    }
    const chips = Math.round(2 + power * 9); for (let i = 0; i < chips; i++) { const pale = R() < 0.5 && wall; this.solid.add(this.q.at(L, s + spread(0.5), d - side * 0.1, h + spread(0.3)).go(V * (0.6 + R() * 0.35), -side * (0.5 + R() * 3.5), 1.5 + R() * 3.5).look(S.CHIP, 0.03 + R() * 0.045, 1, 0.7 + R() * 0.5).tint(pale ? 0.6 : 0.95, pale ? 0.6 : 0.92, pale ? 0.66 : 0.86).feel(0.9, 14, 0.35)); }
    const dust = Math.round(1 + power * 7); for (let i = 0; i < dust; i++) this.solid.add(this.q.at(L, s - R() * 1.6, d - side * 0.15, 0.3 + R() * 0.6).go(V * (0.55 + 0.25 * R()), -side * R() * 2, 0.6 + R()).look(S.PUFF, (0.2 + power * 0.22) * size, 3, 0.35 + R() * 0.4, 0.8).tint(0.8, 0.78, 0.8).feel(0.35));
  }

  /** Winning: a held breath let go. Water thrown out in a crown, ink opening behind it, one slow second long. */
  private splash(c: CarState, size: number): void {
    const L = c.leg; this.gold = 1;
    // A crown of water, long strokes thrown up and out, and petals that take their time coming down.
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * 6.28 + spread(0.1), out = 4 + R() * 7, warm = i % 4 === 0; this.light.add(this.q.at(L, c.s + Math.cos(a) * 2.5, c.d + Math.sin(a) * 1.2, 0.1).go(c.vs + Math.cos(a) * out, Math.sin(a) * out, 4 + R() * 6)
        .look(S.SPARK, (0.018 + R() * 0.03) * size, 0.7, 0.8 + R() * 0.5, 0.95).tint(warm ? 1.4 : 0.5, warm ? 0.7 : 0.85, warm ? 0.3 : 1.35).feel(0, 11, 0.2, 0.05));
    }
    for (let i = 0; i < 34; i++) { const side = i & 1 ? 1 : -1, k = i % 3; this.solid.add(this.q.at(L, c.s + spread(2.5), c.d + side * (0.8 + R()), 0.5 + R()).go(c.vs * 0.985 + spread(4), side * (1.5 + R() * 6), 3 + R() * 4).look(S.CHIP, (0.07 + R() * 0.07) * size, 1, 1.3 + R() * 0.7).tint(k ? 1.5 : 1.7, k === 1 ? 0.55 : k ? 0.95 : 1.1, k === 1 ? 0.75 : k ? 1 : 0.5).feel(0, 6)); }
    for (let i = 0; i < 2; i++) this.solid.add(this.q.at(L, c.s, c.d, 0.05).go(c.vs, 0, 0).look(S.SHEET, 1.8 * size, 3 + i, 0.5 + i * 0.25, 0.8 - i * 0.25).tint(1.1, 1.2, 1.35));
  }

  // ───────── what the car leaves behind ─────────

  private puff(c: CarState, tyre: THREE.Vector3 | undefined, size: number, a: number, wait = 0): void {
    if (!tyre) return; const p = this.on(c, tyre.x, 0.1, tyre.z + 0.4), back = R() * 0.016 * c.speed;
    this.q.at(c.leg, p.s - back, p.d + spread(0.12), 0.15).go(c.vs * (0.72 + R() * 0.12), c.vd * 0.55 + Math.sin(c.yaw) * -2.2 + spread(0.8), 0.25 + R() * 0.75)
      .look(S.PUFF, (0.2 + R() * 0.11) * size, 3 + R() * 1.6, 0.6 + R() * 0.5, a).tint(0.9, 0.9, 0.96).feel(0.42);
    this.q.glow = 1; this.q.wait = wait; this.solid.add(this.q);
  }
  private drop(p: Point, c: CarState, vd: number, vh: number, size: number, wet: boolean): void {
    this.solid.add(this.q.at(c.leg, p.s, p.d, p.h).go(c.vs * (0.7 + R() * 0.3), vd, vh).look(wet ? S.DROP : S.CHIP, size * (0.6 + R()), 1, 0.45 + R() * 0.3).tint(wet ? 0.95 : 0.3, wet ? 1 : 0.28, wet ? 1.1 : 0.32).feel(0, 11, 0.2));
  }

  private tyres(c: CarState, m: CarModel, slot: number, size: number, dt: number): void {
    const wet = c.leg.spec.weather.wet, T = m.points.tyres, hard = c.braking && c.ax < -13 && c.speed > 12 ? 0.4 : 0, I = Math.max(c.slide * smooth(7, 20, c.speed), hard, (c.bite - 0.86) * 2 * smooth(12, 24, c.speed));
    if (I > 0.14) {
      const n = this.due(slot, 50 * I * lerp(1, 0.36, wet) * (this.calm ? 0.6 : 1), dt);
      for (let i = 0; i < n; i++) this.puff(c, T[2 + ((this.debt[slot + 1]! += 1) & 1)] ?? T[0], size * (0.45 + 0.75 * I) * lerp(1, 0.75, wet), (0.3 + 0.65 * I) * lerp(1, 0.6, wet));
      // Rubber stays on the road.
      const a = clamp(I * 1.1, 0, 1) * lerp(0.8, 0.5, wet);
      for (let i = hard && I === hard ? 0 : 2; i < 4; i++) { const t = T[i]; if (!t) continue; const p = this.on(c, t.x, 0, t.z); this.marks.drag(slot * 10 + i, c.leg, p.s, p.d, 0.018, 0.2 + 0.1 * Math.abs(Math.sin(c.yaw)), 0, 0.045, 0.04, 0.1, Math.min(1, a * 1.25), this.t); }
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

  private mist(leg: CarState['leg'], s: number, d: number, vs: number, vd: number, big: number, a: number, size: number): void {
    this.solid.add(this.q.at(leg, s - R() * vs * 0.016, d + spread(0.12), 0.1).go(vs * (0.6 + R() * 0.15), vd + spread(0.7), 0.7 + R() * 1.2).look(S.SPRAY, big * 0.4 * size, 2.5, 0.34 + R() * 0.24, a).tint(0.8, 0.88, 1.05).feel(0.5));
  }
  /** Water off the tyres of everything that moves fast on a wet road. */
  private spray(sim: Sim, you: CarModel, rival: CarModel | null, wet: number, rain: number, size: number, dt: number): void {
    const W = smooth(0.4, 0.95, wet); if (W <= 0) return; const c = sim.car;
    for (let j = 0; j < 2; j++) {
      const k = j ? sim.rival : c, m = j ? rival : you; if (!k || !m) continue; const I = W * smooth(14, 46, k.speed);
      for (let n = this.due(24 + j, 34 * I * (1 + k.slide), dt); n > 0; n--) { const t = m.points.tyres[2 + (n & 1)] ?? m.points.tyres[0]!, p = this.on(k, t.x, 0.1, t.z + (j ? 0.3 : 0.9)); this.mist(k.leg, p.s, p.d, k.vs, k.vd * 0.6 + Math.sign(t.x) * (0.5 + k.slide * 2), j ? 1.2 : 1.05, (j ? 0.8 : 0.62) * (0.6 + 0.4 * rain), size); }
      if (rain > 0.5 && I > 0.3) for (let i = 2; i < 4; i++) { const t = m.points.tyres[i]; if (!t) continue; const p = this.on(k, t.x, 0.05, t.z + 0.2), up = 0.75 + 0.4 * I; this.solid.draw(S.ROOST, k.leg, p.s, p.d, 0.04, 0.34, -2.1 * I, Math.sign(t.x) * 0.35, up, 0.92, 0.98, 1.08, 0.55 * (rain - 0.3), i * 0.37 + j * 0.11, 0); }
    }
    for (let i = 0; i < sim.traffic.length; i++) {
      const t = sim.traffic[i]!, gap = t.leg === c.leg ? t.s - c.s : 200; if (gap < -14 || gap > 120) continue;
      const tall = t.kind === 'truck' || t.kind === 'bus', I = W * smooth(10, 26, t.speed) * (1 - gap / 150);
      for (let n = this.due(32 + (t.id & 31), (tall ? 34 : 15) * I, dt); n > 0; n--) { const side = n & 1 ? 1 : -1, back = t.dir * (t.length / 2 + (tall && (n & 2) ? -2.5 : 0.2)); this.mist(t.leg, t.s - back, t.d + side * t.width * 0.5, t.vs * t.dir, side * (tall ? 1.7 : 0.8), tall ? 1.7 : 0.95, tall ? 0.78 : 0.7, size); }
    }
  }

  private rings(c: CarState, rain: number, dt: number): void {
    for (let n = this.due(21, 200 * rain, dt); n > 0; n--) { const ahead = 4 + R() * 30; this.solid.add(this.q.at(c.leg, c.s + c.vs * 0.1 + ahead, c.d + spread(2 + ahead * 0.25), 0.03).look(S.RING, 0.05 + R() * 0.07 + ahead * 0.003, 1.6, 0.26, 0.6).go(0, 0, 0).tint(1.1, 1.15, 1.2)); }
  }

  // ───────── light ─────────

  /** How brightly a car's tail lamps paint. Nothing on a straight: it's a slide, a hard bend or a boost that draws. */
  private want(k: CarState): number { return clamp(k.slide * 0.95 + (k.boosting ? 0.85 : 0) + smooth(7, 15, Math.abs(k.ay)) * 0.5, 0, 1) * smooth(6, 16, k.speed); }
  private tail(i: number, k: CarState, m: CarModel, j: number, power: number, warm: number, hold: number, life: number, eye: THREE.Vector3, dt: number): void {
    const t = m.points.tail[j ? m.points.tail.length - 1 : 0]; if (!t) return; const p = this.on(k, t.x, t.y, t.z + 0.04);
    // Paint leaves along the car's own back, then bends to follow the road: that's what draws the curve in a slide.
    this.trails.lamp(i, k.leg, p.s, p.d, p.h, power * JUICE, warm, k.vs, hold, life, 0.2, -Math.sin(k.yaw) * k.speed * (1 - hold) * (0.4 + k.slide * 1.3) + k.vd * hold * 0.8 + Math.sign(t.x) * 0.25 * power, 0.3 * smooth(12, 50, k.speed) + (k.braking ? 0.25 : 0), eye, dt);
  }
  private lamps(sim: Sim, you: CarModel, rival: CarModel | null, rain: number, fog: number, open: number, eye: THREE.Vector3, dt: number): void {
    const c = sim.car, r = sim.rival, T = this.trails; T.begin(); this.gold = Math.max(0, this.gold - dt / 1.8);
    const g = Math.max(this.want(c), this.gold); this.glowYou = damp(this.glowYou, g, g > this.glowYou ? 0.07 : 0.45, dt);
    T.car(0, c.leg, c.s, c.d, c.yaw, eye); if (r) T.car(1, r.leg, r.s, r.d, r.yaw, eye);
    for (let j = 0; j < 2; j++) this.tail(j, c, you, j, this.glowYou, Math.max(c.boosting ? 0.45 : 0, this.gold), 0.84, 0.35 + 0.7 * this.glowYou, eye, dt);
    if (r && rival) {
      if (r.id !== this.rivalId) { this.rivalId = r.id; T.drop(2, 4); }
      const h = Math.max(this.want(r), sim.duel.on ? 0.3 : 0); this.glowThem = damp(this.glowThem, h, h > this.glowThem ? 0.07 : 0.45, dt);
      for (let j = 0; j < 2; j++) this.tail(2 + j, r, rival, j, this.glowThem, r.boosting ? 0.45 : 0, 0.45, 0.4 + 0.6 * this.glowThem, eye, dt);
    } else if (this.rivalId) { this.rivalId = ''; T.drop(2, 4); }
    T.flush();
    // Headlights lying in wet air.
    this.beam = c.flash > 0 ? Math.min(1, c.flash / 0.35) : 0;
    const haze = clamp(fog * 0.9 + rain * 0.55, 0, 1) * open, theirs = r ? Math.min(1, r.flash / 0.35) : 0, air = haze + Math.max(this.beam, theirs) * 0.55, el = shared.uElectric.value;
    if (air > 0.04) {
      for (let j = 0; j < 2; j++) { const k = j ? r : c, m = j ? rival : you, hi = j ? theirs : this.beam, wet = haze + hi * 0.55; if (!k || !m || wet < 0.04) continue; for (let i = 0; i < 2; i++) { const q = m.points.head[i ? m.points.head.length - 1 : 0]; if (!q) continue; const p = this.on(k, q.x, q.y, q.z), L = 13 + hi * 9; this.light.draw(S.CONE, k.leg, p.s, p.d, p.h, 1.7, Math.cos(k.yaw) * L, Math.sin(k.yaw) * L, -0.35, 0.95 * el, 0.86 * el, 0.62 * el, (j ? 0.3 : 0.24) * wet * (1 + hi), 0.2 + i * 0.4); } }
      if (haze > 0.04) for (const t of sim.traffic) if (t.leg === c.leg && t.s > c.s && t.s < c.s + 90) for (let i = -1; i < 2; i += 2) this.light.draw(S.CONE, t.leg, t.s + t.dir * t.length * 0.5, t.d + i * t.width * 0.36, 0.65, 1.3, t.dir * 10, 0, -0.3, 0.9 * el, 0.8 * el, 0.6 * el, (t.dir < 0 ? 0.4 : 0.22) * haze, (t.id % 7) / 9 + i * 0.07);
    }
    // An oncoming car telling you off with its high beams.
    if (!this.calm) for (const t of sim.traffic) if (t.flash && t.dir < 0 && t.leg === c.leg && t.s > c.s + 4 && t.s < c.s + 140) { const a = Math.min(1, t.flash / 0.25); for (let i = -1; i < 2; i += 2) this.light.draw(S.BEAM, t.leg, t.s - t.length * 0.5 - 0.1, t.d + i * t.width * 0.36, 0.68, (0.7 + (t.s - c.s) * 0.018) * a, 0, 0, 0, 1.4, 1.3, 1.05, a, 0.3 + i * 0.2); }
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
    for (let i = 0; i < X.length; i++) { const x = X[i]!, p = this.on(c, x.x, x.y, x.z), j = Math.sin(fr * 12.9 + i * 4) * 0.5 + 0.5, len = 0.62 + j * 0.42 + punch * 1.3; this.light.draw(S.FLAME, c.leg, p.s, p.d, p.h, 0.13 + punch * 0.12, -Math.cos(c.yaw) * len, -Math.sin(c.yaw) * len, 0.05 + 0.05 * j, 1.7, 0.16, 0.3, 1, 0.3 + i * 0.31); }
  }
  private exhaust(c: CarState, m: CarModel, dt: number): void {
    this.punch *= Math.exp(-dt / 0.12); this.pop = Math.max(0, this.pop - dt);
    if (c.boosting) this.flame(c, m, this.punch); else if (this.pop > 0) this.flame(c, m, -0.25);
  }

  /** Thin lines of air peeling off the car in front: you're in its shadow. */
  private slip(sim: Sim): void {
    const c = sim.car; if (c.draft < 0.12) return;
    let best = 1e9, d = 0, w = 1.75, top = 1.2, len = 4.4;
    for (const t of sim.traffic) { const g = t.s - c.s; if (t.leg === c.leg && t.dir > 0 && g > 2 && g < 40 && Math.abs(t.d - c.d) < 2.2 && g < best) { best = g; d = t.d; w = t.width; len = t.length; top = t.kind === 'truck' || t.kind === 'bus' ? 2.7 : 1.35; } }
    const r = sim.rival; if (r && r.leg === c.leg) { const g = r.s - c.s; if (g > 2 && g < 40 && g < best && Math.abs(r.d - c.d) < 2.2) { best = g; d = r.d; w = 1.75; len = 4.3; top = 1.2; } }
    if (best > 1e8) return;
    const room = Math.max(0.5, best - len / 2 - 1), n = this.calm ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const u = (this.t * (1.5 + (i % 3) * 0.35) + i * 0.381) % 1, side = i % 3 - 1, x = side ? side * w * 0.52 : ((i * 0.27) % 1 - 0.5) * w * 0.7, h = side ? 0.45 + ((i * 0.43) % 1) * (top - 0.4) : top + 0.05, L = 2.2 + 2.6 * u;
      const s = c.s + best - len / 2 - u * room; this.light.draw(S.AIR, c.leg, s, lerp(d + x, c.d + x * 1.25, u), h * (1 - 0.25 * u), 0.2 + 0.24 * u, -L, x * 0.3 * u, 0.12, 0.72, 0.84, 1.0, Math.sin(3.1416 * u) * 0.85 * c.draft, (i * 0.618) % 1);
    }
  }

  private moths(c: CarState, rain: number): void {
    const P = c.leg.spec.place; if (rain > 0.2 || (P !== 'touge' && P !== 'coast') || shared.uElectric.value < 0.5) return; const L = LAMPS[P];
    for (let k = Math.ceil((c.s - 2) / L.gap), n = 0; n < 2; k++, n++) { const s = k * L.gap; if (c.leg.inTunnel(s) || s > c.leg.length) continue; c.leg.at(s, this.f); for (let i = 0; i < 5; i++) { const a = this.t * (1.6 + i * 0.37) + i * 1.9 + k, q = 0.35 + 0.3 * Math.sin(a * 1.7 + i); this.light.draw(S.MOTH, c.leg, s + Math.cos(a) * q, -(this.f.half - 1.4) + Math.sin(a * 1.3) * q, L.h - 0.15 + Math.sin(a * 2.1) * 0.35, 0.075, 0, 0, 0, 1.5, 1.2, 0.8, 0.95, (i * 0.23) % 1); } }
  }

  // ───────── strokes on the picture ─────────

  private picture(sim: Sim, camera: THREE.PerspectiveCamera, dt: number): void {
    const g = this.edge, c = sim.car, ax = Math.max(1, camera.aspect), ay = Math.max(1, 1 / camera.aspect); g.begin();
    this.swish.t += dt; this.blot.t += dt; this.rush = damp(this.rush, c.boosting ? 0.8 : smooth(0.9, 1.06, c.speed / c.stats.top) * 0.3, c.boosting ? 0.25 : 0.4, dt);
    if (this.calm) { g.flush(); return; }
    // Where the road goes: every stroke leans away from there.
    const o = camera.matrixWorld.elements, p = vp.set(o[12]!, o[13]!, o[14]!); c.leg.place(c.s + 70, c.d * 0.7, 1, spotP); p.set(spotP[0]!, spotP[1]!, spotP[2]!).project(camera);
    const vx = clamp(p.x, -0.6, 0.6) * ax, vy = clamp(p.y, -0.4, 0.5) * ay, fr = fxUniforms.uFrame.value;
    const n = Math.round(this.rush * 24);
    for (let i = 0; i < n; i++) {
      // Mostly to the sides, some above, none straight below: that's road.
      const n0 = noise(i, fr) * 2 - 1, a = (i & 1 ? 0 : Math.PI) + (i & 1 ? 1 : -1) * (n0 * Math.abs(n0) * 1.2 + 0.22), dx = Math.cos(a), dy = Math.sin(a);
      const R0 = Math.min(((dx > 0 ? ax : -ax) - vx) / (dx || 1e-3), ((dy > 0 ? ay : -ay) - vy) / (dy || 1e-3)), from = R0 * (0.6 + 0.22 * noise(i + 50, fr)), move = ((this.t * TWOS) % 1) * 0.05;
      g.stroke(E.SPEED, vx + dx * (from + move), vy + dy * (from + move), vx + dx * R0 * 1.06, vy + dy * R0 * 1.06, 0.012 + 0.055 * noise(i + 90, fr) ** 2 * (0.4 + this.rush), noise(i + 7, fr), 0, 1.25, 1.2, 1.15, 0.2 + 0.38 * this.rush);
    }
    const w = this.swish; if (w.t < 0.3) {
      const u = w.t / 0.3, many = 2 + Math.min(3, w.chain >> 1), C = w.chain < 2 ? PALE : w.chain < 4 ? AMBER : PINK;
      // Along the line the other car takes out of the picture.
      for (let i = 0; i < many; i++) { const lean = 0.95 - i * 0.24, x0 = vx + w.side * 0.42 * ax, y0 = vy - 0.1 - 0.3 * lean, k = 1 + 0.05 * noise(i, 5); g.stroke(E.SWISH, x0, y0, vx + w.side * ax * 1.12 * k, y0 - (ax * 0.62) * lean, (0.03 + 0.055 * w.power) * (1 - i * 0.12), w.side * (((w.seed + i * 0.37) % 0.9) + 0.05), u, C[0]!, C[1]!, C[2]!, 0.55 + 0.4 * w.power); }
    }
    const B = this.blot; if (B.t < 1.4) {
      const u = B.t / 1.4, open = 0.72 + 0.28 * (1 - (1 - Math.min(1, B.t / 0.22)) ** 3);
      // Paint flung at the margins of the paper.
      for (let i = 0; i < 7; i++) {
        const side = i & 1 ? 1 : -1, k = i >> 1, win = B.win, C = win ? WIN[(i * 2 + (i >> 1)) % 3]! : LOSE[i % 3]!, big = (i < 4 ? 0.62 : 0.34) * (0.8 + 0.5 * noise(i, B.seed)) * open * Math.min(1, 0.5 + ax * 0.3);
        g.stroke(E.BLOT, side * (ax - 0.02 - 0.2 * noise(i, B.seed + 3)), win ? ay * (0.86 - k * 0.62 - 0.2 * noise(i, B.seed + 5)) : -ay * (1.05 - 0.3 * k), 0, 0, big, (B.seed + i * 0.17) % 1, clamp(u * 1.15 - k * 0.05, 0, 1), C[0]!, C[1]!, C[2]!, 0.9);
      }
    }
    g.flush();
  }

  clear(): void { this.solid.clear(); this.light.clear(); this.trails.clear(); this.marks.clear(); this.air.clear(); this.swish.t = this.blot.t = 9; this.gold = this.punch = this.pop = this.steam = this.rush = this.glowYou = this.glowThem = 0; this.rivalId = ''; }
  dispose(): void { this.solid.dispose(); this.light.dispose(); this.trails.dispose(); this.marks.dispose(); this.air.dispose(); this.edge.dispose(); disposeLayers(); }
}
const vp = new THREE.Vector3(), spotP = [0, 0, 0];
const PALE = [0.85, 0.9, 1.02], AMBER = [1.25, 0.8, 0.3], PINK = [1.3, 0.32, 0.5];
const WIN = [[1.0, 0.2, 0.34], [1.2, 0.62, 0.14], [0.08, 0.34, 0.95]], LOSE = [[0.03, 0.05, 0.16], [0.05, 0.08, 0.24], [0.1, 0.05, 0.16]];
/** The same scribble for the length of one drawing. */
const noise = (i: number, frame: number): number => { const v = Math.sin(i * 127.1 + frame * 311.7) * 43758.5453; return v - Math.floor(v); };
