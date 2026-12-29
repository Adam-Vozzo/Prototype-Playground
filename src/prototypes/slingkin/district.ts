import { campaign, journey, type Course } from './course';
import { animated, breeze, building, cottage, type Scenery } from './scenery';
import { Volume } from './volume';
import { zones } from './zones';

// The story travels from the local landmark to the workshops, through
// the village and up to a lookout. Bonus routes visit the same districts.
const stages = new Map(journey.map((course, id) => {
  const story = campaign.indexOf(id);
  return [course.name, (story < 0 ? id : story) % 4];
}));
export const district = (course: Course) => stages.get(course.name) ?? 0;

const black = 0, dark = 0x292929, slate = 0x515151, stone = 0x909090, silver = 0xcacaca, white = 0xffffff;
const sides = [-1, 1];
type Draw = (v: Volume, tint: number, step: number) => void;

function plinth(v: Volume, x = 7, z = 5) {
  v.box(-x, -2, -z, x, 0, z, slate);
  v.box(-x, 1, -z, x, 1, z, stone);
  v.box(1 - x, 2, 1 - z, x - 1, 2, z - 1, dark);
}

function pennant(v: Volume, x: number, y: number, tint: number, bend: number) {
  v.box(x, y, 0, x, y + 8, 0, white);
  v.box(x + 1, y + 5, 0, x + 3, y + 8, 0, tint);
  v.box(x + 4, y + 5 + bend, 0, x + 6, y + 8 + bend, 0, tint);
  v.box(x + 7, y + 6 + bend, 0, x + 7, y + 7 + bend, 0, tint);
}

function roof(v: Volume, y: number, r: number, cap: number) {
  for (let i = 0; i < r; i++) {
    const w = r - i;
    v.box(-w, y + i, -w, w, y + i, w, i === 0 ? black : i === 1 ? silver : cap);
  }
  v.dot(0, y + r, 0, white);
}

// A working wheel. Sample each spoke in its rotated coordinates to keep
// the timber attached to the swept rim and axle even on a diagonal.
const watermill: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-6, 3, -5, 6, 13, 2, white);
  v.box(-7, 7, -6, 7, 8, 2, slate);
  for (const x of [-6, 6]) v.box(x, 10, -3, x, 12, -1, black);
  for (let y = 0; y < 7; y++) v.box(-8, 14 + y, y - 7, 8, 14 + y, 4 - y, y === 0 ? black : dark);
  v.box(-7, 19, -2, 7, 20, -1, stone);
  v.box(-1, 8, 3, 1, 10, 7, dark);
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) {
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x) * 4 + step * Math.PI / 8;
    const spoke = Math.abs(Math.sin(a)) * r < 3.35;
    if (r >= 6 && r <= 8.25) v.box(x, 9 + y, 4, x, 9 + y, 6, spoke ? white : slate);
    if (spoke && r < 7) v.box(x, 9 + y, 5, x, 9 + y, 6, stone);
  }
  v.box(-2, 7, 7, 2, 11, 7, dark);
  v.box(-1, 8, 8, 1, 10, 8, tint);
};

function crystal(v: Volume, x: number, y: number, z: number, r: number, h: number, tint: number, step: number) {
  for (let j = 0; j <= h; j++) {
    const w = Math.min(r, Math.ceil((h - j) * .48));
    v.disc(x, y + j, z, w, j > h - 5 ? white : j > 4 ? silver : stone);
    v.box(x, y + j, z + w, x, y + j, z + w, j === h - step - 3 ? white : j > 2 && j < h - 2 ? tint : slate);
  }
}

const prisms: Draw = (v, tint, step) => {
  plinth(v);
  crystal(v, -2, 3, -2, 4, 24, tint, step);
  crystal(v, 5, 3, 1, 3, 15, tint, step);
  crystal(v, -4, 3, 3, 3, 9, tint, step);
};

