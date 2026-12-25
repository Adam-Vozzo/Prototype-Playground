/**
 * The drummer. Every kit here is invented: we write our own two-bar performances, "record" them in a small concrete
 * room at 140 bpm, squash the room, then play the tape back fast through a cheap sampler. The score cuts up the result.
 * Because we wrote the performance we know what is on every step, so nothing has to be detected.
 */
import { filt, norm, RING, Tape, type Wave } from './dsp';

export const REC = 140;
export const PLAY = 172;
/** Seconds of one 16th on the finished tape. */
export const STEP = 60 / PLAY / 4;
export const TAPE_STEPS = 32;

/** What a listener would say is on a step: K kick, k soft kick, S snare, g ghost, h hat, o open hat or ride, t tom, m metal, . air */
export type Role = 'K' | 'k' | 'S' | 'g' | 'h' | 'o' | 't' | 'm' | '.';
interface Grid {
  k: string;
  s: string;
  h: string;
  /** Toms (t low, u high) and pipes (m, M). */
  x?: string;
  crash?: boolean;
}
export interface KitSpec {
  /** 1 = as designed; the whole kit follows. */
  kick: { lo: number; knock: number; tau: number; click: number; drive: number };
  snare: { tune: number; wires: number; tail: number; shell: number; stick: number; drive: number };
  hat: { hp: number; level: number; noise: number };
  room: number;
  tail: number;
  drive: number;
  bits: number;
  rate: number;
  grids: readonly [Grid, Grid, Grid];
}
export type KitId = 'stair' | 'boiler' | 'wind';

/** Three performances per kit: the groove, the groove on the ride, and showing off. */
export const KITS: Record<KitId, KitSpec> = {
  // a tired kit at the bottom of a stairwell
  stair: {
    kick: { lo: 50, knock: 118, tau: 0.052, click: 0.95, drive: 1.5 },
    snare: { tune: 1, wires: 1.25, tail: 0.095, shell: 0.62, stick: 0.9, drive: 1.6 },
    hat: { hp: 5600, level: 1, noise: 0.58 },
    room: 0.2, tail: 0.07, drive: 1.9, bits: 12, rate: 26040,
    grids: [
      {
        k: 'K.....K..k......K..K.......K....',
        s: '..g.S..g...gS.g...g.S.g...g..S.g',
        h: 'x.x.x.x.x.o.x.x.x.x.x.x.x.x.o.x.',
      },
      {
        k: 'K..k......K.....K.....k...K.....',
        s: '....S.g..g..S..g.gg.S..g....S.gg',
        h: 'r.r.r.r.r.r.r.r.r.r.r.r.r.r.r.r.',
        crash: true,
      },
      {
        k: 'K..K......k.....K.K.......K.....',
        s: '..g.S.S.S..gS.g....gS.g.S..gSSSS',
        h: 'x.x.x...x.x.....x.x.x.x...x.....',
        x: '..........tt......u..t...u.t....',
      },
    ],
  },
  // dustbin lids, a boiler door, a drum with a blanket in it, all too loud for the tape
  boiler: {
    kick: { lo: 44, knock: 104, tau: 0.075, click: 1.3, drive: 3.4 },
    snare: { tune: 0.86, wires: 1.1, tail: 0.075, shell: 0.9, stick: 1.2, drive: 2.6 },
    hat: { hp: 4200, level: 0.9, noise: 0.35 },
    room: 0.28, tail: 0.1, drive: 2.8, bits: 11, rate: 22050,
    grids: [
      {
        k: 'K.k...K.K..k....K..K..k.K.......',
        s: '....S..g....S..gg...S.g.....S.gg',
        h: 'x...x...x...x...x.x.x...o...x.x.',
        x: '..m...m...m..m....m..m..m....m..',
      },
      {
        k: 'K.K.....K.K.....K.K...K...K.....',
        s: '....S.g...g.S.g.....S..g....S.g.',
        h: '..x...x...x...x...x...x...x...x.',
        x: 'M..m..m..M..m..mM..m..m..M..m.m.',
        crash: true,
      },
      {
        k: 'K.k.K.....K.K...K..K..K...K.K...',
        s: '....S.S.S...S.gg....S.S...SgSSSS',
        h: 'x...x...x...x...x...x...x...x...',
        x: '.........tt...m.M..t.tm..t..u.t.',
      },
    ],
  },
  // tight, high and quick: brushes, a small snare, a ride that never stops
  wind: {
    kick: { lo: 54, knock: 128, tau: 0.04, click: 0.8, drive: 1.3 },
    snare: { tune: 1.2, wires: 1.3, tail: 0.12, shell: 0.5, stick: 0.7, drive: 1.4 },
    hat: { hp: 6400, level: 0.9, noise: 0.7 },
    room: 0.26, tail: 0.12, drive: 1.6, bits: 12, rate: 27500,
    grids: [
      {
        k: 'K.....k...K.....K..k......K.....',
        s: '.gg.Sg.gg.g.Sggg.gg.Sg.g.g.gS.gg',
        h: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.o.',
      },
      {
        k: 'K.....K...k.....K...k.....K.....',
        s: '.g..S.gg.gg.S.g..gg.S..gg.g.S.gg',
        h: 'r.rrr.r.r.rrr.r.r.rrr.r.r.r.r.rr',
        crash: true,
      },
      {
        k: 'K...k...K.......K...k.....K.....',
        s: '.gS.SgS.gSg.SgSg.gS.SgS.SgSgSSSS',
        h: 'x.x.x.x.x.x.x.x.x.x.x.x.x.......',
        x: '.....................u..u..t....',
      },
    ],
  },
};

