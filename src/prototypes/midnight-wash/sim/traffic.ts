import { closes, LANE, ONE_WAY, TWIN_SEEN, type Leg } from '../core/leg';
import { fractions, roadFrame } from '../core/fractions';
import { Rng, clamp, damp, smooth } from '../core/rng';
import type { Body, CarState, Mods, PlaceId, SimEvent, TrafficCar, TrafficKind } from '../core/types';
import { DT } from './car';
import { across, along, forward, laneD, linked, turnoff } from './road';

export const SIZES: Record<TrafficKind, [length: number, width: number]> = { kei: [3.4, 1.48], sedan: [4.6, 1.72], van: [4.7, 1.7], taxi: [4.6, 1.72], truck: [9.5, 2.4], bus: [10.8, 2.5], police: [4.8, 1.76] };

/** A driver who isn't racing. `vs` is speed the way they're facing, so always positive. */
export interface Npc extends TrafficCar {
  /** Lane they're in or moving to (forward cars), the speed they like, and where they'll go at the fork. */
  lane: number; from: number; like: number; branch: number; into: number; pick: number;
  /** Seconds of indicating left; how far through a lane change (1 = done); fed up with the car in front; until the next whim. */
  wait: number; move: number; bored: number; whim: number;
  /** Metres they keep to their own side, for oncoming traffic or someone in a hurry. */
  hug: number; aside: number;
  /** Knocked: sideways and turning speeds that die away. */
  spin: number; stun: number; out: -1 | 1; dazed: number; honked: boolean;
  /** For the picture only: metres it's drawn off its place. They think in turns, so speed changes in lumps the picture couldn't foresee; this fades the difference. */
  slip: number;
}

interface Habit { /** Metres between groups at nine in the evening. */ gap: number; oncoming: number; view: number; speed: number; mix: TrafficKind[] }
const HABIT: Record<PlaceId, Habit> = {
  bayshore: { gap: 92, oncoming: 0, view: 720, speed: 24, mix: ['sedan', 'taxi', 'truck', 'truck', 'van', 'kei', 'bus', 'truck', 'sedan'] },
  inner: { gap: 84, oncoming: 0, view: 560, speed: 21, mix: ['taxi', 'taxi', 'sedan', 'van', 'kei', 'truck', 'taxi', 'sedan', 'bus'] },
  coast: { gap: 190, oncoming: 210, view: 640, speed: 18, mix: ['kei', 'sedan', 'van', 'truck', 'kei', 'sedan', 'bus'] },
  touge: { gap: 230, oncoming: 250, view: 430, speed: 13, mix: ['kei', 'kei', 'van', 'sedan', 'kei', 'truck'] },
};
/** Cars in every lane at once are kept at least this far apart nose to tail, so there's always a way through. */
export const WEAVE = 36;
/** Metres before a road's end where they start leaving room for each other on the next one. */
const SORT = 900;
/** Share of `slip` that goes each step. */
export const SLIP = 0.08;
/** m/s a crashed car creeps along at until it's out of everyone's way. */
const LIMP = 9;

/** Metres between broken-down cars on the shoulder, hazard lights going. The edge is room to get out of trouble, not a lane of its own. */
const STRANDED: Record<PlaceId, [number, number]> = { bayshore: [300, 760], inner: [300, 760], coast: [420, 980], touge: [520, 1200] };

const F = roadFrame(), G = roadFrame();
/** Numbers of a car that are never fractions. */
const WHOLE = new Set(['id', 'tint', 'dir', 'blinker', 'lane', 'from', 'branch', 'into', 'out']);

export class Traffic {
  list: Npc[] = [];
  private id = 1;
  private tickN = 0;
  private gaps = [1, 1]; private rested = false; private race = false;
  /** Where the next broken-down car is, measured along the night. */
  private verge = 0;
  private readonly luck: Rng;
  constructor(private rng: Rng) { this.luck = rng.fork('verge'); fractions(this, new Set(['id', 'tickN'])); }

