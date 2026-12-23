import { ground, strip } from '../land';
import { Frame, type V3 } from '../mesher';
import { bench, cafeTable, disc, hedge, kerb, postSign, spill, streetSign } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';

/** The kerbs, traced from the 6 cm aerial, garden beds at the corners and crossings left out of the carriageway. */
const roads: Part['roads'] = [
  { name: 'Darling Street', p: [
    // north kerb, east to west
    [-481.5, -121.1], [-493.1, -129.2], [-509.6, -139.9], [-521.7, -148.4], [-523.2, -147.8], [-526.6, -150], [-527.3, -151.4],
    [-532, -160.6], [-534, -157.8], [-535.7, -154.8], [-544.2, -160.8], [-545, -163.2], [-544.8, -164.5], [-562, -177.1], [-564, -176], [-572.3, -181.8], [-574.5, -184.8],
    [-581.9, -186.6], [-583, -186.3], [-590.9, -188.2], [-591.1, -190.6], [-605.5, -194], [-619.9, -197.3], [-620.7, -196], [-623.1, -196.5], [-623.9, -199], [-624.2, -201.4],
    [-632.1, -201.2], [-632.9, -201], [-653.3, -204.9], [-667.8, -207.9], [-668.4, -206.9], [-671.6, -207.6], [-673, -209.8], [-673.1, -211.5],
    [-680.3, -212.3], [-681, -211.7], [-703.3, -215.8], [-719.9, -219.4], [-722.7, -221.4], [-735, -224.5], [-738, -211],
    // south kerb, back again
    [-730.7, -204.9], [-729.4, -207.3], [-727.7, -208.1], [-726.1, -208], [-706, -203.6], [-675.7, -197], [-661, -193.9], [-660.4, -196.9], [-648.8, -194.4], [-649.3, -191.4], [-627.5, -186.5], [-597.3, -179.6], [-587.8, -177.5], [-586.9, -176.6],
    [-580.8, -172.1], [-579.3, -173.2], [-576.5, -175.3], [-568.9, -170], [-569.8, -167.4], [-555.2, -157.1], [-539.3, -145.6], [-519.3, -131.1], [-507.3, -122.5], [-491.2, -110.9], [-485.6, -106.9],
  ] },
  { name: 'College Street', p: [[-532, -160.6], [-534, -157.8], [-527.3, -151.4], [-524.9, -157.9], [-520, -168.2], [-515.4, -176.5], [-505.2, -196], [-489, -227], [-497.4, -231], [-513, -196.2], [-528.2, -166.4]] },
  { name: 'Church Street', p: [[-581.9, -186.6], [-581.3, -190], [-579, -194.8], [-570.7, -210.6], [-562.5, -230], [-551.7, -254], [-543.3, -262.5], [-536, -276], [-526, -274], [-532.5, -262.5], [-544, -242], [-554, -221], [-560.3, -210.8], [-571.4, -189.8], [-573.6, -188.6], [-574.5, -184.8]] },
  { name: 'Phillip Street', p: [[-623.9, -199], [-624.2, -201.4], [-623.5, -205.3], [-611, -234], [-598, -264], [-604.2, -266], [-617.2, -235.8], [-629.7, -206.8], [-632.1, -201.2], [-632.9, -201]] },
  { name: 'Short Street', p: [[-673, -209.8], [-673.1, -211.5], [-671.8, -216.5], [-669.4, -222.5], [-655, -270], [-662.6, -272.4], [-676.8, -222.5], [-678.3, -218], [-680.3, -212.3], [-681, -211.7]] },
  { name: 'Little Darling Street', p: [[-586.9, -176.6], [-588.6, -168.1], [-590.8, -156], [-592.7, -145.8], [-594, -141], [-596.2, -112], [-590.9, -112], [-589.3, -140.6], [-586.6, -146.4], [-584.4, -156], [-582, -166.4], [-581.3, -170.2], [-580.8, -172.1]] },
  // The lane behind the shops goes by the same name.
  { name: 'Little Darling Street', p: [[-592.7, -145.8], [-604, -147.1], [-625.2, -150.3], [-635.4, -151.9], [-654.9, -154.9], [-674.5, -157.8], [-684.8, -159.4], [-699.7, -161.6], [-714.4, -163.8], [-723.9, -165.2], [-736.9, -167.2], [-737.6, -169.3], [-747, -168], [-749, -160],
    [-739.4, -161.3], [-737.4, -161.2], [-717.2, -157.8], [-699.4, -156.1], [-688.7, -154.3], [-668.7, -151.4], [-648.3, -148.3], [-638.7, -146.8], [-618.7, -143.9], [-606.5, -142.3], [-595.6, -140.9], [-594, -139.6]] },
  { name: 'Beattie Street', p: [[-487.5, -77.5], [-500.7, -73.9], [-510.7, -71.5], [-529.3, -67.5], [-549.3, -63.6], [-562, -61], [-562, -51.5], [-549.3, -54.9], [-522.9, -61], [-510, -63.6], [-498.6, -66], [-487.5, -68.6]] },
  // The near side of the big crossroads, where Rowntree and Montague Streets go off.
  { name: 'Rowntree Street', p: [[-722.7, -221.4], [-723.8, -223.7], [-723.5, -227.8], [-717.6, -252], [-712.5, -275], [-722, -277], [-727.5, -254], [-735, -224.5]] },
  { name: 'Montague Street', p: [[-738, -211], [-730.7, -204.9], [-732.1, -201], [-735, -182], [-737.6, -169.3], [-739.4, -161.3], [-740.8, -154], [-746.5, -118], [-757, -120], [-750, -160], [-745, -196]] },
];

