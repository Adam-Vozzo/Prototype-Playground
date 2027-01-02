import { sheet } from './paper';
import { PORTRAIT_SHAPE } from './portraits';
import where from './outlines.json?raw';
import all from './outlines.webp?url';

/** Every car at the shrine, as a shadow, on one sheet (scripts/midnight-wash/outlines.mjs). */
const SHEET = JSON.parse(where) as { cols: number; w: number; h: number; cars: string[] };
let drawn: HTMLImageElement | null = null, coming: Promise<void> | null = null;
/** Fetches the sheet. Never fails: without it they're question marks, and it's asked for again next time. */
export const outlines = (): Promise<void> => (coming ??= (async () => { const i = new Image(); i.src = all; try { await i.decode(); drawn = i; } catch { coming = null; } })());
/** A few of them huddled together in the dark, `width` CSS pixels wide. */
export function huddle(ids: string[], width: number): HTMLCanvasElement {
  const k = 2, H = width / PORTRAIT_SHAPE, [c, x] = sheet(width * k, H * k); c.style.cssText = `display:block;width:${width}px;max-width:100%;aspect-ratio:${PORTRAIT_SHAPE}`; c.setAttribute('aria-hidden', 'true'); x.scale(k, k);
  void outlines().then(() => { if (!drawn) return; const spots = [[0.2, 0.02, 0.62], [0.52, 0.06, 0.62], [0.02, 0.24, 0.7], [0.34, 0.3, 0.72]].slice(-Math.min(4, ids.length)); spots.forEach(([X, Y, z], n) => { const at = SHEET.cars.indexOf(ids[(n * 7) % ids.length]!); if (at < 0) return; const [q, y] = sheet(SHEET.w, SHEET.h); y.drawImage(drawn!, (at % SHEET.cols) * SHEET.w, Math.floor(at / SHEET.cols) * SHEET.h, SHEET.w, SHEET.h, 0, 0, SHEET.w, SHEET.h); shade(y, SHEET.w, SHEET.h); x.globalAlpha = n < spots.length - 2 ? 0.55 : 1; x.drawImage(q, X! * width, Y! * H, z! * width, z! * H); x.globalAlpha = 1; x.fillStyle = '#ffdf96'; x.beginPath(); x.arc((X! + z! * 0.79) * width, (Y! + z! * 0.7) * H, 1.5, 0, 7); x.fill(); }); }); return c;
}
const shade = (x: CanvasRenderingContext2D, w: number, H: number): void => { x.globalCompositeOperation = 'source-in'; const g = x.createLinearGradient(0, H * 0.2, 0, H); g.addColorStop(0, '#2a1a4a'); g.addColorStop(0.5, '#120f30'); g.addColorStop(1, '#0a0922'); x.fillStyle = g; x.fillRect(0, 0, w, H); };
