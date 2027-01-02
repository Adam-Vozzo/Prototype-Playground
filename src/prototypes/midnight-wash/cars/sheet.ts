import brushUrl from '../assets/livery-brush.woff2?url';
import boldUrl from '../assets/livery-bold.woff2?url';
import { ART } from './livery-art';
import type { Design } from './livery-kit';
import { BOLD, BRUSH, letter, Pen, type Written } from './pen';
import { soak } from './soak';

/** The sheet a car's graphics are painted on (cars/liveries.ts), and how. Nothing here knows about three.js, so a worker can do it too (sheet.worker.ts). */
export interface Fit {
  /** z of the nose, the tail, the front and rear axles, the foot of the windscreen, both ends of the roof, the foot of the back window. */ nose: number; end: number; zf: number; zr: number; screen: number; roof0: number; roof1: number; deck: number;
  /** Half the width; how high the roof, the bottom of the side windows and the bottom of the doors are; radius of the wheel arches. */ w: number; h: number; belt: number; sill: number; r: number; /** How high the tail's own paint goes. It stands in for `belt` in a design's `tail`. */ rear: number;
  /** The tail lamps: how near the middle and how far out they reach, bottom and top. */ lampIn: number; lampOut: number; lampLow: number; lampTop: number;
  /** How high the shoulder is, where a flank turns over into the top: at the nose, at the foot of the windscreen, along the boot. And half the width of the roof. */ hood0: number; hood1: number; boot: number; roofW: number;
  /** The headlamp's middle. */ head: readonly number[]; /** A tall body with no bonnet or boot. */ van: boolean;
  /** Its paint, and whether that's a dark one. */ paint: string; dark: boolean;
}

export const WIDE = 1024; const EDGE = 0.05;
/** Where a piece lies on the sheet, and how many dots it gets a metre. */
interface Spot { k: number; x: number; y: number; w: number; h: number }
export interface Layout { at: Spot[]; high: number; /** For the shader: for each piece, how its metres become a place on the sheet, x × [0] + [2], y × [1] + [3]. */ axes: [number, number, number, number][] }
/** Cuts the sheet up: left, right, above, tail, nose. The tail is what you look at all night, so it gets the most dots for its size. */
export function layOut(f: Fit): Layout {
  const long = f.end - f.nose + EDGE * 2, tall = f.h + EDGE * 2, wide = f.w * 2 + 0.16, k = WIDE / long, t = Math.min(360, k * 1.55), n = Math.min(t, WIDE / wide - t - 1), sideH = Math.ceil(tall * k), topH = Math.ceil(wide * k), tailW = Math.ceil(wide * t);
  const at = [{ k, x: 0, y: 0, w: WIDE, h: sideH }, { k, x: 0, y: sideH, w: WIDE, h: sideH }, { k, x: 0, y: sideH * 2, w: WIDE, h: topH }, { k: t, x: 0, y: sideH * 2 + topH, w: tailW, h: Math.ceil(tall * t) }, { k: n, x: tailW, y: sideH * 2 + topH, w: WIDE - tailW, h: Math.ceil(tall * n) }], high = sideH * 2 + topH + at[3]!.h, up = f.h + EDGE;
  const U = (r: number, a: number, b: number): [number, number, number, number] => { const q = at[r]!; return [q.k / WIDE, q.k / high, (q.x + a * q.k) / WIDE, (q.y + b * q.k) / high]; };
  return { at, high, axes: [U(0, EDGE - f.nose, up), U(1, f.end + EDGE, up), U(2, EDGE - f.nose, wide / 2), U(3, wide / 2, up), U(4, wide / 2, up)] };
}