const anvil: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-5, 3, -4, 5, 5, 4, silver);
  v.box(-3, 6, -3, 3, 8, 3, slate);
  v.box(-6, 9, -3, 6, 11, 3, dark);
  v.box(-6, 12, -3, 6, 12, 3, tint);
  for (let i = 0; i <= 4; i++) v.box(-7 - i, 10 + Math.floor(i / 2), -2, -7 - i, 12, 2, stone);
  v.box(5, 2, -4, 7, 24, -1, dark);
  v.box(-3, 22, -4, 7, 24, 1, stone);
  v.box(-1, 16 + step, -2, 1, 24, 0, white);
  v.box(-4, 13 + step, -3, 3, 17 + step, 2, silver);
  v.box(-4, 13 + step, -3, 3, 14 + step, 2, slate);
  v.box(-1, 15 + step, 2, 0, 16 + step, 2, black);
};

const icehouse: Draw = (v, tint, step) => {
  for (let i = -2; i < 14; i++) {
    const r = i < 5 ? 8 : Math.sqrt(81 - (i - 4) ** 2);
    v.disc(0, i, 0, r, i < 1 ? slate : i % 4 === 1 ? silver : white);
  }
  v.box(-4, 1, 5, 4, 5, 9, silver);
  v.box(-3, 5, 5, 3, 7, 9, white);
  v.box(-2, 1, 9, 2, 5, 9, black);
  v.box(-1, 6, 9, 1, 6, 9, black);
  v.box(7, 3, -2, 8, 5, 2, tint);
  pennant(v, 0, 12, tint, step);
};

const lookout: Draw = (v, tint, step) => {
  plinth(v);
  for (const x of [-4, 4]) for (const z of [-4, 4]) v.box(x - 1, 2, z - 1, x + 1, 19, z + 1, stone);
  for (let i = 0; i <= 11; i++) {
    const j = Math.round(i * .73);
    for (const s of sides) {
      v.box(s * (j - 4), i + 3, 4, s * (j - 4), i + 5, 5, white);
      v.box(4, i + 3, s * (j - 4), 5, i + 5, s * (j - 4), white);
    }
  }
  v.box(-7, 15, -7, 7, 16, 7, dark);
  v.box(-6, 17, -6, 6, 18, 6, white);
  for (const x of [-4, 4]) for (const z of [-4, 4]) v.box(x, 19, z, x, 23, z, silver);
  roof(v, 23, 7, dark);
  pennant(v, 0, 30, tint, step);
};

const clock: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-5, 2, -4, 5, 21, 4, slate);
  for (const x of [-4, 0, 4]) v.box(x - 1, 3, 4, x + 1, 10, 4, dark);
  v.box(-7, 11, -5, 7, 23, 5, dark);
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) {
    const d = x * x + y * y;
    if (d <= 38) v.dot(x, 17 + y, 6, d > 27 ? tint : white);
  }
  v.box(-3, 17, 7, 0, 17, 7, black);
  for (let i = 0; i <= 4; i++) {
    const a = step * Math.PI / 4;
    v.dot(Math.round(i * Math.sin(a)), 17 + Math.round(i * Math.cos(a)), 7, black);
  }
  roof(v, 24, 8, slate);
};

const lantern: Draw = (v, tint, step) => {
  plinth(v);
  for (const x of [-6, 6]) v.box(x - 1, 1, -1, x + 1, 26, 1, white);
  v.box(-10, 23, -2, 10, 24, 2, slate);
  v.box(-7, 25, -1, 7, 26, 1, dark);
  v.box(-1, 19, -1, 1, 23, 1, stone);
  for (let i = -7; i <= 7; i++) {
    const r = Math.min(5, 10 - Math.abs(i));
    v.disc(step, 13 + i, 0, r, Math.abs(i) > 5 ? dark : i % 3 ? silver : stone);
    if (Math.abs(i) <= 5) v.box(step - 1, 13 + i, r, step + 1, 13 + i, r, tint);
  }
  v.box(step, 3, 0, step, 5, 0, tint);
};

const postbox: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-2, 2, -2, 2, 13, 2, dark);
  v.box(-4, 12, -4, 4, 13, 4, stone);
  v.box(-8, 14, -3, 8, 24, 3, white);
  v.box(-7, 15, 4, 7, 23, 4, silver);
  for (let x = -7; x <= 7; x++) {
    const y = 18 + Math.round(Math.abs(x) * .67);
    v.box(x, y - 1, 4, x, y, 4, dark);
    v.box(x, y + 1, 4, x, 23, 4, white);
  }
  v.box(-1, 17, 5, 1, 19, 5, tint);
  pennant(v, 0, 25, tint, step);
};