  /** Adds a car. `lane` = lanes - 1 on a two-way road means oncoming. */
  add(leg: Leg, s: number, lane: number, kind: TrafficKind, like?: number): Npc {
    const two = leg.spec.twoWay, dir = two && lane >= forward(leg) ? -1 : 1, h = HABIT[leg.spec.place], [length, width] = SIZES[kind], big = length > 8, pick = this.rng.next();
    const v = like ?? Math.max(8, h.speed + (dir > 0 && !two ? lane * 3.2 : 0) + (big ? -2 : kind === 'taxi' ? 3 : kind === 'kei' ? -1 : 0) + this.rng.range(-1.6, 1.6));
    const hug = two ? dir * (big ? -0.5 : -0.42) : 0, [branch, into] = dir > 0 ? turnoff(leg, lane, pick) : [0, 0];
    const t: Npc = fractions({
      id: this.id++, leg, s, d: (dir > 0 ? laneD(leg, lane, s, branch, into) : leg.lane(lane)) + hug, yaw: 0, vs: v, vd: 0, yawRate: 0, speed: v, kind, tint: this.rng.int(0, 7), length, width, dir, blinker: 0, braking: false, flash: 0,
      lane, from: lane, like: v, branch, into, pick, wait: 0, move: 1, bored: 0, whim: this.rng.range(6, 40), hug, aside: 0, spin: 0, stun: 0, out: -1, dazed: 0, honked: false, slip: 0,
    } as Npc, WHOLE);
    this.list.push(t);
    return t;
  }

  private free(leg: Leg, s: number, lane: number): boolean { return !this.list.some((t) => t.leg === leg && (t.lane === lane || (t.move < 1 && t.from === lane)) && Math.abs(t.s - s) < 16 + t.length / 2); }

  /** Keeps the road ahead populated. Groups are laid out so there's always a line through them. */
  fill(leg: Leg, s: number, mods: Mods, dense: number, near = 0, race = false): void {
    // The race is over and the road was kept thin for it: the evening closes in again, from well down the road.
    const h = HABIT[leg.spec.place], here = leg.start + s, refill = this.race && !race ? Math.max(330, 0.5 * h.view) : 0; this.race = race;
    this.strand(leg, here, near, h.view);
    const clock = leg.spec.clock, late = 1 + 0.55 * smooth(90, 330, clock), thin = (late * dense) / Math.max(0.2, mods.traffic);
    for (let dir: 1 | -1 = 1; ; dir = -1) {
      const base = dir > 0 ? h.gap : h.oncoming;
      if (!base) { if (dir < 0) return; continue; }
      let last = refill || near;
      if (!refill) for (const t of this.list) if (t.dir === dir && !t.siren && !t.hurt && (t.leg === leg || t.leg.from === leg)) { const g = along(t) - here; if (g > last) last = g; }
      for (let guard = 0; guard < 16; guard++) {
        const next = last + this.gaps[dir < 0 ? 1 : 0]! * base * thin;
        if (next > h.view) break;
        // Only the first time may cars appear nearer than the far end of the view.
        const at = near || refill ? next : h.view;
        last = at + this.place(leg, s + at, dir, clock);
        this.gaps[dir < 0 ? 1 : 0] = this.rng.range(0.55, 1.5);
      }
      if (dir < 0) return;
    }
  }

  /** Somebody's evening has ended early: pulled up on the shoulder, a hand's width into the lane. */
  private strand(leg: Leg, here: number, near: number, view: number): void {
    const r = this.luck, [lo, hi] = STRANDED[leg.spec.place]; if (this.verge < here) this.verge = here + (near ? near + r.range(60, 200) : view);
    if (this.verge > here + view) return;
    const s = this.verge - leg.start; this.verge += r.range(lo, hi);
    // Not where the road changes width, or comes in one way, or where a chase may end with a patrol car limping to the same shoulder.
    if (s < 230 || s > leg.length - 420 || leg.spec.kind === 'patrol') return;
    const side = !leg.spec.twoWay && r.chance(0.3) ? 1 : -1, kind = r.pick<TrafficKind>(['kei', 'sedan', 'van', 'taxi', 'sedan']);
    if (this.list.some((t) => t.leg === leg && Math.abs(t.s - s) < 12 && t.d * side > 2)) return;
    const t = this.add(leg, s, side > 0 ? forward(leg) - 1 : 0, kind); t.out = side; t.d = side * (leg.at(s, F).half - t.width / 2 - 0.15); t.hurt = true; t.dazed = 99; t.vs = t.speed = 0; t.braking = false;
  }

