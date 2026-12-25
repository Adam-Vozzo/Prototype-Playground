export const TAU = Math.PI * 2;
export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent approach. `tc` is the time constant in seconds. */
export const ease = (v: number, goal: number, tc: number, dt: number) => goal + (v - goal) * Math.exp(-dt / tc);
export const wrapAngle = (a: number) => {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
};
export const easeAngle = (v: number, goal: number, tc: number, dt: number) =>
  v + wrapAngle(goal - v) * (1 - Math.exp(-dt / tc));
/** Yaw that faces along (dx, dz). Models face +Z at yaw 0. */
export const yawOf = (dx: number, dz: number) => Math.atan2(dx, dz);
export const dist2 = (ax: number, az: number, bx: number, bz: number) => (ax - bx) ** 2 + (az - bz) ** 2;
export const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
export const easeOutBack = (t: number, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeIn = (t: number) => t * t * t;

/** A damped spring for anything loose: tails, straps, hats, bellies. */
export class Spring {
  v = 0;
  constructor(
    public x = 0,
    public stiff = 120,
    public damp = 10,
  ) {}
  step(goal: number, dt: number): number {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((goal - this.x) * this.stiff - this.v * this.damp) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v: number): void {
    this.v += v;
  }
}

/** Raw 0–1 colour from a hex number. No colour management: this game lights in display space on purpose. */
export function rgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}
export function mixHex(a: number, b: number, t: number): number {
  const A = rgb(a);
  const B = rgb(b);
  const c = (i: number) => Math.round(clamp(lerp(A[i], B[i], t), 0, 1) * 255);
  return (c(0) << 16) | (c(1) << 8) | c(2);
}
