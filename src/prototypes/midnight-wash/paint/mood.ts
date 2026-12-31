import { clamp, lerp, smooth } from '../core/rng';
import type { Mood, PlaceId, Rgb, Weather } from '../core/types';

/**
 * A swatch as it should look on the paper, turned back into light through the painter's tone curve and paper colour (paint/painter.ts: keep the
 * numbers here near the ones there). `strength` waters it down.
 */
const PAPER = [[0.016, 0.974], [0.013, 0.972], [0.014, 0.961]] as const, S = 0.18;
const ink = (hex: string, strength = 1): Rgb => {
  const v = parseInt(hex, 16);
  return [16, 8, 0].map((b, i) => {
    const want = clamp((((v >> b) & 255) / 255 - PAPER[i]![0]) / PAPER[i]![1], 0, 0.99); let c = want;
    for (let k = 0; k < 4; k++) c += want - lerp(c, c * c * (3 - 2 * c), S); // undo the gentle S-curve
    return (-Math.log(1 - Math.min(0.985, c * c)) / 1.55) * strength;
  }) as Rgb;
};
/** Light that falls on things: hue from the swatch, strength in linear light. */
const light = (hex: string, strength: number): Rgb => { const v = parseInt(hex, 16); return [16, 8, 0].map((b) => Math.pow(((v >> b) & 255) / 255, 2.2) * strength) as Rgb; };

/** keyDir is worked out from the moon and sun. */
type Key = Omit<Mood, 'keyDir' | 'cloudCover' | 'drift' | 'lampsOut'> & {
  /** What fog is made of at this hour: the dark, and whatever lamps are burning in it. */
  mist: Rgb;
};