  private place(leg: Leg, s: number, dir: 1 | -1, clock: number): number {
    if (s <= leg.length) return this.group(leg, s, dir, clock);
    // Past a fork nobody comes the other way until you've chosen: the first are met well after the split.
    if (dir < 0 && leg.next.length > 1) return 0;
    let used = 0;
    for (const n of leg.next) used = Math.max(used, this.group(n, s - leg.length, dir, clock));
    return used;
  }

  /** One readable thing to get past. Returns how much road it takes up. */
  private group(leg: Leg, s: number, dir: 1 | -1, clock: number): number {
    const r = this.rng, h = HABIT[leg.spec.place], n = forward(leg), kind = (): TrafficKind => (clock > 240 && !leg.spec.twoWay && r.chance(0.3) ? 'truck' : r.pick(h.mix));
    const put = (ds: number, lane: number, k: TrafficKind, v?: number): void => { 
      if (s + ds > leg.length - 5 || !this.free(leg, s + ds, lane)) return;
      // Whatever the pattern, a car that would shut the road isn't put there.
      const t = this.add(leg, s + ds, lane, k, v); if (dir > 0 && ((!leg.spec.twoWay && this.shut(t, lane, along(t))) || this.jam(t, along(t)))) this.list.pop();
    };
    if (dir < 0) {
      if (!leg.spec.twoWay || s < (closes(leg) ? ONE_WAY.after + 80 : 230) || (leg.next.length > 1 && s > leg.length - ONE_WAY.before)) return 0;
      put(0, leg.spec.lanes - 1, r.pick(h.mix)); if (r.chance(0.2) && (leg.next.length < 2 || s + 26 < leg.length - ONE_WAY.before)) put(26, leg.spec.lanes - 1, r.pick(h.mix));
      return 0;
    }
    if (n === 1) { put(0, 0, kind()); if (r.chance(leg.spec.place === 'coast' ? 0.3 : 0.12)) { put(30, 0, kind()); return 30; } return 0; }
    // A lone car is a rest. Never two rests running, or a fast car goes a quarter of a minute with nothing to do.
    const roll = this.rested && !this.race ? r.range(0.42, 1) : r.next(), v = h.speed + r.range(-1, 2);
    this.rested = roll < 0.42;
    if (roll < 0.42) { put(0, r.int(0, n - 1), kind()); return 0; }
    if (roll < 0.62) { // a pair side by side, one lane open (or staggered on two lanes)
      const open = r.int(0, n - 1), gap = n > 2 ? r.range(0, 9) : WEAVE + 12; let k = 0;
      for (let i = 0; i < n; i++) if (i !== open || n === 2) put(k++ * gap, i, kind(), v + i); return gap;
    }
    if (roll < 0.8) { // a slalom: one lane, then another
      const step = r.range(52, 74), count = r.int(2, 3); let lane = r.int(0, n - 1);
      for (let i = 0; i < count; i++) { put(i * step, lane, kind(), v + 1); lane = n === 2 ? 1 - lane : (lane + r.int(1, n - 1)) % n; } return step * (count - 1);
    }
    if (roll < 0.92) { // lorries nose to tail in the slow lane, someone overtaking them
      const count = r.int(2, 3); for (let i = 0; i < count; i++) put(i * 24, 0, 'truck', 21.5);
      put(n > 2 ? r.range(8, 20) : count * 24 + 34, 1, r.pick(['taxi', 'sedan', 'kei', 'van']), 25); return count * 24;
    }
    // a rolling road block: every lane but one, and the open one swaps further on
    const open = r.chance(0.5) ? n - 1 : 0; for (let i = 0; i < n; i++) if (i !== open) put(r.range(0, 5), i, i ? kind() : r.pick(['truck', 'bus']), v);
    if (n > 2) put(82, open, kind(), v + 0.6);
    return 82;
  }

