import { Check, CircleParking, Package, Siren, X as Cross, type IconNode } from 'lucide';
import { icon } from '../../../lib/icon';
import { Rng } from '../core/rng';
import type { PlaceId } from '../core/types';
import { rivalById } from '../run/rivals';
import { clockText, type Ending, type Trail } from '../run/run';
import { el, rivalSeal, text } from './bits';
import { PLACE, placeName, shortName } from './hud';
import { blot, INK, RED, sheet, wobble, worn } from './paper';

const GROUND: Record<PlaceId, string> = { bayshore: '#7fa3cf', inner: '#e0a56a', touge: '#8fb08a', coast: '#86c2c4' };
type P = [number, number];

/** What happened on a road, in a word or two. */
function event({ spec, mark }: Trail): { say: string; art?: IconNode; good?: boolean } | null {
  const who = spec.rival ? shortName(rivalById(spec.rival).name) : 'them';
  switch (mark) {
    case 'win': return { say: `Beat ${who}`, good: true }; case 'lose': return { say: `Lost to ${who}`, good: false };
    case 'cargo': return { say: 'Delivered', art: Package }; case 'rest': return { say: 'Rest area', art: CircleParking }; case 'caught': return { say: 'Caught', art: Siren }; default: return null;
  }
}
/** The same for anyone who can't see it. */
export const tellNight = (trail: Trail[], end: Ending | null): string => `Your night: ${trail.map((t) => { const e = event(t); return `${placeName(t.spec)}${e ? `, ${e.say.charAt(0).toLowerCase()}${e.say.slice(1)}` : ''}`; }).join('; ')}${end ? `; ${end.how === 'dawn' ? 'sunrise' : 'it ended'} at ${end.at}` : ''}.`;