const flower: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-5, 3, -5, 5, 9, 5, silver);
  v.box(-6, 9, -6, 6, 11, 6, white);
  v.box(-5, 11, -5, 5, 11, 5, dark);
  v.box(-1, 12, -1, 1, 23, 1, slate);
  for (const side of sides) {
    for (let i = 0; i < 6; i++) v.disc((i + 1) * side, i + 13, 0, i < 2 || i > 4 ? 1 : 2, stone);
  }
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const d = Math.hypot(i, j);
    if (d < 6.4 + Math.cos(Math.atan2(j, i) * 6)) v.box(i + step, 24 + j, 0, i + step, 24 + j, 1, white);
    if (d < 3.6) v.box(i + step, 24 + j, 2, i + step, 24 + j, 3, tint);
  }
};

const crane: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-6, 3, -4, 0, 7, 4, white);
  v.box(-5, 8, -2, -2, 25, 2, stone);
  for (let i = 0; i < 11; i++) v.box(i - 4, 12 + i, -1, i - 2, 13 + i, 1, slate);
  v.box(-9, 23, -2, 10, 25, 2, white);
  v.box(-9, 18, -2, -6, 22, 2, dark);
  v.box(7, 12 + step, 0, 7, 22, 0, silver);
  v.box(4, 7 + step, -2, 10, 12 + step, 2, dark);
  for (const x of [5, 9]) v.box(x, 7 + step, -2, x, 12 + step, 2, tint);
};

const nest: Draw = (v, tint, step) => {
  plinth(v);
  v.box(-2, 2, -2, 2, 14, 2, slate);
  v.box(-7, 12, -5, 7, 13, 7, dark);
  v.box(-5, 14, -4, 5, 21, 4, white);
  v.box(-2, 16, 4, 2, 18, 4, black);
  v.box(-1, 15, 4, 1, 19, 4, black);
  v.box(-1, 14, 4, 1, 14, 8, stone);
  roof(v, 22, 7, dark);
  pennant(v, 0, 29, tint, step);
};


// Local traders set out their goods outside under a striped awning.
function shop(zone: number, small: boolean) {
  const tint = zones[zone].rgb;
  return animated((v, step) => {
    const r = small ? 5 : 7;
    plinth(v, r, 5);
    v.box(-r, 3, -4, r, 11, 1, dark);
    v.box(-r, 3, 1, r, 4, 5, silver);
    for (const side of sides) {
      const x = side * (r - 1);
      v.box(x, 3, -3, x, 12, -2, stone);
      v.box(x, 3, 4, x, 12, 5, white);
      v.box(x, 7, 6, x, 9, 6, tint);
    }
    for (let i = 0; i <= 5; i++) {
      const h = 15 - i;
      for (let x = -r - 1; x <= r + 1; x++) {
        const colour = Math.floor((x + r + 1) / 3) % 2 ? white : slate;
        v.box(x, h, i * 2 - 5, x, h + 1, i * 2 - 3, colour);
        if (i === 5) v.box(x, h - 1 + step, 7, x, h, 7, colour);
      }
    }
    for (let x = 3 - r; x <= r - 3; x += 3) {
      v.box(x - 1, 5, 2, x, 6, 4, x === 0 ? white : stone);
      v.dot(x, 7, 3, tint);
    }
    if (!small) {
      v.box(-5, 15, -5, 5, 18, -2, stone);
      v.box(-4, 16, -2, 4, 17, -2, dark);
      v.box(-2, 16, -2, 2, 17, -2, tint);
      if (zone === 4) {
        v.box(0, 18, -2, 0, 18, 0, stone);
        pennant(v, 0, 19, tint, step);
      }
      if (zone === 9) for (const x of [-6, 6]) {
        v.box(x, 17, -4, x, 22, -4, silver);
        v.disc(x, 22, -4, 2, dark);
        for (let i = 0; i < 5; i++) v.disc(x, 23 + i, -4, i === 4 ? 1 : 2, i === 4 ? dark : tint);
      }
      if (zone === 7 || zone === 11) {
        const fruit = zone === 11;
        for (let i = 0; i < 8; i++) {
          const r = fruit ? [2, 3, 4, 4, 4, 4, 3, 2][i] : Math.min(5, 8 - i);
          v.disc(0, i + 19, -3, r, fruit ? 0xffda22 : i % 3 ? stone : tint);
        }
        if (fruit) {
          v.box(0, 27, -3, 0, 29, -3, slate);
          v.box(1, 28, -4, 3, 29, -2, tint);
        }
      }
    }
  }, breeze);
}