/** The night as seventeen paintings (docs/midnight-wash/NIGHT.md, section 2): five stretches between evening and 03:56, then it climbs through a blue hour in stages, so the sunrise belongs to the last leg. Minutes after 21:00. */
const KEYS: [number, Key][] = [
  // 21:00 Blue hour. The west still holds apricot over lilac; windows full.
  [0, {
    zenith: ink('20398e'), mid: ink('4c74c4'), horizon: ink('b0aedc'), glow: ink('f2c0a0', 0.5), haze: ink('7484c0'), hazeDensity: 0.00115, mist: ink('46508a'),
    ambientUp: light('7c98f0', 0.5), ambientDown: light('a07ab0', 0.22), key: light('ffb08e', 0.4), lamp: [1, 0.62, 0.3],
    cloudLit: ink('fcd0ae'), cloudShade: ink('5c78bc'), cloudRim: ink('ffecc0'), underglow: ink('c0788c', 0.3), clouds: [0.95, 0.75, 0, 0.8],
    sunGlow: ink('ffce8a'), far: ink('3c4c94'), water: ink('4668b0'), moonAt: [46, 9, 0], sunAt: [-20, -2.5, 0.8], stars: 0.1, windows: 0.8, electric: 0.9,
  }],
  // 22:05 The violet goes out of it. A line of ember left on the horizon.
  [62, {
    zenith: ink('162c7c'), mid: ink('34509e'), horizon: ink('8a7cb8'), glow: ink('f8b070', 0.65), haze: ink('5062a4'), hazeDensity: 0.0012, mist: ink('46508a'),
    ambientUp: light('648af0', 0.4), ambientDown: light('886ca0', 0.19), key: light('b9a4f0', 0.26), lamp: [1, 0.61, 0.29],
    cloudLit: ink('a698cc'), cloudShade: ink('364a94'), cloudRim: ink('ffbc94'), underglow: ink('c0707a', 0.4), clouds: [0.95, 0.65, 0, 0.7],
    sunGlow: ink('f09468', 0.75), far: ink('28397a'), water: ink('28468c'), moonAt: [50, 9, 0.6], sunAt: [-22, -4.5, 0.42], stars: 0.55, windows: 0.75, electric: 1,
  }],
  // 22:15 The same evening, held to the last. After this the night is a different colour every stretch, and holds it, with half an hour of driving between one and the next.
  [75, {
    zenith: ink('14277a'), mid: ink('304c9b'), horizon: ink('8073b4'), glow: ink('fab26c', 0.66), haze: ink('4c5e9f'), hazeDensity: 0.0012, mist: ink('46508a'),
    ambientUp: light('638af0', 0.39), ambientDown: light('876b9e', 0.187), key: light('b8a9f2', 0.265), lamp: [1, 0.61, 0.29],
    cloudLit: ink('9994cb'), cloudShade: ink('334790'), cloudRim: ink('fcbe98'), underglow: ink('c27074', 0.4), clouds: [0.95, 0.63, 0, 0.67],
    sunGlow: ink('f09468', 0.62), far: ink('26367a'), water: ink('26428a'), moonAt: [46, 9.5, 0.64], sunAt: [-22, -5, 0.35], stars: 0.6, windows: 0.72, electric: 1,
  }],
  // 22:50 to 23:40 Neon. Ink blue over violet-black, and the town lights the clouds from underneath.
  [110, {
    zenith: ink('090f33'), mid: ink('131b4e'), horizon: ink('43347c'), glow: ink('ff6c9c', 0.55), haze: ink('2a2558'), hazeDensity: 0.00125, mist: ink('40306c'),
    ambientUp: light('5a62e0', 0.2), ambientDown: light('8c4a96', 0.14), key: light('a0a8f0', 0.16), lamp: [1, 0.58, 0.26],
    cloudLit: ink('343a80'), cloudShade: ink('151a4a'), cloudRim: ink('c8a0c0'), underglow: ink('e0508c', 0.42), clouds: [0.55, 0.45, 0, 0.35],
    sunGlow: [0, 0, 0], far: ink('0f1238'), water: ink('111a4c'), moonAt: [34, 12, 0], sunAt: [-22, -8, 0], stars: 0.6, windows: 0.62, electric: 1,
  }],
  [160, {
    zenith: ink('070b29'), mid: ink('0f1541'), horizon: ink('3a2a68'), glow: ink('ff6c80', 0.5), haze: ink('241f4a'), hazeDensity: 0.00125, mist: ink('422c58'),
    ambientUp: light('5a5cd0', 0.17), ambientDown: light('8c4a80', 0.13), key: light('a8a8e0', 0.14), lamp: [1, 0.57, 0.25],
    cloudLit: ink('2c2f6c'), cloudShade: ink('10143c'), cloudRim: ink('c8a8b0'), underglow: ink('d8506c', 0.42), clouds: [0.3, 0.45, 0, 0.3],
    sunGlow: [0, 0, 0], far: ink('0c0e2e'), water: ink('0d143e'), moonAt: [16, 17, 0], sunAt: [0, -8, 0], stars: 0.7, windows: 0.5, electric: 1,
  }],
  // 00:15 to 01:10 Sodium. A flat dark sky with hardly a mark on it; brown-black land, orange lamps, and little else.
  [195, {
    zenith: ink('090b26'), mid: ink('101336'), horizon: ink('2e2440'), glow: ink('e8843c', 0.6), haze: ink('241a24'), hazeDensity: 0.0013, mist: ink('43304a'),
    ambientUp: light('8a7888', 0.165), ambientDown: light('a8683c', 0.12), key: light('d0b498', 0.09), lamp: [1, 0.53, 0.18],
    cloudLit: ink('2a2434'), cloudShade: ink('12101f'), cloudRim: ink('c8a078'), underglow: ink('c86a38', 0.3), clouds: [0, 0.2, 0, 0.3],
    sunGlow: [0, 0, 0], far: ink('15101a'), water: ink('0e1024'), moonAt: [4, 17, 0], sunAt: [16, -8, 0], stars: 0.3, windows: 0.32, electric: 1,
  }],
  [250, {
    zenith: ink('080a21'), mid: ink('0e1130'), horizon: ink('292036'), glow: ink('e07c34', 0.55), haze: ink('20171e'), hazeDensity: 0.0013, mist: ink('3e2b42'),
    ambientUp: light('88746e', 0.155), ambientDown: light('a06438', 0.115), key: light('d0b090', 0.08), lamp: [1, 0.53, 0.18],
    cloudLit: ink('262028'), cloudShade: ink('100e1a'), cloudRim: ink('c8a078'), underglow: ink('c06430', 0.28), clouds: [0, 0.12, 0, 0.3],
    sunGlow: [0, 0, 0], far: ink('130e14'), water: ink('0c0e1e'), moonAt: [-8, 11, 0], sunAt: [21, -8, 0], stars: 0.3, windows: 0.26, electric: 1,
  }],
  // 01:45 to 02:30 The green hour. Green-black, a low moon, tube light on tiles and tail lamps.
  [285, {
    zenith: ink('041113'), mid: ink('092022'), horizon: ink('2a5249'), glow: ink('b8cc84', 0.35), haze: ink('183731'), hazeDensity: 0.00135, mist: ink('1f483e'),
    ambientUp: light('5cae98', 0.17), ambientDown: light('4c7048', 0.11), key: light('c8f0c4', 0.17), lamp: [0.9, 0.9, 0.5],
    cloudLit: ink('365a52'), cloudShade: ink('0c2526'), cloudRim: ink('dce8b0'), underglow: ink('78a070', 0.25), clouds: [0, 0.2, 0, 0.55],
    sunGlow: [0, 0, 0], far: ink('081a1a'), water: ink('0c2a2b'), moonAt: [-14, 8.5, 0.95], sunAt: [21, -8, 0], stars: 0.6, windows: 0.17, electric: 1,
  }],
  [330, {
    zenith: ink('041115'), mid: ink('081f24'), horizon: ink('244e4a'), glow: ink('b0cc90', 0.32), haze: ink('163433'), hazeDensity: 0.00135, mist: ink('1d4540'),
    ambientUp: light('58aa9e', 0.17), ambientDown: light('486c50', 0.105), key: light('c4f0cc', 0.17), lamp: [0.9, 0.9, 0.52],
    cloudLit: ink('325654'), cloudShade: ink('0b2428'), cloudRim: ink('dce8b8'), underglow: ink('709c78', 0.22), clouds: [0, 0.12, 0, 0.5],
    sunGlow: [0, 0, 0], far: ink('07191b'), water: ink('0b282c'), moonAt: [-20, 7, 1], sunAt: [21, -8, 0], stars: 0.7, windows: 0.14, electric: 1,
  }],
  // 03:00 to 03:25 The empty hour. Blue-black, nearly bare, every star out, and one warm light at a time.
  [362, {
    zenith: ink('040919'), mid: ink('08132c'), horizon: ink('1e3a5e'), glow: ink('d8a868', 0.25), haze: ink('12243e'), hazeDensity: 0.0012, mist: ink('1f365a'),
    ambientUp: light('4a7cc8', 0.14), ambientDown: light('4a5068', 0.09), key: light('a8ccf8', 0.13), lamp: [1, 0.68, 0.36],
    cloudLit: ink('223e60'), cloudShade: ink('0b1830'), cloudRim: ink('d8dcc8'), underglow: ink('4c6488', 0.2), clouds: [0, 0.06, 0, 0.2],
    sunGlow: [0, 0, 0], far: ink('08142a'), water: ink('0a1c38'), moonAt: [-28, 5, 0], sunAt: [21, -8, 0], stars: 1, windows: 0.1, electric: 1,
  }],
  [382, {
    zenith: ink('060e25'), mid: ink('0c1d3f'), horizon: ink('24486c'), glow: ink('d8b070', 0.27), haze: ink('162c4a'), hazeDensity: 0.00125, mist: ink('233f64'),
    ambientUp: light('4a80cc', 0.17), ambientDown: light('4c5874', 0.11), key: light('acd0f4', 0.14), lamp: [1, 0.67, 0.36],
    cloudLit: ink('2a4c6e'), cloudShade: ink('0d1f3c'), cloudRim: ink('e2e2c8'), underglow: ink('54708e', 0.22), clouds: [0.12, 0.1, 0, 0.32],
    sunGlow: ink('fce49c', 0.8), far: ink('0a1a34'), water: ink('0d2444'), moonAt: [-32, 5, 0], sunAt: [20.8, -7.6, 0.3], stars: 1, windows: 0.13, electric: 1,
  }],
  // 03:56 Still night, held as long as it can be. One thin seam of lemon where the land ends.
  [416, {
    zenith: ink('0e2962'), mid: ink('154b7d'), horizon: ink('44889c'), glow: ink('d8cc98', 0.32), haze: ink('28577e'), hazeDensity: 0.0013, mist: ink('28577e'),
    ambientUp: light('4c90d9', 0.315), ambientDown: light('516ca0', 0.183), key: light('b9dcea', 0.215), lamp: [1, 0.65, 0.35],
    cloudLit: ink('46809e'), cloudShade: ink('184072'), cloudRim: ink('f6eec0'), underglow: ink('6c8c98', 0.27), clouds: [0.93, 0.43, 0, 0.88],
    sunGlow: ink('feeca2', 0.93), far: ink('123764'), water: ink('174776'), moonAt: [-35.8, 4.9, 0.22], sunAt: [20.4, -7.05, 0.8], stars: 0.73, windows: 0.23, electric: 1,
  }],
  // 04:10 The seam opens, lemon into apricot, under a sky still indigo.
  [430, {
    zenith: ink('142b6c'), mid: ink('23508f'), horizon: ink('6890ae'), glow: ink('e8cc94', 0.33), haze: ink('3a5f90'), hazeDensity: 0.0013, mist: ink('3a5f90'),
    ambientUp: light('5c92e0', 0.38), ambientDown: light('6a74ac', 0.21), key: light('d8c8d0', 0.21), lamp: [1, 0.68, 0.4],
    cloudLit: ink('5a80ac'), cloudShade: ink('26478a'), cloudRim: ink('ffe0a8'), underglow: ink('b47c98', 0.3), clouds: [0.95, 0.46, 0, 0.9],
    sunGlow: ink('ffe494'), far: ink('1f4178'), water: ink('27528c'), moonAt: [-38, 4, 0], sunAt: [19.5, -5, 1], stars: 0.5, windows: 0.28, electric: 1,
  }],
  // 04:23 Blue and violet. The lowest clouds turn rose underneath; everything above them is still night.
  [443, {
    zenith: ink('213e88'), mid: ink('4463aa'), horizon: ink('a08cbc'), glow: ink('f4c0a0', 0.37), haze: ink('6672ac'), hazeDensity: 0.0013, mist: ink('6672ac'),
    ambientUp: light('7c96ec', 0.5), ambientDown: light('9484b4', 0.27), key: light('ecb0b0', 0.29), lamp: [1, 0.71, 0.45],
    cloudLit: ink('8c8cc0'), cloudShade: ink('425a9f'), cloudRim: ink('ffc8a0'), underglow: ink('f0849c', 0.42), clouds: [0.97, 0.48, 0, 0.9],
    sunGlow: ink('ffd48c'), far: ink('365292'), water: ink('4768a6'), moonAt: [-39, 3.5, 0], sunAt: [18.8, -3, 1], stars: 0.18, windows: 0.3, electric: 0.96,
  }],
  // 04:37 Lilac. The lamps have gone pale, and here and there one is out.
  [457, {
    zenith: ink('365fa9'), mid: ink('6c92cb'), horizon: ink('d2abc3'), glow: ink('fcd29c', 0.42), haze: ink('9896c6'), hazeDensity: 0.0013, mist: ink('9896c6'),
    ambientUp: light('96aaf4', 0.64), ambientDown: light('b890b4', 0.34), key: light('fcb098', 0.45), lamp: [1, 0.77, 0.55],
    cloudLit: ink('ccaeca'), cloudShade: ink('727fbe'), cloudRim: ink('ffe0b0'), underglow: ink('f4909c', 0.36), clouds: [0.98, 0.49, 0, 0.9],
    sunGlow: ink('ffd88c'), far: ink('4a66aa'), water: ink('6c86be'), moonAt: [-39.5, 3.2, 0], sunAt: [18.1, -0.7, 0.97], stars: 0.03, windows: 0.28, electric: 0.82,
  }],
  // 04:46 Rose and lemon mist; birds.
  [466, {
    zenith: ink('4c80cc'), mid: ink('90c0e4'), horizon: ink('f8c8c4'), glow: ink('ffe29a', 0.45), haze: ink('c4b8dc'), hazeDensity: 0.0013, mist: ink('c4b8dc'),
    ambientUp: light('a8b8f8', 0.68), ambientDown: light('d49ab0', 0.36), key: light('ffb48c', 0.65), lamp: [1, 0.72, 0.45],
    cloudLit: ink('ffd6bc'), cloudShade: ink('a09edc'), cloudRim: ink('fff2b8'), underglow: ink('f0a0a8', 0.25), clouds: [1, 0.5, 0, 0.9],
    sunGlow: ink('ffe08a'), far: ink('5c7cc0'), water: ink('8ea0d4'), moonAt: [-40, 3, 0], sunAt: [17.5, 1.9, 0.95], stars: 0, windows: 0.24, electric: 0.6,
  }],
  // 05:00 Sunrise. Clean blue, gold light, clouds as big as mountains.
  [480, {
    zenith: ink('2f7ad0'), mid: ink('78cce8'), horizon: ink('fdeec0'), glow: ink('ffd890', 0.3), haze: ink('bcd2ea'), hazeDensity: 0.00095, mist: ink('bcd2ea'),
    ambientUp: light('a4ccff', 0.95), ambientDown: light('d8ac9c', 0.5), key: light('ffcc84', 1.5), lamp: [1, 0.78, 0.55],
    cloudLit: ink('fff2d6'), cloudShade: ink('a2b6ea'), cloudRim: ink('fffbe0'), underglow: ink('ffc090', 0.2), clouds: [1, 0.55, 0, 0.7],
    sunGlow: ink('ffd878'), far: ink('4c86c4'), water: ink('66b0d8'), moonAt: [-44, 4, 0], sunAt: [15, 8.5, 1], stars: 0, windows: 0.1, electric: 0.2,
  }],
];

