/**
 * A boss's moves are data: how long it warns, where it hurts and for how long, how long it is then stuck, and every honest way out.
 * The fight reads them, and `judge` tries each way out from all over the danger, with a hero who takes 0.3 s to notice.
 * Nothing here knows about the game or the picture, so a script can ask.
 */

/**
 * Ways out. 'beat': strike it just before it lands. 'close': get in under it. 'behind': be where it isn't facing. 'stitch': stop it with the
 * stitch this fight is about (a pin through the wheel, a hook on the arm); the judge can only ask that there is time for it.
 */
export type Answer = 'away' | 'jump' | 'duck' | 'dash' | 'behind' | 'close' | 'beat' | 'stitch';

/** Where a blow hurts. Metres; angles in degrees from the way it is aimed, + to its left. Heights count from the floor it stands on. */
export type Danger =
  /** Everything round a point: `on` 'it' (itself) or 'aim' (where it was looking when it made up its mind). */
  | { kind: 'disc'; on: 'it' | 'aim'; r: number; low?: number; high: number }
  /** A wave running out along the floor while it is active: jump it. */
  | { kind: 'ring'; on: 'it' | 'aim'; from: number; to: number; thick: number; high: number }
  /** Straight out in front. `grows`: the tip gets there over the active time and not at once. */
  | { kind: 'lane'; long: number; wide: number; low?: number; high: number; grows?: boolean }
  /** Something going round, from one angle to another. `inner`: safe this close in. */
  | { kind: 'sweep'; long: number; from: number; to: number; thick: number; low?: number; high: number; inner?: number }
  /** Its own body on the move, wherever that is: `speed` towards the aim, for the judge; the fight looks where it really is. */
  | { kind: 'body'; r: number; high: number; speed: number; low?: number };

export interface Move {
  /** What it does, in words, for whoever reads this next. */
  does: string;
  /** Seconds: it warns, it hurts, it is stuck and open. */
  tell: number;
  active: number;
  recover: number;
  /** Stitches lost. Two means the body shows red, and nothing before the Drifts takes two. */
  harm: 1 | 2;
  danger: Danger[];
  /** Every way out that works, the one it teaches first. */
  answers: Answer[];
  /** Stops following the hero this long before the blow. */
  sure?: number;
  /** Chosen when the hero is this far off. `far` is as far as it reaches unless you say. */
  near?: number;
  far?: number;
  /** How likely, against the others that would do. */
  weight?: number;
  /** Struck in the last so many seconds of the warning, and not before, it is thrown back and staggers. */
  beat?: number;
  /** Seconds it lies there after that. 2.2 if left out. */
  daze?: number;
  /** What follows straight on, with a warning of its own. */
  then?: string;
  /** Never chosen, only followed on to. */
  only?: 'then';
  /** Doesn't hit but takes hold: seconds between bites, and how long before it has had enough. */
  holds?: { every: number; long: number };
  /** Metres a second it throws the hero. */
  knock?: number;
  /** Metres a second it draws the hero towards it while it warns, from a quarter of the way through, up to `far`. */
  pulls?: number;
}
export interface Phase {
  /** What it wants now. One sentence, and a different one from the last. */
  says: string;
  hp: number;
  /** Seconds between moves, when it goes where it wants to be. */
  rest: number;
  /** Damage in one opening that puts it down for `daze` seconds. Leave out: only what the boss itself decides. */
  poise?: number;
  daze?: number;
  /** That damage adds up from one opening to the next, instead of being forgotten with every move; and only what is dealt while it is up counts. */
  wears?: boolean;
  moves: Record<string, Move>;
}

export interface Spot {
  x: number;
  y: number;
  z: number;
}
/** The hero as a blow sees them. */
export interface Target extends Spot {
  radius: number;
  height: number;
}
const RAD = Math.PI / 180;

/**
 * Does it touch? `it` with `yaw`: the body and the way it is aimed; `aim`: the point it chose; `k0..k1`: the part of the active time
 * this step covers, 0..1. A thing that travels is tested along the whole of the step.
 */
