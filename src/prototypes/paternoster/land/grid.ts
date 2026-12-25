/** Walls as a grid of 1 m cells: collision, sight lines and rays. */
import type { Prop, Spot } from '../core/types';

export class Grid {
  readonly walk: Uint8Array;
  /** 1 = stops light. A drop beside a walkway blocks feet but not the lamp. */
  readonly dark: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly ox: number,
    readonly oz: number,
  ) {
    this.walk = new Uint8Array(w * h);
    this.dark = new Uint8Array(w * h).fill(1);
  }
  index(x: number, z: number): number {
    const i = Math.floor(x) - this.ox;
    const j = Math.floor(z) - this.oz;
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i;
  }
  open(x: number, z: number): boolean {
    const i = this.index(x, z);
    return i >= 0 && this.walk[i] === 1;
  }
  set(x: number, z: number, v: 0 | 1): void {
    const i = this.index(x, z);
    if (i >= 0) this.walk[i] = v;
  }
  /** Whole-number rectangle, inclusive of x0/z0, exclusive of x1/z1. */
  rect(x0: number, z0: number, x1: number, z1: number, v: 0 | 1): void {
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) this.set(x + 0.5, z + 0.5, v);
  }

  /** Would a circle here touch a blocked cell? */
  clear(x: number, z: number, r: number): boolean {
    const n = Math.ceil(r);
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    for (let j = cz - n; j <= cz + n; j++)
      for (let i = cx - n; i <= cx + n; i++) {
        if (this.open(i + 0.5, j + 0.5)) continue;
        const dx = x - Math.max(i, Math.min(x, i + 1));
        const dz = z - Math.max(j, Math.min(z, j + 1));
        if (dx * dx + dz * dz < r * r - 1e-9) return false;
      }
    return true;
  }

  /** Push a circle out of blocked cells and solid props. */
  collide(p: Spot, r: number, props?: readonly Prop[]): void {
    if (props)
      for (const o of props) {
        if (!o.solid) continue;
        const dx = p.x - o.x;
        const dz = p.z - o.z;
        const min = r + o.r;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.001;
        p.x = o.x + (dx / d) * min;
        p.z = o.z + (dz / d) * min;
      }
    for (let pass = 0; pass < 2; pass++) {
      const cx = Math.floor(p.x);
      const cz = Math.floor(p.z);
      const n = Math.ceil(r);
      for (let z = cz - n; z <= cz + n; z++)
        for (let x = cx - n; x <= cx + n; x++) {
          if (this.open(x + 0.5, z + 0.5)) continue;
          const qx = Math.max(x, Math.min(p.x, x + 1));
          const qz = Math.max(z, Math.min(p.z, z + 1));
          const dx = p.x - qx;
          const dz = p.z - qz;
          const d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            p.x = qx + (dx / d) * r;
            p.z = qz + (dz / d) * r;
          } else {
            // inside the wall: leave by the nearest open side
            const sides: [number, number, number][] = [
              [p.x - x, -1, 0],
              [x + 1 - p.x, 1, 0],
              [p.z - z, 0, -1],
              [z + 1 - p.z, 0, 1],
            ];
            sides.sort((a, b) => a[0] - b[0]);
            const s = sides.find(([, sx, sz]) => this.open(x + 0.5 + sx, z + 0.5 + sz)) ?? sides[0];
            p.x += s[1] * (s[0] + r);
            p.z += s[2] * (s[0] + r);
          }
        }
    }
  }

  /** Distance to the first blocked cell, or with `light` to the first one that stops light. */
  ray(x: number, z: number, dx: number, dz: number, max: number, light = false): number {
    let cx = Math.floor(x);
    let cz = Math.floor(z);
    const sx = Math.sign(dx);
    const sz = Math.sign(dz);
    const ix = dx ? Math.abs(1 / dx) : Infinity;
    const iz = dz ? Math.abs(1 / dz) : Infinity;
    let tx = dx ? (sx > 0 ? cx + 1 - x : x - cx) * ix : Infinity;
    let tz = dz ? (sz > 0 ? cz + 1 - z : z - cz) * iz : Infinity;
    let t = 0;
    while (t < max) {
      const i = this.index(cx + 0.5, cz + 0.5);
      if (i < 0 || (light ? this.dark[i] : !this.walk[i])) return t;
      if (tx < tz) {
        t = tx;
        tx += ix;
        cx += sx;
      } else {
        t = tz;
        tz += iz;
        cz += sz;
      }
    }
    return max;
  }
  sight(ax: number, az: number, bx: number, bz: number): boolean {
    const d = Math.hypot(bx - ax, bz - az);
    return d < 0.01 || this.ray(ax, az, (bx - ax) / d, (bz - az) / d, d) >= d - 0.01;
  }
}

/** Which solid props are near a point, so a foe only asks about the few beside it. */
export class PropMap {
  private map = new Map<number, Prop[]>();
  private none: Prop[] = [];
  /** `reach` is the largest body that will ask. */
  constructor(private size = 3, private reach = 2.2) {}
  private key(i: number, j: number): number {
    return (i + 500) * 4096 + (j + 2000);
  }
  add(p: Prop): void {
    const n = p.r + this.reach;
    for (let j = Math.floor((p.z - n) / this.size); j <= Math.floor((p.z + n) / this.size); j++)
      for (let i = Math.floor((p.x - n) / this.size); i <= Math.floor((p.x + n) / this.size); i++) {
        const k = this.key(i, j);
        const l = this.map.get(k);
        if (l) l.push(p);
        else this.map.set(k, [p]);
      }
  }
  near(x: number, z: number): readonly Prop[] {
    return this.map.get(this.key(Math.floor(x / this.size), Math.floor(z / this.size))) ?? this.none;
  }
}
