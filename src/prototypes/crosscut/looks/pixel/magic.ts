import { direction, distance, shift, type Actor, type Effect, type Fight, type Point, type Projectile } from '../../fight';
import type { Tuning } from '../../tuning/tuning.js';
import { hash, noise } from './pixels';

const tau = 2 * Math.PI;
// Each tint cools from left to right. The nearly white step is always the shortest.
const teal = ['#efffed', '#7dffea', '#1fb5b2', '#0f5e70'], coral = ['#fff3c4', '#ffb05e', '#ec5a3d', '#7a2438'];
const gilt = ['#fffbe4', '#ffd966', '#d48a35', '#6b3b2a'], rock = ['#f3f8ff', '#b9cbe2', '#7186a5', '#3a4862'];
const cooling = [0.16, 0.45, 0.74];
const limit = 900;

// A bead flies, curls and drops still points behind it. Loose dust has no trail.
interface Mote extends Point {
  vx: number, vy: number, age: number, life: number, tint: string[], heat: number,
  drag: number, curl: number, bead: boolean, gap: number, trail: number,
}
interface Fork { path: Point[], age: number, life: number, tint: string[] }
type Dot = (x: number, y: number, color: string, w?: number, h?: number) => void;

export function createMagic(v: Tuning['values'], dot: Dot, pixel: () => number) {
  let motes: Mote[] = [], forks: Fork[] = [], serial = 0;
  let seen = new WeakSet<Effect>();
  let flying = new Map<Projectile, Point & { spent: number }>();
  const chance = () => hash(++serial, 7, 90);
  const spread = (n: number) => (chance() * 2 - 1) * n;

  function spark(x: number, y: number, vx: number, vy: number, life: number, tint: string[], heat = 0) {
    if (motes.length < limit) motes.push({ x, y, vx, vy, age: 0, life, tint, heat, drag: 2.2, curl: 0, bead: false, gap: 0, trail: 0 });
  }
  function bead(p: Point, angle: number, speed: number, life: number, tint: string[], curl = 0, heat = 0) {
    if (motes.length < limit) motes.push({ x: p.x, y: p.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      age: 0, life, tint, heat, drag: 3.6, curl, bead: true, gap: 12, trail: 0 });
  }
  // Short white forks. They are gone before the points they threw have cooled.
  function fork(p: Point, angle: number, length: number, tint: string[], branch = true) {
    const path = [p], n = Math.max(3, Math.round(length / 15));
    let at = p, a = angle;
    for (let i = 0; i < n; i++) {
      a = angle + spread(0.95);
      at = shift(at, { x: Math.cos(a), y: Math.sin(a) }, length / n);
      path.push(at);
      if (branch && i === 1) fork(at, angle + (chance() > 0.5 ? 0.9 : -0.9), length * 0.45, tint, false);
    }
    forks.push({ path, age: 0, life: 0.07 + chance() * 0.05, tint });
  }
  // Uneven clumps of beads, never an evenly spaced wheel.
  function burst(p: Point, angle: number, fan: number, n: number, speed: number, tint: string[], from = 0, heat = 0) {
    for (let i = 0; i < n; i++) {
      const a = angle + fan * ((i + chance()) / n * 2 - 1);
      const at = shift(p, { x: Math.cos(a), y: Math.sin(a) }, from);
      const far = chance() ** 1.6;
      bead(at, a, speed * (0.22 + far * 1.1), 0.16 + far * 0.1 + chance() * 0.16, tint, spread(3), heat);
    }
  }

  function born(game: Fight, fx: Effect) {
    const p = game.player, mine = fx.owner === 'player', tint = mine ? teal : coral;
    if (!mine && !game.canSee(p, fx)) return;
    const back = fx.facing + Math.PI;
    if (fx.type === 'guard') {
      for (let i = 0; i < 8; i++) {
        const a = i * tau / 8 + chance() * 0.5;
        bead({ x: fx.x + Math.cos(a) * 64, y: fx.y + Math.sin(a) * 64 }, a + 1.2, 330, 0.24 + chance() * 0.14, gilt, 4);
      }
    } else if (fx.type === 'block' || fx.type === 'reflect') {
      // Throw the fan toward what hit the guard, only if the player can see it.
      const other = mine ? game.opponents[0] : p;
      const shot = game.projectiles.find(s => distance(s, fx) < 260 && game.canSee(p, s));
      const cause = fx.type === 'block' && shot ? Math.atan2(-shot.dir.y, -shot.dir.x)
        : game.canSee(p, other) ? Math.atan2(other.y - fx.y, other.x - fx.x) : null;
      const a = cause ?? 0, fan = cause === null ? Math.PI : 0.95;
      burst(fx, a, fan, 13, 1000, gilt, 66);
      for (const side of cause === null ? [0, 2, 4] : [-0.55, 0, 0.5]) {
        const b = a + side;
        fork({ x: fx.x + Math.cos(b) * 66, y: fx.y + Math.sin(b) * 66 }, b + side * 0.5, 84, gilt);
      }
    } else if (fx.type === 'blink' && fx.from) {
      const { from } = fx;
      // Dim, short points at the landing leave the next swing in the clear.
      burst(fx, chance() * tau, Math.PI, 6, 420, tint, 66, 2);
      // Never draw a path back to a rival's hidden origin.
      if (!mine && !game.canSee(p, from)) return;
      burst(from, chance() * tau, Math.PI, 11, 1250, tint, 20);
      for (let i = 0; i < 4; i++) fork(from, (i + chance() * 0.7) * tau / 4, 96, tint);
      // Two dotted curls join the ends. The older end cools first.
      const d = direction(from, fx), length = distance(from, fx);
      for (let s = 30; s < length - 90; s += 8) for (const side of [-1, 1]) {
        if (noise(s / 42, side * 5 + serial % 89, 71) < 0.34) continue;
        const f = s / length, bend = side * Math.sin(s / 62) * 30 * Math.sin(f * Math.PI) + spread(chance() > 0.7 ? 12 : 3);
        const at = { x: from.x + d.x * s - d.y * bend, y: from.y + d.y * s + d.x * bend };
        if (chance() > 0.93) bead(at, 0, 0, 0.12 + f * 0.24, tint);
        else spark(at.x, at.y, spread(9), spread(9), 0.16 + f * 0.3 + chance() * 0.22, tint, chance() > 0.65 ? 0 : 1);
      }
    } else if (fx.type === 'wave') {
      // Everything thrown on release goes sideways or behind, never ahead of the edge.
      for (const side of [-1, 1]) {
        fork(fx, fx.facing + side * 1.75, 74, tint);
        burst(fx, fx.facing + side * 2, 0.5, 5, 720, tint, 24);
      }
    } else if (fx.type === 'dagger') {
      fork(fx, back + spread(0.5), 58, tint);
      burst(fx, back, 0.75, 6, 640, tint, 24);
    } else if (fx.type === 'stone') {
      // Points race in and set around the shell.
      for (let i = 0; i < 15; i++) {
        const a = (i + chance() * 0.8) * tau / 15, r = 95 + chance() * 105, life = 0.14 + chance() * 0.09;
        bead({ x: fx.x + Math.cos(a) * r, y: fx.y + Math.sin(a) * r }, a + Math.PI, (r - 50) / life * 1.35, life, i % 4 ? rock : tint, spread(1.4));
      }
      grit(fx, 18);
    } else if (fx.type === 'break') {
      burst(fx, chance() * tau, Math.PI, 14, 780, rock, 40);
      burst(fx, chance() * tau, Math.PI, 5, 560, tint, 30);
      grit(fx, 16);
    } else if (fx.type === 'evade') {
      // The blade loses its target and comes apart where it was.
      for (let i = 0; i < 3; i++) fork(fx, (i + chance() * 0.7) * tau / 3, 44, mine ? coral : teal);
      burst(fx, chance() * tau, Math.PI, 9, 560, mine ? coral : teal);
    } else if (fx.type === 'fall') {
      const away = fx.from && game.canSee(p, fx.from) ? Math.atan2(fx.y - fx.from.y, fx.x - fx.from.x) : null;
      if (away !== null) burst(fx, away, 0.6, 14, 1500, tint, 20);
      burst(fx, chance() * tau, Math.PI, 14, 1000, tint, 20);
      for (let i = 0; i < 6; i++) fork(fx, (i + chance() * 0.7) * tau / 6, 92, tint);
    }
  }
  function grit(p: Point, n: number) {
    for (let i = 0; i < n; i++) {
      const a = chance() * tau;
      spark(p.x + Math.cos(a) * 58, p.y + 30 + Math.sin(a) * 24, Math.cos(a) * 95, Math.sin(a) * 42, 0.3 + chance() * 0.45, rock, 1);
    }
  }

  // Points settle where the shot has been, so its own bright front stays alone.
  function trail(shot: Projectile, last: Point & { spent: number }) {
    const { dir: { x: dx, y: dy }, spent } = shot, tint = shot.owner === 'player' ? teal : coral;
    const place = (s: number, back: number, across: number, life: number, colors: string[], heat: number) => {
      const f = (s - last.spent) / (spent - last.spent);
      spark(last.x + (shot.x - last.x) * f - dx * back - dy * across, last.y + (shot.y - last.y) * f - dy * back + dx * across,
        spread(10), spread(10), life, colors, heat);
    };
    const wave = shot.kind === 'wave', gap = wave ? 14 : 9;
    for (let s = Math.ceil((last.spent + 0.01) / gap) * gap; s <= spent; s += gap) {
      if (wave) {
        const wide = v['wave.radius'], back = 46;
        if (s < back) continue;
        for (let lane = 0; lane < 7; lane++) {
          // Each lane breaks into its own clumps and wanders as it cools.
          const clump = noise(s / 75, lane * 3.7, 72);
          if (clump < 0.44) continue;
          const across = ((lane + 0.5) / 7 * 2 - 1) * wide * 0.94 + Math.sin(s / 58 + lane * 2.1) * 12 + spread(26 * (clump - 0.4));
          place(s, back + chance() * 9, across, 0.2 + noise(s / 110, lane * 5.3, 73) * 0.55,
            shot.boosted && lane % 3 === 0 ? gilt : tint, chance() > 0.88 ? 0 : 1);
        }
      } else {
        if (s < 96) continue;
        const across = Math.sin(s / 34) * 12, colors = shot.reflected ? gilt : tint;
        place(s, 96, across, 0.2 + chance() * 0.34, colors, chance() > 0.85 ? 0 : 1);
        if (noise(s / 40, 2, 74) > 0.42) place(s, 96, -across, 0.18 + chance() * 0.26, colors, 1);
      }
    }
  }

  function shed(game: Fight, dt: number) {
    const p = game.player;
    for (const fx of game.effects) {
      if (seen.has(fx)) continue;
      seen.add(fx);
      if (fx.age < 0.12) born(game, fx);
    }
    const now: typeof flying = new Map();
    for (const shot of game.projectiles) {
      const { x, y, spent } = shot, last = flying.get(shot);
      now.set(shot, { x, y, spent });
      // Skip the frame a guard turns a blade around, and any part flown in fog.
      if (last && last.spent < spent && game.canSee(p, shot)) trail(shot, last);
    }
    for (const shot of flying.keys()) {
      if (now.has(shot) || shot.kind !== 'wave' || shot.spent < shot.range || !game.canSee(p, shot)) continue;
      // Out of reach, the edge crumbles in its two coolest colours.
      const angle = Math.atan2(shot.dir.y, shot.dir.x);
      for (let i = 0; i < 12; i++) {
        const across = ((i + chance()) / 12 * 2 - 1) * v['wave.radius'];
        bead({ x: shot.x - shot.dir.y * across, y: shot.y + shot.dir.x * across }, angle + Math.PI + spread(0.9), 130 + chance() * 160,
          0.2 + chance() * 0.2, shot.owner === 'player' ? teal : coral, spread(3), 2);
      }
    }
    flying = now;

    const count = (rate: number) => Math.floor(rate * dt + chance());
    // A winner's timers stop with the round, so nothing would end their glow.
    if (game.phase === 'lost') return;
    for (const a of game.actors) {
      if (!a.alive || (a !== p && !game.canSee(p, a))) continue;
      around(a, a === p ? teal : coral, count);
    }
  }
  function around(a: Actor, tint: string[], count: (rate: number) => number) {
    if (a.stone) {
      for (let i = count(9); i > 0; i--) spark(a.x + spread(50), a.y - 20 + spread(30), 0, 95, 0.35 + chance() * 0.3, rock, 1);
      return;
    }
    if (a.guard) {
      // Two motes circle the ward and leave short dotted arcs.
      const at = (v['guard.time'] - a.guard) * 9;
      for (const turn of [0, Math.PI]) for (let i = count(75); i > 0; i--) {
        const b = at + turn - chance() * 0.15;
        spark(a.x + Math.cos(b) * 83, a.y + Math.sin(b) * 83, Math.cos(b) * 12, Math.sin(b) * 12, 0.14 + chance() * 0.2, gilt);
      }
    }
    if (a.goal || a.target) for (let i = count(26); i > 0; i--) {
      spark(a.x + spread(21), a.y + 38 - chance() * 50, -Math.cos(a.facing) * 40, -Math.sin(a.facing) * 40 - 12, 0.3 + chance() * 0.5, tint);
    }
    if (a.cast) for (let i = count(120); i > 0; i--) {
      const b = chance() * tau, r = 70 + chance() * 50;
      spark(a.x + Math.cos(b) * r, a.y + Math.sin(b) * r, -Math.cos(b) * 260, -Math.sin(b) * 260, 0.25, tint);
    }
  }

  function draw(game: Fight, dt: number) {
    const p = game.player, unit = pixel();
    motes = motes.filter(m => (m.age += dt) < m.life);
    // Beads add still points while this loop runs. Those wait for the next frame.
    for (let i = 0, n = motes.length; i < n; i++) {
      const m = motes[i], ox = m.x, oy = m.y;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const slow = Math.exp(-m.drag * dt), c = Math.cos(m.curl * dt) * slow, s = Math.sin(m.curl * dt) * slow;
      [m.vx, m.vy] = [m.vx * c - m.vy * s, m.vx * s + m.vy * c];
      const f = m.age / m.life, moved = Math.hypot(m.x - ox, m.y - oy);
      if (m.bead) for (m.trail += moved; m.trail >= m.gap; m.trail -= m.gap) {
        const k = moved ? (m.trail - m.gap) / moved : 0;
        if (chance() > 0.16) spark(m.x + (ox - m.x) * k, m.y + (oy - m.y) * k, spread(5), spread(5), 0.13 + chance() * 0.34, m.tint, Math.max(1, m.heat));
      }
      if (!game.canSee(p, m)) continue;
      const cool = Math.min(3, Math.max(m.heat, cooling.filter(k => f >= k).length));
      if (m.bead && f < 0.6) {
        if (m.heat < 2) {
          dot(m.x - unit, m.y, m.tint[2], 4, 2);
          dot(m.x, m.y - unit, m.tint[2], 2, 4);
        }
        dot(m.x, m.y, m.tint[Math.max(m.heat, f < 0.4 ? 0 : 1)], 2, 2);
      } else dot(m.x, m.y, m.tint[cool]);
    }
    forks = forks.filter(l => (l.age += dt) < l.life);
    for (const { path, age, life, tint } of forks) {
      const color = tint[age < life * 0.6 ? 0 : 1];
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], n = Math.ceil(distance(a, b) / unit);
        for (let k = 0; k < n; k++) {
          const at = { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n };
          if (game.canSee(p, at)) dot(at.x, at.y, color);
        }
      }
    }
  }
  function clear() {
    motes = [];
    forks = [];
    flying.clear();
  }
  function reset() {
    clear();
    seen = new WeakSet();
  }
  return { shed, draw, clear, reset };
}
