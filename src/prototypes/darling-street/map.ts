import { prints } from './buildings';
import { SEA } from './harbour';
import { ground, nearest } from './land';
import { REACHES, ROUTE } from './reaches';
import { TOWN, type P2, type Section } from './section';
import type { Place } from './town';

/** Metres across the plan, and how far it can be dragged off the street. */
const ACROSS = 216, SLACK = 36;
/** How far either side of its line a stretch shows on the plan. */
const wide = (s: { path: P2[]; walk: number }) => (s.path === TOWN.path ? ACROSS / 2 - 1 : s.walk + 32);

/** A little painted plan of the neighbourhood, north up. It keeps you in view and can be dragged along the street. */
export class TownMap {
  private base = document.createElement('canvas');
  private px: number;
  /** The corner of the base in metres, and the middle of the view. */
  private x0: number;
  private z0: number;
  private mid: P2 = [0, 0];
  private off: P2 = [0, 0];
  private names: Section['names'] = [];

  constructor(private canvas: HTMLCanvasElement, size: number, private places: Place[]) {
    this.px = canvas.width = canvas.height = Math.round(size * Math.min(devicePixelRatio || 1, 2));
    const k = this.px / ACROSS, all = [TOWN, ...REACHES], side = (i: 0 | 1, sign: 1 | -1) => sign * Math.max(...all.flatMap((s) => s.path.map((p) => p[i] * sign + wide(s)))) + sign;
    this.x0 = side(0, -1);
    this.z0 = side(1, -1);
    this.base.width = Math.round((side(0, 1) - this.x0) * k);
    this.base.height = Math.round((side(1, 1) - this.z0) * k);
    const g = this.base.getContext('2d')!;
    g.setTransform(k, 0, 0, k, -this.x0 * k, -this.z0 * k);
    g.lineCap = g.lineJoin = 'round';
    // A thin first wash over all of it. Each stretch is painted in when its tables come.
    for (const s of all) this.band(g, s, '#e6e4cd');
    this.add(TOWN);
  }

  private band(g: CanvasRenderingContext2D, s: { path: P2[]; walk: number }, c: string) {
    g.strokeStyle = g.fillStyle = c;
    g.lineWidth = wide(s) * 2;
    g.beginPath();
    s.path.forEach((p) => g.lineTo(...p));
    g.stroke();
    g.beginPath();
    g.arc(...s.path[0], wide(s), 0, 7);
    g.fill();
  }

  /** Paints a stretch onto the plan, inside its own ground. */
  add(s: Section) {
    const g = this.base.getContext('2d')!, trace = (p: P2[]) => { p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); };
    g.save();
    g.beginPath();
    if (s.n) trace(s.claim);
    else {
      // The first part of town has whatever nobody else does.
      trace([[-3000, -3000], [3000, -3000], [3000, 3000], [-3000, 3000]]);
      for (const r of REACHES) trace(r.claim);
    }
    g.clip('evenodd');
    g.globalCompositeOperation = 'source-atop';
    this.band(g, s, '#d5d9b6');
    const shape = (p: P2[], c: string) => { g.fillStyle = c; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.closePath(); g.fill(); };
    // The harbour, wherever the land dips under it.
    g.fillStyle = '#b7d2d6';
    const reach = wide(s) + 24, xs = s.path.map((p) => p[0]), zs = s.path.map((p) => p[1]), step = 1.5;
    for (let x = Math.min(...xs) - reach; x < Math.max(...xs) + reach; x += step) for (let z = Math.min(...zs) - reach; z < Math.max(...zs) + reach; z += step) if (ground(x, z) < SEA - 0.1) g.fillRect(x - step / 2, z - step / 2, step + 0.4, step + 0.4);
    for (const p of s.patches) shape(p.p, p.k === 'gravel' ? '#e3d2ae' : p.k === 'pave' ? '#ddd8cb' : '#c5cf9c');
    for (const r of s.roads) shape(r.p, '#f7f2e4');
    g.strokeStyle = 'rgb(60 50 70 / 0.35)';
    g.lineWidth = 0.4;
    prints(s).forEach((p, i) => { shape(p, s.houses[i].rc); g.stroke(); });
    for (const b of s.blocks) if (!b.awning) { shape(b.p, b.rc); g.stroke(); }
    for (const { p, c } of s.plans) { shape(p, c); g.stroke(); }
    for (const [x, z, r, kind] of s.trees) if (r > 0) { g.fillStyle = kind === 'jac' ? 'rgb(160 140 205 / 0.75)' : 'rgb(110 140 85 / 0.62)'; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }
    g.restore();
    this.names.push(...s.names);
  }

  /** Map position under a point on screen. */
  at(e: MouseEvent): P2 {
    const b = this.canvas.getBoundingClientRect();
    return [this.mid[0] + ((e.clientX - b.left) / b.width - 0.5) * ACROSS, this.mid[1] + ((e.clientY - b.top) / b.height - 0.5) * ACROSS];
  }
  /** Slides the plan by a drag of so many screen pixels, as far as there's anything to see. */
  pan(dx: number, dz: number) {
    const k = ACROSS / this.canvas.getBoundingClientRect().width, x = this.mid[0] - dx * k, z = this.mid[1] - dz * k;
    const [px, pz] = nearest(ROUTE, x, z), d = Math.hypot(x - px, z - pz), hold = Math.min(1, SLACK / (d || 1));
    this.off = [this.off[0] + px + (x - px) * hold - this.mid[0], this.off[1] + pz + (z - pz) * hold - this.mid[1]];
  }
  /** Back to wherever you are. */
  recentre() { this.off = [0, 0]; }

  draw(x: number, z: number, yaw: number) {
    const g = this.canvas.getContext('2d')!, px = this.px, k = px / ACROSS, [mx, mz] = nearest(ROUTE, x, z);
    this.mid = [mx + this.off[0], mz + this.off[1]];
    const [cx, cz] = this.mid, seen = (u: number, v: number) => Math.max(Math.abs(u - cx), Math.abs(v - cz)) < ACROSS / 2 + 30;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, px, px);
    g.drawImage(this.base, Math.round(px / 2 + (this.x0 - cx) * k), Math.round(px / 2 + (this.z0 - cz) * k));
    g.setTransform(k, 0, 0, k, px / 2 - cx * k, px / 2 - cz * k);
    g.font = '600 6.6px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.fillStyle = '#4a4350';
    g.strokeStyle = '#f7f2e4';
    g.lineWidth = 2;
    for (const [t, u, v, a] of this.names) if (seen(u, v)) { g.save(); g.translate(u, v); g.rotate(a); g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); }
    g.fillStyle = '#b8402f';
    g.strokeStyle = '#fbf6ea';
    g.lineWidth = 1.1;
    for (const p of this.places) if (seen(p.x, p.z)) {
      g.beginPath();
      g.arc(p.x, p.z, 3.1, 0, 7);
      g.fill();
      g.stroke();
    }
    g.translate(x, z);
    g.rotate(Math.PI - yaw);
    g.beginPath();
    g.moveTo(0, -7.4); g.lineTo(4.8, 5.4); g.lineTo(0, 2.6); g.lineTo(-4.8, 5.4);
    g.closePath();
    g.fillStyle = '#2d4a78';
    g.strokeStyle = '#fbf6ea';
    g.lineWidth = 1.6;
    g.stroke();
    g.fill();
  }
}
