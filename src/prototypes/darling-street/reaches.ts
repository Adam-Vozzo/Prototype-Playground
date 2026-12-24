type P2 = [x: number, z: number];

/** A stretch of town that loads as you come near: a band `walk` metres either side of `path`, painted out to `paint`. */
export interface Reach {
  id: string;
  path: P2[];
  walk: number;
  paint: number;
  /** The ground it owns. The first claim that holds a spot wins, and what nobody claims belongs to the first part of town. */
  claim: P2[];
}

// The lines the stretches meet along. Each follows a kerb or a lot line, so that no building straddles one.
const SEAM: P2[] = [[-117.2, -400], [-117.2, 400]];
const BOOTH: P2[] = [[-200, -400], [-265, -150], [-287.4, -113.7], [-309, -78.8], [-310.8, -61.5], [-313.4, -57.6], [-330.6, -44.2], [-343, -33.8], [-375, -5], [-440, 50], [-440, 400]];
const MORT: P2[] = [[-430, -400], [-455, -210], [-477.6, -158.8], [-492.3, -130.9], [-498.6, -119], [-494.6, -107.7], [-498.3, -77.4], [-503, -40], [-503, 400]];
const ROWNTREE: P2[] = [[-690, -500], [-710, -290], [-717, -252], [-721.5, -224], [-727, -215], [-731.5, -207], [-735.5, -178], [-745, -120], [-745, 400]];
const STJOHN: P2[] = [[101.6, -37.4], [105.4, -72]];
const COLGATE: P2[] = [[20, -400], [20, -200], [66.7, -111], [77.4, -95.6], [92.5, -110.2], [99, -110.5], [107.6, -101], [105.4, -72]];
const COOPER: P2[] = [[186, -69.5], [240, -72], [244, -110]];
// Hart Street's own ground: from Colgate's car park and beach, round the backs of the lane, to the top of Propeller Park.
const BEACH: P2[] = [[253, -126], [254.5, -150], [258, -187], [252, -190.5], [231, -198.5], [231.5, -212.5], [226, -240], [226, -400]];
const LANE: P2[] = [[263.5, -112], [265, -98], [286, -98.5], [312, -108], [331, -113], [350, -100], [372, -100], [372, -168], [430, -192], [430, -400]];
const AVENUE: P2[] = [[372, -100],  [381, -105], [388.5, -70], [380, -53], [377, -25], [372, 40], [372, 400]];
const UNION: P2[] = [[590, -400], [600, -180], [605.5, -142], [611, -109.5], [615, -96], [615.6, -80], [617, -40], [620, 400]];
const back = (p: P2[]) => [...p].reverse();

/** Everything past the first circle, in the order it was added. A stretch's number seeds what's guessed about it, so don't reorder them. */
export const REACHES: Reach[] = [
  { id: 'west', path: [[-100, -24], [-178, -22], [-262, -52], [-272, -12], [-304, -4], [-272, -12], [-262, -52], [-290, -62]], walk: 34, paint: 60, claim: [...SEAM, ...back(BOOTH)] },
  { id: 'loyalty', path: [[-290, -62], [-308, -69], [-424, -95], [-476, -108], [-494, -121]], walk: 32, paint: 58, claim: [...BOOTH, ...back(MORT)] },
  { id: 'village', path: [[-494, -121], [-533, -149], [-576, -180], [-632, -194], [-727, -214]], walk: 32, paint: 58, claim: [...MORT, ...back(ROWNTREE)] },
  { id: 'townhall', path: [[-727, -214], [-793, -238], [-839, -256], [-902, -266], [-950, -273]], walk: 32, paint: 60, claim: [...ROWNTREE, [-1500, 400], [-1500, -500]] },
  { id: 'colgate', path: [[84, -97], [111, -123], [164, -182], [205, -226], [191, -242], [205, -226], [164, -182], [187, -161], [223, -151], [207, -66]], walk: 28, paint: 54, claim: [...COLGATE, ...COOPER, ...BEACH] },
  { id: 'ewenton', path: [[104, -31], [206, -36], [237, -37], [237, -10], [237, -37], [253, -38], [308, -47], [378, -60]], walk: 32, paint: 68, claim: [[113.4, 400], [113.4, -37.4], ...STJOHN, ...COOPER, ...LANE.slice(0, 7), ...AVENUE.slice(1)] },
  { id: 'church', path: [[378, -60], [429, -69], [506, -83], [613, -103]], walk: 32, paint: 58, claim: [[430, -400], [430, -192], [372, -168], ...AVENUE, ...back(UNION)] },
  { id: 'wharf', path: [[613, -103], [712, -122], [820, -141], [884, -153], [938, -160], [941, -178]], walk: 34, paint: 62, claim: [...UNION, [1600, 400], [1600, -400]] },
  { id: 'hart', path: [[257, -84], [259, -113], [286, -131], [321, -149], [331, -165], [337, -190], [350, -216], [337, -190], [316, -193], [286, -183], [264, -187], [246, -204], [229, -213]], walk: 24, paint: 50, claim: [...COOPER.slice(2), ...LANE, ...back(BEACH)] },
];

const of = (id: string) => REACHES.find((r) => r.id === id)!.path;
/** The whole walk as lines: Darling Street from end to end, and the loop down Colgate Avenue and back by Cooper Street. */
export const ROUTE: P2[][] = [
  [...['townhall', 'village', 'loyalty', 'west'].flatMap((id) => back(of(id))), [0, -24], ...['ewenton', 'church', 'wharf'].flatMap(of)],
  [[22, -36], ...of('colgate'), [206, -36]],
  [[253, -38], ...of('hart')],
];