const shelf = (): FontFaceSet => (typeof document === 'undefined' ? (self as unknown as { fonts: FontFaceSet }).fonts : document.fonts);
const loaded = (name: string): boolean => [...shelf()].some((f) => f.family.replace(/"/g, '') === name && f.status === 'loaded');
export const lettered = (): boolean => loaded(BRUSH) && loaded(BOLD);
let fetching: Promise<unknown> | null = null;
/** The two typefaces the lettering is in. Asked for by the first car that wears any. */
export const lettering = (): Promise<unknown> => (fetching ??= Promise.all(([[BRUSH, brushUrl], [BOLD, boldUrl]] as const).map(async ([name, url]) => { const f = new FontFace(name, `url("${url}")`); await f.load(); shelf().add(f); })).catch(() => { fetching = null; }));

/**
 * One picture all the way round each half of the car, in the side's own metres: x from in front of the nose to behind the tail, y from the sills up. Past the shoulder it carries on in across the bonnet, roof and boot,
 * and past the nose or the tail it turns the corner, so a stroke that leaves one piece of the sheet arrives on the next.
 */
function round(p: Pen, f: Fit, r: number, draw: NonNullable<Design['round']>): void {
  if (r === 0) { draw(p, f); return; }
  for (const s of [1, -1] as const) { // the left half, then the right
    if (r === 3) p.fold([s, 0, 0, 1, -s * (f.end + f.w), 0], s > 0 ? [-9, -9, 0, 9] : [0, -9, 9, 9], s < 0, () => draw(p, f));
    else if (r === 4) p.fold([s, 0, 0, 1, s * (f.w - f.nose), 0], s > 0 ? [0, -9, 9, 9] : [-9, -9, 0, 9], s < 0, () => draw(p, f));
    else { const z0 = f.zf * 0.5 + f.nose * 0.5, lean = f.van ? 0 : (f.hood1 - f.hood0) / Math.max(0.3, f.screen - z0), a = s > 0 ? -9 : 0, b = s > 0 ? 0 : 9;
      for (const [front, back, high, slope, w] of [[-9, f.screen + 0.25, f.hood1 - lean * f.screen, lean, f.w * 0.94], [f.screen + 0.25, f.deck - 0.12, f.h, 0, f.roofW], [f.deck - 0.12, 9, f.boot, 0, f.w * 0.94]] as const) p.fold([-s * slope, -1, s, 0, -s * (high + w), 0], [a, -back, b, -front], s < 0, () => draw(p, f)); }
  }
}
/** Draws design `id` on a clean sheet, lets it dry, and writes the words on. */
export function paintSheet(C: HTMLCanvasElement | OffscreenCanvas, id: string, f: Fit, { at, high }: Layout): void {
  C.width = WIDE; C.height = high; const c = C.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D, art = ART[id], letters: [number, Written][] = []; if (!art) { console.warn('no such livery', id); return; }
  const frame = (r: number): void => { const q = at[r]!; c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(q.x + 2, q.y + 2, q.w - 4, q.h - 4); c.clip(); };
  at.forEach((q, r) => {
    if (r === 1) return; // the right side is the left one's mirror image: see below
    c.save(); frame(r); const k = q.k, up = q.y + (f.h + EDGE) * k, words: Written[] = [];
    // Sides are drawn as the left one: nose to the left, x is z, y is up.
    if (r === 0) c.setTransform(k, 0, 0, -k, q.x + (EDGE - f.nose) * k, up);
    // From above: as you'd see it from behind the car. x is right, y is towards the nose, so y = -z.
    else if (r === 2) c.setTransform(0, k, -k, 0, q.x + (EDGE - f.nose) * k, q.y + q.h / 2);
    else c.setTransform(k, 0, 0, -k, q.x + (r === 3 ? q.w : (f.w * 2 + 0.16) * k) / 2, up);
    const p = new Pen(c, id, r, words); if (art.round) round(p, f, r, art.round);
    (r === 0 ? art.side : r === 2 ? art.top : r === 3 ? art.tail : art.nose)?.(p, r === 3 ? { ...f, belt: f.rear } : f); c.restore(); for (const w of words) letters.push([r, w]);
  });
  const [l, m, t] = at as [Spot, Spot, Spot], ground = (/\d+,\d+,\d+/.exec(f.paint)?.[0] ?? '200,200,200').split(',').map(Number), seed = Math.round(f.w * 1000 + f.end * 777) + id.length * 31;
  c.setTransform(1, 0, 0, 1, 0, 0); soak(c, l.x, l.y, l.w, l.h, seed, ground); soak(c, 0, t.y, WIDE, high - t.y, seed + 5, ground);
  c.setTransform(-1, 0, 0, 1, WIDE, 0); c.drawImage(C, l.x, l.y, l.w, l.h, m.x, m.y, m.w, m.h);
  // Dry: now the lettering, sharp, on both sides the right way round.
  for (const [r, w] of letters) for (const far of r === 0 ? [false, true] : [false]) { c.save(); frame(far ? 1 : r); const over = far ? new DOMMatrix([-1, 0, 0, 1, WIDE, m.y - l.y]) : new DOMMatrix(); for (const [q, at] of w.clips) { c.setTransform(over.multiply(at)); c.clip(q); } c.setTransform(over.multiply(w.at)); letter(c, far ? { ...w, mirrored: !w.mirrored } : w); c.restore(); }
}