// The double arches carry different loads. Open columns frame a bell,
// a gleaming prism, a glowing boiler or the lanterns above the harbour.
function hall(zone: number) {
  const tint = zones[zone].rgb, fire = zones[zone].hazard === 'lava';
  const v = animated((v, step) => {
    plinth(v);
    for (const x of [-6, 0, 6]) {
      v.box(x - 1, 2, -3, x + 1, 14, 3, white);
      v.box(x - 1, 3, -4, x + 1, 5, 4, slate);
      v.box(x - 2, 12, -4, x + 2, 14, 4, stone);
    }
    v.box(-8, 15, -4, 8, 17, 4, dark);
    for (const x of [-3, 3]) {
      v.box(x, 7, 0, x, 14, 0, silver);
      v.box(x - 1, 8, -1, x + 1, 10, 1, stone);
      v.box(x - 1, 7, step - 1, x + 1, 8, step + 1, tint);
    }
    if (fire) {
      for (const x of [-4, 4]) for (let i = 0; i < 13; i++) {
        const rim = i === 11 || i === 0;
        v.disc(x, 18 + i, 0, rim ? 4 : 3, rim ? white : i % 5 === 3 ? tint : slate);
      }
    } else if (zone === 1) {
      crystal(v, 0, 18, 0, 4, 13, tint, step);
    } else if (zone === 8) {
      v.box(-1, 18, -1, 1, 21, 1, slate);
      for (let i = 0; i <= 5; i++) v.disc(0, 22 + i, 0, 2, i === 5 ? dark : tint);
      for (const x of sides) for (const z of sides) {
        for (let i = 1; i < 7; i++) v.disc(i * x, 18 + i, i * z, i === 6 ? 1 : 2, i < 3 ? silver : white);
      }
    } else {
      roof(v, 18, 8, slate);
      pennant(v, 0, 26, tint, step);
    }
  }, breeze);
  if (fire) v.vents = [[-4, 31, 0, 'smoke'], [4, 31, 0, 'smoke']];
  return v;
}

