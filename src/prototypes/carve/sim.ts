import { biome, centre, centreSlope, clamp, FINISH, ground, halfWidth, lerp, LIPS, smooth, type Mountain } from './mountain';

/** What the player is asking for. Camera, touch and keys all end up here. */
export interface Input {
  /** -1 left .. 1 right. */
  steer: number;
  /** 0 upright .. 1 fully tucked. */
  crouch: number;
  /** Set to 0.. 1 for one step to jump. */
  pop: number;
  /** Which hand is reaching for the board: 0 none, 1 front, 2 back. */
  grab: 0 | 1 | 2;
}
export type SimEvent =
  | { type: 'jump'; power: number }
  | { type: 'land'; impact: number; air: number; name: string; points: number; clean: boolean }
  | { type: 'turn'; chain: number; points: number }
  | { type: 'close'; points: number }
  | { type: 'crash'; speed: number }
  | { type: 'respawn' }
  | { type: 'finish' };

export interface State {
  x: number; s: number; y: number;
  vx: number; vs: number; vy: number;
  /** Heading from straight down the hill, positive to the right. */
  heading: number;
  turnRate: number;
  edge: number;
  crouch: number;
  squash: number;
  air: boolean; airTime: number; airY: number;
  spin: number; spinRate: number;
  grab: 0 | 1 | 2; grabTime: number;
  slip: number;
  tumble: number;
  safe: number;
  done: boolean; doneTime: number;
  time: number;
  /** Speed limit for a first run, 0 for none. */
  cap: number;
  score: number; chain: number;
  turns: number; topSpeed: number; bestAir: number; bestTrick: string; bestTrickPoints: number; falls: number;
}

const G = 10.5;
export const GRAVITY = G;
const TURN = 1.02; // radians of heading at full lean

export const newState = (s = 6): State => ({
  x: centre(s), s, y: ground(centre(s), s), vx: 0, vs: 2, vy: 0, heading: 0, turnRate: 0, edge: 0, crouch: 0, squash: 0,
  air: false, airTime: 0, airY: 0, spin: 0, spinRate: 0, grab: 0, grabTime: 0, slip: 0, tumble: 0, safe: 0, done: false, doneTime: 0,
  time: 0, cap: 0, score: 0, chain: 0, turns: 0, topSpeed: 0, bestAir: 0, bestTrick: '', bestTrickPoints: 0, falls: 0,
});
/** How far from the middle you can go before the valley turns you back. */
const edgeOf = (s: number) => lerp(46, 11.5, biome(s).ice);
export const speedOf = (a: State) => Math.hypot(a.vx, a.vs);

