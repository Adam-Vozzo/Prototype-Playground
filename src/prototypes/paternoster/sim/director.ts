/** Decides who turns up. The land says where and how much; this says who, and never more than a dozen at once. */
import type { Encounter, FoeKind, Game } from '../core/types';
import type { Rng } from '../core/rng';
import { FOES } from '../foes/registry';

export const CROWD = 12;

/** Who can appear on each floor, with weights. New faces arrive as the floor goes on (`from` = share of the way up). */
const POOL: Record<1 | 2 | 3, { kind: FoeKind; w: number; from: number }[]> = {
  1: [
    { kind: 'sweeper', w: 10, from: 0 },
    { kind: 'clerk', w: 3, from: 0.12 },
    { kind: 'meter', w: 5, from: 0.2 },
    { kind: 'geyser', w: 2.5, from: 0.25 },
    { kind: 'doorman', w: 2, from: 0.45 },
    { kind: 'tannoy', w: 1.2, from: 0.6 },
  ],
  2: [
    { kind: 'sweeper', w: 7, from: 0 },
    { kind: 'meter', w: 6, from: 0 },
    { kind: 'clerk', w: 2.5, from: 0 },
    { kind: 'geyser', w: 4, from: 0.1 },
    { kind: 'radiator', w: 2, from: 0.2 },
    { kind: 'chute', w: 1.5, from: 0.3 },
    { kind: 'tannoy', w: 1.5, from: 0.35 },
    { kind: 'doorman', w: 2, from: 0.4 },
  ],
  3: [
    { kind: 'sweeper', w: 6, from: 0 },
    { kind: 'linesman', w: 4, from: 0 },
    { kind: 'clerk', w: 3, from: 0 },
    { kind: 'meter', w: 5, from: 0.1 },
    { kind: 'doorman', w: 3, from: 0.15 },
    { kind: 'radiator', w: 2, from: 0.2 },
    { kind: 'tannoy', w: 2, from: 0.25 },
    { kind: 'geyser', w: 3, from: 0.3 },
    { kind: 'chute', w: 1.5, from: 0.4 },
  ],
};

export function mix(rng: Rng, floor: 1 | 2 | 3, turn: number, along: number, points: number): FoeKind[] {
  const pool = POOL[floor].filter((e) => turn > 1 || e.from <= along);
  const out: FoeKind[] = [];
  const count: Partial<Record<FoeKind, number>> = {};
  let left = points;
  // at least half of any fight is fodder: something to hit while you think about the rest
  while (left > points * 0.5) {
    out.push('sweeper');
    left -= FOES.sweeper.cost;
  }
  let roles = 0;
  for (let i = 0; i < 40 && left > 0.4; i++) {
    const k = rng.weighted(pool.map((e) => ({ w: e.w, v: e.kind })));
    const d = FOES[k];
    if (d.cost > left + 0.5) continue;
    const have = count[k] ?? 0;
    if ((k === 'tannoy' || k === 'chute') && have) continue;
    if ((d.role === 'tank' || d.role === 'shield') && have >= 2) continue;
    // one or two threats per fight, not five
    if (d.role !== 'fodder' && d.role !== 'swarm' && !have && ++roles > 2 + (turn - 1)) continue;
    const n = d.role === 'swarm' ? Math.min(6, Math.max(2, Math.floor(left / d.cost))) : 1;
    for (let j = 0; j < n; j++) out.push(k);
    count[k] = have + n;
    left -= d.cost * n;
  }
  return out;
}

export class Director {
  private queue: { enc: Encounter; kind: FoeKind; at: number; promoted: boolean }[] = [];
  private waves = new Map<Encounter, FoeKind[][]>();
  /** Seconds since anything was alive and angry. */
  calm = 0;

  reset(): void {
    this.queue.length = 0;
    this.waves.clear();
    this.calm = 0;
  }
  get live(): Encounter | null {
    for (const e of this.waves.keys()) if (e.state === 'live') return e;
    return null;
  }
  left(enc: Encounter): number {
    return this.waves.get(enc)?.length ?? 0;
  }

  /** Foes for patrols and guards stand about before you arrive, so you can see the fight and choose it. */
  furnish(g: Game, enc: Encounter, along: number): void {
    if (enc.kind !== 'patrol' && enc.kind !== 'guard') return;
    const list = mix(g.rng, g.land.floor as 1 | 2 | 3, g.turn, along, enc.budget);
    list.forEach((k, i) => {
      const s = enc.spots[i % enc.spots.length];
      g.spawn(k, s.x + g.rng.range(-0.8, 0.8), s.z + g.rng.range(-0.8, 0.8), { enc, promoted: !!enc.promoted && i === list.length - 1 });
    });
  }

