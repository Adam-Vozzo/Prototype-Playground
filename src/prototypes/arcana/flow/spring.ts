/** Springs with a fixed sub-step, so they behave the same at 30 and 120 fps. */
export const H = 1 / 120;

export class Spring {
  x: number;
  v = 0;
  to: number;
  private k = 0;
  private c = 0;
  /** `hz` how quick, `damp` 1 = no overshoot, 0.5 = lively. */
  constructor(x: number, hz = 2.5, damp = 0.8) {
    this.x = this.to = x;
    this.tune(hz, damp);
  }
  tune(hz: number, damp: number) {
    const w = 2 * Math.PI * hz;
    this.k = w * w;
    this.c = 2 * damp * w;
  }
  step(h: number) {
    this.v += (this.k * (this.to - this.x) - this.c * this.v) * h;
    this.x += this.v * h;
  }
  snap(x = this.to) {
    this.x = this.to = x;
    this.v = 0;
  }
}

export interface PoseValues { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number }
const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'] as const;

/** Position, rotation and scale of something held in the hand. */
export class Pose {
  readonly x = new Spring(0);
  readonly y = new Spring(0);
  readonly z = new Spring(0);
  readonly rx = new Spring(0);
  readonly ry = new Spring(0);
  readonly rz = new Spring(0);
  readonly s = new Spring(1);
  tune(hz: number, damp: number) {
    for (const k of KEYS) this[k].tune(hz, damp);
  }
  to(v: Partial<PoseValues>) {
    for (const k of KEYS) if (v[k] !== undefined) this[k].to = v[k]!;
  }
  snap(v: Partial<PoseValues> = {}) {
    this.to(v);
    for (const k of KEYS) this[k].snap();
  }
  step(h: number) {
    this.x.step(h); this.y.step(h); this.z.step(h);
    this.rx.step(h); this.ry.step(h); this.rz.step(h);
    this.s.step(h);
  }
  apply(o: { position: { set(x: number, y: number, z: number): unknown }; rotation: { set(x: number, y: number, z: number): unknown }; scale: { setScalar(s: number): unknown } }) {
    o.position.set(this.x.x, this.y.x, this.z.x);
    o.rotation.set(this.rx.x, this.ry.x, this.rz.x);
    o.scale.setScalar(this.s.x);
  }
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent easing towards a target. */
export const ease = (x: number, to: number, rate: number, dt: number) => x + (to - x) * (1 - Math.exp(-rate * dt));
/** Stable pseudo-random number from an integer. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
