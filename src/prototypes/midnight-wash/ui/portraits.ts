import { h } from '../../../lib/dom';
import { STYLES } from '../cars/looks';
import { carById } from '../run/save';
import { rivalById } from '../run/rivals';

/**
 * Pictures of the cars, painted by the game itself (scripts/midnight-wash/portraits.mjs writes them). All from one spot in one light,
 * at one scale and on one baseline, so they stand together in a row. Only their addresses are in the code: each is fetched when it's first asked for.
 */
const files = import.meta.glob<string>('./portraits/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
const at = (name: string): string | undefined => files[`./portraits/${name}.webp`];
/** Any picture with this body: what a car shows until its own has been painted. */
const like = (body: string): string | undefined => { for (const id in STYLES) if (STYLES[id]!.body === body) { const u = at(`${id}-0`) ?? at(`rival-${id}`); if (u) return u; } return undefined; };
/** The address of one of your cars in one of its skins. A skin nobody has painted yet borrows the car in its first colour. */
export const portraitOf = (car: string, paint: number): string | undefined => { const c = carById(car); return at(`${c.id}-${c.paints[paint] ? paint : 0}`) ?? at(`${c.id}-0`) ?? like(STYLES[c.id]!.body); };
/** Width over height, the same for all of them. Most cars fill the lower two thirds; the vans, and what's on their roofs, need the rest. */
export const PORTRAIT_SHAPE = 340 / 220;
export interface PortraitOptions { /** Only its outline, for a car that's locked or somebody you haven't met. Its colour is --mw-shade. */ shade?: boolean }

const LAYER = 'position:absolute;inset:0;width:100%;height:100%;';
function picture(url: string | undefined, body: string, width: number, { shade = false }: PortraitOptions): HTMLElement {
  const layer = (u: string | undefined): HTMLImageElement => { const i = h('img', { alt: '', draggable: 'false', decoding: 'async', ...(u && { src: u }) }); i.style.cssText = LAYER; return i; };
  const car = layer(url), dark = layer(at(`shadow-${body}`)), cut = `url("${car.src}") center / 100% 100% no-repeat`, shape = h('i');
  shape.style.cssText = `${LAYER}background:var(--mw-shade, #090b22);-webkit-mask:${cut};mask:${cut}`;
  const all = h('div', {}, dark, shade ? shape : car), box = h('div', { class: 'mw-portrait', 'aria-hidden': 'true' }, all);
  box.style.cssText = `position:relative;flex:none;width:${width}px;max-width:100%;aspect-ratio:${PORTRAIT_SHAPE};pointer-events:none`; all.style.cssText = LAYER;
  if (!url) { const q = h('b', {}, '?'); q.style.cssText = `${LAYER}display:grid;place-items:center;color:#2a1a4a;font:400 ${Math.round(width * 0.4)}px var(--brush)`; all.replaceChildren(q); return box; }
  if ((car.complete && dark.complete)) return box; // seen before: no need to fade in again
  all.style.opacity = '0'; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) all.style.transition = 'opacity var(--dur-3) var(--ease-out)';
  void Promise.all([car.decode(), dark.decode().catch(() => {})]).then(() => { all.style.opacity = '1'; }, () => { /* no picture: the room for it stays, and the words beside it do the job */ });
  return box;
}
/** One of your cars in one of its paints (run/save.ts, CARS), `width` CSS pixels wide, up to 340. */
export function portrait(car: string, paint: number, width: number, o: PortraitOptions = {}): HTMLElement { const c = carById(car); return picture(portraitOf(car, paint), STYLES[c.id]!.body, width, o); }
/** A rival's own car (run/rivals.ts), with them in it. */
export function rivalPortrait(rivalId: string, width: number, o: PortraitOptions = {}): HTMLElement { const r = rivalById(rivalId); return picture(at(`rival-${r.id}`), STYLES[r.id]!.body, width, o); }
/** Fetches a car in all its paints ahead of time, so trying one on doesn't blink. */
export const fetchPaints = (car: string): void => { const c = carById(car); c.paints.forEach((_, i) => { const u = portraitOf(car, i); if (u) new Image().src = u; }); };
