import type { Corner, End, Junction, Station } from './alignment.ts';

export type Road = {
  from: End;
  to: End;
  name: string;
  code: string;
  district: string;
  via?: Corner[];
  hills?: Station[];
  tunnel?: [number, number];
  bridge?: [number, number];
};

// Junction centres are [east, south, clockwise degrees from east, height].
// A single tuple is shared by all roads meeting there. North is -Z.
const quayJoin: Junction = [0, 620, -90, 22];
const quayFork: Junction = [0, 0, -90, 18];
const foundryJoin: Junction = [-950, -940, -143, 19];
const millFork: Junction = [-1619, -1338, -157, 15];
const terminalFork: Junction = [-2300, -1540, -167, 12];
const bluffJoin: Junction = [-4260, -2090, 162, 25];
const westFork: Junction = [-5470, 100, 78, 12];
const saltJoin: Junction = [-4000, 1760, 8, 13];
const customsJoin: Junction = [-2480, 1980, 12, 24];
const customsFork: Junction = [-1090, 2070, -19, 15];
const marketJoin: Junction = [-142, 1245, -67, 21];
const channelJoin: Junction = [-2450, 598, -7, 41];
const channelFork: Junction = [-1600, 440, -12, 47];

const glassFork: Junction = [1280, -1670, -36, 28];
const crownJoin: Junction = [32, -1055, -47, 49];
const inletJoin: Junction = [962, -1615, -28, 38];
const beaconJoin: Junction = [1770, -2520, -65, 14];
const capeFork: Junction = [1950, -3370, -90, 20];
const zincFork: Junction = [-1779, -3966, 144, 32];
const dockJoin: Junction = [3180, -2130, 10, 21];
const dockFork: Junction = [4520, -1920, 5, 11];
const lanternJoin: Junction = [5850, -2510, 14, 31];
const straitFork: Junction = [7390, 880, 94, 24];
const basinJoin: Junction = [5000, 220, 96, 14];

const freightJoin: Junction = [4510, 1850, 155, 25];
const ferryJoin: Junction = [2750, 2150, -178, 14];
const hotelJoin: Junction = [2124, 2091, -170, 25];
const hotelFork: Junction = [1450, 1940, -164, 30];
const islandFork: Junction = [790, 915, -70, 10];
const spurFork: Junction = [2700, 280, -26, 46];
const breakwaterJoin: Junction = [6400, 3740, 118, 16];
const pierFork: Junction = [4690, 4730, 165, 27];
const flatsFork: Junction = [-750, 4710, -163, 23];
const marshFork: Junction = [-3872, 4801, -154, 18];
const longwaterFork: Junction = [2090, 3082, 16, 13];
const slipJoin: Junction = [3820, 3710, -86, 46];

