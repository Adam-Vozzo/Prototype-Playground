import { models } from './wardrobe.ts';

export type Timbre = 'sine' | 'triangle' | 'air' | 'chip' | 'rumble';
export type Sweep = (from: number, to: number, length: number, peak: number,
  delay?: number, type?: Timbre, attack?: number, pan?: number) => void;

// Each voice has a pull frequency, a release gesture and a shorter answer
// on contact. Pitches glide continuously, with a separate envelope per layer.
type Gesture = (play: Sweep) => void;
type Voice = [pull: number, launch: Gesture, land: Gesture];

function bubbles(p: Sweep, pitches: number[], gap: number) {
  pitches.forEach((f, i) => p(f * 1.65, f * 2.62, .106, .095 / (1 + .22 * i), gap * i, 'sine', .005, i % 2 ? .32 : -.32));
}

function chime(p: Sweep, f: number, time: number, delay = 0) {
  for (const [ratio, gain] of [[1, .072], [2.68, .028], [4.13, .013]]) {
    p(f * ratio * 1.025, f * ratio, time / Math.sqrt(ratio), gain, delay);
  }
}

function flutter(p: Sweep, count: number, f: number, gap: number) {
  for (let i = 0; i < count; i++) p(f * (1 + i * .17), f * .36, .082, .17 / (1 + i * .25),
    gap * i, 'air', .013, i % 2 ? .35 : -.35);
}

// A soft wooden strike has an almost level body and a much shorter, higher
// knock. Keep the low end percussive even on a full-power landing.
function knock(p: Sweep, f: number, delay = 0, pan = 0) {
  p(f, f * .97, .133, .106, delay, 'sine', .003, pan);
  p(f * 2.79, f * 2.72, .058, .043, delay, 'triangle', .003, pan);
  p(2480, 1520, .052, .087, delay, 'air', .004, pan);
}