  private begin(g: Game, enc: Encounter, along: number): void {
    enc.state = 'live';
    const waves: FoeKind[][] = [];
    if (enc.kind === 'boss' && enc.boss) {
      const s = enc.spots[0] ?? enc;
      const f = g.spawn(enc.boss, s.x, s.z, { enc, awake: true });
      g.bus.emit('boss', { foe: f, state: 'in', phase: 1 });
    } else if (enc.kind === 'patrol' || enc.kind === 'guard') {
      for (const f of g.foes) if (f.enc === enc) f.awake = true;
    } else for (let i = 0; i < enc.waves; i++) waves.push(mix(g.rng, g.land.floor as 1 | 2 | 3, g.turn, along, enc.budget / enc.waves));
    this.waves.set(enc, waves);
    for (const id of enc.gates) {
      const gate = g.land.gates.find((q) => q.id === id);
      if (!gate || gate.shut) continue;
      gate.set(true);
      g.bus.emit('gate', { shut: true, x: gate.x, z: gate.z });
    }
    g.bus.emit('encounter', { enc, state: 'live' });
    if (waves.length) this.send(g, enc, 0.35);
  }
  private send(g: Game, enc: Encounter, delay: number): void {
    const wave = this.waves.get(enc)?.shift();
    if (!wave) return;
    const last = !this.waves.get(enc)!.length;
    wave.forEach((kind, i) => this.queue.push({ enc, kind, at: g.time + delay + i * 0.14, promoted: !!enc.promoted && last && i === 0 }));
  }

  step(g: Game, dt: number): void {
    const encs = g.land.encounters;
    const h = g.hero;
    encs.forEach((enc, i) => {
      if (enc.state !== 'idle' || h.dead) return;
      if ((enc.x - h.x) ** 2 + (enc.z - h.z) ** 2 < enc.r * enc.r && (enc.kind === 'horde' || g.land.sight(h.x, h.z, enc.x, enc.z) || enc.r < 5)) this.begin(g, enc, i / Math.max(1, encs.length - 1));
    });
    let alive = 0;
    // the crowd is whoever you can feel around you. Staff you ran past, or left outside a gate, don't hold up a fight
    let crowd = 0;
    for (const f of g.foes) {
      if (f.dead || !f.awake) continue;
      alive++;
      if ((f.x - h.x) ** 2 + (f.z - h.z) ** 2 < 14 * 14) crowd++;
    }
    this.calm = alive ? 0 : this.calm + dt;
    for (let i = 0; i < this.queue.length; ) {
      const q = this.queue[i];
      const shut = q.enc.gates.length > 0;
      if (q.at > g.time || (shut ? g.foes.reduce((n, f) => n + (f.enc === q.enc && !f.dead ? 1 : 0), 0) : crowd) >= CROWD) {
        i++;
        continue;
      }
      this.queue.splice(i, 1);
      // the farthest of three random spots, so nobody appears on your toes
      const far = [g.rng.pick(q.enc.spots), g.rng.pick(q.enc.spots), g.rng.pick(q.enc.spots)].sort((a, b) => (b.x - h.x) ** 2 + (b.z - h.z) ** 2 - (a.x - h.x) ** 2 - (a.z - h.z) ** 2)[0];
      g.spawn(q.kind, far.x + g.rng.range(-0.6, 0.6), far.z + g.rng.range(-0.6, 0.6), { enc: q.enc, promoted: q.promoted, awake: true });
      crowd++;
    }
    for (const [enc, waves] of this.waves) {
      if (enc.state !== 'live') continue;
      let n = 0;
      for (const f of g.foes) if (f.enc === enc && !f.dead) n++;
      for (const q of this.queue) if (q.enc === enc) n++;
      if (waves.length && n <= 2) {
        g.bus.emit('encounter', { enc, state: 'wave' });
        this.send(g, enc, n ? 1.2 : 0.6);
      } else if (!waves.length && !n) {
        enc.state = 'done';
        for (const id of enc.gates) {
          const gate = g.land.gates.find((q) => q.id === id);
          if (!gate?.shut) continue;
          gate.set(false);
          g.bus.emit('gate', { shut: false, x: gate.x, z: gate.z });
        }
        g.bus.emit('encounter', { enc, state: 'done' });
      }
    }
  }
}