/** The loudest thing on each step of a performance. */
export function rolesOf(kit: KitId, take: number): Role[] {
  const g = KITS[kit].grids[take];
  return Array.from({ length: TAPE_STEPS }, (_, i) => {
    const s = g.s[i], k = g.k[i], x = g.x?.[i] ?? '.', h = g.h[i];
    if (s === 'S') return 'S';
    if (k === 'K') return 'K';
    if (x === 't' || x === 'u') return 't';
    if (k === 'k') return 'k';
    if (x === 'm' || x === 'M') return 'm';
    if (s === 'g') return 'g';
    if (h === 'o' || h === 'r') return 'o';
    return h === 'x' ? 'h' : '.';
  });
}

const SQUARES = [263, 400, 421, 474, 587, 845];

export function kick(sr: number, K: KitSpec['kick'], seed: number, soft = false): Tape {
  const t = new Tape(sr, soft ? 0.24 : 0.42, seed);
  const tau = K.tau * (soft ? 0.7 : 1);
  t.tone(0, { f: K.lo * 2.9, to: K.lo, glide: 0.016, tau, attack: 0.0008 });
  t.tone(0, { f: K.knock * 1.5, to: K.knock, glide: 0.01, tau: 0.042, a: 0.62 });
  t.noise(0, { f: 330, q: 0.9, tau: 0.022, a: soft ? 0.6 : 0.9 });
  t.noise(0, { f: 2600, q: 0.8, tau: 0.0035, a: soft ? 0.35 : K.click });
  t.drive(K.drive);
  norm(t.x);
  return t;
}
const SHELL: readonly (readonly [number, number, number])[] = [[178, 1, 0.05], [272, 0.32, 0.034], [322, 0.72, 0.04], [396, 0.24, 0.026], [498, 0.2, 0.02], [604, 0.12, 0.015]];
export function snare(sr: number, S: KitSpec['snare'], seed: number, ghost = false): Tape {
  const n = ghost ? 0.16 : Math.max(0.36, S.tail * 4);
  const shell = new Tape(sr, n, seed);
  for (const [f, a, tau] of SHELL) shell.tone(0, { f: f * S.tune * (ghost ? 1.06 : 1.14), to: f * S.tune * (ghost ? 1.03 : 1), glide: 0.01, a, tau: tau * (ghost ? 0.6 : 1) });
  const w = new Tape(sr, n, seed + 1);
  if (ghost) w.noise(0, { f: 1500, q: 0.7, kind: 'hp', tau: 0.03, attack: 0.0015 });
  else w.noise(0, { f: 1900, q: 0.7, kind: 'hp', tau: 0.022, attack: 0.0015, a: 0.65 }).noise(0, { f: 1900, q: 0.7, kind: 'hp', tau: S.tail, attack: 0.0015, a: 0.35 });
  w.filt('pk', 4300, 0.9, 6).filt('lp', ghost ? 5200 : 10500);
  const stick = new Tape(sr, 0.03, seed + 2).noise(0, { f: 1900, q: 0.7, tau: 0.0018 });
  const x = shell.x;
  for (let i = 0; i < x.length; i++) x[i] = S.shell * x[i] + (ghost ? 1.1 : S.wires) * w.x[i] * (1 + 0.35 * x[i]);
  shell.mix(stick, 0, ghost ? 0.15 : S.stick);
  shell.drive(S.drive);
  norm(shell.x);
  return shell;
}
export function hat(sr: number, H: KitSpec['hat'], seed: number, tau: number): Tape {
  const t = new Tape(sr, Math.min(0.9, tau * 6 + 0.03), seed);
  const p = SQUARES.map(() => t.r());
  const kd = Math.exp(-1 / (tau * sr));
  let env = 1;
  for (let i = 0; i < t.x.length; i++) {
    let m = 0;
    for (let k = 0; k < 6; k++) {
      p[k] += (SQUARES[k] * 4.1) / sr;
      if (p[k] >= 1) p[k] -= 1;
      m += p[k] < 0.5 ? 1 : -1;
    }
    env *= kd;
    t.x[i] = ((1 - H.noise) * m * 0.167 + H.noise * (t.r() * 2 - 1)) * env * Math.min(1, i / (0.0006 * sr));
  }
  t.filt('hp', H.hp).filt('pk', 8200, 1, 5);
  norm(t.x);
  return t;
}
export function ride(sr: number, seed: number): Tape {
  const t = new Tape(sr, 1.1, seed);
  for (let k = 0; k < 22; k++) {
    const f = 610 * 1.118 ** k * (1 + 0.03 * (t.r() * 2 - 1));
    if (f < sr * 0.45) t.tone(0, { f, a: 0.16 * 1.03 ** k * (0.6 + 0.8 * t.r()), tau: 0.14 + 375 / f });
  }
  t.noise(0, { f: 3500, q: 0.7, kind: 'hp', tau: 0.0025, a: 0.8 }).noise(0, { f: 5000, q: 0.7, kind: 'hp', tau: 0.28, a: 0.12 });
  norm(t.x);
  return t;
}
export function crash(sr: number, seed: number): Tape {
  const t = new Tape(sr, 2.2, seed);
  t.noise(0, { f: 6000, q: 0.7, kind: 'hp', tau: 0.32, attack: 0.004, a: 0.9 });
  t.noise(0, { f: 3500, q: 0.6, tau: 0.6, attack: 0.004, a: 1.4 });
  t.noise(0, { f: 950, q: 0.7, tau: 0.85, attack: 0.004, a: 0.9 });
  norm(t.x);
  t.mix(ride(sr, seed + 5), 0, 0.25);
  norm(t.x);
  return t;
}
function tom(sr: number, f: number, seed: number): Tape {
  const t = new Tape(sr, 0.45, seed);
  t.tone(0, { f: f * 1.5, to: f, glide: 0.03, tau: 0.09 }).tone(0, { f: f * 2.4, to: f * 1.6, glide: 0.02, tau: 0.05, a: 0.45 });
  t.noise(0, { f: 700, q: 0.8, tau: 0.02, a: 0.8 }).noise(0, { f: 2400, q: 0.8, tau: 0.004, a: 0.6 }).drive(1.6);
  norm(t.x);
  return t;
}
/** A length of pipe hit with something else made of pipe. */
export function anvil(sr: number, f: number, seed: number): Tape {
  const t = new Tape(sr, 0.7, seed);
  t.ring(0, f, RING.iron, 0.8, 0.9, 0.02).ring(0, f * 2.17, RING.bar, 0.35, 0.35, 0.02);
  t.noise(0, { f: 3400, q: 0.8, tau: 0.006, a: 1.4 }).drive(2.2);
  norm(t.x);
  return t;
}