/** The blue hour: the night's leans let go over these minutes, and the street lamps go out one here, two there, in the second half of it. */
const FIRST = 418, UP = 464, OUT_FROM = 447, OUT_BY = 470;

/** How each place leans the palette while it's dark: [what, swatch, how far]. */
type Lean = [Swatch, Rgb, number][];
const PLACES: Record<PlaceId, Lean> = {
  // Sodium and gas flares over a teal bay.
  bayshore: [['glow', ink('ffb450'), 0.7], ['horizon', ink('4e70a8'), 0.45], ['haze', ink('3a5a96'), 0.35], ['water', ink('1b4a86'), 0.4]],
  // Neon soaked into the sky: magenta low, violet above.
  inner: [['glow', ink('f0688c'), 0.65], ['horizon', ink('8a5cb4'), 0.6], ['mid', ink('38379a'), 0.45], ['haze', ink('5a4a9c'), 0.5], ['underglow', ink('e06a96'), 0.5], ['cloudShade', ink('38328a'), 0.4]],
  // Away from the town: bottle green and clean blue, mist in the valleys.
  touge: [['glow', ink('8fb0b4', 0.3), 0.75], ['horizon', ink('4a8ea6'), 0.5], ['mid', ink('185090'), 0.4], ['haze', ink('35688e'), 0.6], ['far', ink('12385e'), 0.5], ['underglow', ink('46809a', 0.3), 0.7]],
  // Open sea: cobalt and turquoise, hardly any town.
  coast: [['glow', ink('dcae88', 0.35), 0.6], ['horizon', ink('4a88c0'), 0.45], ['mid', ink('1c48a2'), 0.35], ['haze', ink('3560a0'), 0.45], ['water', ink('17559a'), 0.6], ['underglow', ink('6078b0', 0.3), 0.6]],
};
/** Rain: one low lid of cloud, coloured from below by whatever town is under it. */
const RAIN: Record<PlaceId, Lean> = {
  bayshore: [['horizon', ink('60809f'), 0.8], ['mid', ink('2f5282'), 0.8], ['zenith', ink('1a3262'), 0.8], ['haze', ink('345078'), 0.8], ['glow', ink('ff9c58', 0.7), 0.7], ['underglow', ink('d08a66', 0.5), 0.9], ['cloudLit', ink('5f84aa'), 0.8], ['cloudShade', ink('284872'), 0.8]],
  inner: [['horizon', ink('8c68a2'), 0.85], ['mid', ink('3e4a88'), 0.85], ['zenith', ink('20306a'), 0.8], ['haze', ink('3e467e'), 0.8], ['glow', ink('ff6a94', 0.8), 0.8], ['underglow', ink('cc5a90', 0.45), 0.9], ['cloudLit', ink('6880ac'), 0.8], ['cloudShade', ink('2f4076'), 0.8]],
  touge: [['horizon', ink('5a94a0'), 0.8], ['mid', ink('2c6284'), 0.8], ['zenith', ink('153c66'), 0.8], ['haze', ink('2c5c78'), 0.8], ['glow', ink('9ab8a8', 0.3), 0.7], ['underglow', ink('5a94a0', 0.5), 0.8], ['cloudLit', ink('5f9cb0'), 0.8], ['cloudShade', ink('22527a'), 0.8]],
  coast: [['horizon', ink('5c86b4'), 0.8], ['mid', ink('305e9c'), 0.8], ['zenith', ink('17387c'), 0.8], ['haze', ink('2e548c'), 0.8], ['glow', ink('c8a8a0', 0.3), 0.7], ['underglow', ink('6a8cc0', 0.5), 0.8], ['cloudLit', ink('6890c4'), 0.8], ['cloudShade', ink('264a8c'), 0.8]],
};

