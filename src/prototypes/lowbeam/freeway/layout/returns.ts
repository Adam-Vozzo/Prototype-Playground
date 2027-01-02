import { allLinks, backStation, reverseId } from './index.ts';
import { carriagewaySpacing } from './paired.ts';

// Shared, painted sections between the ends of the concrete median.
// Pairs are start and end metres on the outbound survey. Independent
// readings on the other bank would pull apart on the bends. These avoid
// piers, overhead signs, timing equipment, portals and the flying Ys.
const sections = [
  [0, 260, 360],
  [1, 577, 713],
  [2, 1258, 1342],
  [4, 635, 735, 1468, 1552, 3138, 3202, 4027, 4143],
  [5, 578, 642, 1282, 1418],
  [6, 352, 468, 1385, 1485, 2498, 2562],
  [7, 533, 617, 1108, 1272, 2120, 2220],
  [8, 472, 588, 1395, 1495, 2060, 2120],
  [9, 360, 460, 1015, 1065],
  [10, 358, 422, 935, 985],
  [11, 492, 608],
  [12, 475, 515, 1188, 1352, 2975, 3015],
  [13, 470, 530],
  [14, 680, 780],
  [16, 470, 550, 1750, 1850, 2448, 2612, 3697, 3833, 4432, 4548],
  [17, 658, 742, 1298, 1362, 1853, 1953, 3267, 3403, 4523, 4607],
  [18, 375, 485],
  [19, 715, 815],
  [20, 758, 822, 1343, 1507, 2240, 2340],
  [21, 1890, 1990, 2510, 2610, 3258, 3342, 3837, 3953],
  [22, 688, 772, 1323, 1487, 2085, 2185],
  [23, 475, 565, 1472, 1608, 2323, 2387, 3057, 3193],
  [24, 680, 780, 1523, 1587],
  [25, 598, 662, 1630, 1730, 2263, 2347, 3678, 3742],
  [26, 352, 468, 1343, 1407],
  [27, 418, 502, 1187, 1303],
  [29, 680, 780, 1352, 1468],
  [30, 573, 637],
  [31, 357, 473, 1158, 1242],
  [32, 568, 652, 1303, 1467, 3325, 3425, 4428, 4492, 5067, 5203],
  [33, 503, 667],
  [34, 680, 780, 1583, 1647, 2407, 2543],
  [35, 533, 597, 1942, 2078, 2803, 2887, 3763, 3927, 4820, 4920, 5808, 5872],
  [37, 643, 727, 2258, 2422, 3190, 3290, 4158, 4222],
  [39, 385, 485],
  [40, 698, 762, 1677, 1813, 2678, 2762, 3618, 3782, 4515, 4615],
  [41, 662, 798, 1603, 1687],
  [42, 368, 452, 1068, 1232],
  [43, 648, 812, 1540, 1640, 2428, 2492],
  [44, 590, 690, 1328, 1412, 2842, 2958, 4020, 4120],
  [45, 383, 447],
  [46, 352, 468],
  [47, 688, 772, 1283, 1447, 2205, 2305],
  [48, 507, 623, 1545, 1645, 2178, 2242, 2870, 2960],
  [49, 295, 395],
  [50, 1748, 1812, 2567, 2703, 3463, 3547],
  [51, 470, 520, 1278, 1362, 1852, 1968],
  [52, 593, 677, 2158, 2222, 3122, 3258],
  [53, 538, 702, 1787, 1923, 2618, 2702, 3508, 3672, 4340, 4440],
];

export type Opening = { start:number; end:number };
export const centreLine = carriagewaySpacing / 2;
export const returns = allLinks.map(():Opening[]=>[]);
for(const [id,...marks] of sections){
  const link=allLinks[id];
  for(let i=0;i<marks.length;i+=2){
    const start=marks[i],end=marks[i+1];
    returns[id].push({start,end});
    returns[reverseId(id)].unshift({start:backStation(link,end),end:backStation(link,start)});
  }
}

export function shared(id:number,s:number,margin=0){
  const list=returns[id];
  if(list)for(const cut of list)if(s>=cut.start+margin&&s<=cut.end-margin)return cut;
}

// The tapered steel nose protects the leading corner of a vehicle turning
// into the slot. Mirror the usable width at both ends, in either gear.
export function medianEdge(cut:Opening,s:number){
  const at=Math.min(s-cut.start,cut.end-s);
  return 4.8+Math.min(4,Math.max(0,at-2.35)*.83);
}