  step(you: CarState, others: Body[], say: (e: SimEvent) => void): void {
    const here = along(you), turn = this.tickN = (this.tickN + 1) % 6;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const t = this.list[i]!, gap = along(t) - here;
      // Cars on the road you didn't take drive on for as long as that road can be seen. They're only scenery: nothing else in the sim is linked() to them.
      if (gap < -170 || gap > 1000 || (t.leg === you.leg.twin && (t.s > TWIN_SEEN.road || you.s > TWIN_SEEN.until))) { this.list.splice(i, 1); continue; }
      if (t.siren) continue;
      t.slip *= 1 - SLIP; if (i % 6 === turn) { const v = t.vs; this.think(t, you, others, say); t.slip += (v - t.vs) * DT; }
      const f = t.leg.at(t.s, F);
      // Speeds change smoothly; the brake lamps say so.
      if (t.hurt) {
        // They limp to the edge, and stop there if they fit beside the lanes. Nobody is ever left standing in the road: lorries and buses, too wide for the shoulder, roll on.
        t.dazed += DT; const rest = f.half - t.width / 2 - 0.15, lanes = (t.leg.spec.lanes * LANE) / 2, clear = f.half - t.width - 0.15 > lanes - 0.4 && t.d * t.out > rest - 0.3;
        t.vs = clear ? Math.max(0, t.vs - 5.5 * DT) : t.vs > LIMP ? Math.max(LIMP, t.vs - (t.dazed < 1.3 ? 1 : 5.5) * DT) : Math.min(LIMP, t.vs + 4 * DT); t.braking = clear || t.vs > LIMP + 1;
      }
      t.s += (t.dir * t.vs * DT) / Math.max(0.4, 1 - t.d * f.curv);
      // One lane that becomes two roads: they say which they're taking.
      if (t.dir > 0 && !t.hurt && t.leg.next.length > 1 && forward(t.leg) === 1 && t.s > t.leg.length - ONE_WAY.before) t.blinker = t.branch ? 1 : -1;
      // Where they want to be across the road.
      let d: number;
      if (t.hurt) d = t.out * (f.half - t.width / 2 - 0.15);
      else if (t.dir < 0) d = t.leg.lane(t.leg.spec.lanes - 1);
      else {
        const to = laneD(t.leg, t.lane, t.s, t.branch, t.into);
        if (t.move < 1) { t.move = Math.min(1, t.move + DT / 1.9); const from = laneD(t.leg, t.from, t.s, t.branch, t.into); d = from + (to - from) * smooth(0, 1, t.move); if (t.move >= 1) t.blinker = 0; }
        else d = to;
      }
      const goal = d + t.hug + t.aside, was = t.d;
      t.d = (t.hurt ? was + clamp(damp(was, goal, 0.75, DT) - was, -3.5 * DT, 3.5 * DT) : damp(was, goal, 0.35, DT)) + t.stun * DT; // crashed, it wanders over; it doesn't sweep the road
      const edge = f.half - t.width / 2 - 0.05; t.d = clamp(t.d, -edge, edge);
      t.stun = damp(t.stun, 0, 0.3, DT); t.spin = damp(t.spin, 0, 0.7, DT);
      t.vd = (t.d - was) / DT; t.yaw = t.dir * Math.atan2(t.vd, Math.max(6, t.vs)) + t.spin; t.speed = t.vs;
      if (t.flash) t.flash = Math.max(0, t.flash - DT);
      const L = t.leg;
      if (t.dir > 0 && t.s > L.length) {
        const n = L.next[t.branch]; if (!n) { this.list.splice(i, 1); continue; }
        t.s -= L.length; t.d -= n.offset; t.leg = n; t.lane = t.from = t.into; t.move = 1; t.blinker = 0; t.hug = n.spec.twoWay ? -0.42 : 0;
        [t.branch, t.into] = turnoff(n, t.lane, t.pick); if (t.hurt) this.pull(t);
      } else if (t.dir < 0 && t.s < 0) {
        const p = L.from; if (!p || !p.spec.twoWay || p.next.length > 1) { this.list.splice(i, 1); continue; }
        t.s += p.length; t.leg = p; t.lane = p.spec.lanes - 1;
      }
    }
  }

  /** Would a car in `lane` at along-distance `a` shut the last way through? Returns who it's with, or null. */
  private shut(t: Npc, lane: number, a: number, also = lane, more = 0): Npc | null {
    const n = forward(t.leg); if (n < 2) return null;
    let mask = (1 << lane) | (n > 2 ? 1 << also : 0), with_: Npc | null = null;
    for (const o of this.list) {
      if (o === t || o.dir < 0 || o.leg !== t.leg || o.hurt) continue;
      const g = o.leg.start + o.s - a, close = t.vs - o.vs; let room = WEAVE + more + (o.length + t.length) / 2;
      // Whoever is catching up needs room to slow down in as well.
      if (close * (g > 0 ? 1 : -1) > 0) room += close * close / 4 + Math.abs(close) * 0.6;
      if (g < -room || g > room) continue;
      mask |= 1 << o.lane; if (o.move < 1) mask |= 1 << o.from;
      if (o.lane !== lane && g > 0 && (!with_ || g < along(with_) - a)) with_ = o;
    }
    return mask === (1 << n) - 1 ? with_ ?? t : null;
  }

  /**
   * The same on the road they're heading for. Two lorries abreast leave a lane open on a road of three, but not on the exit of two that they both take,
   * so they sort themselves out on the way there. Returns who it's with, or null.
   */
  private jam(t: Npc, a: number, more = 0): Npc | null {
    const L = t.leg, to = L.next.length ? L.next[t.branch] : undefined; if (!to || t.dir < 0 || L.length - t.s > SORT) return null;
    const n = forward(to); if (n < 2) return null;
    let mask = 1 << t.into, with_: Npc | null = null;
    for (const o of this.list) {
      if (o === t || o.dir < 0 || o.hurt) continue;
      let lane = o.lane; if (o.leg === L) { if (L.next[o.branch] !== to) continue; lane = o.into; } else if (o.leg !== to) continue;
      const g = along(o) - a, close = t.vs - o.vs; let room = WEAVE + more + (o.length + t.length) / 2;
      if (close * (g > 0 ? 1 : -1) > 0) room += close * close / 4 + Math.abs(close) * 0.6;
      if (g < -room || g > room) continue;
      mask |= 1 << lane; if (lane !== t.into && g > 0 && (!with_ || g < along(with_) - a)) with_ = o;
    }
    return mask === (1 << n) - 1 ? with_ ?? t : null;
  }

  private think(t: Npc, you: CarState, others: Body[], say: (e: SimEvent) => void): void {
    const dt = DT * 6, a = along(t);
    if (t.hurt) return;
    const L = t.leg, f = L.at(t.s, G), big = t.length > 8, uphill = Math.max(0, f.slope * t.dir);
    let like = t.like * (1 - clamp(uphill * (big ? 6 : t.kind === 'kei' ? 3 : 1), 0, 0.45));
    const corner = Math.sqrt(5 / Math.max(1e-4, Math.abs(L.at(t.s + t.dir * t.vs * 1.4, G).curv))); like = Math.min(like, corner);
    // Nobody oncoming drives into the stretch that's one-way after a split: they wait where their lane ends, behind the island.
    if (t.dir < 0 && closes(L)) like = Math.min(like, Math.max(0, (t.s - t.length / 2 - ONE_WAY.after - 26) * 0.35));
    let accel = 1.6 * (1 - Math.pow(t.vs / Math.max(1, like), 4));
    // The car in front, whoever it is.
    this.lead = 1e9; this.leadV = 0;
    for (const o of this.list) {
      if (o === t || o.dir !== t.dir) continue;
      { const g = (along(o) - a) * t.dir - (o.length + t.length) / 2; if (g >= -1 && g <= 90 && g <= this.lead) this.front(t, a, o, o.length, o.vs, o.hurt ? o.width - 0.3 : o.width); } // the same test as inside, first: most cars are nowhere near
      // Merging before a fork: let the one ahead go first.
      if (o.leg === L && o.branch === t.branch && o.into === t.into && t.dir > 0 && t.s > L.length - 420 && o.s > t.s) { const g = o.s - t.s - (o.length + t.length) / 2; if (g < this.lead) { this.lead = Math.max(0.5, g); this.leadV = o.vs; } }
    }
    for (const o of others) this.front(t, a, o, 4.4, t.dir > 0 ? o.vs : 0, 1.8);
    const lead = this.lead, leadV = this.leadV;
    if (lead < 90) { const want = 4 + t.vs * 1.1 + (t.vs * (t.vs - leadV)) / 6; accel -= 1.6 * Math.pow(Math.max(0, want) / lead, 2); }
    // Always a way through: whoever would shut the road drops back.
    const wall = t.dir > 0 && !L.spec.twoWay ? this.shut(t, t.lane, a, t.lane, 12) : null;
    if (wall && wall !== t) accel = Math.min(accel, clamp((wall.vs - 2.2 - t.vs) * 0.9, -4.2, 0.6));
    const jam = this.jam(t, a, 12); if (jam && jam !== t) accel = Math.min(accel, clamp((jam.vs - 2.2 - t.vs) * 0.9, -4.2, 0.6));
    accel = clamp(accel, -7, 2);
    t.vs = Math.max(0, t.vs + accel * dt); t.braking = accel < -0.9;

    // ── you, coming up behind or head on ──
    const gap = a - along(you), dd = linked(you.leg, L) ? across(t, you) : 99, close = you.vs - t.dir * t.vs;
    if (t.dir < 0) {
      // Someone on their side of the road: lights, horn, and over they go.
      const theirs = gap > 0 && gap < 190 && Math.abs(dd) < 2.3 && close > 10;
      if (theirs) { t.flash = 0.45; if (gap < 75 && !t.honked) { t.honked = true; say({ t: 'horn', id: t.id, side: dd < 0 ? 1 : -1 }); } if (gap < 120) t.vs = Math.max(6, t.vs - 5 * dt); }
      t.aside = damp(t.aside, theirs ? 0.65 : 0, 0.35, dt);
      return;
    }
    t.aside = damp(t.aside, L.spec.twoWay && gap > 0 && gap < 60 && Math.abs(dd) < 1.6 && you.flash > 0 ? -0.8 : t.aside < -0.02 && gap > -10 ? t.aside : 0, 0.4, dt);

    // ── changing lanes ──
    const n = forward(L); if (n < 2 || L.length - t.s < 420 || t.s < 60) { if (t.wait) { t.wait = 0; t.blinker = 0; } return; }
    if (t.wait > 0) {
      t.wait -= dt; const to = t.lane + t.blinker;
      if (!this.clear(t, to, others)) { t.wait = 0; t.blinker = 0; t.whim = 5; } else if (t.wait <= 0) { t.from = t.lane; t.lane = to; t.move = 0; t.wait = 0; [t.branch, t.into] = turnoff(L, to, t.pick); }
      return;
    }
    if (t.move < 1) return;
    t.bored = lead < 40 && leadV < t.like - 2 ? t.bored + dt : Math.max(0, t.bored - dt); t.whim -= dt;
    const first = t.bored > 2 ? (t.lane < n - 1 ? 1 : -1) : t.whim < 0 ? (t.lane > 0 ? -1 : 1) : 0;
    if (!first) return;
    t.whim = this.rng.range(14, 45); t.bored = 0;
    for (const side of [first, -first]) { const to = t.lane + side; if (to >= 0 && to < n && this.clear(t, to, others)) { t.blinker = side; t.wait = 1.2; return; } }
  }

  /** Metres to the car in front and its speed, while think() looks for it. */
  private lead = 1e9; private leadV = 0;
  private front(t: Npc, a: number, o: Body, len: number, v: number, w: number): void {
    if (!linked(o.leg, t.leg)) return;
    const g = (along(o) - a) * t.dir - (len + t.length) / 2; if (g < -1 || g > 90 || g > this.lead) return;
    if (Math.abs(across(t, o) + (t.d - this.goalD(t))) < (w + t.width) / 2 + 0.25 || Math.abs(across(t, o)) < (w + t.width) / 2) { this.lead = Math.max(0.5, g); this.leadV = v; }
  }

  private goalD(t: Npc): number { return t.dir > 0 ? laneD(t.leg, t.lane, t.s, t.branch, t.into) + t.hug : t.d; }

  /** Is it safe, and polite, to move over? */
  private clear(t: Npc, lane: number, others: Body[]): boolean {
    const a = along(t), d = t.leg.lane(lane);
    for (const o of this.list) {
      if (o === t || o.leg !== t.leg || (o.lane !== lane && !(o.move < 1 && o.from === lane))) continue;
      const g = along(o) - a, room = (o.length + t.length) / 2; if (g > -room - 10 - Math.max(0, o.vs - t.vs) * 3 && g < room + 12) return false;
    }
    for (const o of others) {
      if (o.leg !== t.leg) continue;
      const g = a - along(o), v = o.vs - t.vs;
      // Never in front of somebody who couldn't see it coming.
      if (g > -12 && g < Math.max(16, v * 2.9) && (Math.abs(o.d - d) < 2.6 || Math.abs(o.d - (t.d + d) / 2) < 2)) return false;
    }
    return !this.shut(t, lane, a, t.lane);
  }

  /** You flashed your lights: whoever is just ahead may think better of being there. */
  flashed(you: CarState, more: number): void {
    let who: Npc | null = null;
    for (const t of this.list) if (t.dir > 0 && t.leg === you.leg && !t.hurt && t.s > you.s && t.s - you.s < 95 && Math.abs(t.d - you.d) < 1.9 && (!who || t.s < who.s)) who = t;
    if (!who || who.move < 1 || who.wait > 0 || this.rng.next() > 0.6 + more) return;
    const n = forward(who.leg);
    for (const side of [-1, 1]) { const to = who.lane + side; if (to >= 0 && to < n && (this.roomFor(who, to)) && !this.shut(who, to, along(who))) { who.blinker = side; who.wait = 0.25; who.from = who.lane; return; } }
  }
  private roomFor(t: Npc, lane: number): boolean { return !this.list.some((o) => o !== t && o.leg === t.leg && o.lane === lane && Math.abs(o.s - t.s) < 12 + (o.length + t.length) / 2); }

  /** Shoved by a crash. */
  hit(t: Npc, push: number, side: number, along_: number): void {
    if (!t.hurt) { t.out = side < 0 ? -1 : 1; t.dazed = 0; } t.hurt = true; this.pull(t); t.blinker = 0; t.stun = side * push * 7; t.spin = -side * t.dir * push * 0.5; t.vs = Math.max(4, t.vs + along_ * t.dir); t.move = 1; t.wait = 0;
  }
  /** Which edge a crashed car makes for: its own on a two-way road, never across yours; the nearer one where the road spreads for a fork, and then it takes the road on that side. */
  private pull(t: Npc): void {
    const L = t.leg; if (t.dir > 0 && L.next.length > 1 && t.s > L.length - ONE_WAY.before) t.out = t.d < 0 ? -1 : 1; else if (L.spec.twoWay) t.out = t.dir > 0 ? -1 : 1;
    if (t.dir > 0 && t.leg.next.length > 1) { t.branch = t.out > 0 ? 1 : 0; t.into = t.out > 0 ? forward(t.leg.next[1]!) - 1 : 0; }
  }
}