const patches: Part['patches'] = [
  // The car park behind number 11 Beattie Street, the yard behind the big shops, and the ones off the lane.
  { k: 'pave', p: [[-567.4, -108.6], [-551, -107], [-549.8, -66.5], [-566, -63.4], [-568.4, -86]] },
  { k: 'pave', p: [[-567.3, -136], [-558.5, -138.6], [-551.5, -133.5], [-549, -112], [-567, -110.5]] },
  { k: 'pave', p: [[-585, -146.4], [-583.4, -155.5], [-571, -147.4], [-574.4, -141.2]] },
  { k: 'pave', p: [[-674.6, -175.6], [-693.2, -170], [-713, -174.8], [-715, -164.2], [-675.6, -158.4]] },
  { k: 'pave', p: [[-619.7, -164], [-632, -165], [-634, -152.4], [-619.7, -150.4]] },
];

const beds: Part['beds'] = [
  { c: 'green', p: [[-526.4, -152], [-522.6, -149.6], [-523.3, -148.2], [-526.5, -150.2]] },
  { c: 'green', p: [[-576.7, -175], [-575, -174], [-575.9, -172.7], [-577.7, -173.9]] },
  { c: 'green', p: [[-572.6, -172.4], [-569.1, -170], [-569.7, -168.4], [-571, -169.2], [-573.4, -171]] },
  { c: 'green', p: [[-570.6, -180.5], [-564.4, -176.1], [-562.7, -177.4], [-564, -178.9], [-569.4, -181.8]] },
  { c: 'green', p: [[-622.6, -198.2], [-620.2, -197.8], [-620.8, -196.1], [-622.9, -196.6]] },
  { c: 'green', p: [[-671.2, -209.2], [-667.9, -208.4], [-668.4, -207], [-671.5, -207.7]] },
  { c: 'green', p: [[-590.4, -189.8], [-584.6, -188.4], [-583.4, -186.7], [-590.7, -188.3]] },
];