/** From 22:50 to 03:40 the hour decides the colour and a place only tints it: [what, times red, green, blue]. */
const TINTS: Record<PlaceId, [Swatch, number, number, number][]> = {
  bayshore: [['glow', 1.15, 1, 0.7], ['horizon', 0.95, 1.05, 1]],
  inner: [['glow', 1.15, 0.85, 1.25], ['horizon', 1.4, 0.92, 1.15], ['mid', 1.25, 0.9, 1.05], ['haze', 1.3, 0.92, 1.1], ['mist', 1.15, 0.95, 1.05], ['ambientUp', 1.1, 0.95, 1]],
  touge: [['glow', 0.25, 0.35, 0.3], ['horizon', 0.55, 0.95, 1.05], ['haze', 0.6, 1.35, 1.5], ['underglow', 0.3, 0.45, 0.4], ['ambientUp', 0.9, 1.6, 2.2], ['ambientDown', 0.85, 1.5, 1.6], ['key', 1.5, 1.6, 1.6], ['far', 0.75, 1, 0.9]],
  coast: [['glow', 0.55, 0.55, 0.6], ['horizon', 0.7, 0.95, 1.15], ['haze', 0.75, 0.95, 1.1], ['water', 0.85, 1.05, 1.2], ['underglow', 0.5, 0.6, 0.7]],
};
/** 22:50 to 23:40 where no neon reaches: ink green overhead and plum along the land, so the evening isn't the city's violet everywhere. */
const INKY: Lean = [['zenith', ink('061420'), 0.85], ['mid', ink('0e2633'), 0.85], ['horizon', ink('43304e'), 0.8], ['glow', ink('c87078', 0.3), 0.7], ['haze', ink('1d2f38'), 0.8], ['far', ink('0a1a20'), 0.8], ['water', ink('0d2833'), 0.8],
  ['cloudLit', ink('46405c'), 0.8], ['cloudShade', ink('102230'), 0.8], ['underglow', ink('a85a70', 0.3), 0.7], ['ambientUp', light('5c949c', 0.18), 0.85], ['ambientDown', light('74506c', 0.12), 0.8]];
