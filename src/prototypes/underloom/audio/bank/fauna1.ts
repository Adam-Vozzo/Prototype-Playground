/** The middle storeys and the snow: Nib, Shuttlejaw, Snips, Heddle, Beadle, Tangle, Fleece, Teasel, Ermine, Quill, Spinner. Shapes of the tells: bank/index.ts. */
import { air, between, bow, creak, fold, grains, pluck, ring, strike, tone, voice, wash } from '../dsp.ts';
import { act, alert, card, death, hurt, idle, loop, tell, type Shelf } from './kit.ts';
import { clack, cloth, thud } from './shapes.ts';

export const fauna1: Shelf = {
  /* Nib: thimble on two worried feet */
  'nib.idle': idle((d) => {
    const f = between(d, 820, 1250);
    voice(d, 0, { f: [f, f * between(d, 1.1, 1.5)], dur: between(d, 0.07, 0.13), gain: 0.34, v1: [1500, 1900], v2: [3000, 3400] });
    if (d.rand() < 0.4) voice(d, 0.13, { f: [f * 1.2, f], dur: 0.09, gain: 0.26, v1: [1700, 1400], v2: [3200, 2800] });
    return 0.25;
  }, { takes: 6 }),
  'nib.alert': alert((d) => {
    for (let i = 0; i < 4; i++) voice(d, i * 0.09, { f: [1500, 1950], dur: 0.06, gain: 0.5, v1: [1900, 2300], v2: [3400, 3900] });
    return 0.4;
  }),
  'nib.tell': tell((d) => {
    for (const t of [0, 0.15]) (tone(d, t, { f0: 420, f1: 190, dur: 0.05, gain: 0.6 }), ring(d, t, 'hand', 2300, { dur: 0.09, gain: 0.3 }));
    return 0.3;
  }, { takes: 1 }),
  'nib.hurt': hurt((d) => {
    voice(d, 0, { f: [1700, 2600], dur: 0.09, gain: 0.6, v1: [2000, 2700], v2: [3600, 4200] });
    voice(d, 0.08, { f: [2300, 1200], dur: 0.12, gain: 0.5, v1: [2400, 1500], v2: [4000, 3000] });
    return 0.22;
  }),
  'nib.death': death((d) => {
    voice(d, 0, { f: [1900, 640], dur: 0.38, gain: 0.5, v1: [2100, 900], v2: [3600, 2000] });
    ring(d, 0.3, 'hand', 1480, { dur: 0.9, gain: 0.35 });
    ring(d, 0.42, 'hand', 1396, { dur: 0.5, gain: 0.16 });
    return 1.1;
  }),
  /** Fed, or put down gently. */
  'nib.thanks': idle((d) => {
    voice(d, 0, { f: [900, 1350], dur: 0.1, gain: 0.3, v1: [1500, 1900], v2: [3000, 3400] });
    voice(d, 0.12, { f: [1200, 1500], dur: 0.14, gain: 0.3, v1: [1600, 2000], v2: [3100, 3500], rough: 0.05 });
    return 0.3;
  }, { level: -25 }),

  /* Shuttlejaw: a long boat that splits open */
  'shuttlejaw.idle': idle((d) => {
    creak(d, 0, { dur: 0.7, rate: [9, 16], f: [240, 430, 760], gain: 0.3 });
    air(d, 0.3, { f0: 520, f1: 300, q: 0.8, dur: 0.6, gain: 0.14, up: 0.25, down: 0.3 });
    return 0.95;
  }),
  'shuttlejaw.alert': alert((d) => {
    air(d, 0, { f0: 3400, f1: 1900, q: 0.9, dur: 0.7, gain: 0.3, attack: 0.16 });
    voice(d, 0, { f: [58, 46], dur: 0.7, gain: 0.3, v1: [240, 200], v2: [720, 540], rough: 0.5 });
    return 0.72;
  }),
  'shuttlejaw.tell': tell((d) => {
    let t = 0;
    for (let i = 0; i < 10; i++) {
      clack(d, t, 420 + i * 95, 0.5 + i * 0.05, 0.05);
      t += 0.075 * 0.86 ** i;
    }
    tone(d, 0, { f0: 90, f1: 230, dur: 0.45, gain: 0.3, type: 'sawtooth', attack: 0.3 });
    return 0.45;
  }),
  'shuttlejaw.hurt': hurt((d) => {
    voice(d, 0, { f: [150, 92], dur: 0.3, gain: 0.7, v1: [640, 380], v2: [1500, 900], rough: 0.5, breath: 0.4 });
    clack(d, 0.02, 520, 0.5);
    return 0.34;
  }),
  'shuttlejaw.death': death((d) => {
    voice(d, 0, { f: [92, 38], dur: 1.6, gain: 0.95, v1: [420, 220], v2: [1100, 500], rough: 0.6, breath: 0.5 });
    creak(d, 0.9, { dur: 0.9, rate: [30, 6], f: [300, 520, 880], gain: 0.4 });
    thud(d, 1.75, 110, 0.4, 0.8);
    return 2.2;
  }),
  'shuttlejaw.roar': card(-13, (d) => {
    voice(d, 0, { f: [92, 54], dur: 1.3, gain: 0.95, v1: [420, 260], v2: [1100, 640], rough: 0.6, breath: 0.6 });
    voice(d, 0.04, { f: [139, 80], dur: 1.1, gain: 0.4, v1: [640, 320], v2: [1500, 800], rough: 0.4 });
    return 1.3;
  }, { reach: 60, rank: 7 }),
  'shuttlejaw.bite': card(-15, (d) => {
    tone(d, 0, { f0: 200, f1: 50, dur: 0.12, gain: 0.8, type: 'triangle' });
    air(d, 0, { f0: 2400, f1: 700, q: 1.4, dur: 0.06, gain: 0.7 });
    clack(d, 0.01, 610, 0.6);
    air(d, 0.05, { f0: 700, f1: 300, q: 1.4, dur: 0.1, gain: 0.4 });
    return 0.2;
  }, { rank: 7 }),
  'shuttlejaw.drag': act((d) => {
    air(d, 0, { f0: 420, f1: 300, q: 0.7, dur: 0.6, gain: 0.5, up: 0.1, down: 0.35 });
    creak(d, 0, { dur: 0.5, rate: [22, 14], f: [260, 480, 700], gain: 0.2 });
    return 0.6;
  }, { level: -26 }),

  /* Snips: a bat made of scissors */
  'snips.idle': idle((d) => {
    ring(d, 0, 'blade', 1900 * between(d, 0.9, 1.1), { dur: 0.14, gain: 0.2 });
    if (d.rand() < 0.5) ring(d, 0.16, 'blade', 2100, { dur: 0.1, gain: 0.14 });
    return 0.3;
  }, { takes: 4 }),
  'snips.alert': alert((d) => (voice(d, 0, { f: [640, 1180], dur: 0.45, gain: 0.55, v1: [1500, 2400], v2: [3100, 4200], rough: 0.3, breath: 0.5 }), 0.46)),
  'snips.tell': tell((d) => {
    // Open. Then the pause, which is the warning.
    air(d, 0, { f0: 2200, f1: 6400, q: 2.2, dur: 0.11, gain: 0.8, attack: 0.05 });
    ring(d, 0.1, 'blade', 2350, { dur: 0.3, gain: 0.5 });
    return 0.45;
  }),
  'snips.hurt': hurt((d) => {
    for (const t of [0, 0.05, 0.11]) ring(d, t, 'blade', between(d, 1500, 2600), { dur: 0.16, gain: 0.4, loose: 0.02 });
    voice(d, 0, { f: [1300, 800], dur: 0.16, gain: 0.35, v1: [2200, 1500], v2: [4000, 3000], rough: 0.4 });
    return 0.28;
  }),
  'snips.death': death((d) => {
    // Cutlery on a stair.
    for (const [i, t] of [0, 0.17, 0.3, 0.4, 0.47].entries()) ring(d, t, 'blade', between(d, 1100, 1900), { dur: 0.4 - i * 0.05, gain: 0.6 - i * 0.09, loose: 0.02 });
    return 0.95;
  }),
  'snips.snip': card(-18, (d) => {
    for (const t of [0, 0.07]) {
      air(d, t, { f0: 3000, f1: 5200, q: 4, dur: 0.05, gain: 0.35 });
      strike(d, t + 0.03, 2300, 0.12, 0.22);
    }
    return 0.2;
  }, { takes: 4 }),
  'snips.steal': act((d) => {
    for (const [i, f] of [1500, 1900, 2500].entries()) ring(d, i * 0.05, 'hand', f, { dur: 0.2, gain: 0.3 });
    return 0.3;
  }),

  /* Heddle: a harp on stilts */
  'heddle.alert': alert((d) => {
    for (let i = 0; i < 6; i++) pluck(d, i * 0.055, 110 * [1, 1.125, 1.333, 1.5, 1.778, 2][i], { gain: 0.35, dur: 1.8, dark: 0.4, decay: 4 });
    return 2;
  }, { loose: 0 }),
  'heddle.tell': tell((d) => {
    // Wood leans back for half a second, lets go of a string, and is quiet. Then it lands.
    creak(d, 0, { dur: 0.58, rate: [12, 40], f: [130, 230, 390], gain: 1, up: 0.4, down: 0.03 });
    bow(d, 0, 73.4, { dur: 0.58, gain: 0.4, up: 0.45, down: 0.03, bright: 9, to: 1.12 });
    pluck(d, 0.62, 110, { gain: 1, dur: 0.28, dark: 0.2, bend: 1.3 });
    return 0.9;
  }),
  'heddle.hurt': hurt((d) => {
    for (const k of [1, 1.06, 1.5]) pluck(d, 0, 98 * k, { gain: 0.5, dur: 0.9, dark: 0.1, bend: 1.1 });
    creak(d, 0, { dur: 0.3, rate: [60, 30], f: [260, 420, 700], gain: 0.3 });
    return 0.9;
  }),
  'heddle.death': death((d) => {
    for (let i = 0; i < 9; i++) pluck(d, i * 0.13 + between(d, 0, 0.05), 196 * 0.87 ** i, { gain: 0.45, dur: 1.6, dark: 0.3, decay: 4 });
    creak(d, 0.4, { dur: 1.5, rate: [40, 7], f: [150, 270, 420], gain: 0.6 });
    thud(d, 1.8, 84, 0.9, 1);
    return 3;
  }),
  /** One string, struck by walking. Pitch per string. */
  'heddle.string': card(-24, (d) => (pluck(d, 0, 73.4, { gain: 0.55, dur: 2.2, dark: 0.6, decay: 5 }), pluck(d, 0.01, 73.6, { gain: 0.3, dur: 2.2, dark: 0.8, decay: 5 }), 2.2), { loose: 0, rank: 3, reach: 60 }),
  'heddle.step': card(-21, (d) => {
    tone(d, 0, { f0: 74, f1: 28, dur: 0.5, gain: 0.9 });
    air(d, 0, { f0: 260, f1: 90, q: 0.5, dur: 0.35, gain: 0.3 });
    clack(d, 0.01, 190, 0.25);
    return 0.55;
  }, { takes: 4, rank: 3, reach: 60 }),

  /* Beadle: a bell with arms too long */
  'beadle.idle': idle((d) => {
    ring(d, 0, 'bell', 233, { dur: 0.7, gain: 0.3, dull: 0.5 });
    ring(d, 0.05, 'blade', 900, { dur: 0.12, gain: 0.12 });
    return 0.7;
  }),
  'beadle.alert': alert((d) => {
    ring(d, 0, 'bell', 233, { dur: 1, gain: 0.7 });
    voice(d, 0.1, { f: [116, 108], dur: 0.5, gain: 0.3, v1: [320, 420], v2: [900, 1000], rough: 0.1 });
    return 1;
  }),
  'beadle.tell': tell((d) => {
    for (let i = 0; i < 4; i++) {
      ring(d, i * 0.16, 'blade', 380 * 1.13 ** i, { dur: 0.2, gain: 0.6 });
      ring(d, i * 0.16, 'pan', 190 * 1.13 ** i, { dur: 0.16, gain: 0.5 });
    }
    air(d, 0.5, { f0: 300, f1: 900, q: 1, dur: 0.25, gain: 0.5, up: 0.2, down: 0.04 });
    return 0.75;
  }),
  'beadle.hurt': hurt((d) => {
    ring(d, 0, 'bell', 466 * between(d, 0.97, 1.03), { dur: 0.7, gain: 0.7, loose: 0.01 });
    ring(d, 0, 'pan', 610, { dur: 0.25, gain: 0.4 });
    return 0.65;
  }),
  'beadle.death': death((d) => {
    ring(d, 0, 'bell', 233, { dur: 2.6, gain: 0.8, bend: 0.94, loose: 0.01 });
    ring(d, 0.02, 'pan', 176, { dur: 1.2, gain: 0.5 });
    // It rolls round on its rim until it is still.
    for (let i = 0, t = 0.6; i < 14; i++, t += 0.17 * 0.9 ** i) ring(d, t, 'pan', 300, { dur: 0.12, gain: 0.35 * 0.9 ** i, dull: 0.2 });
    return 2.8;
  }),
  /** Calling the others: two bells that don't agree, three times. */
  'beadle.ring': card(-13, (d) => {
    for (const t of [0, 0.34, 0.68]) {
      strike(d, t, 233, 2, 0.6);
      strike(d, t, 247, 1.6, 0.34);
    }
    return 2.6;
  }, { bus: 'bell', loose: 0, takes: 1, rank: 8, reach: 90 }),
  'beadle.step': card(-27, (d) => {
    tone(d, 0, { f0: 110, f1: 44, dur: 0.2, gain: 0.6 });
    strike(d, 0.05, 233, 0.6, 0.14, 0.4);
    return 0.5;
  }, { takes: 4, rank: 2 }),
  'beadle.slam': card(-13, (d) => {
    tone(d, 0, { f0: 130, f1: 30, dur: 0.5, gain: 1 });
    air(d, 0, { f0: 1600, f1: 160, q: 0.4, dur: 0.4, gain: 0.7 });
    strike(d, 0, 175, 1.6, 0.4, 0.2);
    return 1.5;
  }, { rank: 8 }),

  /* Tangle: looks like rope */
  'tangle.idle': idle((d) => (creak(d, 0, { dur: 0.9, rate: [11, 6], f: [420, 710, 1240], gain: 0.4 }), cloth(d, 0.2, 0.6, 0.06, 500), 0.95)),
  'tangle.alert': alert((d) => {
    grains(d, 0, { dur: 0.35, rate: [50, 90], f: [700, 1300], q: 2, gain: [0.2, 0.3], len: 0.014 });
    creak(d, 0.1, { dur: 0.4, rate: [20, 55], f: [420, 710, 1240], gain: 0.4 });
    return 0.52;
  }),
  'tangle.tell': tell((d) => {
    // Slower, tighter, higher: the last catch is the one before it lets fly.
    let t = 0;
    for (let i = 0; i < 9; i++) {
      creak(d, t, { dur: 0.05, rate: [90, 90], f: [380 * 1.1 ** i, 660 * 1.1 ** i, 1150 * 1.1 ** i], gain: 0.8, up: 0.004, down: 0.04, q: 14 });
      t += 0.03 * 1.27 ** i;
    }
    return 0.7;
  }),
  'tangle.hurt': hurt((d) => {
    pluck(d, 0, 130, { gain: 0.7, dur: 0.3, dark: 0.3, bend: 1.4 });
    grains(d, 0, { dur: 0.14, rate: [120, 60], f: [1800, 900], q: 1.5, gain: [0.4, 0.2] });
    return 0.32;
  }),
  'tangle.death': death((d) => {
    // One long untwisting, and a thimble dropped.
    creak(d, 0, { dur: 1.5, rate: [70, 6], f: [460, 800, 1350], gain: 0.8, up: 0.05, down: 0.9 });
    air(d, 0, { f0: 1200, f1: 260, q: 0.8, dur: 1.6, gain: 0.45, up: 0.1, down: 1.2, beat: [16, 0.7, 2] });
    for (const [i, t] of [1.65, 1.84, 1.95, 2.02].entries()) ring(d, t, 'hand', 1480, { dur: 0.5 - i * 0.08, gain: 0.35 - i * 0.07 });
    return 2.3;
  }),
  /** Round you: rope under load, swelling before each squeeze. */
  'tangle.grip': loop(-22, (d) => {
    creak(d, 0, { dur: 1.5, rate: [9, 30], f: [330, 590, 980], gain: 0.9, up: 1.1, down: 0.15 });
    creak(d, 1.45, { dur: 1.4, rate: [11, 34], f: [370, 680, 1120], gain: 0.8, up: 1, down: 0.15 });
    air(d, 1.35, { f0: 500, f1: 260, q: 0.8, dur: 0.3, gain: 0.35 });
    fold(d, 2.8);
    return 2.8;
  }),
  /** Rope running out, and the end of it slaps. */
  'tangle.letgo': act((d) => {
    grains(d, 0, { dur: 0.42, rate: [40, 110], f: [900, 1700], spread: 0.15, q: 3, gain: [0.2, 0.35], len: 0.012, loose: 0.15 });
    air(d, 0, { f0: 500, f1: 1500, q: 1.2, dur: 0.44, gain: 0.35, up: 0.3, down: 0.08 });
    air(d, 0.45, { f0: 1700, f1: 500, q: 0.8, dur: 0.08, gain: 1, attack: 0.002 });
    thud(d, 0.45, 180, 0.12, 0.7);
    return 0.62;
  }),

  /* Fleece: a hill of wool that walks */
  'fleece.idle': idle((d) => {
    // One very large breath.
    air(d, 0, { f0: 190, f1: 330, q: 0.8, dur: 1.5, gain: 0.8, up: 0.8, down: 0.6 });
    air(d, 1.7, { f0: 360, f1: 150, q: 0.7, dur: 1.9, gain: 0.7, up: 0.3, down: 1.5 });
    return 3.5;
  }, { level: -31, reach: 40 }),
  'fleece.alert': alert((d) => (voice(d, 0, { f: [98, 128], dur: 0.8, gain: 0.8, v1: [300, 460], v2: [760, 1000], rough: 0.04, breath: 0.3, up: 0.12, down: 0.4 }), 0.8)),
  'fleece.tell': tell((d) => {
    for (const t of [0, 0.27]) {
      air(d, t, { f0: 900, f1: 260, q: 0.8, dur: 0.17, gain: 1.2, up: 0.015, down: 0.12 });
      tone(d, t, { f0: 96, f1: 60, dur: 0.16, gain: 0.5 });
    }
    air(d, 0.54, { f0: 420, f1: 700, q: 0.9, dur: 0.22, gain: 0.9, up: 0.05, down: 0.1 });
    thud(d, 0.62, 120, 0.17, 0.9);
    return 0.8;
  }),
  'fleece.hurt': hurt((d) => (voice(d, 0, { f: [190, 140], dur: 0.4, gain: 0.8, v1: [560, 360], v2: [1200, 900], rough: 0.12, breath: 0.3 }), thud(d, 0, 130, 0.15, 0.5), 0.42)),
  'fleece.death': death((d) => {
    voice(d, 0, { f: [130, 62], dur: 1.5, gain: 0.8, v1: [440, 260], v2: [1000, 600], rough: 0.05, breath: 0.6, up: 0.1, down: 1 });
    cloth(d, 1.3, 1.1, 1, 260);
    thud(d, 1.45, 70, 0.7, 0.9);
    return 2.5;
  }),
  'fleece.step': card(-27, (d) => (thud(d, 0, 92, 0.24, 0.8), air(d, 0, { f0: 480, f1: 200, q: 0.5, dur: 0.24, gain: 0.35 }), 0.28), { takes: 4, rank: 2 }),
  /** They all stand up at once: the ring. */
  'fleece.rise': card(-20, (d) => {
    cloth(d, 0, 1.2, 0.8, 300);
    voice(d, 0.3, { f: [82, 98], dur: 1.1, gain: 0.7, v1: [260, 420], v2: [700, 900], up: 0.3, down: 0.6 });
    thud(d, 0.9, 80, 0.4, 0.8);
    return 1.5;
  }, { reach: 60 }),
  /** A calf. */
  'fleece.bleat': act((d) => (voice(d, 0, { f: [390, 350], dur: 0.5, gain: 0.6, v1: [620, 760], v2: [1500, 1700], rough: 0.09, up: 0.05, down: 0.25 }), 0.5), { takes: 4, level: -23 }),

  /* Teasel: a burr with a face in it */
  'teasel.idle': idle((d) => (grains(d, 0, { dur: 0.3, rate: [36, 18], f: [2000, 1500], q: 3, gain: [0.25, 0.1], len: 0.008 }), 0.32), { takes: 4 }),
  'teasel.alert': alert((d) => (grains(d, 0, { dur: 0.1, rate: [150, 150], f: [2300, 2700], q: 3, gain: [0.5, 0.5], len: 0.006 }), grains(d, 0.17, { dur: 0.14, rate: [150, 150], f: [2300, 3000], q: 3, gain: [0.5, 0.4], len: 0.006 }), 0.34)),
  'teasel.tell': tell((d) => (grains(d, 0, { dur: 0.55, rate: [40, 260], f: [1500, 1500], spread: 0.5, q: 2, gain: [0.06, 0.75], len: 0.007, loose: 1 }), 0.55)),
  'teasel.hurt': hurt((d) => (grains(d, 0, { dur: 0.12, rate: [240, 120], f: [2600, 1300], q: 1.6, gain: [0.6, 0.2], len: 0.008 }), voice(d, 0.02, { f: [520, 400], dur: 0.14, gain: 0.3, v1: [900, 700], v2: [2200, 1800], rough: 0.2 }), 0.2)),
  'teasel.death': death((d) => (grains(d, 0, { dur: 0.9, rate: [260, 14], f: [2400, 1100], q: 2, gain: [0.6, 0.15], len: 0.009, loose: 1 }), clack(d, 0.03, 330, 0.5), 1)),
  'teasel.roll': loop(-23, (d) => {
    grains(d, 0, { dur: 2.4, rate: [70, 70], f: [1300, 1300], spread: 0.6, q: 1.6, gain: [0.25, 0.25], len: 0.01, loose: 1 });
    for (let i = 0; i < 5; i++) thud(d, i * 0.48 + 0.02, 160, 0.1, 0.35);
    fold(d, 2.4);
    return 2.4;
  }),
  /** Hooks into wool. */
  'teasel.stick': act((d) => (grains(d, 0, { dur: 0.16, rate: [90, 200], f: [3200, 2200], q: 4, gain: [0.3, 0.5], len: 0.006, loose: 0.1 }), 0.18)),

  /* Ermine: swims under lint */
  'ermine.idle': idle((d) => (cloth(d, 0, 1, 0.5, 1100), voice(d, 0.5, { f: [410, 360], dur: 0.2, gain: 0.05, v1: [900, 700], v2: [2300, 2000], rough: 0.3 }), 1)),
  'ermine.alert': alert((d) => {
    for (const t of [0, 0.13, 0.22]) voice(d, t, { f: [560, 700], dur: 0.08, gain: 0.5, v1: [1000, 1300], v2: [2500, 2900], rough: 0.25, breath: 0.6 });
    return 0.34;
  }),
  'ermine.tell': tell((d) => {
    air(d, 0, { f0: 4200, f1: 620, q: 0.9, dur: 0.42, gain: 0.9, up: 0.05, down: 0.02 });
    tone(d, 0, { f0: 300, f1: 95, dur: 0.42, gain: 0.35, up: 0.04, down: 0.02, type: 'triangle' });
    return 0.6; // The last 0.18 is silence. That is the warning.
  }),
  'ermine.hurt': hurt((d) => (voice(d, 0, { f: [900, 520], dur: 0.2, gain: 0.6, v1: [1400, 900], v2: [2900, 2200], rough: 0.35, breath: 0.5 }), 0.22)),
  'ermine.death': death((d) => (voice(d, 0, { f: [820, 210], dur: 0.8, gain: 0.6, v1: [1300, 500], v2: [2700, 1400], rough: 0.3, breath: 0.7 }), cloth(d, 0.6, 0.9, 0.6, 700), 1.5)),
  /** A wake going under the lint. */
  'ermine.swim': loop(-24, (d) => {
    wash(d, 3, { f: 900, q: 0.7, gain: 0.8, wander: 0.7, turns: [2, 5], gust: 0.7 });
    wash(d, 3, { f: 240, q: 0.8, gain: 0.5, wander: 0.3, turns: [3, 4] });
    fold(d, 3);
    return 3;
  }),
  'ermine.burst': card(-14, (d) => {
    air(d, 0, { f0: 400, f1: 3200, q: 0.5, dur: 0.35, gain: 1, attack: 0.02 });
    thud(d, 0, 140, 0.2, 0.7);
    voice(d, 0.03, { f: [480, 760], dur: 0.3, gain: 0.5, v1: [900, 1400], v2: [2400, 3000], rough: 0.4 });
    return 0.4;
  }, { rank: 8 }),

  /* Quill: a hermit in a bobbin */
  'quill.idle': idle((d) => (grains(d, 0, { dur: 0.34, rate: [24, 30], f: [1100, 1300], q: 6, gain: [0.3, 0.2], len: 0.01, loose: 0.3 }), 0.36), { takes: 4 }),
  'quill.alert': alert((d) => (clack(d, 0, 700, 0.6, 0.1), air(d, 0.05, { f0: 1500, f1: 500, q: 1.4, dur: 0.12, gain: 0.4 }), clack(d, 0.19, 420, 0.8, 0.16), 0.36)),
  'quill.tell': tell((d) => (clack(d, 0, 340, 1, 0.16), clack(d, 0.33, 340, 0.9, 0.1), clack(d, 0.47, 455, 1, 0.13), 0.6)),
  'quill.hurt': hurt((d) => (clack(d, 0, 560, 0.9, 0.12), voice(d, 0.02, { f: [760, 1050], dur: 0.12, gain: 0.25, v1: [1300, 1700], v2: [2700, 3100], rough: 0.2 }), 0.18)),
  'quill.death': death((d) => {
    // The empty bobbin rolls off, slowing.
    clack(d, 0, 420, 1, 0.2);
    for (let i = 0, t = 0.25; i < 9; i++, t += 0.07 * 1.18 ** i) clack(d, t, 300, 0.5 * 0.88 ** i, 0.08);
    return 1.5;
  }),
  /** Knock on a shell to see if anyone is in. */
  'quill.knock': act((d) => (clack(d, 0, 300, 0.7, 0.2), clack(d, 0.16, 300, 0.6, 0.2), 0.4), { level: -23 }),
  'quill.swap': act((d) => {
    air(d, 0, { f0: 600, f1: 1500, q: 2, dur: 0.2, gain: 0.4, up: 0.1, down: 0.08 });
    ring(d, 0.2, 'bar', 330, { dur: 0.25, gain: 0.6 });
    ring(d, 0.32, 'bar', 440, { dur: 0.4, gain: 0.6 });
    return 0.7;
  }),
  'quill.scuttle': act((d) => (grains(d, 0, { dur: 0.42, rate: [30, 38], f: [900, 1000], q: 5, gain: [0.35, 0.3], len: 0.012, loose: 0.15 }), 0.44), { level: -28, takes: 4, rank: 2 }),

  /* Spinner: lays lines, and feels you walk on them */
  'spinner.idle': idle((d) => {
    grains(d, 0, { dur: 0.5, rate: [15, 22], f: [2600, 2200], q: 7, gain: [0.3, 0.2], len: 0.007, loose: 0.25 });
    pluck(d, 0.35, 330, { gain: 0.12, dur: 0.6, dark: 0.1, at: 0.06 });
    return 0.95;
  }),
  'spinner.alert': alert((d) => {
    for (let i = 0; i < 8; i++) grains(d, i * 0.045, { dur: 0.01, rate: [100, 100], f: [2800 - i * 120, 2800], q: 5, gain: [0.6, 0.6], len: 0.008 });
    pluck(d, 0.38, 392, { gain: 0.6, dur: 0.5, dark: 0, at: 0.05 });
    return 0.8;
  }),
  'spinner.tell': tell((d) => (bow(d, 0, 330, { dur: 0.6, gain: 0.9, up: 0.35, down: 0.04, bright: 12, shake: 17, from: 0.75, to: 1.35, grain: 0.3 }), 0.6)),
  'spinner.hurt': hurt((d) => (air(d, 0, { f0: 5200, f1: 2600, q: 1.2, dur: 0.24, gain: 0.7, attack: 0.02 }), pluck(d, 0, 660, { gain: 0.4, dur: 0.24, dark: 0, bend: 0.8 }), 0.26)),
  'spinner.death': death((d) => {
    for (let i = 0; i < 8; i++) (clack(d, 0.1 + i * 0.085, 900 - i * 60, 0.35, 0.05), pluck(d, i * 0.11, 740 * 0.83 ** i, { gain: 0.35, dur: 0.7, dark: 0.1, at: 0.06 }));
    air(d, 0.2, { f0: 3000, f1: 700, q: 0.8, dur: 1, gain: 0.35, up: 0.1, down: 0.8 });
    return 1.7;
  }),
  /** She puts a foot on the web, to see who is on it. */
  'spinner.feel': card(-22, (d) => (pluck(d, 0, 196, { gain: 0.6, dur: 1.6, dark: 0.15, at: 0.07, decay: 3 }), 1.5), { loose: 0.12, takes: 3 }),
  'spinner.lay': act((d) => (bow(d, 0, 247, { dur: 0.7, gain: 0.4, up: 0.1, down: 0.3, bright: 8, from: 1.5, to: 0.9, grain: 0.5 }), 0.7), { level: -25 }),
  'spinner.mend': act((d) => {
    for (let i = 0; i < 4; i++) pluck(d, i * 0.12, 392 * [1, 1.125, 1.25, 1.5][i], { gain: 0.35, dur: 0.4, dark: 0.1, at: 0.05 });
    return 0.8;
  }),
};
fauna1['heddle.idle'] = { ...fauna1['heddle.string'], level: -29 };