const [WHITE, SILVER, GREY, COAL, NAVY, RED, BLUE] = ['#f1efe8', '#c3c7c8', '#8b9196', '#4a4e55', '#46566e', '#b0483f', '#5674a6'];
const E1 = 34.9, E2 = 13.6, E3 = 12.2;
const cars: Part['cars'] = [
  // Darling Street: nose to tail along the south kerb, then the north
  [-542, -149.4, E1 + 180, WHITE, 'hatch'], [-536.8, -145.8, E1 + 180, WHITE, 'hatch'], [-531.4, -141.8, E1 + 180, COAL, 'hatch'], [-526.4, -138.4, E1 + 180, COAL, 'hatch'], [-521.6, -134.8, E1 + 180, COAL, 'wagon'], [-516.7, -131.4, E1 + 180, RED, 'hatch'],
  [-512.1, -128.1, E1 + 180, WHITE, 'hatch'], [-507.5, -124.9, E1 + 180, WHITE, 'hatch'], [-502.5, -121, E1 + 180, SILVER, 'ute'], [-497.8, -117.4, E1 + 180, WHITE, 'wagon'],
  [-642.1, -191, E2 + 180, WHITE, 'hatch'], [-635.9, -189.6, E2 + 180, WHITE, 'ute'], [-630, -188.2, E2 + 180, WHITE, 'hatch'], [-624.4, -187, E2 + 180, GREY, 'wagon'], [-618.8, -185.7, E2 + 180, COAL, 'hatch'], [-613.5, -184.4, E2 + 180, SILVER, 'wagon'], [-602, -181.9, E2 + 180, WHITE, 'hatch'],
  [-671.5, -197.4, E3 + 180, WHITE, 'hatch'], [-678.1, -198.9, E3 + 180, COAL, 'wagon'], [-684.4, -200.3, E3 + 180, WHITE, 'hatch'], [-690.7, -201.7, E3 + 180, WHITE, 'hatch'],
  [-547.5, -164.3, E1, COAL, 'wagon'], [-552.5, -167.9, E1, COAL, 'hatch'], [-557.6, -171.6, E1, NAVY, 'hatch'], [-518.9, -144.9, E1, RED, 'hatch'], [-513.5, -140.9, E1, GREY, 'hatch'],
  [-616.5, -195.1, E2, GREY, 'wagon'], [-610.5, -193.8, E2, COAL, 'hatch'], [-604.3, -192.3, E2, COAL, 'wagon'], [-598.5, -191.1, E2, GREY, 'hatch'],
  [-714.1, -216.7, E3, BLUE, 'ute'], [-707.3, -215.2, E3, WHITE, 'hatch'], [-701.8, -214, E3, SILVER, 'hatch'], [-696.5, -212.8, E3, COAL, 'hatch'], [-690.2, -211.5, E3, COAL, 'wagon'], [-664, -205.7, E3, WHITE, 'wagon'],
  // College Street
  [-521, -178.2, -62, RED, 'hatch'], [-526.3, -167.8, -62, WHITE, 'van'], [-515.4, -179.2, 118, COAL, 'wagon'], [-512.3, -185.1, 118, COAL, 'hatch'], [-509.1, -191.2, 118, SILVER, 'hatch'],
  // Church Street
  [-572.6, -205, -62, WHITE, 'hatch'], [-566.7, -216.8, -62, WHITE, 'wagon'], [-563.6, -223, -65, COAL, 'hatch'], [-561, -228.6, -66, WHITE, 'hatch'], [-558.4, -234.4, -66, SILVER, 'hatch'], [-556, -240, -66, COAL, 'hatch'],
  [-565.6, -202.6, 118, BLUE, 'hatch'], [-555.2, -222.2, 117, SILVER, 'ute'], [-551.8, -229, 117, WHITE, 'hatch'], [-547.4, -238, 117, WHITE, 'van'],
  // Phillip and Short Streets
  [-621.6, -212.4, 113.4, COAL, 'hatch'], [-618.8, -219, 113.4, SILVER, 'hatch'], [-615.6, -226.4, 113.4, WHITE, 'wagon'], [-622.2, -221.4, -66.6, WHITE, 'hatch'], [-619.2, -228.4, -66.6, COAL, 'hatch'], [-625, -214.8, -66.6, COAL, 'wagon'], [-612.6, -233.2, 113.4, GREY, 'hatch'],
  [-675.4, -223.4, -73, COAL, 'wagon'], [-673.7, -229.2, -73, COAL, 'hatch'], [-671.9, -235, -73, SILVER, 'hatch'], [-670.6, -223.6, 107, COAL, 'hatch'], [-668.8, -229.4, 107, WHITE, 'hatch'], [-667, -235.2, 107, WHITE, 'wagon'],
  // Little Darling Street and the lane
  [-583.6, -164, 100, WHITE, 'hatch'], [-589.4, -158, -80, COAL, 'hatch'], [-590.6, -151.6, -80, COAL, 'wagon'], [-616.8, -147.6, 8.4, WHITE, 'ute'],
  [-734.2, -162.6, 188.5, WHITE, 'hatch'], [-728.2, -161.6, 188.5, COAL, 'wagon'], [-722.3, -160.7, 188.5, SILVER, 'hatch'], [-674.6, -153.5, 188.4, WHITE, 'van'],
  // In the car park, and the yards
  ...([[-105.7, RED], [-103, RED], [-97.8, SILVER], [-90.6, COAL], [-88, WHITE], [-83.2, WHITE], [-80.6, WHITE], [-77.7, NAVY]] as [number, string][]).map(([z, c], i): [number, number, number, string, 'hatch' | 'wagon'] => [-564.6, z, 0, c, i % 3 ? 'hatch' : 'wagon']),
  ...([[-103, WHITE], [-100.4, SILVER], [-98, WHITE], [-85.3, WHITE], [-83, SILVER], [-80.4, COAL]] as [number, string][]).map(([z, c], i): [number, number, number, string, 'hatch' | 'wagon'] => [-552.6, z, 180, c, i % 3 ? 'wagon' : 'hatch']),
  [-562.5, -128.7, 0, WHITE, 'hatch'], [-563.4, -118.6, 3, SILVER, 'wagon'], [-563.4, -112.5, 3, COAL, 'hatch'],
  [-705.7, -166, 102, SILVER, 'hatch'], [-702.8, -165.4, 102, RED, 'hatch'], [-700.5, -164.9, 102, WHITE, 'wagon'], [-682, -168.6, 102, COAL, 'hatch'], [-679.4, -168.4, 102, WHITE, 'hatch'],
  // Beattie Street
  [-509.2, -70.8, -13, WHITE, 'hatch'], [-503.4, -72.1, -13, WHITE, 'van'], [-527.2, -66.9, -12, SILVER, 'hatch'], [-516.2, -63.6, 167, WHITE, 'wagon'], [-521.4, -62.5, 167, WHITE, 'hatch'], [-541.2, -57.9, 167, SILVER, 'hatch'],
];

const poles: Part['poles'] = [
  // north side, east to west
  [-503.7, -136.6, 1], [-535.6, -157.4], [-583.4, -188.8, 1], [-621.8, -197.4], [-669.9, -208.2, 1], [-689.1, -214], [-722.2, -221.8, 1],
  // south side
  [-504.6, -120.1, 1], [-578.4, -173.4, 1], [-660.9, -192.9], [-693.8, -200, 1],
  // Little Darling Street, and the lane
  [-595, -139.4], [-597.2, -114.8], [-673.8, -158.2], [-704.2, -162.8], [-729.8, -166.7],
];
const wires: Part['wires'] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [7, 0], [8, 2], [9, 4], [10, 5], [8, 11], [11, 12], [13, 14], [14, 15]];