/** Rain once it's light: slate and pearl with a crack of lemon, the same everywhere. */
const RAIN_DAY: Lean = [['zenith', ink('466692'), 0.85], ['mid', ink('7898b6'), 0.85], ['horizon', ink('e6e4c4'), 0.85], ['haze', ink('8ca4ba'), 0.85], ['glow', ink('f4e6b0', 0.4), 0.8], ['far', ink('4e6e96'), 0.8], ['water', ink('6c8cac'), 0.8],
  ['cloudLit', ink('bccbd4'), 0.9], ['cloudShade', ink('4c6a90'), 0.9], ['cloudRim', ink('fff4cc'), 0.8], ['underglow', ink('b8c4bc', 0.25), 0.9], ['ambientUp', light('a4c0dc', 0.6), 0.8], ['ambientDown', light('8c9cb0', 0.32), 0.8], ['key', light('f0e4c0', 0.7), 0.8], ['sunGlow', ink('fbeeb4'), 0.6]];
/** Fog in the dark is the dark, thicker. Only the lamps in it are light. */
const FOG: Record<PlaceId, Rgb> = { bayshore: ink('2b4a80'), inner: ink('3b3a80'), touge: ink('225470'), coast: ink('264f86') };

/** Mixing happens on the palette itself: the night is mixed afresh every frame, and new arrays each time would soon have to be swept up in the middle of a corner. */
const blend = (o: number[], to: readonly number[], t: number): void => { for (let i = 0; i < o.length; i++) o[i] = lerp(o[i]!, to[i]!, t); };
/** The same, in even steps to the eye. */
const steep = (o: number[], to: readonly number[], t: number): void => { for (let i = 0; i < o.length; i++) o[i] = lerp(Math.sqrt(o[i]!), Math.sqrt(to[i]!), t) ** 2; };
const water = (o: number[], by: number): void => { for (let i = 0; i < o.length; i++) o[i] = o[i]! * by; };
type Swatch = Exclude<{ [K in keyof Key]: Key[K] extends number ? never : K }[keyof Key], never>;
const SWATCHES = (Object.keys(KEYS[0]![1]) as (keyof Key)[]).filter((k): k is Swatch => Array.isArray(KEYS[0]![1][k]));
const NOT_INK = new Set<Swatch>(['clouds', 'moonAt', 'sunAt', 'lamp']);
type Painted = Mood & Key;
/** An empty palette for moodAt() to fill. */
const palette = (): Painted => { const m = { keyDir: [0, 0, 0], hazeDensity: 0, stars: 0, windows: 0, electric: 0, cloudCover: 0, drift: 0, lampsOut: 0 } as unknown as Record<string, number | number[]>; for (const k of SWATCHES) m[k] = [...KEYS[0]![1][k]]; return m as unknown as Painted; };
const ORDER: PlaceId[] = ['bayshore', 'inner', 'touge', 'coast'];
export type PlaceMix = Record<PlaceId, number>;
export const only = (p: PlaceId): PlaceMix => ({ bayshore: 0, inner: 0, touge: 0, coast: 0, [p]: 1 });