/** One finished two-bar tape at PLAY bpm. `filthy` is the copy that has been through the machine twice. */
export function printTake(sr: number, id: KitId, take: number, filthy = false): Wave {
  const K = KITS[id];
  const g = K.grids[take];
  const rec = 60 / REC / 4;
  const seed = take * 100 + (id === 'stair' ? 1 : id === 'boiler' ? 2001 : 4001);
  // half a millisecond of nothing before each hit, so a cut on the grid never lands inside an attack
  const lead = 0.0012;
  const t = new Tape(sr, rec * TAPE_STEPS + 0.02, seed);
  const kicks = [kick(sr, K.kick, seed), kick(sr, K.kick, seed + 1)];
  const soft = kick(sr, K.kick, seed + 2, true);
  const snares = [snare(sr, K.snare, seed + 3), snare(sr, K.snare, seed + 6)];
  const ghosts = [0, 1, 2].map((i) => snare(sr, K.snare, seed + 9 + i * 3, true));
  const open = hat(sr, K.hat, seed + 20, 0.13);
  const bow = g.h.includes('r') ? ride(sr, seed + 21) : null;
  const r = t.r;
  if (g.crash) t.mix(crash(sr, seed + 22), lead, 0.5);
  for (let i = 0; i < TAPE_STEPS; i++) {
    const at = i * rec + lead;
    const h = g.h[i], x = g.x?.[i] ?? '.';
    if (h === 'x') t.mix(hat(sr, K.hat, seed + 30 + i, 0.02), at + 0.001, (i % 4 ? 0.13 : 0.19) * (0.85 + 0.3 * r()) * K.hat.level);
    if (h === 'o') t.mix(open, at, 0.2 * K.hat.level);
    if (h === 'r') t.mix(bow!, at, (i % 4 ? 0.1 : 0.15) * (0.85 + 0.3 * r()));
    if (g.k[i] === 'K') t.mix(kicks[i & 1], at, 0.95);
    if (g.k[i] === 'k') t.mix(soft, at, 0.45);
    if (g.s[i] === 'S') t.mix(snares[(i >> 2) & 1], at, 0.9);
    if (g.s[i] === 'g') t.mix(ghosts[i % 3], at + 0.002 + 0.003 * r(), 0.16 + 0.14 * r());
    if (x === 't') t.mix(tom(sr, 92, seed + 40), at, 0.6);
    if (x === 'u') t.mix(tom(sr, 138, seed + 41), at, 0.55);
    if (x === 'm') t.mix(anvil(sr, 430, seed + 42), at, 0.24);
    if (x === 'M') t.mix(anvil(sr, 322, seed + 43), at, 0.4);
  }
  // the room, crushed flat and tucked underneath: most of what says "a person in a place"
  const wet = new Tape(sr, t.seconds, seed);
  wet.mix(t);
  wet.room(1, K.tail);
  let e = 0;
  for (let i = 0; i < wet.x.length; i++) {
    const v = wet.x[i];
    const m = Math.abs(v);
    e += (m > e ? 0.02 : 0.0004) * (m - e);
    wet.x[i] = v * Math.min(6, 0.25 / (e + 0.02));
  }
  norm(wet.x);
  t.mix(wet, 0, K.room);
  t.drive(filthy ? K.drive * 2 : K.drive);
  t.filt('lp', filthy ? 9500 : 11000);
  // the sampler: slow converter, few bits, read back too fast with no smoothing
  const rate = filthy ? K.rate * 0.82 : K.rate;
  const q = 2 ** ((filthy ? 9 : K.bits) - 1) - 1;
  const n2 = Math.floor((t.x.length * rate) / sr);
  const mem = new Float32Array(n2 + 1);
  for (let i = 0; i < n2; i++) {
    const p = (i * sr) / rate;
    const a = Math.floor(p);
    mem[i] = Math.round((t.x[a] + (p - a) * ((t.x[a + 1] ?? 0) - t.x[a])) * q) / q;
  }
  const out = new Float32Array(Math.round(STEP * TAPE_STEPS * sr));
  for (let i = 0; i < out.length; i++) out[i] = mem[Math.min(n2 - 1, Math.floor(((i / sr) * rate * PLAY) / REC))];
  filt(out, sr, 'lp', 12500);
  filt(out, sr, 'hp', 42);
  // desk settings that never change, so they needn't cost anything live
  filt(out, sr, 'pk', 60, 0.9, -3);
  filt(out, sr, 'pk', 1300, 0.8, 4);
  filt(out, sr, 'pk', 3000, 0.9, 2.5);
  return norm(out, 0.95);
}