/** The carriageways, the crossings, and everything that stands at the kerb. */
export const STREET: Part = {
  roads, patches, beds, cars, poles, wires,
  lamps: [[-577.4, -172.2], [-555.4, -156.2]],
  // Old concrete under the parked cars, and asphalt between.
  slabs: ([['#cdc4b0', 3.7, [[-522.9, -147.4], [-494.2, -127.4], [-484.4, -120.5]]], ['#cdc4b0', 3.7, [[-563, -175.3], [-545.6, -163.1]]], ['#cbc2ae', 3.4, [[-533.6, -156.6], [-527.6, -152.4]]], ['#cbc2ae', 3.6, [[-532.8, -160.3], [-526.6, -156]]],
    ['#cdc4b0', 3.8, [[-568.7, -168.6], [-565.4, -166.4]]], ['#d3d2ca', 3.8, [[-565.4, -166.4], [-553, -157.8]]], ['#cdc4b0', 3.8, [[-553, -157.8], [-538.2, -147], [-518.3, -132.5], [-490.1, -112.4]]],
    ['#cbc3b1', 3.4, [[-591.6, -189.5], [-605.7, -192.8], [-619.6, -196]]], ['#cbc3b1', 3.4, [[-624.6, -197.4], [-633.3, -199.2], [-653.7, -203.8], [-667.4, -206.8]]], ['#cbc3b1', 3.4, [[-672.6, -208], [-703.6, -214.7], [-719.9, -218.3]]], ['#cdc4b0', 5, [[-581.2, -189.4], [-574.4, -187.6]]],
    ['#cdc4b0', 3.5, [[-648.6, -192.9], [-627.1, -188.2], [-593.5, -180.4], [-586.4, -178.6]]], ['#cdc4b0', 3.2, [[-586.4, -178.2], [-579.4, -175.6]]], ['#cdc4b0', 3.5, [[-661, -195.7], [-693.2, -202.6]]], ['#d3d2ca', 3.5, [[-693.7, -202.7], [-714.9, -207.2]]]] as [string, number, P2[]][])
    .flatMap(([c, w, p]) => p.slice(1).map((q, i): [number, number, number, number, number, string] => [...p[i], ...q, w, c])),
  bikes: [[-566.7, -171.6, 3.75], [-524.3, -144.9, 0.61], [-590.6, -183.2, 3.38], [-576.7, -181.8, 0.3], [-680.3, -206.3, 0.21], [-681.4, -203.4, 3.35], [-656.3, -197.9, 3.35], [-715.9, -208, 3.35]],
  names: [['Darling St', -548, -156.6, 0.61], ['Darling St', -645, -197, 0.22], ['College St', -518, -176, -1.09], ['Church St', -563, -211, -1.09], ['Phillip St', -615.5, -224, -1.16], ['Short St', -669.6, -230, -1.28], ['Little Darling St', -588.6, -152, -1.4], ['Little Darling St', -690, -157.6, 0.15], ['Beattie St', -524, -64.6, -0.21]],
  // No palings between the bays of a car park.
  open: [patches[0].p, patches[1].p, patches[2].p, patches[3].p, [[-618, -199.8], [-634, -203.6], [-634, -198], [-618, -194]]],
  *build(b) {
    yield* paint(b); yield;
    yield* crossing(b); yield;
    yield* cafe(b); yield;
    yield* furniture(b);
  },
};

const PAINT = '#f3f0e6', AMBER = '#f0bd35', LIME = '#dfe253', INK = '#2f3034';