const voices: Record<string, Voice> = {
  Sprout: [250, p => {
    p(480, 966, .185, .084, .014);
    p(1120, 1656, .11, .052, .094);
    flutter(p, 3, 3350, .053);
  }, p => { knock(p, 346); flutter(p, 2, 2220, .048); }],
  Mochi: [430, p => {
    p(555, 809, .129, .099);
    p(837, 1370, .151, .073, .079);
  }, p => { p(588, 529, .093, .093); p(808, 955, .091, .062, .078); }],
  Mittens: [361, p => {
    p(704, 1055, .125, .076, 0, 'sine', .021);
    p(1049, 923, .178, .066, .095, 'sine', .024);
    p(1950, 2830, .225, .081, .006, 'air');
  }, p => { knock(p, 401, 0, -.31); knock(p, 526, .072, .31); }],
  Flick: [500, p => {
    p(1420, 488, .108, .069, 0, 'triangle');
    p(810, 2120, .124, .053, .079, 'triangle');
    p(380, 2900, .28, .23, 0, 'air', .06);
  }, p => { flutter(p, 3, 4470, .031); p(729, 970, .115, .065, .052, 'sine'); }],
  Bao: [182, p => {
    p(340, 225, .123, .148, 0, 'triangle');
    p(681, 405, .09, .084, .065);
    p(356, 360, .19, .079, .119);
  }, p => { p(410, 313, .16, .111); p(766, 590, .085, .058, .049, 'triangle'); }],
  Honey: [385, p => {
    // Small wing beats on either side of a clear, high ping.
    flutter(p, 5, 3700, .041);
    p(806, 1080, .244, .073, .027, 'sine', .024);
    p(1612, 2160, .183, .034, .049);
  }, p => { chime(p, 815, .246); flutter(p, 2, 3120, .041); }],
  Waddle: [265, p => {
    flutter(p, 2, 2380, .084);
    p(631, 803, .111, .093);
    p(852, 1007, .133, .085, .085);
  }, p => { knock(p, 316, .012, -.42); knock(p, 294, .126, .42); flutter(p, 2, 2130, .113); }],
  Lotl: [476, p => bubbles(p, [318, 695, 441, 1180, 844], .048),
    p => bubbles(p, [726, 351, 189], .064)],
  Morel: [303, p => {
    knock(p, 450);
    p(779, 1037, .176, .071, .061);
    p(1930, 3820, .264, .162, .059, 'air', .035);
  }, p => { knock(p, 556); flutter(p, 3, 2064, .052); }],
  Pond: [324, p => {
    p(451, 997, .126, .079);
    p(1230, 1825, .128, .059, .09);
    p(970, 4190, .237, .161, .032, 'air');
  }, p => { bubbles(p, [294, 511], .099); p(870, 2800, .127, .21, .02, 'air'); }],
  Peep: [688, p => {
    p(1111, 2380, .128, .077, 0, 'sine', .015);
    p(1850, 957, .139, .071, .107, 'sine', .01);
    flutter(p, 3, 3700, .085);
  }, p => { p(1500, 890, .083, .067); p(1680, 1200, .07, .053, .073); }],
  Rex: [286, p => {
    knock(p, 329);
    p(366, 4380, .236, .276, .014, 'air', .065);
    p(311, 478, .209, .083, .049, 'sine', .024);
  }, p => { knock(p, 271); p(520, 260, .21, .29, .014, 'rumble'); }],
  Draco: [349, p => {
    p(451, 1004, .298, .082, .018, 'sine', .049);
    p(730, 3034, .31, .28, .02, 'air', .078);
    flutter(p, 3, 4800, .093);
  }, p => { chime(p, 608, .315); p(3920, 691, .32, .251, .02, 'air'); }],
  Nimbus: [375, p => {
    for (let i = 0; i < 4; i++) p(1330 + 345 * i, 1680 + 355 * i, .057, .05, .035 * i, 'triangle');
    p(705, 291, .246, .25, .071, 'rumble');
  }, p => { p(2750, 93, .134, .29, 0, 'air'); p(540, 202, .32, .27, .035, 'rumble'); }],
  Orbit: [212, p => {
    p(493, 1140, .38, .083, 0, 'sine', .048);
    p(960, 2095, .311, .039, .07);
    p(380, 2132, .42, .352, 0, 'air', .085);
  }, p => { p(434, 377, .144, .076, 0, 'sine'); p(1110, 4050, .136, .203, .09, 'air'); }],
  Chip: [557, p => {
    for (const [i, f] of [340, 870, 608, 1554].entries()) p(f, f * 1.08, .065, .062, .042 * i, 'chip');
  }, p => { p(825, 822, .07, .05, 0, 'chip'); p(275, 269, .102, .065, .064, 'chip'); }],
  Stereo: [171, p => {
    for (const pan of [-.7, .7]) p(586, 1170, .21, .061, .04 + pan * .05, 'triangle', .018, pan);
    p(352, 351, .132, .079);
  }, p => { p(237, 199, .097, .119); p(6120, 1920, .106, .194, .083, 'air'); }],
  Saucer: [383, p => {
    for (let i = 0; i < 3; i++) p(245 + i * 147, 1730, .164, .089 - i * .016, i * .08, 'sine', .013);
  }, p => { p(1360, 781, .21, .073); p(1410, 900, .189, .057, .049); }],
  Hex: [312, p => {
    p(895, 641, .319, .084, 0, 'triangle', .079, -.44);
    p(426, 913, .38, .089, .036, 'sine', .121, .44);
    chime(p, 1400, .395, .19);
  }, p => { chime(p, 519, .5); p(721, 950, .28, .081, .058, 'sine', .083); }],
  Ember: [163, p => {
    p(1160, 6250, .26, .3, 0, 'air', .047);
    p(509, 697, .12, .072, 0, 'triangle');
    for (const t of [.078, .104, .193, .238]) p(1674, 221, .046, .075, t);
  }, p => { p(3570, 330, .248, .296, 0, 'air'); flutter(p, 3, 5702, .046); }],
  Beacon: [561, p => { chime(p, 748, .46); chime(p, 747, .32, .147); },
    p => { chime(p, 419, .45); chime(p, 1223, .321, .063); }],
  Pickle: [406, p => {
    for (const [i, f] of [841, 318, 1410].entries()) p(f, f * 1.13, .082, .082, .056 * i, 'triangle');
  }, p => { p(503, 446, .09, .093); p(942, 857, .077, .081, .043); }],
  Shortcake: [462, p => {
    p(862, 316, .13, .1);
    p(390, 1796, .184, .081, .085);
    chime(p, 1717, .272, .153);
  }, p => { bubbles(p, [350, 787, 711], .038); chime(p, 1333, .16, .132); }],
  Glacier: [708, p => {
    chime(p, 1730, .47); chime(p, 1120, .51, .056); chime(p, 1990, .35, .127);
  }, p => { flutter(p, 2, 5480, .042); chime(p, 932, .48); chime(p, 1620, .425, .081); }],
  Skipper: [339, p => {
    p(645, 717, .227, .078, 0, 'sine', .023);
    p(975, 1074, .196, .049, .015, 'sine', .033);
    p(729, 3650, .236, .179, .033, 'air');
  }, p => { p(3440, 375, .29, .251, 0, 'air'); bubbles(p, [245, 483, 328, 688], .046); }],
  Acorn: [414, p => {
    knock(p, 653, 0, -.2); knock(p, 921, .065, .2);
    p(1130, 1860, .142, .045, .11);
  }, p => { knock(p, 494); flutter(p, 2, 3700, .026); }],
  Prism: [673, p => {
    chime(p, 1008, .39); chime(p, 1512, .31, .058);
    p(2250, 3040, .19, .026, .09, 'sine', .043);
  }, p => { chime(p, 736, .27); chime(p, 1480, .43, .049); }],
  Stoker: [221, p => {
    // A pair of steam whistles before the firebox closes.
    p(1200, 3530, .275, .19, 0, 'air', .031);
    for (const f of [556, 835]) p(f, f * 1.18, .22, .061, .027, 'sine', .045);
  }, p => { knock(p, 263); p(3580, 1560, .169, .18, .031, 'air'); chime(p, 687, .18, .034); }],
  Floe: [545, p => {
    flutter(p, 2, 4420, .072);
    p(708, 1205, .232, .081, .015, 'sine', .029);
    chime(p, 1433, .299, .142);
  }, p => { p(2130, 1060, .132, .23, 0, 'air'); chime(p, 815, .24, .023); }],
  Gust: [368, p => {
    p(580, 4530, .34, .269, 0, 'air', .091, -.32);
    p(771, 1725, .292, .065, .021, 'sine', .065, .28);
  }, p => { flutter(p, 4, 2490, .037); p(503, 638, .165, .075, .024); }],
  Ding: [292, p => {
    chime(p, 607, .55); chime(p, 910, .52, .123);
  }, p => { knock(p, 303); chime(p, 455, .65, .035); chime(p, 915, .45, .042); }],
  Eclipse: [448, p => {
    for (const pan of [-.5, .5]) p(465 + 101 * pan, 1256, .33, .059, 0, 'sine', .066, pan);
    chime(p, 1256, .396, .21);
  }, p => { p(552, 831, .26, .067, 0, 'sine', .036); chime(p, 1109, .47, .065); }],
  Nectar: [513, p => {
    bubbles(p, [259, 435, 516], .079);
    flutter(p, 3, 2270, .056);
  }, p => { bubbles(p, [216, 321], .041); knock(p, 452, .075); }],
  Pinch: [397, p => {
    knock(p, 809, 0, -.55); knock(p, 954, .087, .55);
    bubbles(p, [435, 597], .088);
  }, p => { knock(p, 660, .013, .44); bubbles(p, [327, 584, 420], .042); }],
  Glimmer: [619, p => {
    flutter(p, 2, 2900, .056); chime(p, 893, .42, .056); chime(p, 1191, .417, .114);
  }, p => { p(713, 721, .161, .071); chime(p, 1789, .319, .043); }],
  Caldera: [194, p => {
    knock(p, 291);
    p(710, 3250, .335, .295, .021, 'air', .051);
    for (let i = 0; i < 3; i++) p(838 + i * 194, 1412 + i * 197, .062, .046, .048 * i + .097);
  }, p => { p(1140, 230, .192, .217, 0, 'air'); knock(p, 314); flutter(p, 2, 4180, .072); }],
  Pippin: [589, p => {
    flutter(p, 3, 3310, .068);
    chime(p, 786, .316); chime(p, 1180, .393, .066); chime(p, 1572, .46, .125);
  }, p => { knock(p, 393); chime(p, 991, .374, .022); chime(p, 1572, .406, .101); }],
  Bloom: [488, p => {
    flutter(p, 4, 3840, .042);
    p(705, 1175, .21, .079, 0, 'sine', .024, -.25);
    p(937, 1566, .24, .058, .054, 'sine', .042, .25);
  }, p => { knock(p, 587); bubbles(p, [354, 449], .067); chime(p, 1408, .32, .12); }],
  Jackpot: [641, p => {
    for (const [i, f] of [659, 988, 1318, 1976].entries()) {
      p(f, f * 1.02, .094, .039, i * .043, 'chip', .004, i % 2 ? .38 : -.38);
    }
  }, p => {
    p(985, 990, .086, .048, 0, 'chip');
    p(1310, 1320, .153, .04, .065, 'chip');
    chime(p, 1976, .21, .08);
  }],
  Solstice: [526, p => {
    for (const side of [-1, 1]) p(1040, 5160, .36, .139, 0, 'air', .061, side * .62);
    p(523, 1046, .31, .075, 0, 'triangle', .032);
    p(784, 1568, .29, .057, .051, 'sine', .045);
    chime(p, 2093, .41, .16);
  }, p => { knock(p, 523); flutter(p, 2, 4100, .061); chime(p, 1046, .53); chime(p, 1568, .46, .064); }],
};

export const modelVoices = models.map(model => voices[model.name]);

export function playVoice(play: Sweep, id: number, phase: 'launch' | 'land', strength: number) {
  const [, launch, land] = modelVoices[id];
  const pitch = .86 + .18 * strength, volume = .58 + .42 * strength;
  const gesture = phase === 'launch' ? launch : land;
  gesture((from, to, time, peak, delay, type, attack, pan) =>
    play(from * pitch, to * pitch, time, peak * volume, delay, type, attack, pan));
}