export function createSim(mountain: Mountain, regular: () => boolean) {
  // Obstacles in 8 m bands down the hill.
  const bins: { x: number; s: number; r: number; top: number; seen: number }[][] = [];
  const bin = (s: number) => Math.max(0, Math.floor((s + 100) / 8));
  const put = (x: number, s: number, r: number, top: number) => {
    if (s > -90) (bins[bin(s)] ??= []).push({ x, s, r, top, seen: -1 });
  };
  for (const t of mountain.trees) if (Math.abs(t.x) < 120) put(t.x, t.s, t.r, t.y + t.h * 0.8);
  for (const r of mountain.rocks) put(r.x, r.s, r.r * 0.78, r.y + r.r * 0.8);
  let run = 0;
  let turnSide = 0;
  let turnHold = 0;
  const landed = new Map<string, number>(); // the same trick over and over is worth less each time

  const step = (a: State, i: Input, dt: number, out: SimEvent[]) => {
    if (a.tumble > 0) return tumble(a, dt, out);
    if (!a.done) a.time += dt;
    else a.doneTime += dt;
    a.safe = Math.max(0, a.safe - dt);
    const speed = speedOf(a);
    a.crouch += (i.crouch - a.crouch) * Math.min(1, dt * 9);
    a.squash = Math.max(0, a.squash - dt * 2.6);

    if (!a.air) {
      // Lean picks a direction across the hill. Standing up points you back down the line.
      const line = Math.atan(centreSlope(a.s + speed * 0.35)) * 0.55;
      // Near the edge of the course, leaning outward only takes you along it.
      const off = a.x - centre(a.s);
      const free = i.steer * off > 0 ? 1 - clamp((Math.abs(off) - edgeOf(a.s) + 6) / 5) : 1;
      const want = a.done ? 1.35 : line + i.steer * TURN * free;
      const w = lerp(3.2, 5.4, smooth(3, 14, speed));
      a.turnRate += ((want - a.heading) * w * w - a.turnRate * 2 * w * 0.92) * dt;
      a.turnRate = clamp(a.turnRate, -2.6, 2.6);
      a.heading += a.turnRate * dt;
      // Edge angle comes from cornering force plus how hard you are leaning.
      const e = clamp(Math.atan((a.turnRate * speed) / (G * 1.35)) * 0.85 + i.steer * 0.30 * smooth(2, 12, speed), -0.95, 0.95);
      a.edge += ((a.done ? 0.55 * smooth(1.5, 7, speed) : e) - a.edge) * Math.min(1, dt * 10);
    } else {
      a.edge *= Math.exp(-dt * 3);
    }

    const fx = Math.sin(a.heading);
    const fs = Math.cos(a.heading);
    if (!a.air) {
      const h = 0.35;
      const gx = (ground(a.x + h, a.s) - ground(a.x - h, a.s)) / (2 * h);
      const gs = (ground(a.x, a.s + h) - ground(a.x, a.s - h)) / (2 * h);
      const k = G / (1 + gx * gx + gs * gs);
      a.vx -= gx * k * dt;
      a.vs -= gs * k * dt;
      let along = a.vx * fx + a.vs * fs;
      let across = a.vx * fs - a.vs * fx;
      const before = Math.hypot(along, across);
      const off = smooth(0.95, 1.5, Math.abs(a.x - centre(a.s)) / halfWidth(a.s));
      const grip = a.done ? 1.6 : lerp(5.5, 3.6, off);
      a.slip = across;
      across *= Math.exp(-grip * dt);
      // A clean carve keeps most of the speed that a skid would scrub off.
      const kept = Math.sqrt(Math.max(0, along * along + (before * before - along * along - across * across) * 0.72));
      along = Math.sign(along || 1) * Math.max(Math.abs(along), kept);
      const tuck = smooth(0.2, 0.9, a.crouch);
      along -= along * Math.abs(along) * (lerp(0.0066, 0.0042, tuck) + off * 0.010) * dt;
      if (a.done) along -= Math.sign(along) * Math.min(Math.abs(along), 6.5 * dt);
      else if (along < 5) along += 4.5 * dt;
      if (a.cap && along > a.cap) along += (a.cap - along) * Math.min(1, dt * 4);
      a.vx = along * fx + across * fs;
      a.vs = along * fs - across * fx;
    } else {
      a.vx += i.steer * 2.2 * dt;
      if (Math.abs(i.steer) > 0.3 && a.airTime > 0.08) {
        const target = Math.sign(i.steer) * lerp(3.2, 7.4, smooth(0.3, 1, Math.abs(i.steer)));
        a.spinRate += (target - a.spinRate) * Math.min(1, dt * 4.5);
      } else a.spinRate *= Math.exp(-dt * 1.6);
    }
    // Canyon walls and valley sides.
    const cx = centre(a.s);
    const limit = edgeOf(a.s);
    const wall = Math.sign(a.x - cx);
    const along = centreSlope(a.s) * a.vs;
    const over = Math.abs(a.x - cx) - (limit - 2);
    if (over > 0) {
      // The last two metres push back harder and harder, then the wall itself is solid.
      a.vx -= wall * over * 14 * dt;
      if (over > 2) {
        a.x = cx + wall * limit;
        if ((a.vx - along) * wall > 0) a.vx = along - (a.vx - along) * 0.2;
        a.vs *= Math.exp(-dt * 0.9);
      }
    }

    a.x += a.vx * dt;
    a.s += a.vs * dt;
    const floor = ground(a.x, a.s);
    if (!a.air) {
      const vy = clamp((floor - a.y) / dt, -20, 9); // ground can throw you, but not to the moon
      const absorb = 1.55 - 0.45 * a.crouch;
      if (i.pop > 0 && !a.done) takeOff(a, Math.max(vy, a.vy) + 2.5 + 2.7 * i.pop, i.pop, out);
      else if (vy < a.vy - G * absorb * dt && a.y + a.vy * dt - floor > 0.012 && speed > 6) takeOff(a, a.vy, 0, out);
      else {
        a.vy = vy;
        a.y = floor;
      }
    }
    if (a.air) {
      a.airTime += dt;
      a.vy -= G * dt;
      a.y += a.vy * dt;
      a.airY = Math.max(a.airY, a.y - floor);
      if (i.grab && a.airTime > 0.15) {
        a.grab = i.grab;
        a.grabTime += dt;
      } else if (!i.grab && a.grabTime < 0.12) a.grab = 0;
      a.spin += a.spinRate * dt;
      // The last stretch settles towards nose or tail first, so small spins still ride away.
      const slope = (ground(a.x + a.vx * 0.1, a.s + a.vs * 0.1) - floor) / 0.1;
      const eta = (a.y - floor) / Math.max(0.5, slope - a.vy);
      if (eta < 0.32) {
        const near = Math.round(a.spin / Math.PI) * Math.PI;
        a.spinRate *= Math.exp(-dt * 12);
        a.spin += clamp(near - a.spin, -7 * dt, 7 * dt);
      }
      if (a.y <= floor) land(a, floor, slope, out);
    }

    const v = speedOf(a);
    if (!a.done) a.topSpeed = Math.max(a.topSpeed, v);
    linkTurns(a, i, dt, out);
    if (!a.safe && !a.done) obstacles(a, v, out);
    if (!a.done && a.s > FINISH) {
      a.done = true;
      out.push({ type: 'finish' });
    }
  };

  const takeOff = (a: State, vy: number, power: number, out: SimEvent[]) => {
    a.air = true;
    a.airTime = a.airY = a.spin = a.spinRate = a.grabTime = 0;
    a.grab = 0;
    a.vy = vy;
    out.push({ type: 'jump', power });
  };

  const land = (a: State, floor: number, slope: number, out: SimEvent[]) => {
    const impact = Math.max(0, slope - a.vy);
    a.air = false;
    a.y = floor;
    a.vy = slope;
    a.squash = clamp(impact / 8);
    const halves = Math.round(a.spin / Math.PI);
    const clean = Math.abs(a.spin - halves * Math.PI) < 0.75;
    let points = 0;
    let name = '';
    if (a.airTime > 0.45) {
      points = Math.round(a.airTime * 100);
      const turns = Math.abs(halves) * 180;
      if (turns) {
        const back = (a.spin > 0) === regular();
        name = `${back ? 'Backside' : 'Frontside'} ${turns}`;
        points += Math.abs(halves) ** 1.4 * 150;
      }
      if (a.grabTime > 0.18) {
        name = `${name} ${a.grab === 1 ? 'Melon' : 'Indy'}`.trim();
        points += 150 + a.grabTime * 200;
      }
      if (!name) name = a.airTime > 1.5 ? 'Huge air' : a.airTime > 0.9 ? 'Big air' : 'Air';
      if (!clean) {
        name = 'Sketchy';
        points *= 0.25;
        a.vx *= 0.7;
        a.vs *= 0.7;
        a.chain = 0;
      } else if (a.airTime > 0.8) a.chain = Math.min(8, a.chain + 1);
      const again = landed.get(name) ?? 0;
      landed.set(name, again + 1);
      points = Math.round((points * (1 + a.chain * 0.25)) / (1 + again * 0.6) / 10) * 10;
      a.score += points;
      a.bestAir = Math.max(a.bestAir, a.airTime);
      if (points > a.bestTrickPoints && clean) {
        a.bestTrick = name;
        a.bestTrickPoints = points;
      }
    }
    out.push({ type: 'land', impact, air: a.airTime, name, points, clean });
    a.airTime = 0;
    a.spin = a.spinRate = 0;
  };

  /** Reward linking one held edge straight into the other. */
  const linkTurns = (a: State, i: Input, dt: number, out: SimEvent[]) => {
    if (a.air || a.done) return;
    const side = Math.abs(a.edge) > 0.3 && speedOf(a) > 8 ? Math.sign(a.edge) : 0;
    if (side && side === turnSide) turnHold += dt;
    else if (side) {
      if (turnSide && turnHold > 0.45) {
        a.chain = Math.min(8, a.chain + 1);
        a.turns++;
        const points = 50 + a.chain * 25;
        a.score += points;
        out.push({ type: 'turn', chain: a.chain, points });
      }
      turnSide = side;
      turnHold = 0;
    } else if (Math.abs(i.steer) < 0.15) {
      turnHold -= dt * 0.5;
      if (turnHold < -0.6) {
        turnSide = 0;
        turnHold = 0;
      }
    }
  };

  const obstacles = (a: State, v: number, out: SimEvent[]) => {
    const b = bin(a.s);
    for (let k = b - 1; k <= b + 1; k++)
      for (const o of bins[k] ?? []) {
        const d = Math.hypot(o.x - a.x, o.s - a.s);
        if (d < o.r + 0.3 && a.y < o.top) {
          if (v > 5) {
            a.tumble = 1.7;
            a.chain = 0;
            a.falls++;
            a.air = false;
            a.vx = (a.x - o.x) * 5;
            a.vs *= 0.35;
            out.push({ type: 'crash', speed: v });
            return;
          }
          a.x += ((a.x - o.x) / Math.max(d, 0.01)) * 0.1;
        } else if (o.seen !== run && d < o.r + 1.15 && a.s > o.s && v > 11 && a.y < o.top) {
          o.seen = run;
          const points = 75 + a.chain * 15;
          a.score += points;
          out.push({ type: 'close', points });
        }
      }
  };

  const tumble = (a: State, dt: number, out: SimEvent[]) => {
    a.time += dt;
    a.tumble -= dt;
    const k = Math.exp(-dt * 1.7);
    a.vx *= k;
    a.vs *= k;
    a.x += a.vx * dt;
    a.s += a.vs * dt;
    a.y = ground(a.x, a.s);
    a.edge *= k;
    if (a.tumble <= 0) {
      a.tumble = 0;
      a.safe = 2.2;
      a.x = lerp(a.x, centre(a.s), 0.75);
      a.y = ground(a.x, a.s);
      a.heading = a.turnRate = a.vx = a.spin = a.spinRate = 0;
      a.vs = 7;
      a.vy = 0;
      out.push({ type: 'respawn' });
    }
  };

  return {
    step,
    reset() {
      run++;
      turnSide = turnHold = 0;
      landed.clear();
    },
    /** Which way to nudge to miss what is ahead on the current line, and how pressing that is. */
    avoid(a: State): { steer: number; danger: number } {
      const v = Math.max(speedOf(a), 5);
      const reach = 10 + v * 1.4;
      const drift = clamp(a.vx / Math.max(a.vs, 3), -1.4, 1.4);
      let steer = 0;
      let danger = 0;
      for (let k = bin(a.s); k <= bin(a.s + reach); k++)
        for (const o of bins[k] ?? []) {
          const ds = o.s - a.s;
          if (ds < 0.5 || ds > reach) continue;
          const dx = a.x + drift * ds - o.x;
          const room = o.r + 1.1 + ds * 0.035;
          if (Math.abs(dx) > room) continue;
          const near = 1 - ds / reach;
          danger = Math.max(danger, near);
          steer += (dx >= 0 ? 1 : -1) * (0.35 + near) * (1 - Math.abs(dx) / room / 2);
        }
      return { steer: clamp(steer, -1, 1), danger };
    },
    /** Rides the hill by itself, for the title screen and for testing. */
    pilot(a: State, t: number): Input {
      const v = speedOf(a);
      const look = a.s + 8 + v * 0.75;
      const w = halfWidth(look);
      let x = centre(look) + Math.sin(a.s / 13.5) * w * 0.40;
      const lip = LIPS.find((l) => l.s > a.s - 1 && l.s - a.s < 58);
      if (lip) x = lerp(x, lip.x, smooth(58, 24, lip.s - a.s));
      let dodge = 0;
      for (let k = bin(a.s); k <= bin(a.s + 34); k++)
        for (const o of bins[k] ?? []) {
          const ds = o.s - a.s;
          if (ds < 0 || ds > 34) continue;
          const at = lerp(a.x, x, clamp(ds / (look - a.s)));
          const dx = at - o.x;
          const room = o.r + 2.2;
          if (Math.abs(dx) < room) dodge += (dx >= 0 ? 1 : -1) * (room - Math.abs(dx)) * 1.5;
        }
      const want = Math.atan2(x + dodge - a.x, look - a.s);
      const line = Math.atan(centreSlope(a.s)) * 0.55;
      const near = lip ? lip.s - a.s : 99;
      return {
        steer: a.air ? (Math.floor(a.s / 200) % 2 ? 0.75 : -0.55) * (a.airTime > 0.15 ? 1 : 0) : clamp(((want - line) / TURN) * 1.9, -1, 1),
        crouch: near < 26 && near > 1.2 ? 0.85 : a.air ? 0.65 : 0.04 + 0.06 * Math.sin(t * 1.7),
        pop: near < 0.9 && near > -0.4 && !a.air ? 0.8 : 0,
        grab: a.air && a.airTime > 0.35 && a.airTime < 1.2 ? 2 : 0,
      };
    },
  };
}
export type Sim = ReturnType<typeof createSim>;