/** A painted line through some points. */
function line(b: Brush, p: P2[], w = 0.12, c = PAINT, lift = 0.036) {
  for (let i = 0; i + 1 < p.length; i++) strip(b.chunks.at(...p[i]), ...p[i], ...p[i + 1], w, c, M.MARK, lift);
}
function* paint(b: Brush) {
  // Twin lines on the way up to the crossing and to the lights.
  for (const p of [[[-568.9, -174.9], [-545.5, -158.2]], [[-608.7, -188.9], [-597.2, -186.3], [-586.7, -183.7]], [[-577.8, -180.7], [-574.9, -178.9]], [[-721.2, -213.7], [-683.3, -205.4]]] as P2[][])
    for (const o of [-0.12, 0.12]) line(b, p.map(([x, z]): P2 => [x + o * 0.4, z + o]), 0.11);
  // A three-metre dash every twelve.
  for (const [ax, az, bx, bz] of [[-536.6, -151.5, -534.1, -149.8], [-526.8, -144.7, -524.3, -143], [-517, -137.9, -514.5, -136.1], [-507.2, -131.1, -504.7, -129.3], [-497.4, -124.2, -494.9, -122.5], [-654.6, -199.2, -651.6, -198.5], [-643, -196.5, -640, -195.8], [-631.4, -193.7, -628.4, -193.1], [-619.8, -190.9, -616.8, -190.3], [-677.8, -204.1, -674.8, -203.5], [-666.2, -201.6, -663.3, -201],
    [-720, -216.5, -717.1, -215.9], [-708.2, -214, -705.3, -213.3], [-696.4, -211.4, -693.4, -210.7], [-721.8, -210.9, -718.5, -210.2]]) line(b, [[ax, az], [bx, bz]], 0.13);
  yield;
  // Zigzags in the lane that comes up to each crossing.
  line(b, [[-505.9, -130.6], [-502.5, -129.5], [-500.3, -126.7], [-496.7, -125.4], [-494.4, -122.6], [-491.1, -121.3], [-488.7, -118.3]]);
  line(b, [[-556.5, -163.5], [-552.8, -162.3], [-550.4, -159.3], [-547, -158.1], [-544.8, -155.3], [-541.4, -154.1], [-539.2, -151.3], [-536, -150.3], [-533.6, -147.3], [-530.1, -146.1], [-527.9, -143.2], [-524.5, -142], [-522.2, -139.1], [-518.8, -137.9], [-516.6, -135.1], [-513.2, -133.9], [-511, -131.1], [-508.2, -129.9]]);
  yield;
  line(b, [[-589.8, -185.3], [-593, -187.3], [-596.6, -187.1], [-599.8, -189], [-603.5, -188.6], [-606.7, -190.3], [-610.4, -190], [-613.5, -191.8], [-617.1, -191.5], [-620.2, -193.3], [-623.9, -192.9], [-627, -194.8], [-630.7, -194.5], [-633.8, -196.3], [-637.4, -196], [-640.5, -197.8], [-644.2, -197.6], [-647.4, -199.3], [-651.1, -199.1], [-654.2, -200.8], [-658, -200.6]]);
  yield;
  // Where you stop for the lights, and the two lines you cross between.
  line(b, [[-720.2, -220.4], [-722, -214.1]], 0.32); line(b, [[-721.4, -213.7], [-722.8, -208.4]], 0.32); line(b, [[-723.6, -221.2], [-726.9, -209.2]], 0.16); line(b, [[-721.3, -220.7], [-724.1, -208.7]], 0.12);
  // Teeth where Phillip and Short Streets ramp up to the footpath.
  for (const [ax, az, bx, bz, s] of [[-631.2, -201.2, -624.9, -199.7, 1], [-628.6, -206, -624.2, -204.9, -1], [-679.8, -212.1, -673.7, -210.7, 1], [-677.4, -217, -672.5, -215.8, -1]]) teeth(b, [ax, az], [bx, bz], s * 1.2);
  // Broken lines across the mouths of the others.
  for (const [ax, az, bx, bz] of [[-581, -187.4, -575.4, -185.6], [-586.6, -176.4, -581.6, -173.2], [-534, -159.4, -526.8, -154.2]]) { const n = 8; for (let k = 0; k < n; k++) { const at = (t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t]; line(b, [at(k / n), at((k + 0.5) / n)], 0.24); } }
  yield;
  // Bays: a short line out from the kerb between one car and the next.
  for (const [ax, az, bx, bz, n, s] of [[-545.5, -146.8, -495.4, -111, 11, 1], [-645.6, -188.1, -594.6, -176.8, 9, 1], [-699.6, -200.2, -668.4, -193.4, 6, 1], [-492.8, -130.8, -520.8, -150.4, 7, 1], [-594.4, -194.4, -619.6, -200.1, 5, 1], [-685, -214.6, -716.8, -221.4, 6, 1]]) {
    const l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l;
    for (let k = 0; k < n; k++) { const x = ax + ((bx - ax) * k) / (n - 1), z = az + ((bz - az) * k) / (n - 1), at = (q: number): P2 => [x + v * q * s, z - u * q * s]; line(b, [at(3.2), at(5)], 0.09); }
  }
  forty(b, -661.1, -201.8, 0.21); forty(b, -494.6, -120, 3.75);
}
/** Piano keys along a line, their feet `d` metres off it. */
function teeth(b: Brush, [ax, az]: P2, [bx, bz]: P2, d: number) {
  const l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l, n = Math.round(l / 0.62), m = b.chunks.at(ax, az);
  strip(m, ax, az, bx, bz, 0.16, PAINT, M.MARK, 0.036);
  for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * l, x = ax + u * t, z = az + v * t, q = k % 2 ? 1 : 0.6; strip(m, x, z, x - v * d * q, z + u * d * q, 0.26, PAINT, M.MARK, 0.036); }
}
/** A big 40 on the road, read by whoever drives along `a`. */
function forty(b: Brush, x: number, z: number, a: number) {
  const m = b.chunks.at(x, z), u = Math.cos(a), v = Math.sin(a), at = (r: number, f: number): P2 => [x + f * 1.5 * u - r * 1.15 * v, z + f * 1.5 * v + r * 1.15 * u];
  const bar = (p: P2, q: P2) => strip(m, ...at(...p), ...at(...q), 0.2, PAINT, M.MARK, 0.04);
  bar([-0.35, -1], [-0.35, 1]); bar([-0.35, 1], [-1, -0.35]); bar([-1.05, -0.35], [-0.1, -0.35]);
  bar([0.25, -0.8], [0.25, 0.8]); bar([0.95, -0.8], [0.95, 0.8]); bar([0.23, 0.75], [0.6, 1]); bar([0.6, 1], [0.97, 0.75]); bar([0.23, -0.75], [0.6, -1]); bar([0.6, -1], [0.97, -0.75]);
}

