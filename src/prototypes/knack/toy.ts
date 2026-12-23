/** What every Knack game provides. Add one: write a Toy, then list it in index.ts. */
import type { Sound } from './sound';

export interface Finger {
  x: number;
  y: number;
}

/** One go at a level. */
export interface Run {
  /** One fixed 1/120 s step. `finger` is in CSS pixels; `fresh` is true when it has just landed. */
  step(finger: Finger | null, fresh: boolean): void;
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number): void;
  /** Seconds since the first touch. */
  readonly time: number;
  readonly done: boolean;
  /** Something worth improving besides the time, e.g. "14 strokes". */
  note(): string;
  /** Endless toys only: the furthest you got, and where you are now. */
  readonly score?: number;
  reading?(): string;
  /** Arrow keys, each -1 … 1. Only for games where keys make sense. */
  keys?(x: number, y: number): void;
}

export interface Toy {
  id: string;
  name: string;
  /** One line: what your finger is. */
  how: string;
  /** Extra line for people on a computer. */
  desktop: string;
  levels: readonly { name: string; hint: string }[];
  /** Endless toys only: how to write a score. These have one level, no finish, and no clock. */
  tally?(score: number): string;
  play(level: number, sound: Sound, calm: boolean): Run;
  /** A short self-playing loop for the menu. */
  demo(): Run;
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Repeatable randomness, so scenery never moves between visits. */
export function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The thing you are always trying to reach. */
export function lantern(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number, found: boolean) {
  const pulse = 1 + 0.07 * Math.sin(time * 2.4);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * (found ? 7 : 4.6) * pulse);
  glow.addColorStop(0, found ? 'rgba(255,240,190,.95)' : 'rgba(255,214,130,.75)');
  glow.addColorStop(0.35, 'rgba(255,190,90,.28)');
  glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 7 * pulse, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x - r * 0.45, y - r * 1.12, r * 0.9, r * 0.24);
  ctx.fillRect(x - r * 0.45, y + r * 0.88, r * 0.9, r * 0.24);
  ctx.fillStyle = found ? '#fff6d8' : '#ffd27a';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.86, r, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(176,96,34,.55)';
  ctx.lineWidth = r * 0.1;
  ctx.beginPath();
  for (const k of [0.3, 0.86]) ctx.ellipse(x, y, r * k, r, 0, 0, 7);
  ctx.stroke();
}
