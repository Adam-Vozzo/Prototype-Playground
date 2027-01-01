import { Rng } from '../core/rng';
import type { PlaceId } from '../core/types';
import type { Ending, Trail } from '../run/run';
import { rivalById } from '../run/rivals';
import { blot, INK, RED, seal, sheet, wobble, worn } from './paper';

const GROUND: Record<PlaceId, string> = { bayshore: '#7fa3cf', inner: '#e0a56a', touge: '#8fb08a', coast: '#86c2c4' };
type P = [number, number];

/** Tonight, drawn from memory: the real shape of every road you took, washed in the colour of the place. */
export function nightMap(trail: Trail[], w: number, h: number, end: Ending | null, seed = 1): HTMLCanvasElement {
  const dpr = 2, [c, x] = sheet(w * dpr, h * dpr), r = new Rng(seed); x.scale(dpr, dpr); c.style.width = `${w}px`; c.style.height = `${h}px`;
  const legs = trail.filter((t) => t.pts.length > 1); if (!legs.length) return c;
  // Turn the page so the night runs the long way.
  const all = legs.flatMap((l) => l.pts), mx = all.reduce((a, p) => a + p[0], 0) / all.length, my = all.reduce((a, p) => a + p[1], 0) / all.length;
  let xx = 0, xy = 0, yy = 0; for (const [a, b] of all) { xx += (a - mx) ** 2; xy += (a - mx) * (b - my); yy += (b - my) ** 2; }
  let turn = -0.5 * Math.atan2(2 * xy, xx - yy) + (w > h ? 0 : Math.PI / 2);
  const spin = ([a, b]: P, t = turn): P => [(a - mx) * Math.cos(t) - (b - my) * Math.sin(t), (a - mx) * Math.sin(t) + (b - my) * Math.cos(t)];
  const s0 = spin(all[0]!), s1 = spin(all[all.length - 1]!); if (w > h ? s0[0] > s1[0] : s0[1] < s1[1]) turn += Math.PI;
  const q = all.map((p) => spin(p)), x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0])), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1]));
  const padX = 46, padY = 40, k = Math.min((w - padX * 2) / Math.max(1, x1 - x0), (h - padY * 2) / Math.max(1, y1 - y0)), ox = w / 2 - ((x0 + x1) / 2) * k, oy = h / 2 - ((y0 + y1) / 2) * k;
  const at = (p: P): P => { const [a, b] = spin(p); return [a * k + ox, b * k + oy]; };
  // The last road stops where the night did.
  const lines = legs.map((l, i) => l.pts.slice(0, i === legs.length - 1 && end ? Math.max(2, Math.ceil(l.pts.length * (end.how === 'dawn' ? 0.35 : 0.6))) : undefined).map(at));

  // Places, as loose washes.
  legs.forEach((l, i) => { const L = lines[i]!, a = L[0]!, b = L[L.length - 1]!, m = L[Math.floor(L.length / 2)]!, W = Math.max(70, Math.abs(a[0] - b[0]) + 60), H = Math.max(64, Math.abs(a[1] - b[1]) + 56); x.globalAlpha = 0.5; x.drawImage(blot(W, H, GROUND[l.spec.place], 40 + i, 0.75, 0.3), (a[0] + b[0] + m[0] * 2) / 4 - W / 2, (a[1] + b[1] + m[1] * 2) / 4 - H / 2, W, H); });
  x.globalAlpha = 1;
  // Little drawings beside the road: cedars, waves, windows, cranes.
  const busy: [number, number, number, number][] = [];
  const clash = (a: number, b: number, W: number, H: number): number => { let n = a < 4 || b < 4 || a + W > w - 4 || b + H > h - 4 ? 60 : 0; for (const L of lines) for (let i = 0; i < L.length; i += 2) if (L[i]![0] > a - 4 && L[i]![0] < a + W + 4 && L[i]![1] > b - 4 && L[i]![1] < b + H + 4) n += 3; for (const [p, o, P1, O1] of busy) if (a < p + P1 && a + W > p && b < o + O1 && b + H > o) n += P1 === 16 ? 25 : 400; /* over a doodle if it must, never over another name */ return n; };
  x.strokeStyle = INK; x.lineWidth = 1; x.lineCap = 'round';
  legs.forEach((l, i) => { const L = lines[i]!; for (let j = 0; j < 4; j++) { const p = L[Math.floor(r.range(0.1, 0.9) * (L.length - 1))]!, a = r.range(0, 6.28), d = r.range(18, 34), X = p[0] + Math.cos(a) * d, Y = p[1] + Math.sin(a) * d; if (clash(X - 8, Y - 10, 16, 16)) continue; busy.push([X - 8, Y - 10, 16, 16]); x.globalAlpha = 0.5; doodle(x, l.spec.place, X, Y, r); } });
  x.globalAlpha = 1;

  // The way you didn't go, and then the way you did.
  lines.forEach((L, i) => { if (!i) return; const a = L[0]!, b = L[Math.min(3, L.length - 1)]!, side = r.sign(), g = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * 0.55; x.setLineDash([3, 4]); x.globalAlpha = 0.45; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(a[0] + Math.cos(g) * 10, a[1] + Math.sin(g) * 10, a[0] + Math.cos(g + side * 0.2) * 24, a[1] + Math.sin(g + side * 0.2) * 24); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; });
  const [ink, ix] = sheet(c.width, c.height); ix.scale(dpr, dpr); ix.lineCap = 'round'; ix.lineJoin = 'round';
  lines.forEach((L, i) => { const wide = wobble(r, 5), hot = legs[i]!.spec.kind === 'duel' || legs[i]!.spec.kind === 'boss'; ix.strokeStyle = hot ? RED : INK; for (let j = 1; j < L.length; j++) { ix.lineWidth = 4.2 + wide(j) * 1.3; ix.beginPath(); ix.moveTo(L[j - 1]![0], L[j - 1]![1]); ix.lineTo(L[j]![0], L[j]![1]); ix.stroke(); } });
  worn(ink, 9, 0.34); x.drawImage(ink, 0, 0, w, h);

  // Whoever you met there, as their seal, wherever there's room beside the road.
  const mark = (p: P, stamp: HTMLCanvasElement): void => {
    const Z = 32; let best: P = [p[0] + 10, p[1] - 10], cost = 1e9;
    for (let a = 0; a < 16; a++) for (const d of [30, 38, 50, 66, 84]) { const g = (a / 16) * 6.283, X = p[0] + Math.cos(g) * d - Z / 2, Y = p[1] + Math.sin(g) * d - Z / 2, n = clash(X, Y, Z, Z) + d * 0.2; if (n < cost) { cost = n; best = [X, Y]; } }
    busy.push([...best, Z, Z]); x.drawImage(stamp, ...best, Z, Z);
  };
  const last = lines[lines.length - 1]!, fin = last[last.length - 1]!;
  if (end?.how === 'dawn') { x.fillStyle = '#f3e9d3'; x.beginPath(); x.arc(fin[0], fin[1], 21, 0, 7); x.fill(); const s = seal('朝', 88, 4, '#e0793a', true); x.drawImage(s, fin[0] - 22, fin[1] - 22, 44, 44); busy.push([fin[0] - 22, fin[1] - 22, 44, 44]); }
  else if (end) { x.strokeStyle = RED; x.lineWidth = 4; const b = 9; x.beginPath(); x.moveTo(fin[0] - b, fin[1] - b); x.lineTo(fin[0] + b, fin[1] + b + 1); x.moveTo(fin[0] + b + 1, fin[1] - b); x.lineTo(fin[0] - b, fin[1] + b); x.stroke(); busy.push([fin[0] - b, fin[1] - b, b * 2, b * 2]); }
  const start = lines[0]![0]!; x.fillStyle = INK; x.beginPath(); x.arc(start[0], start[1], 5, 0, 7); x.fill();
  legs.forEach((l, i) => {
    const L = lines[i]!, m = L[Math.floor(L.length * 0.5)]!;
    if ((l.mark === 'win' || l.mark === 'lose') && l.spec.rival) { const v = rivalById(l.spec.rival); mark(m, seal([...v.jp.replace(/\s/g, '')].slice(0, 2).join(''), 64, i + 3, l.mark === 'win' ? undefined : '#8a8ea6')); } // theirs in red if you beat them, grey if they beat you
  });
  // Which way is north, since the page has been turned.
  x.save(); x.translate(w - 24, h - 26); x.rotate(turn); x.strokeStyle = INK; x.globalAlpha = 0.55; x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 11); x.lineTo(0, -11); x.moveTo(-4, -6); x.lineTo(0, -12); x.lineTo(4, -6); x.stroke(); x.restore();
  return c;
}