/** The yellow disc with a pair of legs. `a` is the way its face runs. */
function walk(b: Brush, x: number, z: number, a: number, h = 2.4) {
  const m = b.chunks.at(x, z), f = disc(m, x, z, a, postSign(m, x, z, h + 0.4, '#5d6263') + h, 0.4, LIME, INK, 20);
  for (const s of [1, -1]) for (const q of [-0.15, 0.15]) m.rod(f.at(0.02, 0.2, 0.045 * s), f.at(q, -0.22, 0.045 * s), 0.05, 0.04, INK, 4);
}
/** A black-on-yellow arrowhead low down on a bed. */
function chevron(b: Brush, x: number, z: number, a: number, way: 1 | -1) {
  const m = b.chunks.at(x, z), f = new Frame(x, postSign(m, x, z, 1.05) + 0.55, z, Math.cos(a), Math.sin(a));
  m.box(f, -0.24, 0, 0.05, 0.24, 0.5, 0.075, AMBER);
  for (const [p, q] of [[[-0.1, 0.42], [0.1, 0.25]], [[0.1, 0.25], [-0.1, 0.08]]] as [P2, P2][]) m.rod(f.at(p[0] * way, p[1], 0.085), f.at(q[0] * way, q[1], 0.085), 0.04, 0.04, INK, 4);
}
/** The zebra by Church Street, its piano keys, the hedges at its four corners and the signs that stand in them. */
function* crossing(b: Brush) {
  const n: P2 = [-569.9, -179.8], s: P2 = [-574.7, -172.5], a = 0.582, u = Math.cos(a), v = Math.sin(a), m = b.chunks.at(...n);
  const at = (t: number, o: number): P2 => [n[0] + (s[0] - n[0]) * t + u * o, n[1] + (s[1] - n[1]) * t + v * o];
  strip(m, ...at(-0.02, 0), ...at(1.02, 0), 3.7, '#53535a', M.RENDER, 0.028);
  for (let i = 0; i < 8; i++) strip(m, ...at((i + 0.5) / 8, -1.7), ...at((i + 0.5) / 8, 1.7), 0.56, PAINT, M.MARK, 0.036);
  for (const w of [-1, 1]) teeth(b, at(w > 0 ? 0 : 1, w * 3.6), at(w > 0 ? 1 : 0, w * 3.6), 1.4);
  yield;
  for (const [x0, z0, x1, z1] of [[-576.6, -174.4, -575.6, -173.5], [-572.6, -171.6, -569.9, -169.5], [-569, -180.6, -564, -177.2], [-622, -197.6, -621, -196.8], [-670.7, -208.6, -668.7, -207.8], [-589.8, -189, -584.6, -187.7], [-526, -151.2, -523.4, -149.2]]) hedge(b, x0, z0, x1, z1, 0.5, ['#7da052', '#97b860', '#688a48']);
  yield;
  const P = a + Math.PI / 2;
  walk(b, -576.2, -173.6, P); walk(b, -571.6, -170.9, P, 2.5); walk(b, -569.4, -181.1, P); walk(b, -563.8, -177.8, P);
  chevron(b, -572.7, -171.7, P + Math.PI, 1); chevron(b, -671, -208, 0.21 - Math.PI / 2, 1); chevron(b, -622.4, -197.2, 0.21 - Math.PI / 2, 1);
  for (const [x, z, names] of [[-526.9, -152.6, [['College St', -1.09], ['Darling St', 0.61]]], [-582.8, -188.4, [['Church St', -1.09], ['Darling St', 0.24]]], [-632.8, -202, [['Phillip St', -1.16]]], [-673.4, -210.6, [['Short St', -1.28], ['Darling St', 0.21]]], [-586.6, -176.4, [['Little Darling St', 1.75]]], [-736.6, -168.6, [['Little Darling St', 0.15]]]] as [number, number, [string, number][]][]) {
    yield;
    const [p, q] = kerb(x, z, 0.4); streetSign(b.chunks.at(p, q), b.signs, p, q, names);
  }
}