export function touches(d: Danger, it: Spot, yaw: number, aim: Spot, h: Target, k0: number, k1: number, floor = it.y): boolean {
  const low = floor + ('low' in d ? (d.low ?? 0) : 0),
    high = floor + d.high;
  if (h.y >= high || h.y + h.height <= low) return false;
  const from = 'on' in d && d.on === 'aim' ? aim : it,
    dx = h.x - from.x,
    dz = h.z - from.z,
    far = Math.hypot(dx, dz);
  if (d.kind === 'disc' || d.kind === 'body') return far < d.r + h.radius;
  if (d.kind === 'ring') {
    const a = d.from + (d.to - d.from) * k0,
      b = d.from + (d.to - d.from) * k1;
    return far > a - d.thick - h.radius && far < b + h.radius * 0.5;
  }
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    ahead = dx * s + dz * c,
    left = dx * c - dz * s;
  if (d.kind === 'lane') return ahead > -h.radius && ahead < d.long * (d.grows ? k1 : 1) + h.radius && Math.abs(left) < d.wide / 2 + h.radius;
  if (far > d.long + h.radius || far < (d.inner ?? 0) - h.radius) return false;
  const at = Math.atan2(left, ahead) / RAD,
    half = Math.asin(Math.min(1, (d.thick / 2 + h.radius) / Math.max(0.01, far))) / RAD,
    p = d.from + (d.to - d.from) * k0,
    q = d.from + (d.to - d.from) * k1;
  // The arm may go round more than once, so ask for every turn.
  for (let a = at - 1080; a <= 1080; a += 360) if (a > Math.min(p, q) - half && a < Math.max(p, q) + half) return true;
  return false;
}
/** How far out a move can reach. */
export const reachOf = (m: Move) =>
  Math.max(...m.danger.map((d) => (d.kind === 'disc' ? d.r + (d.on === 'aim' ? 30 : 0) : d.kind === 'ring' ? d.to + (d.on === 'aim' ? 30 : 0) : d.kind === 'body' ? d.speed * m.active + d.r : d.long))) + (m.pulls ?? 0) * m.tell * 0.75;

/* ---------- is it fair ---------- */

/** What the hero can do, out of game/tuning.ts. */
export interface Legs {
  run: number;
  jump: number;
  rise: number;
  fall: number;
  hang: number;
  dash: number;
  dashTime: number;
  radius: number;
  height: number;
  crouch: number;
  /** It falls no faster than this. */
  sink?: number;
}
const legs: Legs = { run: 6, jump: 10.9, rise: 34, fall: 54, hang: 0.55, dash: 19, dashTime: 0.15, radius: 0.24, height: 1.08, crouch: 0.64 };
/** The same on the bottom, in lead soles (player/deep.ts). There is no ducking there: crouching lets go of the lead. */
export const under: Legs = { ...legs, run: 3.2, jump: 7.4, rise: 9.5, fall: 9.5, hang: 1, sink: 3.6, crouch: 1.08 };
/** Seconds before anybody does anything. */
const NOTICE = 0.3;
const H = 1 / 60;
const NEEDS: Partial<Record<Answer, string>> = { dash: 'running' };

/** Heights of a held jump, one per step. */
function arc(l: Legs) {
  const out: number[] = [];
  let y = 0,
    v = l.jump;
  while (y > 0 || v > 0) {
    v -= (v > 0 ? l.rise : l.fall) * (Math.abs(v) < 2 ? l.hang : 1) * H;
    if (l.sink) v = Math.max(v, -l.sink);
    y += v * H;
    out.push(Math.max(0, y));
  }
  return out;
}
/** What the hero does about it: which way they run (heading, or null to stand), when they leave the ground, when they dash, or that they crouch. Seconds into the move. */
export interface Plan {
  run: number | null | 'in';
  leap?: number;
  dash?: number;
  duck?: boolean;
}
/** Where things are, some way into a move. */
export interface Moment {
  t: number;
  it: Spot;
  way: number;
  aim: Spot;
  hero: Spot;
  tell: number;
  floor: number;
}
let held: { of: Legs; up: number[] } | null = null;
/** Would that be all right, from now to the end of the blow? For the judge, and for the practice hero (bot.ts). */
export function survives(m: Move, from: Moment, plan: Plan, l: Legs = legs): boolean {
  const { it, tell, floor } = from,
    sure = m.sure ?? 0.25,
    end = tell + m.active,
    aim = { ...from.aim },
    p: Target = { ...from.hero, radius: l.radius, height: plan.duck ? l.crouch : l.height },
    leap = plan.leap ?? 99,
    dash = plan.dash ?? 99;
  let way = from.way;
  if (held?.of !== l) held = { of: l, up: arc(l) };
  for (let t = from.t; t < end - 1e-6; t += H) {
    const dashing = t >= dash && t < dash + l.dashTime,
      pace = dashing ? l.dash : plan.run !== null && !plan.duck ? l.run : 0;
    if (pace && plan.run !== null) {
      const a = plan.run === 'in' ? Math.atan2(it.x - p.x, it.z - p.z) : plan.run;
      p.x += Math.sin(a) * pace * H;
      p.z += Math.cos(a) * pace * H;
      // Nobody walks through it.
      const far = Math.hypot(p.x - it.x, p.z - it.z);
      if (far < 1.1) {
        p.x = it.x + ((p.x - it.x) * 1.1) / (far || 1);
        p.z = it.z + ((p.z - it.z) * 1.1) / (far || 1);
      }
    }
    if (m.pulls && t > tell * 0.25 && t < tell) {
      const far = Math.hypot(p.x - it.x, p.z - it.z);
      if (far > 1.2) {
        p.x += ((it.x - p.x) / far) * m.pulls * H;
        p.z += ((it.z - p.z) / far) * m.pulls * H;
      }
    }
    if (t >= leap) p.y = floor + (held.up[Math.floor((t - leap) / H)] ?? 0);
    if (t < tell - sure) {
      aim.x = p.x;
      aim.z = p.z;
      way = Math.atan2(p.x - it.x, p.z - it.z);
    }
    if (t < tell || (t >= dash && t < dash + 0.14)) continue;
    const k = (t - tell) / m.active;
    for (const d of m.danger) {
      const gone = t - Math.max(tell, from.t),
        body = d.kind === 'body' ? { x: it.x + Math.sin(way) * d.speed * gone, y: it.y, z: it.z + Math.cos(way) * d.speed * gone } : it;
      if (touches(d, body, way, aim, p, k, k + H / m.active, floor)) return false;
    }
  }
  return true;
}
/** Of 0.05 s: how many jumps, one after another, have to be right. */
const LEEWAY = 4;
/** Every direction, for trying things in. */
const ROUND = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
/** Does this answer save a hero who stands at `start` when the move begins? Tries every direction, and for a jump or a dash every moment. */
function saves(m: Move, how: Answer, start: Spot, l: Legs): boolean {
  if (how === 'stitch') return m.tell >= 0.8;
  if (how === 'beat') return !!m.beat && m.beat >= 0.2 && m.tell - m.beat >= NOTICE && Math.hypot(start.x, start.z) < 5;
  // For the first 0.3 s they stand there, and it follows them, so that much can be left out.
  const at: Moment = { t: NOTICE, it: { x: 0, y: 0, z: 0 }, way: Math.atan2(start.x, start.z), aim: start, hero: start, tell: m.tell, floor: 0 },
    ok = (p: Plan) => survives(m, at, p, l);
  if (how === 'duck') return ok({ run: null, duck: true });
  if (how === 'close') return ok({ run: 'in' });
  if (how === 'away' || how === 'behind') return ROUND.some((run) => ok({ run }));
  const moments: number[] = [];
  for (let t = NOTICE; t < m.tell + m.active; t += 0.05) moments.push(t);
  // One right moment is luck. A jump has to be good for `LEEWAY` steps running.
  const room = (run: Plan['run']) => {
    let n = 0;
    return moments.some((leap) => (n = ok({ run, leap }) ? n + 1 : 0) >= LEEWAY);
  };
  if (how === 'jump') return room(null) || ROUND.some(room);
  return ROUND.some((run) => moments.some((dash) => ok({ run, dash })));
}

