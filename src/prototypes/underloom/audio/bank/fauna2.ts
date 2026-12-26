/** The dye, the wood, the air and the dark: Shears, Mordant, Kermes, Scald, Grub, Moth, Tatter, Linkman, Verger, Chorister. */
import { air, between, choir, creak, drone, fold, grains, pipe, ring, tone, voice, wash } from '../dsp.ts';
import { act, alert, card, death, hurt, idle, loop, tell, type Shelf } from './kit.ts';
import { clack, cloth, drawn, hum, mutter, zap } from './shapes.ts';

export const fauna2: Shelf = {
  /* Shears: the Dowager's daughters */
  'shears.idle': idle((d) => (air(d, 0, { f0: 260, f1: 420, q: 0.7, dur: 0.5, gain: 0.5, up: 0.2, down: 0.25 }), ring(d, 0.4, 'blade', 760, { dur: 0.5, gain: 0.15 }), 0.85), { reach: 50 }),
  'shears.alert': alert((d) => (voice(d, 0, { f: [330, 300], dur: 0.5, gain: 0.6, v1: [820, 560], v2: [1900, 1500], rough: 0.22, breath: 0.2 }), ring(d, 0.05, 'blade', 990, { dur: 0.5, gain: 0.25 }), 0.55)),
  'shears.tell': tell((d) => {
    // Two blades part, one rings, and the other is drawn along it.
    ring(d, 0, 'blade', 1480, { dur: 0.16, gain: 1, click: 0.6 });
    drawn(d, 0.2, 740, 0.5, 1);
    return 0.7;
  }),
  'shears.hurt': hurt((d) => (ring(d, 0, 'blade', 1080, { dur: 0.4, gain: 0.6, loose: 0.02 }), voice(d, 0, { f: [520, 360], dur: 0.24, gain: 0.5, v1: [1200, 800], v2: [2400, 1800], rough: 0.35 }), 0.4)),
  'shears.death': death((d) => {
    voice(d, 0, { f: [470, 170], dur: 0.9, gain: 0.6, v1: [1100, 480], v2: [2300, 1200], rough: 0.25, breath: 0.4 });
    ring(d, 0.7, 'blade', 520, { dur: 1.8, gain: 0.7, loose: 0.02 });
    ring(d, 0.86, 'blade', 610, { dur: 1, gain: 0.35, loose: 0.02 });
    return 2.4;
  }),
  'shears.wings': act((d) => (air(d, 0, { f0: 150, f1: 460, q: 0.8, dur: 0.34, gain: 0.9, up: 0.12, down: 0.2 }), 0.36), { level: -25, takes: 4, rank: 3, reach: 50 }),
  'shears.grab': act((d) => (ring(d, 0, 'blade', 620, { dur: 0.5, gain: 0.6 }), air(d, 0, { f0: 1800, f1: 500, q: 1, dur: 0.12, gain: 0.6 }), 0.5), { level: -17, rank: 7 }),
  'shears.drop': act((d) => (ring(d, 0, 'blade', 880, { dur: 0.4, gain: 0.4 }), air(d, 0.05, { f0: 900, f1: 220, q: 0.9, dur: 0.5, gain: 0.5, up: 0.05, down: 0.4 }), 0.6)),

  /* Mordant: a newt the colour of the vat it slept in */
  'mordant.idle': idle((d) => (grains(d, 0, { dur: 0.3, rate: [9, 14], f: [240, 380], gain: [0.6, 0.4], len: 0.09, sort: 'bubble' }), 0.45), { takes: 4 }),
  'mordant.alert': alert((d) => (voice(d, 0, { f: [170, 260], dur: 0.28, gain: 0.7, v1: [380, 700], v2: [900, 1500], rough: 0.3 }), tone(d, 0.24, { f0: 300, f1: 640, dur: 0.12, gain: 0.4, attack: 0.02 }), 0.4)),
  'mordant.tell': tell((d) => {
    for (const [i, t] of [0, 0.2, 0.41].entries()) {
      const k = 1 + i * 0.35;
      tone(d, t, { f0: 210 * k, f1: 560 * k, dur: 0.15, gain: 0.5 + i * 0.25, attack: 0.03 });
      air(d, t, { f0: 420 * k, f1: 900 * k, q: 2, dur: 0.13, gain: 0.3 + i * 0.2, attack: 0.03 });
    }
    return 0.65;
  }),
  'mordant.hurt': hurt((d) => (voice(d, 0, { f: [360, 210], dur: 0.2, gain: 0.7, v1: [900, 420], v2: [1900, 1100], rough: 0.3 }), air(d, 0, { f0: 900, f1: 2200, q: 0.8, dur: 0.14, gain: 0.35 }), 0.24)),
  'mordant.death': death((d) => (voice(d, 0, { f: [250, 90], dur: 0.7, gain: 0.7, v1: [600, 260], v2: [1400, 700], rough: 0.35 }), grains(d, 0.45, { dur: 1, rate: [28, 5], f: [320, 160], gain: [0.5, 0.2], len: 0.1, sort: 'bubble' }), 1.6)),
  /** Red. */
  'mordant.spit': card(-17, (d) => (air(d, 0, { f0: 500, f1: 1800, q: 0.7, dur: 0.12, gain: 0.6, attack: 0.03 }), air(d, 0.08, { f0: 260, f1: 700, q: 0.5, dur: 0.5, gain: 0.8, up: 0.05, down: 0.4, type: 'lowpass' }), grains(d, 0.1, { dur: 0.4, rate: [50, 20], f: [2800, 1800], gain: [0.25, 0.08] }), 0.6)),
  /** Blue. */
  'mordant.spark': card(-17, (d) => (zap(d, 0, 0.3, 0.8), 0.32)),
  /** Yellow. */
  'mordant.slick': card(-19, (d) => (tone(d, 0, { f0: 700, f1: 180, dur: 0.35, gain: 0.5, attack: 0.04, sway: [13, 0.08] }), air(d, 0.05, { f0: 1500, f1: 500, q: 1.1, dur: 0.4, gain: 0.5, up: 0.05, down: 0.3 }), 0.45)),
  /** The colour comes off, and it is embarrassed. */
  'mordant.rinse': act((d) => (air(d, 0, { f0: 2600, f1: 900, q: 0.6, dur: 0.5, gain: 0.4, up: 0.06, down: 0.4 }), voice(d, 0.35, { f: [330, 420], dur: 0.22, gain: 0.35, v1: [420, 360], v2: [1500, 1700], up: 0.05, down: 0.1 }), 0.65)),

  /* Kermes: a red mite that sits still for years */
  'kermes.idle': idle((d) => (grains(d, 0, { dur: 0.12, rate: [16, 16], f: [2200, 2400], q: 9, gain: [0.3, 0.3], len: 0.01 }), 0.14), { level: -35, reach: 14 }),
  'kermes.alert': alert((d) => (grains(d, 0, { dur: 0.3, rate: [60, 20], f: [2000, 2600], q: 9, gain: [0.3, 0.2], len: 0.01 }), 0.32), { level: -27, reach: 18 }),
  'kermes.tell': tell((d) => (tone(d, 0, { f0: 190, f1: 420, dur: 0.33, gain: 0.5, up: 0.3, down: 0.02, beat: [30, 0.6] }), air(d, 0.33, { f0: 1600, f1: 700, q: 1.5, dur: 0.05, gain: 0.9 }), 0.4), { level: -18 }),
  'kermes.hurt': hurt((d) => (tone(d, 0, { f0: 500, f1: 260, dur: 0.05, gain: 0.6 }), air(d, 0, { f0: 1800, f1: 800, q: 1.4, dur: 0.05, gain: 0.5 }), 0.08), { level: -25 }),
  'kermes.death': death((d) => (tone(d, 0, { f0: 420, f1: 150, dur: 0.1, gain: 0.7 }), air(d, 0, { f0: 1300, f1: 400, q: 0.9, dur: 0.14, gain: 0.8 }), 0.2), { level: -22, takes: 3 }),
  'kermes.pop': act((d) => {
    for (let i = 0; i < 4; i++) tone(d, i * between(d, 0.03, 0.06), { f0: between(d, 380, 620), f1: 180, dur: 0.05, gain: 0.5 });
    return 0.3;
  }, { level: -24, takes: 3 }),

  /* Scald: a balloon of hot breath */
  'scald.idle': idle((d) => (air(d, 0, { f0: 2100, f1: 1500, q: 1.4, dur: 0.9, gain: 0.4, up: 0.3, down: 0.5 }), pipe(d, 0.1, 480, { dur: 0.7, gain: 0.08, breath: 0.7, up: 0.3, down: 0.3 }), 0.95)),
  'scald.alert': alert((d) => (pipe(d, 0, 740, { dur: 0.5, gain: 0.5, breath: 0.5, up: 0.1, down: 0.2, sag: 1.2, sway: [9, 0.03] }), 0.5)),
  'scald.tell': tell((d) => {
    pipe(d, 0, 760, { dur: 0.7, gain: 0.8, breath: 0.35, up: 0.55, down: 0.02, sag: 2.3, sway: [11, 0.025], over: [0.4, 0.2] });
    grains(d, 0, { dur: 0.7, rate: [16, 40], f: [300, 600], gain: [0.2, 0.3], len: 0.05, sort: 'bubble' });
    return 0.7;
  }),
  'scald.hurt': hurt((d) => (pipe(d, 0, 1200, { dur: 0.26, gain: 0.6, breath: 0.5, up: 0.01, down: 0.2, sag: 0.6 }), 0.26)),
  'scald.death': death((d) => (tone(d, 0, { f0: 260, f1: 70, dur: 0.18, gain: 0.9 }), air(d, 0, { f0: 3800, f1: 700, q: 0.4, dur: 0.9, gain: 0.8, attack: 0.01 }), 0.95)),
  'scald.fill': loop(-26, (d) => {
    wash(d, 3, { f: 2400, q: 0.8, gain: 0.5, wander: 0.3, turns: [3, 5] });
    for (let i = 0; i < 6; i++) grains(d, i * 0.5, { dur: 0.3, rate: [18, 10], f: [300, 420], gain: [0.14, 0.08], len: 0.05, sort: 'bubble' });
    fold(d, 3);
    return 3;
  }),
  'scald.burst': card(-15, (d) => (tone(d, 0, { f0: 320, f1: 60, dur: 0.2, gain: 1 }), air(d, 0, { f0: 4600, f1: 900, q: 0.4, dur: 0.7, gain: 0.9, attack: 0.005 }), 0.75), { rank: 6 }),
  'scald.rain': act((d) => (grains(d, 0, { dur: 1.6, rate: [70, 14], f: [2600, 3400], q: 5, gain: [0.25, 0.1], len: 0.01, loose: 1 }), 1.7), { level: -27 }),

  /* Grub: builds a house out of whatever is about */
  'grub.idle': idle((d) => (grains(d, 0, { dur: 0.5, rate: [13, 13], f: [620, 700], q: 2.5, gain: [0.35, 0.3], len: 0.022, loose: 0.2 }), 0.55), { takes: 4 }),
  'grub.alert': alert((d) => (clack(d, 0, 540, 0.4, 0.08), cloth(d, 0.05, 0.3, 0.4, 500), 0.4)),
  'grub.tell': tell((d) => {
    clack(d, 0, 620, 0.9, 0.09);
    clack(d, 0.2, 620, 0.9, 0.09);
    air(d, 0.38, { f0: 3600, f1: 800, q: 2.6, dur: 0.2, gain: 1.1, attack: 0.02 });
    tone(d, 0.38, { f0: 900, f1: 240, dur: 0.18, gain: 0.35, attack: 0.02, type: 'triangle' });
    return 0.6;
  }),
  'grub.hurt': hurt((d) => (voice(d, 0, { f: [280, 190], dur: 0.2, gain: 0.5, v1: [500, 340], v2: [1200, 800], rough: 0.1 }), clack(d, 0, 480, 0.4), 0.24)),
  'grub.death': death((d) => {
    voice(d, 0, { f: [230, 110], dur: 0.6, gain: 0.5, v1: [480, 260], v2: [1100, 600] });
    // What it had built comes apart: buttons, bone, a pin.
    for (let i = 0; i < 8; i++) (i % 3 ? clack(d, 0.35 + i * 0.07, between(d, 700, 1500), 0.4, 0.07) : ring(d, 0.35 + i * 0.07, 'blade', between(d, 1400, 2200), { dur: 0.2, gain: 0.25 }));
    return 1.2;
  }),
  'grub.chew': loop(-29, (d) => (grains(d, 0, { dur: 2.05, rate: [11, 11], f: [640, 640], spread: 0.35, q: 2.5, gain: [0.4, 0.4], len: 0.024, loose: 0.3 }), fold(d, 2.1), 2.1), { reach: 24 }),
  'grub.build': act((d) => (clack(d, 0, 760, 0.5, 0.07), creak(d, 0.06, { dur: 0.22, rate: [40, 90], f: [900, 1500, 2400], gain: 0.2 }), clack(d, 0.28, 980, 0.5, 0.07), 0.38), { takes: 3 }),
  'grub.crack': card(-17, (d) => (clack(d, 0, 420, 1, 0.12), grains(d, 0.01, { dur: 0.2, rate: [160, 40], f: [1800, 900], q: 2, gain: [0.6, 0.2] }), 0.26)),

  /* Moth: puts lights out by loving them */
  'moth.idle': idle((d) => (air(d, 0, { f0: 520, f1: 480, q: 1, dur: 0.5, gain: 0.7, up: 0.1, down: 0.3, beat: [24, 0.9] }), 0.5), { takes: 4 }),
  'moth.alert': alert((d) => (air(d, 0, { f0: 600, f1: 1100, q: 1, dur: 0.35, gain: 0.8, up: 0.1, down: 0.15, beat: [30, 0.9] }), tone(d, 0, { f0: 1700, f1: 1900, dur: 0.3, gain: 0.05, up: 0.1, down: 0.15, beat: [30, 0.9] }), 0.36)),
  'moth.tell': tell((d) => {
    // Wings: seven beats, each one bigger, slower and nearer.
    let t = 0;
    for (let i = 0; i < 7; i++) {
      const n = 0.05 + i * 0.0125;
      air(d, t, { f0: 760 - i * 55, f1: 420 - i * 30, q: 0.9, dur: n * 0.8, gain: 0.35 + i * 0.13, up: n * 0.3, down: n * 0.45 });
      tone(d, t, { f0: 210 - i * 10, f1: 130, dur: n * 0.8, gain: 0.1 + i * 0.07, attack: n * 0.3 });
      t += n;
    }
    return 0.62;
  }),
  'moth.hurt': hurt((d) => (air(d, 0, { f0: 1500, f1: 700, q: 0.7, dur: 0.2, gain: 0.7, beat: [44, 0.8] }), tone(d, 0, { f0: 2300, f1: 1700, dur: 0.1, gain: 0.15 }), 0.22)),
  'moth.death': death((d) => (air(d, 0, { f0: 700, f1: 260, q: 0.8, dur: 1.1, gain: 0.8, up: 0.02, down: 0.9, beat: [26, 0.95, 4] }), air(d, 0.4, { f0: 3200, f1: 1800, q: 0.6, dur: 1, gain: 0.2, up: 0.2, down: 0.7 }), 1.4)),
  'moth.flutter': loop(-28, (d) => {
    for (let i = 0; i < 48; i++) air(d, i / 24, { f0: 500 + 60 * Math.sin((i / 48) * 12.566), q: 1, dur: 0.036, gain: 0.6 + 0.3 * Math.sin((i / 48) * 6.283), up: 0.012, down: 0.02 });
    fold(d, 2);
    return 2;
  }),
  /** Its dust: things grow quiet and a long way off. */
  'moth.dust': act((d) => {
    air(d, 0, { f0: 5200, f1: 1600, q: 0.6, dur: 1.4, gain: 0.35, up: 0.1, down: 1.2 });
    for (let i = 0; i < 5; i++) ring(d, i * 0.17, 'glass', 1568 * 0.84 ** i, { dur: 1.2, gain: 0.14, dull: 0.1 });
    return 2;
  }),

  /* Tatter: small people in rags of better cloth */
  'tatter.idle': idle((d) => mutter(d, 2), { takes: 5 }),
  'tatter.alert': alert((d) => (pipe(d, 0, 1175, { dur: 0.16, gain: 0.5, breath: 0.25, up: 0.02, down: 0.05 }), pipe(d, 0.18, 1568, { dur: 0.22, gain: 0.5, breath: 0.25, up: 0.02, down: 0.12 }), 0.42)),
  'tatter.tell': tell((d) => {
    // A needle pulled out of a sleeve: five snags, each higher, and the point.
    for (let i = 0; i < 5; i++) {
      air(d, i * 0.11, { f0: 900 * 1.3 ** i, f1: 1150 * 1.3 ** i, q: 4, dur: 0.095, gain: 0.9, up: 0.07, down: 0.01 });
      tone(d, i * 0.11, { f0: 330 * 1.3 ** i, f1: 360 * 1.3 ** i, dur: 0.09, gain: 0.12, up: 0.07, down: 0.01, type: 'triangle' });
    }
    ring(d, 0.54, 'blade', 2600, { dur: 0.1, gain: 0.4 });
    return 0.6;
  }),
  'tatter.hurt': hurt((d) => (voice(d, 0, { f: [420, 330], dur: 0.17, gain: 0.7, v1: [900, 620], v2: [1900, 1500], rough: 0.1 }), 0.2)),
  'tatter.death': death((d) => (voice(d, 0, { f: [390, 180], dur: 0.6, gain: 0.6, v1: [860, 420], v2: [1800, 1100], breath: 0.4 }), cloth(d, 0.35, 0.6, 0.5, 600), 1)),
  'tatter.talk': card(-24, (d) => mutter(d, 1), { takes: 8, loose: 0.1 }),
  'tatter.trade': act((d) => (clack(d, 0, 880, 0.5, 0.08), clack(d, 0.1, 1100, 0.5, 0.08), ring(d, 0.24, 'hand', 1318, { dur: 0.7, gain: 0.35 }), 0.9)),
  /** Word goes round. */
  'tatter.offend': act((d) => {
    for (let i = 0; i < 6; i++) air(d, i * 0.09, { f0: between(d, 1800, 3400), q: 3, dur: 0.07, gain: 0.5, up: 0.02, down: 0.04 });
    pipe(d, 0.55, 1568, { dur: 0.3, gain: 0.4, breath: 0.3, up: 0.02, down: 0.2, sag: 0.7 });
    return 0.9;
  }),

  /* Linkman: thin, civil, carries a lamp for you */
  'linkman.idle': idle((d) => (ring(d, 0, 'glass', 1244, { dur: 0.5, gain: 0.3 }), creak(d, 0.1, { dur: 0.4, rate: [14, 9], f: [900, 1500, 2300], gain: 0.08 }), 0.6)),
  'linkman.alert': alert((d) => (hum(d, 0, 311, 311, 0.9, 0.4), ring(d, 0, 'glass', 1244, { dur: 0.7, gain: 0.35 }), 0.9)),
  'linkman.tell': tell((d) => {
    // Bows you in: the hum goes down like a head.
    hum(d, 0, 311, 208, 0.9, 0.8);
    ring(d, 0, 'glass', 1244, { dur: 0.5, gain: 0.3 });
    ring(d, 0.45, 'glass', 1175, { dur: 0.4, gain: 0.22 });
    return 0.9;
  }),
  'linkman.hurt': hurt((d) => (ring(d, 0, 'glass', 1660, { dur: 0.5, gain: 0.7, loose: 0.02 }), hum(d, 0, 330, 247, 0.3, 0.3), 0.45)),
  'linkman.death': death((d) => {
    for (let i = 0; i < 7; i++) ring(d, i * 0.04 + between(d, 0, 0.03), 'glass', between(d, 1400, 3600), { dur: 0.4, gain: 0.4 });
    hum(d, 0.05, 311, 78, 1.5, 0.6);
    return 1.6;
  }),
  'linkman.step': card(-29, (d) => (clack(d, 0, 260, 0.3, 0.07), air(d, 0, { f0: 500, f1: 300, q: 0.8, dur: 0.07, gain: 0.3 }), 0.1), { takes: 4, rank: 3 }),
  'linkman.lamp': loop(-27, (d) => {
    for (const [f, g, s] of [[311, 0.5, 3], [313.3, 0.4, 2], [622, 0.16, 5], [932, 0.1, 4]] as const) drone(d, 6, f, g, [s, 0.4]);
    wash(d, 6, { f: 900, q: 0.8, gain: 0.05 });
    fold(d, 6);
    return 6;
  }),
  /** The light goes out, and so does everything you could hear of it. */
  'linkman.out': card(-19, (d) => (air(d, 0, { f0: 1400, f1: 180, q: 0.8, dur: 0.3, gain: 0.7, attack: 0.02 }), hum(d, 0, 311, 104, 0.4, 0.5), 0.45), { rank: 7 }),

  /* Verger: a junior Beadle with a lamp */
  'verger.idle': idle((d) => (ring(d, 0, 'blade', 1600, { dur: 0.1, gain: 0.2 }), ring(d, 0.12, 'blade', 1750, { dur: 0.1, gain: 0.16 }), cloth(d, 0.1, 0.4, 0.15, 800), 0.5), { takes: 4 }),
  'verger.alert': alert((d) => (ring(d, 0, 'hand', 932, { dur: 0.6, gain: 0.6 }), ring(d, 0.13, 'hand', 932, { dur: 0.9, gain: 0.6 }), 0.9)),
  'verger.tell': tell((d) => {
    grains(d, 0, { dur: 0.13, rate: [46, 60], f: [1700, 2300], q: 6, gain: [0.7, 0.8], len: 0.012, loose: 0.05 });
    for (const [i, k] of [1, 1.5, 2, 3].entries()) tone(d, 0.16 + i * 0.03, { f0: 740 * k, dur: 0.49 - i * 0.03, gain: 0.3 / (i + 1), up: 0.34, down: 0.05, beat: [19, 0.3] });
    return 0.65;
  }),
  'verger.hurt': hurt((d) => (ring(d, 0, 'bell', 880, { dur: 0.45, gain: 0.6, loose: 0.01 }), voice(d, 0.01, { f: [260, 200], dur: 0.16, gain: 0.35, v1: [600, 420], v2: [1500, 1200] }), 0.42)),
  'verger.death': death((d) => {
    ring(d, 0, 'bell', 698, { dur: 1.4, gain: 0.6, bend: 0.95 });
    for (let i = 0; i < 5; i++) ring(d, 0.25 + i * 0.05, 'glass', between(d, 1800, 3400), { dur: 0.3, gain: 0.3 });
    cloth(d, 0.5, 0.7, 0.4, 500);
    return 1.5;
  }),
  'verger.lamp': act((d) => (grains(d, 0, { dur: 0.12, rate: [40, 50], f: [1900, 1500], q: 6, gain: [0.5, 0.5], len: 0.012, loose: 0.05 }), 0.14)),
  'verger.tut': act((d) => (air(d, 0, { f0: 2300, f1: 1700, q: 5, dur: 0.03, gain: 0.9 }), air(d, 0.22, { f0: 2300, f1: 1700, q: 5, dur: 0.03, gain: 0.9 }), 0.28), { level: -24 }),
  /** Tapping the stand, after the silence is over. */
  'verger.conduct': act((d) => (clack(d, 0, 940, 0.5, 0.06), clack(d, 0.15, 940, 0.5, 0.06), clack(d, 0.3, 940, 0.6, 0.06), 0.4), { level: -25, loose: 0 }),

  /* Chorister: a round bird with one note */
  'chorister.idle': idle((d) => (pipe(d, 0, 880, { dur: 0.12, gain: 0.3, breath: 0.5, up: 0.03, down: 0.08 }), cloth(d, 0.1, 0.2, 0.08, 1200), 0.3), { loose: 0, takes: 4 }),
  'chorister.alert': alert((d) => (pipe(d, 0, 880, { dur: 0.16, gain: 0.5, breath: 0.2, up: 0.01, down: 0.1 }), pipe(d, 0.14, 1174.7, { dur: 0.2, gain: 0.5, breath: 0.2, up: 0.01, down: 0.14 }), 0.36), { loose: 0 }),
  'chorister.tell': tell((d) => {
    // Its own note, twice as loud as it should be, in two breaths: the second does not stop.
    choir(d, 0, 880, { dur: 0.16, gain: 0.6, vowel: 'oo', up: 0.03, down: 0.08, many: 2, air: 0.05 });
    choir(d, 0.2, 880, { dur: 0.42, gain: 1, vowel: 'oo', to: 'ah', up: 0.34, down: 0.04, many: 2, air: 0.05 });
    return 0.6;
  }, { loose: 0 }),
  'chorister.hurt': hurt((d) => (pipe(d, 0, 1318, { dur: 0.16, gain: 0.5, breath: 0.3, up: 0.005, down: 0.13, sag: 0.7 }), 0.18)),
  'chorister.death': death((d) => (pipe(d, 0, 880, { dur: 0.7, gain: 0.5, breath: 0.35, up: 0.01, down: 0.6, sag: 0.6 }), 0.75)),
  /** Its one note, let go. Pass pitch as a plain ratio. */
  'chorister.sing': card(-19, (d) => (choir(d, 0, 880, { dur: 1.5, gain: 0.6, vowel: 'oo', to: 'ah', up: 0.12, down: 0.9, many: 2, air: 0.06 }), pipe(d, 0, 880, { dur: 1.1, gain: 0.25, breath: 0.15, up: 0.04, down: 0.8 }), 1.5), { loose: 0, rank: 6, reach: 60 }),
  'chorister.choir': loop(-27, (d) => {
    for (const [i, f] of [440, 587.33, 659.26, 880].entries())
      for (let j = 0; j < 2; j++) choir(d, ((i * 2.5 + j * 5) % 10) + 0.1 * i, f, { dur: 4.4, gain: 0.3, vowel: 'oo', to: j ? 'ah' : 'oh', up: 1.6, down: 2, many: 3 });
    fold(d, 10);
    return 10;
  }, { reach: 80 }),
};
