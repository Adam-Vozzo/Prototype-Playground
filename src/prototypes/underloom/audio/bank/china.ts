/** The best china (sim/goods/china.ts): dull when tapped, because it is cracked already, and not dull at all when it goes. */
import { air, between, creak, grains, ring, strike, tone } from '../dsp.ts';
import { card, type Shelf } from './kit.ts';
import { clack, thud } from './shapes.ts';

export const chinaBank: Shelf = {
  /** A cup with a crack in it doesn't ring: the note starts and is stopped. Then a little dust. */
  'china.chip': card(-19, (d) => {
    clack(d, 0, 620 * between(d, 0.95, 1.05), 0.9, 0.07);
    ring(d, 0, 'glass', 840 * between(d, 0.96, 1.05), { dur: 0.13, gain: 0.55, dull: 0.7, click: 0.3 });
    grains(d, 0.09, { dur: 0.34, rate: [46, 8], f: [3200, 2400], spread: 0.5, q: 4, gain: [0.14, 0.03], len: 0.01 });
    return 0.5;
  }, { takes: 4 }),
  /** The first blow: one snap, and it runs. */
  'china.crack': card(-15.5, (d) => {
    strike(d, 0, 1250 * between(d, 0.95, 1.05), 0.9, 0.18);
    thud(d, 0, 170, 0.16, 0.7);
    ring(d, 0.004, 'glass', 720, { dur: 0.22, gain: 0.5, dull: 0.5, click: 0.5 });
    // Running outward, ever thinner.
    for (let i = 0, t = 0.05; i < 9; i++, t += 0.022 + i * 0.006) clack(d, t, between(d, 1300, 2100) + i * 160, 0.62 - i * 0.055, 0.035);
    grains(d, 0.14, { dur: 0.4, rate: [60, 8], f: [2600, 3800], spread: 0.5, q: 5, gain: [0.2, 0.03], len: 0.011 });
    return 0.62;
  }, { takes: 3, rank: 6 }),
  /** A floor of it, thinking better of it. */
  'china.give': card(-19, (d) => {
    creak(d, 0.08, { dur: 0.36, rate: [26, 95], f: [820, 1500, 2700], gain: 0.8, up: 0.2, down: 0.05 });
    tone(d, 0.08, { f0: 130, f1: 62, dur: 0.4, gain: 0.4 });
    return 0.5;
  }, { takes: 2, rank: 6 }),
  /** All of it at once: a thump, the big pieces, the small ones, and what is still rolling. */
  'china.break': card(-14, (d) => {
    thud(d, 0, 150, 0.26, 1);
    air(d, 0, { f0: 2600, f1: 700, q: 0.5, dur: 0.2, gain: 0.55 });
    for (let i = 0; i < 6; i++) ring(d, between(d, 0, 0.05), 'glass', between(d, 520, 1100), { dur: between(d, 0.16, 0.3), gain: 0.34, dull: 0.25, click: 0.6 });
    for (let i = 0; i < 14; i++) ring(d, 0.05 + between(d, 0, 0.5) ** 1.4, 'glass', between(d, 1100, 3100), { dur: between(d, 0.08, 0.22), gain: between(d, 0.08, 0.2), dull: 0.15, click: 0.4 });
    grains(d, 0.05, { dur: 0.75, rate: [90, 10], f: [1900, 3600], spread: 0.6, q: 5, gain: [0.3, 0.04], len: 0.014, loose: 0.9 });
    return 0.95;
  }, { takes: 3, rank: 7, reach: 55 }),
  /** One piece coming down on the floor. */
  'china.fall': card(-22, (d) => {
    const f = between(d, 1000, 1900);
    ring(d, 0, 'glass', f, { dur: 0.17, gain: 0.5, dull: 0.2, click: 0.6 });
    ring(d, between(d, 0.06, 0.1), 'glass', f * 1.06, { dur: 0.1, gain: 0.22, dull: 0.2, click: 0.5 });
    return 0.3;
  }, { takes: 5, rank: 3, reach: 34 }),
  /** Coins in a china pig. */
  'china.jingle': card(-20, (d) => {
    for (let i = 0; i < 7; i++) ring(d, between(d, 0, 0.26), 'pan', between(d, 2100, 3600), { dur: 0.12, gain: 0.2, click: 0.5 });
    clack(d, 0, 540, 0.5, 0.08);
    return 0.5;
  }, { takes: 3 }),
};