function beacon(zone: number) {
  const tint = zones[zone].rgb;
  const fire = zone === 2 || zone === 10;
  const v = animated((v, step) => {
    plinth(v, 6, 6);
    for (let y = 2; y < 23; y++) {
      const belt = y === 19 || y === 2 || y === 9;
      v.disc(0, y, 0, belt ? 7 : 6, belt ? stone : y < 20 ? dark : silver);
    }
    for (const s of sides) {
      v.box(-1, 5, s * 6, 1, 8, s * 6, white);
      v.box(s * 6, 5, -1, s * 6, 8, 1, white);
      for (const t of sides) v.box(s * 4 - 1, 4, t * 4 - 1, s * 4 + 1, 21, t * 4 + 1, slate);
    }
    if (zone === 1 || zone === 3) {
      crystal(v, 0, 23, 0, 5, 16, tint, step);
      if (zone === 3) for (const side of sides) crystal(v, side * 5, 23, 2, 2, 9, tint, step);
    } else if (zone === 4) {
      for (const x of [-3, 3]) for (const z of [-3, 3]) v.box(x, 23, z, x, 28, z, silver);
      for (let y = 0; y < 15; y++) {
        const r = Math.round(Math.sqrt(58 - (y - 7) ** 2));
        for (let x = -r; x <= r; x++) {
          const z = Math.round(Math.sqrt(r * r - x * x));
          v.box(x, 27 + y, -z, x, 27 + y, z, y === 6 + step ? tint : Math.abs(x) < 3 ? white : stone);
        }
      }
    } else if (zone === 5 || zone === 6) {
      for (const x of [-5, 5]) v.box(x, 22, 0, x, 34, 0, white);
      v.box(-7, 33, -1, 7, 34, 1, stone);
      v.box(0, 31, 0, 0, 32, 0, white);
      if (zone === 5) {
        for (let i = 0; i < 6; i++) v.disc(step, 26 + i, 0, i === 0 ? 4 : 3, i === 0 ? tint : silver);
        v.box(step, 24, -1, step, 25, 1, tint);
      } else {
        crystal(v, step, 24, 0, 3, 7, tint, step);
        v.box(-3, 35, -1, 3, 36, 1, tint);
      }
    } else if (zone === 7) {
      for (let i = 0; i <= 12; i++) v.disc(0, 23 + i, 0, Math.min(7, 13 - i),
        i === 7 + step ? tint : i % 4 === 0 ? dark : silver);
      v.box(-1, 23, 7, 1, 26, 7, dark);
    } else if (fire) {
      for (let j = 0; j <= 12; j++) {
        const x = Math.round(Math.sin(j * .61) * 2);
        v.disc(x, 23 + j, 0, Math.min(4, Math.ceil((12 - j) * .51)), tint);
        if (j < 6 + step) v.disc(x, 23 + j, 3, (8 - j) / 3, white);
      }
      if (zone === 10) for (const s of sides) crystal(v, 5 * s, 21, 3, 2, 9, tint, step);
    } else {
      v.disc(0, 23, 0, 8, slate);
      v.disc(0, 24, 0, 8, white);
      for (const x of [-4, 4]) for (const z of [-4, 4]) v.box(x, 25, z, x, 30, z, black);
      v.disc(0, 25, 0, 4, dark);
      for (let y = 26; y <= 30; y++) v.disc(0, y, 0, 3, y === 28 + step ? white : tint);
      roof(v, 31, 7, dark);
      if (zone === 8) pennant(v, 0, 38, tint, step);
      if (zone === 9) {
        roof(v, 16, 9, slate);
        for (const s of sides) {
          v.box(s * 8, 10, 0, s * 8, 16, 0, dark);
          v.box(s * 8 - 1, 8, -1, s * 8 + 1, 12, 1, tint);
        }
      }
    }
  }, breeze);
  if (fire) v.vents = [[0, 35, 0, 'spark']];
  return v;
}

function works(zone: number): Scenery {
  const draw = [watermill, prisms, anvil, icehouse, lookout, clock, postbox, flower, crane, lantern, prisms, nest][zone];
  const frame = draw === watermill ? (t: number) => Math.floor(t * 6) % 8 :
    draw === prisms ? (t: number) => Math.floor(t * 3) % 8 :
    draw === clock ? (t: number) => Math.floor(t * 1.5) % 8 :
    draw === anvil || draw === crane ? (t: number) => Math.round(2 - 2 * Math.cos(t * 3)) : breeze;
  const v = animated((v, step) => draw(v, zones[zone].rgb, step), frame);
  if (zone === 2) v.vents = [[-2, 13, 4, 'spark']];
  if (zone === 7) v.vents = [[0, 24, 4, 'petal']];
  if (zone === 10) v.vents = [[-1, 24, -2, 'spark']];
  return v;
}

export function architecture(course: Course) {
  const zone = Math.floor(course.world / 4);
  const part = district(course);
  if (course.name === 'Home at Last') return { main: building(zone, true), house: cottage(), mill: false };
  if (part === 1) return { main: works(zone), house: shop(zone, true), mill: false };
  if (part === 2) {
    const main = [0, 4, 7, 9, 11].includes(zone) ? shop(zone, false) : hall(zone);
    return { main, house: cottage(), mill: false };
  }
  if (part === 3) {
    return { main: beacon(zone), house: shop(zone, true), mill: false };
  }
  return { main: building(zone), house: cottage(), mill: !zone };
}