/** Tonight, drawn from memory: the real shape of every road you took, washed in the colour of the place, with its name and what happened there. */
export function nightMap(trail: Trail[], w: number, h: number, end: Ending | null, seed = 1, km = 0): HTMLElement {
  const dpr = 2, [c, x] = sheet(w * dpr, h * dpr), r = new Rng(seed), box = el('mw-map', c); x.scale(dpr, dpr); c.style.width = box.style.width = `${w}px`; c.style.height = box.style.height = `${h}px`;
  // The last road stops where the night did.
  const went = trail.filter((t) => t.pts.length > 1), legs = went.map((l, i) => ({ ...l, pts: l.pts.slice(0, i === went.length - 1 && end ? Math.max(2, Math.ceil(l.pts.length * (end.how === 'dawn' ? 0.35 : 0.6))) : undefined) })); if (!legs.length) return box;
  // Turn the page so the night runs the long way.
  const all = legs.flatMap((l) => l.pts), mx = all.reduce((a, p) => a + p[0], 0) / all.length, my = all.reduce((a, p) => a + p[1], 0) / all.length;
  let xx = 0, xy = 0, yy = 0; for (const [a, b] of all) { xx += (a - mx) ** 2; xy += (a - mx) * (b - my); yy += (b - my) ** 2; }
  let turn = -0.5 * Math.atan2(2 * xy, xx - yy) + (w > h ? 0 : Math.PI / 2);
  const spin = ([a, b]: P, t = turn): P => [(a - mx) * Math.cos(t) - (b - my) * Math.sin(t), (a - mx) * Math.sin(t) + (b - my) * Math.cos(t)];
  const s0 = spin(all[0]!), s1 = spin(all[all.length - 1]!); if (w > h ? s0[0] > s1[0] : s0[1] < s1[1]) turn += Math.PI;
  const q = all.map((p) => spin(p)), x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0])), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1]));
  const padX = w > 420 ? 62 : 46, padY = h > 240 ? 52 : 36, k = Math.min((w - padX * 2) / Math.max(1, x1 - x0), (h - padY * 2) / Math.max(1, y1 - y0)), ox = w / 2 - ((x0 + x1) / 2) * k, oy = h / 2 - ((y0 + y1) / 2) * k;
  const at = (p: P): P => { const [a, b] = spin(p); return [a * k + ox, b * k + oy]; };
  const lines = legs.map((l) => l.pts.map(at));

  // Places, as loose washes.
  legs.forEach((l, i) => { const L = lines[i]!, a = L[0]!, b = L[L.length - 1]!, m = L[Math.floor(L.length / 2)]!, W = Math.max(70, Math.abs(a[0] - b[0]) + 60), H = Math.max(64, Math.abs(a[1] - b[1]) + 56); x.globalAlpha = 0.5; x.drawImage(blot(W, H, GROUND[l.spec.place], 40 + i, 0.75, 0.3), (a[0] + b[0] + m[0] * 2) / 4 - W / 2, (a[1] + b[1] + m[1] * 2) / 4 - H / 2, W, H); });
  x.globalAlpha = 1;
  // What's taken: [x, y, width, height]. Words first, then little drawings wherever there's room.
  const busy: [number, number, number, number][] = [], hits = (a: number, b: number, W: number, H: number): number => busy.reduce((n, [p, o, P1, O1]) => n + (a < p + P1 && a + W > p && b < o + O1 && b + H > o ? 25 : 0), 0);
  const clash = (a: number, b: number, W: number, H: number): number => { let n = hits(a, b, W, H) + (a < 6 || b < 6 || a + W > w - 6 || b + H > h - 6 ? 60 : 0); for (const L of lines) for (let i = 1; i < L.length; i++) for (const t of [0, 0.5]) { const X = L[i - 1]![0] * (1 - t) + L[i]![0] * t, Y = L[i - 1]![1] * (1 - t) + L[i]![1] * t; if (X > a - 5 && X < a + W + 5 && Y > b - 5 && Y < b + H + 5) n += 3; } return n; };
  const css = getComputedStyle(document.querySelector('.mw') ?? document.body), face = (v: string): string => css.getPropertyValue(v) || 'sans-serif', wide = (s: string, font: string): number => { x.font = font; return x.measureText(s).width; };
  /** Puts something by a point, in the nearest place where it covers nothing. False if there isn't one. */
  const by = (e: HTMLElement, p: P, W: number, H: number, from: number, reach = 64, must = false): boolean => {
    let best = 1e9, X = 0, Y = 0; const ask = (q: number, o: number, d: number): void => { const n = clash(q, o, W, H) * 10 + d; if (n < best) { best = n; X = q; Y = o; } }; // it lines up on the side that's nearest
    for (let d = from; d < from + reach; d += 6) for (const f of [0.5, 0.25, 0.75, 0, 1]) { const k = d + Math.abs(f - 0.5) * 8; ask(p[0] - W * f, p[1] - d - H, k); ask(p[0] - W * f, p[1] + d, k); ask(p[0] + d, p[1] - H * f, k + 2); ask(p[0] - d - W, p[1] - H * f, k + 2); }
    if (best > 100 && !must) return false; busy.push([X - 3, Y - 1, W + 6, H + 2]); e.style.cssText = `left:${X.toFixed(1)}px;top:${Y.toFixed(1)}px;width:${Math.ceil(W)}px;text-align:${X + W * 0.6 < p[0] ? 'right' : X + W * 0.4 > p[0] ? 'left' : 'center'}`; box.append(e); return true;
  };
  const small = w < 420 || h < 190, type = small ? 12 : w > 600 ? 15 : 13, line = type + 3, hand = `600 ${type}px ${face('--hand')}`, fin0 = lines[lines.length - 1]!.at(-1)!, start0 = lines[0]![0]!; box.classList.toggle('is-small', small); box.style.setProperty('--type', `${type}px`);
  busy.push([fin0[0] - 15, fin0[1] - 15, 30, 30], [start0[0] - 9, start0[1] - 9, 18, 18]);
  // A sticker on the road wherever something happened.
  const stops = legs.map((l, i) => ({ l, i, e: event(l), p: lines[i]![Math.floor((lines[i]!.length - 1) * (i === legs.length - 1 && end ? 0.5 : 0.62))]! })).filter((q) => q.e && !(end?.by && q.i === legs.length - 1)); // who won the last one is written by the cross
  const R = small ? 10 : 14; for (const { l, e, p } of stops) { busy.push([p[0] - R, p[1] - R, R * 2, R * 2]); const s = el(`mw-map-stop${e!.good === undefined ? '' : e!.good ? ' is-won' : ' is-lost'}`, e!.art ? icon(e!.art, small ? 12 : 16) : rivalSeal(rivalById(l.spec.rival!), small ? 15 : 20), e!.good !== undefined && el('mw-map-how', icon(e!.good ? Check : Cross, small ? 7 : 10))); s.style.cssText = `left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px`; box.append(s); }
  const note = (...lines_: string[]): [HTMLElement, number, number] => [el('mw-map-note', ...lines_.map((t, i) => text(i ? 'span' : 'b', '', t))), Math.max(...lines_.map((t) => wide(t, hand))) + 2, line * lines_.length];
  if (end) { const [e, W, H] = note(end.at, end.how === 'dawn' ? 'Sunrise' : end.by ? `${shortName(end.by.name)} won` : 'Wrecked'); by(e, fin0, W, H, end.how === 'dawn' ? 25 : 14, 64, true); }
  { const [e, W, H] = note(clockText(legs[0]!.spec.clock), 'Start'); by(e, start0, W, H, 9, 64, true); }
  // Each place once for as long as you stayed in it; once a night where there's little room.
  const named = new Set<string>(); for (let i = 0; i < legs.length; ) { let j = i; while (j + 1 < legs.length && legs[j + 1]!.spec.place === legs[i]!.spec.place) j++; const all_ = lines.slice(i, j + 1).flat(), name = placeName(legs[i]!.spec), W = 21 + wide(name, `400 ${small ? 13 : 16}px ${face('--brush')}`), e = el('mw-map-place', icon(PLACE[legs[i]!.spec.place], small ? 13 : 16), text('span', '', name)); if (!small || !named.has(name)) for (const t of [0.5, 0.3, 0.7]) if (by(e, all_[Math.floor((all_.length - 1) * t)]!, W, small ? 17 : 21, 10, 30)) { named.add(name); break; } i = j + 1; }
  if (!small) for (const { e, p } of stops) { const [n, W, H] = note(e!.say); by(n, p, W, H, 14, 24); }
  { const s = `${legs.length} road${legs.length > 1 ? 's' : ''}${km >= 0.1 ? `, ${km.toFixed(1)} km` : ''}`, W = wide(s, hand) + 2, e = el('mw-map-note is-sum', text('span', '', s)); for (const [X, Y] of [[12, h - 12 - line], [w - W - 12, h - 12 - line], [12, 10], [w - W - 12, 10]] as const) if (!clash(X, Y, W, line)) { busy.push([X, Y, W, line]); e.style.cssText = `left:${X}px;top:${Y}px`; box.append(e); break; } }
  x.strokeStyle = INK; x.lineWidth = 1; x.lineCap = 'round';
  legs.forEach((l, i) => { const L = lines[i]!; for (let j = 0; j < 4; j++) { const p = L[Math.floor(r.range(0.1, 0.9) * (L.length - 1))]!, a = r.range(0, 6.28), d = r.range(18, 34), X = p[0] + Math.cos(a) * d, Y = p[1] + Math.sin(a) * d; if (clash(X - 8, Y - 10, 16, 16)) continue; busy.push([X - 8, Y - 10, 16, 16]); x.globalAlpha = 0.5; doodle(x, l.spec.place, X, Y, r); } });
  x.globalAlpha = 1;

  // The way you didn't go, and then the way you did.
  lines.forEach((L, i) => { if (!i) return; const a = L[0]!, b = L[Math.min(3, L.length - 1)]!, side = r.sign(), g = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * 0.55; x.setLineDash([3, 4]); x.globalAlpha = 0.45; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(a[0] + Math.cos(g) * 10, a[1] + Math.sin(g) * 10, a[0] + Math.cos(g + side * 0.2) * 24, a[1] + Math.sin(g + side * 0.2) * 24); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; });
  const [ink, ix] = sheet(c.width, c.height); ix.scale(dpr, dpr); ix.lineCap = 'round'; ix.lineJoin = 'round';
  lines.forEach((L) => { const wide = wobble(r, 5); ix.strokeStyle = INK; for (let j = 1; j < L.length; j++) { ix.lineWidth = 4.2 + wide(j) * 1.3; ix.beginPath(); ix.moveTo(L[j - 1]![0], L[j - 1]![1]); ix.lineTo(L[j]![0], L[j]![1]); ix.stroke(); } });
  worn(ink, 9, 0.34); x.drawImage(ink, 0, 0, w, h);

  // Where it ended: the sun, or a cross.
  const last = lines[lines.length - 1]!, fin = last[last.length - 1]!;
  if (end?.how === 'dawn') { x.fillStyle = '#f3e9d3'; x.beginPath(); x.arc(fin[0], fin[1], 24, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#e0793a'; x.lineWidth = 3; x.beginPath(); x.arc(fin[0], fin[1], 11, 0, 7); x.fill(); for (let a = 0.2; a < 6.2; a += 0.785) { x.beginPath(); x.moveTo(fin[0] + Math.cos(a) * 15, fin[1] + Math.sin(a) * 15); x.lineTo(fin[0] + Math.cos(a) * 20, fin[1] + Math.sin(a) * 20); x.stroke(); } }
  else if (end) { x.strokeStyle = RED; x.lineWidth = 4; const b = 9; x.beginPath(); x.moveTo(fin[0] - b, fin[1] - b); x.lineTo(fin[0] + b, fin[1] + b + 1); x.moveTo(fin[0] + b + 1, fin[1] - b); x.lineTo(fin[0] - b, fin[1] + b); x.stroke(); }
  const start = lines[0]![0]!; x.fillStyle = INK; x.beginPath(); x.arc(start[0], start[1], 5, 0, 7); x.fill();
  return box;
}

function doodle(x: CanvasRenderingContext2D, place: PlaceId, X: number, Y: number, r: Rng): void {
  x.save(); x.translate(X, Y); x.strokeStyle = INK; x.lineWidth = 1.1; x.beginPath();
  if (place === 'touge') { for (const o of [0, 8]) { const s = r.range(6, 9); x.moveTo(o, 5); x.lineTo(o, 2); x.moveTo(o - s * 0.45, 2); x.lineTo(o, -s); x.lineTo(o + s * 0.45, 2); x.closePath(); } }
  else if (place === 'coast') for (const o of [0, 5]) { x.moveTo(-7 + o, o); x.quadraticCurveTo(-3.5 + o, o - 4, o, o); x.quadraticCurveTo(3.5 + o, o + 3, 7 + o, o); }
  else if (place === 'inner') { for (const [a, h] of [[-6, 9], [0, 13], [6, 7]] as const) { x.rect(a - 2.5, 5 - h, 5, h); x.moveTo(a - 1, 5 - h + 3); x.lineTo(a + 1, 5 - h + 3); } }
  else { x.moveTo(-4, 6); x.lineTo(-2, -7); x.lineTo(9, -5); x.moveTo(3, 6); x.lineTo(1, -6.5); x.moveTo(8, -5); x.lineTo(8, 0); }
  x.stroke(); x.restore();
}