function doodle(x: CanvasRenderingContext2D, place: PlaceId, X: number, Y: number, r: Rng): void {
  x.save(); x.translate(X, Y); x.strokeStyle = INK; x.lineWidth = 1.1; x.beginPath();
  if (place === 'touge') { for (const o of [0, 8]) { const s = r.range(6, 9); x.moveTo(o, 5); x.lineTo(o, 2); x.moveTo(o - s * 0.45, 2); x.lineTo(o, -s); x.lineTo(o + s * 0.45, 2); x.closePath(); } }
  else if (place === 'coast') for (const o of [0, 5]) { x.moveTo(-7 + o, o); x.quadraticCurveTo(-3.5 + o, o - 4, o, o); x.quadraticCurveTo(3.5 + o, o + 3, 7 + o, o); }
  else if (place === 'inner') { for (const [a, h] of [[-6, 9], [0, 13], [6, 7]] as const) { x.rect(a - 2.5, 5 - h, 5, h); x.moveTo(a - 1, 5 - h + 3); x.lineTo(a + 1, 5 - h + 3); } }
  else { x.moveTo(-4, 6); x.lineTo(-2, -7); x.lineTo(9, -5); x.moveTo(3, 6); x.lineTo(1, -6.5); x.moveTo(8, -5); x.lineTo(8, 0); }
  x.stroke(); x.restore();
}
