import { PRINTS } from './buildings';
import { BLOCKS, HOUSES, PATCHES, PLACES, RADIUS, ROADS, TREES } from './town';

const R = RADIUS + 6;

/** A little painted plan of the neighbourhood, north up. */
export class TownMap {
  private base = document.createElement('canvas');
  constructor(private canvas: HTMLCanvasElement, size: number) {
    const px = Math.round(size * Math.min(devicePixelRatio || 1, 2));
    for (const c of [canvas, this.base]) c.width = c.height = px;
    const g = this.base.getContext('2d')!, k = px / (R * 2);
    g.setTransform(k, 0, 0, k, px / 2, px / 2);
    g.beginPath();
    g.arc(0, 0, R - 1, 0, 7);
    g.clip();
    g.fillStyle = '#d5d9b6';
    g.fillRect(-R, -R, R * 2, R * 2);
    const shape = (p: [number, number][], c: string) => { g.fillStyle = c; g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.closePath(); g.fill(); };
    for (const p of PATCHES) shape(p.p, p.k === 'gravel' ? '#e3d2ae' : p.k === 'pave' ? '#ddd8cb' : '#c5cf9c');
    for (const r of ROADS) shape(r.p, '#f7f2e4');
    PRINTS.forEach((p, i) => { shape(p, HOUSES[i].rc); g.strokeStyle = 'rgb(60 50 70 / 0.35)'; g.lineWidth = 0.4; g.stroke(); });
    for (const b of BLOCKS) if (!b.awning) shape(b.p, b.rc);
    for (const [x, z, r, kind] of TREES) if (r) { g.fillStyle = kind === 'jac' ? 'rgb(160 140 205 / 0.75)' : 'rgb(110 140 85 / 0.62)'; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }
    g.fillStyle = '#4a4350';
    g.font = '600 6.6px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const name = (t: string, x: number, z: number, a: number) => { g.save(); g.translate(x, z); g.rotate(a); g.strokeStyle = '#f7f2e4'; g.lineWidth = 2; g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); };
    name('Darling St', -24, -24.4, 0.04 * -1);
    name('Ann St', -43.6, 66, Math.PI / 2);
    name('Stephen St', 23.6, 48, Math.PI / 2);
    name('Gladstone St', 60, 22.4, -0.04);
    name('Colgate Ave', 50, -69, 0.79);
    name('Waterview St', -52, -77, -0.8);
    for (const p of PLACES) {
      g.beginPath();
      g.arc(p.x, p.z, 3.1, 0, 7);
      g.fillStyle = '#b8402f';
      g.fill();
      g.strokeStyle = '#fbf6ea';
      g.lineWidth = 1.1;
      g.stroke();
    }
  }
  /** Map position under a point on screen. */
  at(e: PointerEvent | MouseEvent): [number, number] {
    const b = this.canvas.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width - 0.5) * R * 2, ((e.clientY - b.top) / b.height - 0.5) * R * 2];
  }
  draw(x: number, z: number, yaw: number) {
    const g = this.canvas.getContext('2d')!, px = this.canvas.width, k = px / (R * 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, px, px);
    g.drawImage(this.base, 0, 0);
    g.setTransform(k, 0, 0, k, px / 2 + x * k, px / 2 + z * k);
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
