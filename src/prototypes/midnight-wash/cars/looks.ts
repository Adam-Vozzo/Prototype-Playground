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
  raijin: { body: 'raijin', look: { paint: [0.2, 0.1, 0.46], parts: ['cage'] } },
  hako: { body: 'hako', look: { paint: [0.16, 0.42, 0.36], paint2: [0.86, 0.82, 0.68], parts: ['soba'] }, colours: { letter: [0.88, 0.82, 0.62] } },

  // Out of the mystery box. Bodies marked STAND-IN borrow another car's until their own is built (scripts/midnight-wash/cars).
  tsubame: { body: 'tsubame', look: { paint: [0.3, 0.34, 0.4], rims: [0.1, 0.1, 0.12] } },
  tatsu: { body: 'tatsu', look: { paint: [0.84, 0.29, 0.03] } },
  arashi: { body: 'arashi', look: { paint: [0.012, 0.045, 0.34], rims: GOLD, stripe: [0.16, 0.015, 0.022] } },
  oni: { body: 'oni', look: { paint: [0.43, 0.46, 0.49] } },
  mame: { body: 'mame', look: { paint: [0.61, 0.011, 0.008] } },
  tento: { body: 'tento', look: { paint: [0.65, 0.015, 0.006] } },
  nagare: { body: 'nagare', look: { paint: [0.85, 0.13, 0.005], rims: [0.09, 0.09, 0.11] } },
  kage: { body: 'kage', look: { paint: [0.03, 0.03, 0.046], rims: [0.5, 0.52, 0.56] } },
  akuma: { body: 'akuma', look: { paint: [0.5, 0.018, 0.012] } },
  kujira: { body: 'kujira', look: { paint: [0.008, 0.061, 0.02] } },
  kirin: { body: 'kirin', look: { paint: [0.0095, 0.093, 0.35], rims: [0.7, 0.72, 0.76] } },
  hayate: { body: 'hayate', look: { paint: [0.58, 0.0095, 0.005], rims: [0.8, 0.8, 0.76] } },
  hien: { body: 'hien', look: { paint: [0.88, 0.86, 0.8] } },
  yoake: { body: 'yoake', look: { paint: [0.88, 0.86, 0.8] } },
  kurotori: { body: 'kurotori', look: { paint: [0.014, 0.015, 0.024] } },
  tsuru: { body: 'tsuru', look: { paint: [0.86, 0.83, 0.74] }, colours: { wood: [0.11, 0.045, 0.02] } },
  hoshi: { body: 'hoshi', look: { paint: [0.88, 0.87, 0.82] } },
  bakuon: { body: 'bakuon', look: { paint: [0.133, 0.013, 0.218] } },
  kuma: { body: 'hako', look: {} }, // STAND-IN
  daikoku: { body: 'daikoku', look: { paint: [0.873, 0.873, 0.812] } },
  nezumi: { body: 'nezumi', look: { paint: [0.893, 0.612, 0.052] } },
  momo: { body: 'momo', look: { paint: [0.85, 0.16, 0.35], rims: [0.72, 0.74, 0.78] } },

  aoi: { body: 'hako', look: { paint2: WHITE, paint: [0.72, 0.42, 0.44], parts: ['moon'] }, colours: { letter: [0.92, 0.88, 0.72] } },
  ogawa: { body: 'kaku', look: { stripe: [0.5, 0.12, 0.08] }, colours: { rim: [0.5, 0.48, 0.42] } },
  rin: { body: 'kitsune', look: { rims: [0.08, 0.08, 0.1] }, colours: { stripe2: WHITE, soft: [0.4, 0.05, 0.05] } },
  ran: { body: 'kitsune', look: { rims: [0.6, 0.08, 0.07] }, colours: { stripe2: [0.66, 0.08, 0.07], soft: [0.62, 0.6, 0.56] } },
  amamiya: { body: 'suisei', look: { rims: [0.72, 0.74, 0.8], parts: ['umbrella'] } },
  morita: { body: 'hachi', look: { paint2: [0.13, 0.12, 0.09], parts: ['pods'], rims: [0.72, 0.68, 0.56] }, colours: { fog: [0.95, 0.72, 0.2] } },
  koto: { body: 'suisei', look: { rims: GOLD, parts: ['cage'] } },
  baku: { body: 'kitsune', look: { rims: GOLD, parts: ['dice'] }, colours: { stripe2: [0.9, 0.5, 0.2], stripe: [0.85, 0.2, 0.45] } },
  tetsu: { body: 'raijin', look: { rims: [0.1, 0.1, 0.13], parts: ['pods', 'cage'] }, colours: { fog: [0.95, 0.7, 0.2] } },
  nami: { body: 'hako', look: { paint2: [0.86, 0.87, 0.84], parts: ['fish'] }, colours: { letter: [0.88, 0.88, 0.84] } },
  hoshino: { body: 'hachi', look: { paint2: [0.45, 0.46, 0.5], rims: [0.7, 0.72, 0.78], parts: ['telescope'] } },
  kuroda: { body: 'oukan', look: {} },
  yagi: { body: 'hachi', look: { paint2: [0.2, 0.22, 0.2], parts: ['pods', 'wing', 'cage'], rims: GOLD }, colours: { stripe: [0.2, 0.3, 0.2] } },
  shirakawa: { body: 'shiro', look: {} },
  oukan: { body: 'oukan', look: { paint: [0.05, 0.055, 0.08] } },
  kaku: { body: 'kaku', look: { paint: [0.62, 0.1, 0.07] } },
  shiro: { body: 'shiro', look: { paint: [0.95, 0.94, 0.9] } },
};
/** Who's driving, and what they've got on. Their shapes are in scripts/midnight-wash/cars/people.py. */
export const PEOPLE: Record<string, Colours> = {
  you: { hair: [0.1, 0.048, 0.036], sheen: [0.4, 0.21, 0.14], shirt: [0.58, 0.2, 0.045], collar: [0.82, 0.72, 0.52] },
  aoi: { hair: [0.13, 0.05, 0.035], sheen: [0.42, 0.2, 0.14], shirt: [0.72, 0.76, 0.78], collar: [0.25, 0.5, 0.5], accent: [0.8, 0.5, 0.1] },
  ogawa: { hair: [0.5, 0.5, 0.52], hat: [0.06, 0.09, 0.2], shirt: [0.06, 0.09, 0.2], collar: [0.8, 0.8, 0.76], accent: [0.7, 0.5, 0.12] },
  rin: { hair: [0.035, 0.035, 0.07], sheen: [0.17, 0.2, 0.36], shirt: [0.6, 0.08, 0.08], collar: [0.8, 0.78, 0.7], accent: [0.8, 0.1, 0.1] },
  ran: { hair: [0.035, 0.035, 0.07], sheen: [0.17, 0.2, 0.36], shirt: [0.78, 0.76, 0.7], collar: [0.6, 0.08, 0.08], accent: [0.85, 0.82, 0.75] },
  amamiya: { hair: [0.12, 0.12, 0.16], shirt: [0.66, 0.56, 0.1], collar: [0.5, 0.42, 0.08] },
  morita: { hair: [0.6, 0.6, 0.6], hat: [0.62, 0.45, 0.18], shirt: [0.2, 0.3, 0.2], collar: [0.75, 0.72, 0.6], accent: [0.3, 0.08, 0.05] },
  koto: { hair: [0.03, 0.03, 0.045], sheen: [0.26, 0.27, 0.34], shirt: [0.03, 0.03, 0.045], collar: [0.8, 0.8, 0.8] },
  baku: { hair: [0.17, 0.06, 0.22], sheen: [0.45, 0.2, 0.5], shirt: [0.1, 0.4, 0.42], collar: [0.85, 0.3, 0.4], accent: [0.85, 0.35, 0.1] },
  tetsu: { hair: [0.03, 0.03, 0.03], shirt: [0.12, 0.2, 0.38], collar: [0.6, 0.3, 0.1], accent: [0.8, 0.8, 0.75] },
  nami: { hair: [0.05, 0.03, 0.03], shirt: [0.1, 0.3, 0.5], collar: [0.8, 0.8, 0.75], accent: [0.7, 0.15, 0.1] },
  hoshino: { hair: [0.45, 0.44, 0.42], sheen: [0.6, 0.6, 0.58], shirt: [0.28, 0.2, 0.12], collar: [0.7, 0.68, 0.6] },
  kuroda: { hair: [0.62, 0.64, 0.68], hat: [0.02, 0.02, 0.03], shirt: [0.03, 0.03, 0.045], collar: [0.85, 0.85, 0.82], hand: [0.88, 0.88, 0.85] },
  yagi: { hair: [0.68, 0.68, 0.66], hat: [0.22, 0.2, 0.14], shirt: [0.16, 0.2, 0.14], accent: [0.55, 0.12, 0.07], collar: [0.3, 0.3, 0.2] },
  shirakawa: { hair: [0.8, 0.8, 0.84], sheen: [1, 1, 1], shirt: [0.75, 0.75, 0.78], collar: [0.8, 0.8, 0.84] },
};
/** Unknown names still get a car: the same one every time. */
export function styleOf(...ids: (string | undefined)[]): Style {
  for (const id of ids) { const s = id && STYLES[id]; if (s) return s; }
  const all = Object.values(STYLES); let h = 7; for (const c of ids.find((i) => i) ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return all[h % all.length]!;
}
