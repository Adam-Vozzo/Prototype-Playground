import { h } from '../../../lib/dom';
import { STYLES } from '../cars/looks';
import { carById } from '../run/save';
import { rivalById } from '../run/rivals';

/**
 * Pictures of the cars, painted by the game itself (scripts/midnight-wash/portraits.mjs writes them). All from one spot in one light,
 * at one scale and on one baseline, so they stand together in a row. Only their addresses are in the code: each is fetched when it's first asked for.
 */
const files = import.meta.glob<string>('./portraits/*.webp', { eager: true, query: '?url&no-inline', import: 'default' });
const at = (name: string): string => files[`./portraits/${name}.webp`]!;
/** Width over height, the same for all of them. Most cars fill the lower two thirds; the vans, and what's on their roofs, need the rest. */
export const PORTRAIT_SHAPE = 340 / 220;
export interface PortraitOptions { /** Only its outline, for a car that's locked or somebody you haven't met. Its colour is --mw-shade. */ shade?: boolean }

const LAYER = 'position:absolute;inset:0;width:100%;height:100%;';
function picture(name: string, body: string, width: number, { shade = false }: PortraitOptions): HTMLElement {
  const layer = (url: string): HTMLImageElement => { const i = h('img', { alt: '', draggable: 'false', decoding: 'async', src: url }); i.style.cssText = LAYER; return i; };
  const car = layer(at(name)), dark = layer(at(`shadow-${body}`)), cut = `url("${car.src}") center / 100% 100% no-repeat`, shape = h('i');
  shape.style.cssText = `${LAYER}background:var(--mw-shade, #090b22);-webkit-mask:${cut};mask:${cut}`;
  const all = h('div', {}, dark, shade ? shape : car), box = h('div', { class: 'mw-portrait', 'aria-hidden': 'true' }, all);
  box.style.cssText = `position:relative;flex:none;width:${width}px;max-width:100%;aspect-ratio:${PORTRAIT_SHAPE};pointer-events:none`; all.style.cssText = LAYER;
  if (car.complete && dark.complete) return box; // seen before: no need to fade in again
  all.style.opacity = '0'; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) all.style.transition = 'opacity var(--dur-3) var(--ease-out)';
  void Promise.all([car.decode(), dark.decode()]).then(() => { all.style.opacity = '1'; }, () => { /* no picture: the room for it stays, and the words beside it do the job */ });
  return box;
}
/** One of your cars in one of its paints (run/save.ts, CARS), `width` CSS pixels wide, up to 340. */
export function portrait(car: string, paint: number, width: number, o: PortraitOptions = {}): HTMLElement { const c = carById(car); return picture(`${c.id}-${c.paints[paint] ? paint : 0}`, STYLES[c.id]!.body, width, o); }
/** A rival's own car (run/rivals.ts), with them in it. */
export function rivalPortrait(rivalId: string, width: number, o: PortraitOptions = {}): HTMLElement { const r = rivalById(rivalId); return picture(`rival-${r.id}`, STYLES[r.id]!.body, width, o); }
/** Fetches a car in all its paints ahead of time, so trying one on doesn't blink. */
export const fetchPaints = (car: string): void => { const c = carById(car); c.paints.forEach((_, i) => { new Image().src = at(`${c.id}-${i}`); }); };
