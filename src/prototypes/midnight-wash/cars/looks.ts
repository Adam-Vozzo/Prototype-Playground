import type { CarLook } from './cars';
import type { Rgb } from '../core/types';
import type { Colours } from './load';

interface Style { body: string; look: Omit<CarLook, 'id'>; colours?: Colours }
const WHITE: Rgb = [0.86, 0.87, 0.85], BLACK: Rgb = [0.03, 0.034, 0.055], CREAM: Rgb = [0.86, 0.8, 0.64], GOLD: Rgb = [0.62, 0.4, 0.14];

/** Every car by name: which body it is, and how it left the factory or its owner's shed. Rivals (run/rivals.ts) are here under their own ids. */
export const STYLES: Record<string, Style> = {
  hachi: { body: 'hachi', look: { paint: WHITE, paint2: BLACK } },
  kitsune: { body: 'kitsune', look: { paint: [0.74, 0.2, 0.035] }, colours: { stripe2: CREAM } },
  suisei: { body: 'suisei', look: { paint: [0.36, 0.7, 0.64] } },
  raijin: { body: 'raijin', look: { paint: [0.2, 0.1, 0.46] } },
  hako: { body: 'hako', look: { paint: [0.16, 0.42, 0.36], paint2: [0.86, 0.82, 0.68], parts: ['soba'] }, colours: { letter: [0.88, 0.82, 0.62] } },

  aoi: { body: 'hako', look: { paint2: WHITE, paint: [0.72, 0.42, 0.44] } },
  ogawa: { body: 'kaku', look: { stripe: [0.5, 0.12, 0.08] }, colours: { rim: [0.5, 0.48, 0.42] } },
  rin: { body: 'kitsune', look: { rims: [0.08, 0.08, 0.1] }, colours: { stripe2: WHITE, soft: [0.4, 0.05, 0.05] } },
  ran: { body: 'kitsune', look: { rims: [0.6, 0.08, 0.07] }, colours: { stripe2: [0.66, 0.08, 0.07], soft: [0.62, 0.6, 0.56] } },
  amamiya: { body: 'suisei', look: { rims: [0.72, 0.74, 0.8] } },
  morita: { body: 'hachi', look: { paint2: [0.13, 0.12, 0.09], parts: ['pods'], rims: [0.72, 0.68, 0.56] }, colours: { fog: [0.95, 0.72, 0.2] } },
  koto: { body: 'suisei', look: { rims: GOLD } },
  baku: { body: 'kitsune', look: { rims: GOLD, parts: ['dice'] }, colours: { stripe2: [0.9, 0.5, 0.2], stripe: [0.85, 0.2, 0.45] } },
  tetsu: { body: 'raijin', look: { rims: [0.1, 0.1, 0.13], parts: ['pods'] }, colours: { fog: [0.95, 0.7, 0.2] } },
  nami: { body: 'hako', look: { paint2: [0.86, 0.87, 0.84], parts: ['fish'] }, colours: { letter: [0.88, 0.88, 0.84] } },
  hoshino: { body: 'hachi', look: { paint2: [0.45, 0.46, 0.5], rims: [0.7, 0.72, 0.78] } },
  kuroda: { body: 'oukan', look: {} },
  yagi: { body: 'hachi', look: { paint2: [0.2, 0.22, 0.2], parts: ['pods', 'wing'], rims: GOLD }, colours: { stripe: [0.2, 0.3, 0.2] } },
  shirakawa: { body: 'shiro', look: {} },
  oukan: { body: 'oukan', look: { paint: [0.05, 0.055, 0.08] } },
  kaku: { body: 'kaku', look: { paint: [0.62, 0.1, 0.07] } },
  shiro: { body: 'shiro', look: { paint: [0.95, 0.94, 0.9] } },
};
/** Unknown names still get a car: the same one every time. */
export function styleOf(...ids: (string | undefined)[]): Style {
  for (const id of ids) { const s = id && STYLES[id]; if (s) return s; }
  const all = Object.values(STYLES); let h = 7; for (const c of ids.find((i) => i) ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return all[h % all.length]!;
}