// The side at an end is -1 for left, +1 for right, 0 for a full deck.
// Via points are tangent intersections (x, z, nominal bend radius).
// Array indices are persistent link IDs used by navigation and explored roads.
export const roads: Road[] = [
  // 0  Quay launch
  { from: [quayJoin, 0], to: [quayFork, 0], name: 'Quay Line', code: 'Q1', district: 'North Quay' },
  { from: [quayFork, -1, 355], to: [foundryJoin, 1, 315], name: 'Foundry', code: 'W2', district: 'Foundry Row' },
  { from: [quayFork, 1, 430], to: [glassFork, 0, 440], name: 'Glass Mile', code: 'E3', district: 'Glass Mile',
    via: [[425, -1110, 840]], hills: [[900, 10]], tunnel: [420, 1180] },

  // 3  Foundry Row and the west shore
  { from: [foundryJoin, 0, 385], to: [millFork, 0, 230], name: 'Furnace Road', code: 'W2', district: 'Foundry Row' },
  { from: [terminalFork, -1, 510], to: [customsJoin, -1, 310], name: 'Kiln Cut', code: 'W8', district: 'Foundry Row',
    via: [[-3560, -1340, 520], [-3650, -150, 670], [-3150, 715, 670], [-3060, 1540, 310]],
    hills: [[1230, 27], [2450, 8]], tunnel: [1890, 2900] },
  { from: [terminalFork, 1, 465], to: [bluffJoin, -1, 370], name: 'West Terminal', code: 'W2', district: 'West Terminal',
    via: [[-3450, -2230, 670]] },
  { from: [bluffJoin, 0, 450], to: [westFork, 0, 440], name: 'Signal Ridge', code: 'W2', district: 'West Terminal',
    via: [[-5330, -1610], [-5680, -760, 920]], hills: [[990, 48]], bridge: [555, 1370] },
  { from: [westFork, -1, 370], to: [channelJoin, -1, 265], name: 'High Channel', code: 'X5', district: 'High Channel',
    via: [[-5060, 1040, 460], [-4180, 1120, 710]],
    hills: [[910, 37], [2030, 52], [3200, 38]], bridge: [2420, 3310] },
  { from: [westFork, 1, 460], to: [saltJoin, -1, 335], name: 'Salt Market', code: 'W2', district: 'Salt Market',
    via: [[-5330, 1340, 610], [-4880, 1550]] },
  { from: [saltJoin, 0, 370], to: [customsJoin, 1, 360], name: 'Salt Road', code: 'W2', district: 'Salt Market' },
  { from: [customsJoin, 0, 470], to: [customsFork, 0, 355], name: 'Old Customs', code: 'W2', district: 'Salt Market' },
  { from: [customsFork, -1, 330], to: [marketJoin, 1, 255, 320], name: 'Quay Return', code: 'Q1', district: 'North Quay' },
  { from: [customsFork, 1, 350], to: [longwaterFork, 0, 545], name: 'Longwater', code: 'S6', district: 'Longwater',
    via: [[20, 1880], [1150, 2800, 960]], hills: [[1000, 8], [2340, 33]], bridge: [1970, 2970] },

  // 13  Northern headlands and the outer east docks
  { from: [glassFork, -1, 265, 335], to: [beaconJoin, 1, 245, 330], name: 'Cape Road', code: 'N4', district: 'Beacon Hill' },
  { from: [glassFork, 1, 355], to: [dockJoin, -1, 330], name: 'Tideway', code: 'E3', district: 'Glass Mile',
    via: [[2350, -2240, 990]], hills: [[915, 8]] },
  { from: [beaconJoin, 0, 305], to: [capeFork, 0, 245], name: 'Beacon Hill', code: 'N4', district: 'Beacon Hill' },
  { from: [capeFork, -1, 460], to: [zincFork, 0, 540], name: 'Cape Zinc', code: 'N4', district: 'Cape Zinc',
    via: [[1690, -4470, 640], [480, -4930, 880], [-710, -4750, 1160]],
    hills: [[1040, 8], [3100, 37], [4080, 26]], tunnel: [555, 1700], bridge: [2740, 3640] },
  { from: [capeFork, 1, 410], to: [lanternJoin, -1, 375], name: 'Tern Point', code: 'N6', district: 'Cape Zinc',
    via: [[2160, -4240, 405], [3090, -4500, 610], [4290, -2980, 740], [4890, -2820]],
    hills: [[950, 44], [2740, 13], [3640, 22]], tunnel: [2100, 3020] },
  { from: [dockJoin, 0, 375], to: [dockFork, 0, 405], name: 'East Cut', code: 'E3', district: 'Dry Docks' },
  { from: [dockFork, -1, 255, 335], to: [lanternJoin, 1, 260, 335], name: 'Lantern', code: 'E3', district: 'Lantern Strait',
    via: [[5370, -2440, 455]] },
  { from: [dockFork, 1, 375], to: [basinJoin, -1, 310], name: 'Dock Ramp', code: 'E7', district: 'Dry Docks',
    via: [[5500, -1570, 480], [5510, -990, 360], [5080, -510, 480]],
    hills: [[1050, 35]] },
  { from: [lanternJoin, 0, 545], to: [straitFork, 0, 510], name: 'Lantern Bridge', code: 'E3', district: 'Lantern Strait',
    via: [[7440, -2020, 770], [7780, -1030, 970], [7510, -300]],
    hills: [[1040, 55], [2450, 12]], bridge: [360, 1890] },
  { from: [straitFork, -1, 440], to: [breakwaterJoin, -1, 435], name: 'Breakwater', code: 'S6', district: 'Breakwater',
    via: [[7600, 1960, 670], [7320, 2560, 750], [6720, 3120]], hills: [[1170, 10], [2130, 24]] },
  { from: [straitFork, 1, 420], to: [freightJoin, -1, 365], name: 'Freight Loop', code: 'E3', district: 'Freight Basin',
    via: [[7020, 1950, 465], [6350, 2050, 540], [5440, 1660, 710]],
    hills: [[1030, 8], [2300, 17]], tunnel: [570, 1380] },

  // 24  Cross-channel runs and downtown returns
  { from: [channelFork, -1, 415], to: [crownJoin, -1, 340], name: 'North Flyover', code: 'X4', district: 'High Channel',
    via: [[-740, -30, 670]], hills: [[1260, 37]] },
  { from: [channelFork, 1, 440], to: [spurFork, 0, 370, 540], name: 'Channel Spur', code: 'X5', district: 'High Channel',
    via: [[810, 235, 1560]], hills: [[1600, 49], [2900, 31], [3910, 44]], bridge: [2620, 3580] },
  { from: [basinJoin, 0, 380], to: [freightJoin, 1, 320], name: 'Dock Basin', code: 'E7', district: 'Dry Docks',
    via: [[5160, 1280, 495]] },
  { from: [freightJoin, 0, 370], to: [ferryJoin, 1, 335], name: 'Ferry Road', code: 'E3', district: 'Freight Basin',
    via: [[3580, 2160, 830]] },
  { from: [ferryJoin, 0, 160], to: [hotelJoin, -1, 230, 350], name: 'Hotel Row', code: 'E3', district: 'Glass Mile' },
  { from: [hotelFork, -1, 365], to: [quayJoin, 1, 385], name: 'Quay Line', code: 'Q1', district: 'North Quay',
    via: [[505, 1830, 890], [110, 1450, 440]] },
  { from: [hotelFork, 1, 330, 480], to: [islandFork, 0, 340], name: 'Glass Return', code: 'E9', district: 'Glass Mile',
    via: [[690, 1470, 410]] },

  // 31  South shore
  { from: [breakwaterJoin, 0, 410], to: [pierFork, 0, 460], name: 'South Pier', code: 'S6', district: 'Breakwater',
    via: [[5860, 4420, 660]] },
  { from: [pierFork, -1, 530], to: [flatsFork, 0, 565], name: 'Tidal Flats', code: 'S6', district: 'Tide Flats',
    via: [[3620, 5360, 1010], [2340, 5630, 1290], [1360, 5190, 935], [420, 5080, 1240]],
    hills: [[1210, 9], [2610, 44], [4120, 13]], bridge: [1990, 3310] },
  { from: [pierFork, 1, 385], to: [slipJoin, 1, 285, 375], name: 'Ferry Flyover', code: 'S9', district: 'Longwater',
    via: [[3900, 4680, 390]], hills: [[1060, 41]] },
  { from: [flatsFork, -1, 430], to: [marshFork, 0, 365], name: 'Salt Marsh', code: 'S6', district: 'Tide Flats',
    via: [[-2260, 4660, 1230], [-3370, 5050, 730]], hills: [[1370, 38], [2790, 20]] },
  { from: [flatsFork, 1, 400], to: [foundryJoin, -1, 320], name: 'Customs Cut', code: 'S8', district: 'Salt Market',
    via: [[-1670, 4130, 575], [-1830, 3240, 600], [-1280, 2670, 675],
      [-660, 1600, 1140], [-470, 550, 790], [-500, -325, 620]],
    hills: [[1120, 9], [2290, 32], [3100, 51], [4350, 9], [5250, 12]], bridge: [870, 1790] },

  // 36  Foundry and Salt Market connections
  { from: [millFork, 1, 215, 360], to: [terminalFork, 0, 180, 350], name: 'Mill Hill', code: 'W2', district: 'Foundry Row' },
  { from: [millFork, -1, 230, 215], to: [marketJoin, -1, 245, 210], name: 'Market Slip', code: 'J1', district: 'Salt Market',
    via: [[-2190, -1450, 198], [-2220, -720, 430], [-2060, 110, 705],
      [-1980, 900, 465], [-1310, 1330, 455], [-660, 1475, 430]],
    hills: [[1810, 8], [3320, 42], [3950, 42]], tunnel: [1240, 1950] },
  { from: [marketJoin, 0, 215, 300], to: [quayJoin, -1, 225, 280], name: 'Basin Wall', code: 'Q1', district: 'North Quay' },
  { from: [channelJoin, 0, 275], to: [channelFork, 0, 260], name: 'Market Wharf', code: 'X5', district: 'High Channel' },

  // 40  Longwater and ferry junction
  { from: [longwaterFork, -1, 355], to: [breakwaterJoin, 1, 420], name: 'Outer Bar', code: 'S6', district: 'Longwater',
    via: [[4060, 3080, 1500], [5570, 2520, 990], [6490, 2720, 490]],
    hills: [[1300, 9], [2050, 10], [3490, 38]] },
  { from: [longwaterFork, 1, 325], to: [slipJoin, -1, 245, 275], name: 'Ferry Slip', code: 'S9', district: 'Longwater',
    via: [[2780, 3550, 530], [3220, 4060, 365], [3570, 4080, 225]], hills: [[1280, 25]] },
  { from: [slipJoin, 0, 345], to: [ferryJoin, -1, 285], name: 'Ferry Rise', code: 'S9', district: 'Longwater',
    via: [[3800, 3050, 805], [3430, 2380, 480]], hills: [[1110, 25]] },

  // 43  Cape Zinc and the north approach
  { from: [zincFork, 1, 325], to: [bluffJoin, 1, 415], name: 'West Bluff', code: 'N4', district: 'West Terminal',
    via: [[-3040, -2610, 690]], hills: [[690, 42], [2050, 13]] },
  { from: [zincFork, -1, 345], to: [inletJoin, -1, 270, 290], name: 'Zinc Inlet', code: 'N8', district: 'Beacon Hill',
    via: [[-2300, -3020, 460], [-1660, -2430, 700], [-340, -2360, 880],
      [260, -1840, 495], [535, -1600, 260]],
    hills: [[1250, 11], [2310, 32], [3380, 20]], bridge: [2010, 2750] },
  { from: [crownJoin, 0, 295], to: [inletJoin, 1, 255], name: 'Crown Rise', code: 'X4', district: 'Glass Mile' },
  { from: [inletJoin, 0, 265], to: [beaconJoin, -1, 290], name: 'Beacon Spur', code: 'X4', district: 'Beacon Hill' },

  // 47  Dry Docks, hotel front and the Crown ramps
  { from: [spurFork, -1, 425], to: [basinJoin, 1, 395], name: 'Dock Spur', code: 'X5', district: 'Dry Docks',
    via: [[3960, -575, 870], [4760, -600, 480]], hills: [[1150, 25]] },
  { from: [spurFork, 1, 270, 390], to: [hotelJoin, 1, 260, 305], name: 'Hotel Bend', code: 'J2', district: 'Glass Mile',
    via: [[3370, 130, 213], [3560, 650, 390], [2950, 1190, 385], [2840, 1990, 220]],
    hills: [[1290, 15], [2190, 34]] },
  { from: [hotelJoin, 0, 215], to: [hotelFork, 0, 230], name: 'Promenade', code: 'E3', district: 'Glass Mile' },
  { from: [islandFork, 1, 290, 410], to: [dockJoin, 1, 335], name: 'Island Tunnel', code: 'E9', district: 'Glass Mile',
    via: [[1970, -55, 1020], [2150, -1250, 790], [2390, -2110, 470]],
    // Stay high through the fork. The descending lanes meet before the
    // south ventilation plant. Mean sea level is -8 m. At the sump the
    // asphalt is 14 m below that, with 6.47 m of cover above the crown.
    hills: [[482, 5.0, .19], [1026, -22, .15], [1118, -21.73],
      [1662, 2.2, .16], [2570, 26]], tunnel: [690, 1484] },
  { from: [islandFork, -1, 265, 200], to: [crownJoin, 1, 245, 189], name: 'Crown Ramp', code: 'J3', district: 'North Quay',
    via: [[895, 260, 370], [575, -130, 360], [70, -290, 470], [-150, -620, 213]],
    hills: [[660, 13], [1460, 38]] },

  // 52  Marsh routes
  { from: [marshFork, -1, 365], to: [saltJoin, 1, 315], name: 'Marsh Tunnel', code: 'S6', district: 'Tide Flats',
    via: [[-4840, 4320, 880], [-5230, 3190, 790], [-4970, 2070, 585]],
    hills: [[1390, 8], [2710, 36]], tunnel: [800, 1980] },
  { from: [marshFork, 1, 345], to: [channelJoin, 1, 275, 325], name: 'Canal Road', code: 'S5', district: 'Salt Market',
    via: [[-4420, 4090, 430], [-3930, 3290, 515], [-3410, 3010, 420],
      [-3340, 1790, 740], [-3020, 880, 440]], hills: [[1180, 8], [2940, 48], [4210, 40]],
    bridge: [920, 1720] },
];
