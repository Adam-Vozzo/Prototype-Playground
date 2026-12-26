/**
 * Which pad is in somebody's hands. A computer may have several that nobody is holding: one on a shelf with a stick that rests off its middle, or one
 * that only exists in a driver. Those must never turn the camera or take the mouse's place, so a pad sleeps until a button goes down on it or a stick
 * is pushed well away from where it lay, and goes back to sleep when somebody uses the keyboard or the mouse.
 */
const WAKE = 0.5, // how far a stick must move from where it rested
  DEAD = 0.18,
  STILL = 0.06, // a stick that moves less than this is resting
  LEARN = 1; // seconds of rest before that is believed

interface Known {
  awake: boolean;
  /** Where each axis lies when nobody touches it. */
  rest: number[];
  near: number[];
  since: number[];
  /** Buttons that count when they go down. One still down when the pad was put aside has to come up first. */
  up: Set<number>;
}
const known = new Map<number, Known>();
let inUse = -1;

const connected = () => [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g && g.connected !== false && g.mapping === 'standard');

/** The pad being used, or null. */
export function thePad(): Gamepad | null {
  const now = performance.now() / 1000;
  let held: Gamepad | null = null;
  for (const g of connected()) {
    let k = known.get(g.index);
    if (!k) known.set(g.index, (k = { awake: false, rest: g.axes.map((v) => v), near: g.axes.map((v) => v), since: g.axes.map(() => now), up: new Set(g.buttons.keys()) }));
    let stirred = false;
    g.buttons.forEach((b, i) => {
      if (!b.pressed) k.up.add(i);
      else if (k.up.has(i)) stirred = true;
    });
    if (!k.awake) {
      g.axes.forEach((v, i) => {
        if (Math.abs(v - k.near[i]) > STILL) (k.near[i] = v), (k.since[i] = now);
        else if (now - k.since[i] > LEARN) k.rest[i] = k.near[i];
        if (i < 4 && Math.abs(v - k.rest[i]) > WAKE) stirred = true;
      });
      if (stirred) (k.awake = true), (inUse = g.index);
    } else if (stirred) inUse = g.index;
    if (k.awake && (!held || g.index === inUse)) held = g;
  }
  return held;
}
/** Somebody is using the keyboard or the mouse: every pad has to be picked up again. */
export function padsDown() {
  const now = performance.now() / 1000;
  for (const g of connected()) {
    const k = known.get(g.index);
    if (!k?.awake) continue;
    k.awake = false;
    k.near = g.axes.map((v) => v);
    k.since = g.axes.map(() => now);
    k.up.clear();
  }
}
/** A stick, -1..1, from where it rests. */
export function axis(g: Gamepad, i: number) {
  const rest = known.get(g.index)?.rest[i] ?? 0,
    v = (g.axes[i] ?? 0) - (Math.abs(rest) < 0.4 ? rest : 0);
  return Math.abs(v) < DEAD ? 0 : Math.max(-1, Math.min(1, (v - Math.sign(v) * DEAD) / (1 - DEAD)));
}
