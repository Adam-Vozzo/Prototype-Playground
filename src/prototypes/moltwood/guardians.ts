import { clamp, HEIGHT, sq, TAU, WIDTH } from './world.ts';
import type { Point } from './world.ts';
import type { Beast, Game } from './game.ts';
import { BILL_RADIUS } from './heron.ts';
import type { Tactic } from './tactics.ts';

export const COUNTER_TIME = .34;
export type GroundStrike = Point & {
  kind: 'cap' | 'quill' | 'pool' | 'ice';
  radius: number;
  timer: number;
  delay: number;
};
export interface Encounter {
  strikes: GroundStrike[];
  pulse: number;
  beat: number;
  frenzied: boolean;
  age: number;
  actions: number;
  next: number;
  tactic: Tactic | null;
}
export const newEncounter = (): Encounter => ({
  strikes: [], pulse: 2.2, beat: 0, frenzied: false,
  age: 0, actions: 0, next: 6.8, tactic: null,
});

export const strikeRadius = (b: Beast) => b.attack==='jab'?BILL_RADIUS:b.r + (b.attack === 'leap' ? 23 : 7);

/** Forecast and collision share a cone so each ray previews one spore, even below half health. */
export function volley(b: Beast) {
  const burst = b.attack === 'burst';
  const count = burst ? b.burstCount ?? (b.hp < b.max * .5 ? 14 : 10) : b.boss ? 7 : 3;
  return { count, spread: burst ? TAU / count : .23 };
}

function mark(fight: Encounter, kind: GroundStrike['kind'], x: number, y: number, radius: number, delay: number) {
  if (x < 15 || x > WIDTH - 15 || y < 15 || y > HEIGHT - 15) return;
  if (fight.strikes.some(p => sq({ x, y }, p) < 18 ** 2)) return;
  fight.strikes.push({ kind, x: Math.round(x), y: Math.round(y), radius, timer: delay, delay });
}

/** A chase never outruns its guardian indefinitely. The last approach still leaves room to sidestep. */
export function pursuit(g: Game, b: Beast) {
  const distance = Math.sqrt(sq(b, g.hero));
  return 1 + clamp((distance - 130) / 122) * 1.48 + (g.encounter.frenzied ? .16 : 0);
}

/** The boar turns the path it just cleared into a delayed line of explosive puffballs. */
export function chargeTrail(g: Game, b: Beast) {
  if (b.kind !== 'boar') return;
  const n = g.encounter.frenzied ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const ratio = (i + .5) / n;
    mark(g.encounter, 'cap', b.x + (b.target.x - b.x) * ratio, b.y + (b.target.y - b.y) * ratio, 19, 1.1 + .17 * i);
  }
}

function signature(g: Game, b: Beast) {
  const fight = g.encounter, h = g.hero;
  const fierce = fight.frenzied;
  const v = Math.hypot(h.vx, h.vy) || 1;
  const px = h.x + h.vx / v * 17, py = h.y + h.vy / v * 17;
  const a = Math.atan2(h.y - b.y, h.x - b.x) + fight.beat * .39;
  if (b.kind === 'stag') {
    // Two rows of rising antlers leave a narrow, rotating corridor between them.
    const offset = fierce ? 37 : 46;
    const n = fierce ? 3 : 2;
    for (const side of [-1, 1]) {
      for (let i = -n; i <= n; i++) {
        const u = i * 39, w = (offset + Math.abs(i) * 4) * side;
        mark(fight, 'ice', px + Math.cos(a) * u - Math.sin(a) * w, py + Math.sin(a) * u + Math.cos(a) * w,
          22, 1.10 + .145 * (i + n));
      }
    }
    if (fierce) mark(fight, 'ice', px, py, 25, 2.38);
    fight.pulse = fierce ? 3.42 : 4.6;
  } else if (b.kind === 'boar') {
    // Most of this ring is dangerous. The two missing caps form a gap on the player's side.
    const n = fierce ? 9 : 7;
    const span = fierce ? 54 : 63;
    for (let i = 1; i < n; i++) {
      const angle = a + i * TAU / n;
      mark(fight, 'cap', px + Math.cos(angle) * span, py + Math.sin(angle) * span, 21, 1.1 + .06 * i);
    }
    if (fierce) mark(fight, 'cap', px, py, 22, 1.75);
    fight.pulse = fierce ? 5.2 : 6.4;
  } else if (b.kind === 'owl') {
    // A falling row of feathers cuts across the chase, then a second one rotates at dusk.
    for (let row = 0; row < (fierce ? 2 : 1); row++) {
      const angle = a + row * 1.57;
      for (let i = -2; i <= 2; i++) {
        if (row && i === 0) continue;
        mark(fight, 'quill', px + Math.cos(angle) * i * 41, py + Math.sin(angle) * i * 41, 21,
          1.13 + row * .4 + .085 * (i + 2));
      }
    }
    fight.pulse = fierce ? 4.2 : 5.35;
  } else {
    // The first bubble aims ahead. Others bloom beside it. Return through a spent patch.
    const count = fierce ? 4 : 2;
    mark(fight, 'pool', px, py, 33, 1.1);
    for (let i = 0; i < count; i++) {
      const angle = a + i * TAU / count;
      mark(fight, 'pool', px + Math.cos(angle) * 76, py + Math.sin(angle) * 76, 30, 1.54 + i * .14);
    }
    fight.pulse = fierce ? 3.85 : 4.7;
  }
  fight.beat++;
}

export function advanceEncounter(g: Game, dt: number, warn: (fierce: boolean) => void,
  land: (strike: GroundStrike, counter: boolean) => void) {
  const b = g.boss;
  if (!b) return;
  const f = g.encounter;
  const transition = !f.frenzied && b.hp < b.max * .5;
  if (transition) {
    f.frenzied = true;
    // Let any locked pattern finish before the second phase starts.
    f.pulse = Math.min(f.pulse, f.strikes.length ? 1.65 : .18);
  }
  f.pulse -= dt;
  // A defence has its own gold targets. Do not hide them under a fresh attack.
  if (f.pulse <= 0 && !f.tactic) {
    signature(g, b);
    warn(f.frenzied);
  }
  for (let i = f.strikes.length - 1; i >= 0; i--) {
    const strike = f.strikes[i];
    strike.timer -= dt;
    const counter = g.hero.leap > 0 && strike.timer < COUNTER_TIME && sq(strike, g.hero) <= strike.radius ** 2;
    if (counter || strike.timer <= 0) {
      f.strikes.splice(i, 1);
      land(strike, counter);
      if (!g.boss || g.phase !== 'roam') return;
    }
  }
}