/** Degrees right of ahead and up, as a direction with ahead = -Z. */
const point = (out: Rgb, az: number, el: number): void => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; out[0] = Math.sin(a) * Math.cos(e); out[1] = Math.sin(e); out[2] = -Math.cos(a) * Math.cos(e); };
const MOON: Rgb = [0, 0, 0], SUN: Rgb = [0, 0, 0], LID = [0.15, 0.1, 1, 0], MIST: [Swatch, number][] = [['haze', 0.95], ['horizon', 0.6], ['far', 0.4]];

/** The colours for one minute of the night in one place (or part-way between two). The one source of truth for every pass. Pass an `m` to mix into, every frame. */
export function moodAt(clock: number, place: PlaceId | PlaceMix, weather: Weather, m: Painted = palette()): Mood {
  const c = clamp(clock, 0, 480), at = typeof place === 'string' ? only(place) : place;
  let i = 0; while (i < KEYS.length - 2 && c > KEYS[i + 1]![0]) i++;
  const t0 = KEYS[i]![0], a = KEYS[i]![1], t1 = KEYS[i + 1]![0], b = KEYS[i + 1]![1], t = clamp((c - t0) / (t1 - t0), 0, 1), even = c > 75 && c < 466;
  // Between dark and light, steps are even to the eye, not to the light meter; or all of the morning would come in its first minutes.
  for (const k of SWATCHES) { const o = m[k], from = a[k]; for (let j = 0; j < o.length; j++) o[j] = from[j]!; (even && !NOT_INK.has(k) ? steep : blend)(o, b[k], t); }
  m.hazeDensity = lerp(a.hazeDensity, b.hazeDensity, t); m.stars = lerp(a.stars, b.stars, t); m.windows = lerp(a.windows, b.windows, t); m.electric = lerp(a.electric, b.electric, t);
  // Places and rain speak loudest when it's dark, and fall silent for the sunrise.
  const wild = at.touge + at.coast; // no town to speak of
  const lift = smooth(FIRST, UP, c), dark = clamp((c + 20) / 90, 0, 1) * (1 - lift), rain = weather.rain, fog = weather.fog, deep = smooth(75, 108, c) * (1 - smooth(378, 416, c)), early = dark * (1 - deep);
  // Rain closes the sky with one lid; fog takes it away.
  const shut = smooth(0.1, 0.5, rain), gone = smooth(0.3, 0.6, fog);
  for (const p of ORDER) {
    const w = at[p]; if (w < 0.001) continue;
    for (const l of PLACES[p]) blend(m[l[0]], l[1], l[2] * w * early);
    if (deep > 0) for (const l of TINTS[p]) { const o = m[l[0]]; for (let j = 0; j < 3; j++) o[j] = o[j]! * lerp(1, l[j + 1] as number, w * deep); }
    // The small hours are colder, rain or no rain.
    if (rain > 0) for (const l of RAIN[p]) blend(m[l[0]], l[1], l[2] * w * rain * lerp(0.78, 1, dark) * (1 - 0.35 * clamp((c - 270) / 80, 0, 1)) * (1 - lift) * (1 - deep));
    if (fog > 0) for (const l of MIST) blend(m[l[0]], FOG[p], Math.min(1, fog * 1.3) * l[1] * w * early);
  }
  if (deep > 0) {
    const inky = deep * wild * (1 - smooth(160, 195, c)); if (inky > 0) for (const l of INKY) blend(m[l[0]], l[1], l[2] * inky);
    // Over a town the wet air is lit by the lamps; away from one it's the sky, come down.
    for (let j = 0; j < 3; j++) m.mist[j] = lerp(m.mist[j]!, m.mid[j]! * 1.9, 0.8 * at.touge + 0.55 * at.coast);
    { const o = m.mist, y = o[0] * 0.3 + o[1] * 0.56 + o[2] * 0.14; for (let j = 0; j < 3; j++) o[j] = lerp(o[j]!, y, 0.18 * wild); }
    // Over a town the lid keeps the night's own cool colour, with rust in its bellies, for orange lamps to burn against. In the wild it's the paler thing, and road and trees stand dark against it.
    const k = shut * deep, near = gone * deep, dim = 1 - (0.4 * k + 0.7 * near) * wild, murk = lerp(0.65, 2.1, wild), town = 1 - wild;
    for (let j = 0; j < 3; j++) {
      const over = m.mid[j]! * 0.9 + m.underglow[j]! * 0.03, lid = lerp(over, m.mist[j]! * 1.35, wild), low = lerp(m.horizon[j]! * 0.45 + over * 0.6, lid * 1.3, wild), air = lerp(m.haze[j]! * 0.7 + low * 0.4, lid, wild);
      m.zenith[j] = lerp(m.zenith[j]!, lid * 0.72, k); m.mid[j] = lerp(m.mid[j]!, lid, k); m.horizon[j] = lerp(m.horizon[j]!, low, k); m.haze[j] = lerp(m.haze[j]!, air, k);
      m.cloudLit[j] = lerp(m.cloudLit[j]!, lid * 1.35 + m.underglow[j]! * 0.04 * town, k); m.cloudShade[j] = lerp(m.cloudShade[j]!, lid * 0.55, k); m.underglow[j] = m.underglow[j]! * (1 - 0.7 * k); m.glow[j] = m.glow[j]! * (1 - 0.4 * k);
      m.ambientUp[j] = m.ambientUp[j]! * dim * (1 + 0.3 * k * town); m.ambientDown[j] = m.ambientDown[j]! * dim; m.mist[j] = m.mist[j]! * murk;
    }
    if (fog > 0) for (const l of MIST) blend(m[l[0]], m.mist, Math.min(1, fog * 1.4) * l[1] * deep);
  }
  if (rain * lift > 0) for (const l of RAIN_DAY) steep(m[l[0]], l[1], l[2] * rain * lift);
  const open = (1 - shut) * (1 - gone);
  m.stars *= open * lerp(0.7, 1, wild); m.moonAt[2] *= open; m.sunAt[2] *= 1 - rain * 0.85;
  blend(m.clouds, LID, shut); m.cloudCover = Math.max(rain, 0.5);
  m.drift = (480 - c) * 0.11;
  // On a wet morning people leave the lights on.
  m.electric = Math.min(1, m.electric + rain * lift * 0.3); m.windows += rain * lift * 0.2; m.lampsOut = clamp((c - OUT_FROM) / (OUT_BY - OUT_FROM), 0, 1) * (1 - rain * 0.6);
  // Mountain air is clear and full of stars; over the city the haze eats the clouds.
  m.clouds[0] *= 1 - 0.3 * at.touge * dark - 0.3 * at.inner * dark; m.clouds[1] *= 1 - 0.55 * at.touge * dark - 0.35 * at.inner * dark;
  m.hazeDensity *= (1 + fog * 3.2 + rain * (0.9 + 0.7 * deep)) * (1 + at.touge * 0.25 * dark);
  // Fog swallows the clouds from the bottom of the sky up, and the moon behind it goes soft.
  m.clouds[0] *= 1 - fog * 0.6; m.clouds[1] *= 1 - fog * 0.6; m.clouds[3] *= 1 - fog * 0.5;
  water(m.key, 1 - rain * 0.7);
  // The key light comes from the moon until the sun has something to say. It's never quite level, so tops still catch it.
  // At dawn it changes sides quickly, and all but goes out while it does, so its glitter never slides across the sea.
  const turn = smooth(416, 434, c); water(m.key, 1 - 3.4 * turn * (1 - turn));
  const s = turn + clamp(1 - c / 70, 0, 1); point(MOON, m.moonAt[0], Math.max(m.moonAt[1], 24)); point(SUN, m.sunAt[0] * 1.6, Math.max(m.sunAt[1] * 2, 14));
  for (let j = 0; j < 3; j++) m.keyDir[j] = lerp(MOON[j]!, SUN[j]!, clamp(s, 0, 1));
  return m;
}

/** Eases from place to place and into weather, so a fork never snaps the sky to another colour. */
export class Night {
  readonly at: PlaceMix = only('bayshore');
  private weather: Weather = { rain: 0, wet: 0, fog: 0 };
  private fresh = true;
  private readonly now = palette();
  /** Take on the next place and weather at once. */
  snap(): void { this.fresh = true; }
  /** This frame's colours. The same object every time: read it now, or copy it. */
  mood(clock: number, place: PlaceId, weather: Weather, dt: number): Mood {
    const k = this.fresh ? 1 : 1 - Math.exp(-dt / 2.6), w = this.weather; this.fresh = false;
    for (const p of ORDER) this.at[p] = lerp(this.at[p], p === place ? 1 : 0, k);
    w.rain = lerp(w.rain, weather.rain, k); w.fog = lerp(w.fog, weather.fog, k); w.wet = weather.wet;
    return moodAt(clock, this.at, w, this.now);
  }
}
