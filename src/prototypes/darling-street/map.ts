import { prints } from './buildings';
import { onto } from './land';
import { TOWN, type P2, type Section } from './section';

/** Metres across the plan, and how far it can be dragged off the street. */
const ACROSS = 216, SLACK = 36;

/** A little painted plan of the neighbourhood, north up. It keeps you in view and can be dragged along the street. */
export class TownMap {
  private base = document.createElement('canvas');
  private px: number;
  /** The corner of the base in metres, the line the view keeps to, and its middle. */
  private x0 = 0;
  private z0 = 0;
  private spine: P2[] = [];
  private mid: P2 = [0, 0];
  private off: P2 = [0, 0];

  constructor(private canvas: HTMLCanvasElement, size: number) {
    this.px = canvas.width = canvas.height = Math.round(size * Math.min(devicePixelRatio || 1, 2));
    this.paint([TOWN]);
  }

  /** Paints the plan of every section there is. */
  paint(parts: Section[]) {
    const wide = (s: Section) => (s === TOWN ? ACROSS / 2 - 1 : s.walk + 32), k = this.px / ACROSS;
    this.spine = parts.length > 1 ? [[0, 0], ...parts.slice(1).flatMap((s) => s.path)] : TOWN.path;
    const side = (i: 0 | 1, sign: 1 | -1) => sign * Math.max(...parts.flatMap((s) => s.path.map((p) => p[i] * sign + wide(s)))) + sign;
    this.x0 = side(0, -1);
    this.z0 = side(1, -1);
    this.base.width = Math.round((side(0, 1) - this.x0) * k);
    this.base.height = Math.round((side(1, 1) - this.z0) * k);
    const g = this.base.getContext('2d')!;
    g.setTransform(k, 0, 0, k, -this.x0 * k, -this.z0 * k);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = '#d5d9b6';
    for (const s of parts) {
      g.lineWidth = wide(s) * 2;
      g.beginPath();
      s.path.forEach((p) => g.lineTo(...p));
      g.stroke();
      g.beginPath();
      g.arc(...s.path[0], wide(s), 0, 7);
      g.fill();
    }
    // Everything else stays inside that shape.
    g.globalCompositeOperation = 'source-atop';
    const shape = (p: P2[], c: string) => { g.fillStyle = c; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.closePath(); g.fill(); };
    for (const s of parts) for (const p of s.patches) shape(p.p, p.k === 'gravel' ? '#e3d2ae' : p.k === 'pave' ? '#ddd8cb' : '#c5cf9c');
    for (const s of parts) for (const r of s.roads) shape(r.p, '#f7f2e4');
    g.strokeStyle = 'rgb(60 50 70 / 0.35)';
    g.lineWidth = 0.4;
    for (const s of parts) {
      prints(s).forEach((p, i) => { shape(p, s.houses[i].rc); g.stroke(); });
      for (const b of s.blocks) if (!b.awning) shape(b.p, b.rc);
    }
    for (const s of parts) for (const [x, z, r, kind] of s.trees) if (r > 0) { g.fillStyle = kind === 'jac' ? 'rgb(160 140 205 / 0.75)' : 'rgb(110 140 85 / 0.62)'; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }
    g.fillStyle = '#4a4350';
    g.font = '600 6.6px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.strokeStyle = '#f7f2e4';
    g.lineWidth = 2;
    for (const s of parts) for (const [t, x, z, a] of s.names) { g.save(); g.translate(x, z); g.rotate(a); g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); }
    g.fillStyle = '#b8402f';
    g.strokeStyle = '#fbf6ea';
    g.lineWidth = 1.1;
    for (const s of parts) for (const p of s.places) {
      g.beginPath();
      g.arc(p.x, p.z, 3.1, 0, 7);
      g.fill();
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }

  /** Map position under a point on screen. */
  at(e: MouseEvent): P2 {
    const b = this.canvas.getBoundingClientRect();
    return [this.mid[0] + ((e.clientX - b.left) / b.width - 0.5) * ACROSS, this.mid[1] + ((e.clientY - b.top) / b.height - 0.5) * ACROSS];
  }
  /** Slides the plan by a drag of so many screen pixels, as far as there's anything to see. */
  pan(dx: number, dz: number) {
    if (this.spine === TOWN.path) return;
    const k = ACROSS / this.canvas.getBoundingClientRect().width, x = this.mid[0] - dx * k, z = this.mid[1] - dz * k;
    const [px, pz] = onto(this.spine, x, z), d = Math.hypot(x - px, z - pz), hold = Math.min(1, SLACK / (d || 1));
    this.off = [this.off[0] + px + (x - px) * hold - this.mid[0], this.off[1] + pz + (z - pz) * hold - this.mid[1]];
  }
  /** Back to wherever you are. */
  recentre() { this.off = [0, 0]; }

  draw(x: number, z: number, yaw: number) {
    const g = this.canvas.getContext('2d')!, px = this.px, k = px / ACROSS, [mx, mz] = onto(this.spine, x, z);
    this.mid = [mx + this.off[0], mz + this.off[1]];
    const [cx, cz] = this.mid;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, px, px);
    g.drawImage(this.base, Math.round(px / 2 + (this.x0 - cx) * k), Math.round(px / 2 + (this.z0 - cz) * k));
    g.setTransform(k, 0, 0, k, px / 2 + (x - cx) * k, px / 2 + (z - cz) * k);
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