const PINK = '#b0446e', LEAF = ['#6f8f58', '#86a566', '#5b7a4b'];
/** Tables outside the Punch gallery: the parking lane closed off with painted concrete barriers, white umbrellas, and shrubs in tubs. */
function* cafe(b: Brush) {
  const A: P2 = [-649.6, -194.05], B: P2 = [-659.7, -196.25], m = b.chunks.at(-655, -194), dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  /** `t` metres west along the outer edge, `q` in towards the shops. */
  const at = (t: number, q: number): P2 => [A[0] + ux * t + uz * q, A[1] + uz * t - ux * q];
  const murals = ['#c9557e', '#b85a4c', '#d58bab', '#8d3f63', '#d9a34f', '#a44b46'];
  const barrier = (p: P2, q: P2, text?: string) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 3.4));
    b.segs.push([...p, ...q]);
    for (let k = 0; k < n; k++) {
      const x = (t: number): P2 => [p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n], [s, e] = [x(k + 0.01), x(k + 0.99)], g = Frame.wall(...s, ...e, Math.min(ground(...s), ground(...e))), w = l / n * 0.98;
      const prof: [number, number][] = [[0.3, -0.1], [0.3, 0.1], [0.16, 0.32], [0.1, 0.84]], c = text ? PINK : murals[k % 6];
      for (const o of [1, -1]) for (let i = 0; i < 3; i++) { const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], r: V3[] = [g.at(0, y0, z0 * o), g.at(w, y0, z0 * o), g.at(w, y1, z1 * o), g.at(0, y1, z1 * o)]; m.poly(o > 0 ? r : r.reverse(), i ? c : '#d8a9b8', M.RENDER); }
      m.poly([g.at(0, 0.84, 0.1), g.at(w, 0.84, 0.1), g.at(w, 0.84, -0.1), g.at(0, 0.84, -0.1)], '#d9d3c6', M.RENDER);
      for (const [e2, r] of [[0, 1], [w, -1]]) { const z = [g.at(e2, -0.1, -0.3), g.at(e2, 0.1, -0.3), g.at(e2, 0.32, -0.16), g.at(e2, 0.84, -0.1), g.at(e2, 0.84, 0.1), g.at(e2, 0.32, 0.16), g.at(e2, 0.1, 0.3), g.at(e2, -0.1, 0.3)]; m.poly(r > 0 ? z.reverse() : z, '#cfc5b8', M.RENDER); }
      if (text) b.signs.add(g, w / 2, 0.36, 0.17, w * 0.86, 0.34, text, PINK, '#f5dfe4');
      else for (let i = 0; i < 4; i++) { // loose shapes, the way someone paints a wall in an afternoon
        const cx = w * (0.16 + i * 0.23), r = 0.16 + ((i + k) % 3) * 0.03, col = murals[(i * 2 + k + 1) % 6], pts = Array.from({ length: 7 }, (_, j): V3 => { const y = 0.58 + Math.sin(j * 0.898) * r; return g.at(cx + Math.cos(j * 0.898) * r * 1.5, y, 0.17 - (y - 0.32) * 0.115); });
        m.poly(pts, col, M.PLAIN);
      }
    }
  };
  barrier(A, B); yield;
  barrier(B, at(L + 0.1, 2.35), 'INNER WEST'); barrier(at(0, 2.35), A, 'INNER WEST');
  yield;
  for (const t of [2.9, 7]) {
    const [x, z] = at(t, 1.7), y = ground(x, z), R = 1.75, top = y + 2.95, rim = y + 2.35;
    m.rod([x, y, z], [x, top, z], 0.035, 0.03, '#8d8a84', 6);
    for (let k = 0; k < 8; k++) {
      const p = (j: number, r: number, h: number): V3 => [x + Math.cos(j * 0.785) * r, h, z + Math.sin(j * 0.785) * r];
      m.poly([p(k + 1, R, rim), p(k, R, rim), [x, top, z]], k % 2 ? '#eeebe2' : '#e4e0d5', M.PLAIN); m.poly([p(k, R, rim), p(k + 1, R, rim), [x, top - 0.05, z]], '#cfcabf', M.PLAIN);
      m.poly([p(k + 1, R, rim - 0.14), p(k, R, rim - 0.14), p(k, R, rim), p(k + 1, R, rim)], '#e9e5db', M.PLAIN);
    }
    yield;
  }
  for (const [t, q, r] of [[1.6, 1.4, 0], [4.2, 1.5, 0.5], [5.8, 1.2, 0.2], [8.6, 1.4, 0.4], [3, 2.7, 0.9], [7.2, 2.8, 0.1]]) { const [x, z] = at(t, q); cafeTable(m, x, z, { top: '#3d3b3c', chairs: [r, r + 3.14], tone: '#4b4440', r: 0.38 }); b.discs.push([x, z, 0.55]); yield; }
  for (const t of [0.6, 2.4, 4.4, 6.3, 8.2, 9.9]) { const [x, z] = at(t, 0.62), y = ground(x, z); m.rod([x, y, z], [x, y + 0.42, z], 0.24, 0.3, '#4a4a4c', 8); spill(b, x, z, 1.05, [0.55, 0.62, 0.5], LEAF, 26, 0.32); b.discs.push([x, z, 0.35]); }
}