export interface Verdict {
  move: string;
  /** Share of the places it could hit from where each answer works, 0..1. */
  works: Partial<Record<Answer, number>>;
}
/** Everything that is wrong with a boss's numbers. Empty is good. `owns`: stitches the hero is sure to have. */
export function judge(phases: Phase[], owns: string[], l: Legs = legs): { wrong: string[]; verdicts: Verdict[] } {
  const wrong: string[] = [],
    verdicts: Verdict[] = [];
  phases.forEach((ph, i) => {
    const all = Object.entries(ph.moves),
      say = (s: string) => wrong.push(`phase ${i + 1}: ${s}`);
    if (all.length < 3 || all.length > 6) say(`${all.length} moves; three to five is right`);
    if (new Set(all.map(([, m]) => m.answers[0])).size < Math.min(3, all.length)) say('its moves are nearly all answered the same way');
    for (const [id, m] of all) {
      const bad = (s: string) => say(`${id}: ${s}`);
      if (m.tell < 0.45) bad(`warns for ${m.tell} s; no less than 0.45`);
      if (m.harm === 2 && m.tell < 0.8) bad(`takes two stitches after ${m.tell} s; no less than 0.8`);
      if (m.harm === 2 && !owns.length) bad('two stitches, and the hero has learned nothing yet');
      if (m.then && !ph.moves[m.then]) bad(`goes on with '${m.then}', which isn't there`);
      if (!m.then && m.recover < 0.5) bad('leaves no opening');
      if ((m.far ?? 0) > reachOf(m) + 0.5) bad(`is chosen from ${m.far} m and reaches ${reachOf(m).toFixed(1)}: nobody standing still is hit`);
      const can = m.answers.filter((a) => !NEEDS[a] || owns.includes(NEEDS[a]!));
      if (!can.length) bad('nothing the hero owns answers it');
      const v: Verdict = { move: id, works: {} },
        starts: Spot[] = [],
        near = Math.max(1.3, m.near ?? 0),
        far = Math.max(near, Math.min(m.far ?? 14, reachOf(m)));
      // The body may face anywhere; the hero is where it aims.
      for (let d = near; d <= far + 1e-6; d += 0.75) starts.push({ x: 0, y: 0, z: d });
      const saved = starts.map(() => false);
      for (const a of can) {
        let n = 0;
        starts.forEach((s, j) => {
          if (!saves(m, a, s, l)) return;
          n++;
          saved[j] = true;
        });
        v.works[a] = +(n / starts.length).toFixed(2);
        if (!n) bad(`'${a}' never works`);
      }
      const lost = starts.filter((_, j) => !saved[j]);
      if (lost.length) bad(`no way out from ${lost.map((s) => s.z.toFixed(1)).join(', ')} m`);
      verdicts.push(v);
    }
  });
  return { wrong, verdicts };
}