const at2 = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
/** A ribbed cylinder of a litter bin. */
function bin(b: Brush, x: number, z: number, c: string) {
  const m = b.chunks.at(x, z), y = ground(x, z);
  m.rod([x, y, z], [x, y + 1.02, z], 0.32, 0.34, c, 10); m.rod([x, y + 1.02, z], [x, y + 1.1, z], 0.37, 0.3, '#8d938c', 10);
  b.discs.push([x, z, 0.4]);
}
/** The dish-topped lamps that light the footpath. */
function lamp(b: Brush, x: number, z: number) {
  const m = b.chunks.at(x, z), y = ground(x, z), C = '#465750';
  m.rod([x, y, z], [x, y + 0.7, z], 0.09, 0.08, C, 7); m.rod([x, y + 0.7, z], [x, y + 3.1, z], 0.05, 0.045, C, 6);
  m.rod([x, y + 3.1, z], [x, y + 3.5, z], 0.06, 0.42, C, 10); m.rod([x, y + 3.5, z], [x, y + 3.56, z], 0.43, 0.4, '#e9e4d2', 10);
  b.discs.push([x, z, 0.14]);
}
/** Traffic lights on a grey pole, facing along `a`. */
function signal(b: Brush, x: number, z: number, ways: number[]) {
  const m = b.chunks.at(x, z), y = ground(x, z);
  m.rod([x, y, z], [x, y + 4, z], 0.075, 0.06, '#a9adab', 7);
  for (const a of ways) {
    const f = new Frame(x, y, z, Math.sin(a), -Math.cos(a));
    m.box(f, -0.24, 2.7, 0.1, 0.24, 3.95, 0.14, '#33353a'); m.box(f, -0.16, 2.78, 0.12, 0.16, 3.87, 0.3, '#2f3136');
    for (const [k, c] of [['0', '#6e3a37'], ['1', '#7a6636'], ['2', '#74c99b']]) m.rod(f.at(0, 3.68 - +k * 0.35, 0.3), f.at(0, 3.68 - +k * 0.35, 0.32), 0.12, 0.12, c, 9);
    m.poly(Array.from({ length: 9 }, (_, i): V3 => f.at(Math.cos(i * 0.698) * 0.12, 2.98 + Math.sin(i * 0.698) * 0.12, 0.325)), '#8fe0b2', M.PLAIN);
  }
  m.box(new Frame(x, y, z, 1, 0), -0.09, 0.95, -0.12, 0.09, 1.25, 0.12, '#e8c64a');
  b.discs.push([x, z, 0.16]);
}
function* furniture(b: Brush) {
  for (const [x, z] of [[-512.6, -124.6], [-532.6, -138.8], [-553.4, -154], [-609.8, -181.4], [-626.6, -185.3], [-672.6, -195.4], [-707.4, -202.8]]) lamp(b, ...kerb(x, z, 0.5));
  yield;
  // Bins in pairs, green and concrete.
  for (const [x, z] of [[-528.6, -136], [-560.8, -159.6], [-632.4, -186.6], [-689.6, -199.1], [-722.6, -206.2]]) { const [p, q] = kerb(x, z, 0.6); bin(b, p, q, '#4d7663'); bin(b, p - 1, q - (x < -580 ? 0.24 : 0.7), '#a8a294'); }
  yield;
  // Slatted benches with their backs to the road.
  for (const [x, z, a] of [[-564.4, -162.4, 2.18], [-713.8, -203.9, 1.78], [-606, -180.2, 1.8]]) { const [p, q] = kerb(x, z, 0.75), f = new Frame(p, 0, q, Math.sin(a), -Math.cos(a)); bench(b.chunks.at(p, q), p, q, a, 1.9, '#8a5a48', INK); b.segs.push([...at2(f, -0.95, 0), ...at2(f, 0.95, 0)]); }
  // Parking meters.
  for (const [x, z] of [[-519.4, -129.4], [-616.8, -183], [-664.6, -193.6]]) {
    const [p, q] = kerb(x, z, 0.45), m = b.chunks.at(p, q), f = new Frame(p, ground(p, q), q, Math.cos(x > -580 ? 0.61 : 0.22), Math.sin(x > -580 ? 0.61 : 0.22));
    m.box(f, -0.17, 0, -0.14, 0.17, 1.25, 0.14, '#a9b0b4'); m.box(f, -0.19, 1.25, -0.16, 0.19, 1.62, 0.16, '#c9d3d4'); m.box(f, -0.13, 1.33, 0.16, 0.13, 1.55, 0.175, '#d8d24e'); b.discs.push([p, q, 0.25]);
  }
  yield;
  // Parking plates.
  for (const [x, z, r] of [[-539.6, -143.6, 0.61], [-548.6, -150.2, 0.61], [-600.4, -178.8, 0.24], [-638.4, -187.9, 0.22], [-685.4, -198, 0.21], [-711.6, -203.6, 0.21]]) {
    const [p, q] = kerb(x, z, 0.35), m = b.chunks.at(p, q), y = postSign(m, p, q, 2.5);
    for (const s of [0, Math.PI]) { const f = new Frame(p, y, q, Math.cos(r + Math.PI / 2 + s), Math.sin(r + Math.PI / 2 + s)); m.box(f, -0.16, 2, 0.045, 0.16, 2.45, 0.06, '#f1efe6'); b.signs.add(f, 0, 2.04, 0.065, 0.28, 0.32, '2P', '#f1efe6', '#3f7d58', true); }
  }
  yield;
  // The lights at Montague Street: the corners on this side of it.
  signal(b, -727.9, -207.2, [0.21, 1.2]); signal(b, -722.3, -222.6, [3.35, -1.3]);
}
