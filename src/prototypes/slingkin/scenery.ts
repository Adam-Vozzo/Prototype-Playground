import { Volume } from './volume';
import { zones } from './zones';

// The same material covers an entire course of masonry or a roof slope.
// Value changes on adjacent faces come from the direction of the light.
const ink = 0x000000, coal = 0x242424, slate = 0x4c4c4c, stone = 0x999999, white = 0xffffff;

export type Scenery = Volume & {
  pose?: (time: number) => Volume;
  vents?: [x: number, y: number, z: number, kind: 'smoke' | 'spark' | 'honey' | 'petal'][];
};

// Keep the resting model for collision and the atlas. Build just the poses
// seen on screen, then share them (and their projections) across placements.
export function animated(draw: (v: Volume, step: number) => void, frame: (time: number) => number): Scenery {
  const base: Scenery = new Volume();
  draw(base, 0);
  const poses = new Map<number, Volume>([[0, base]]);
  base.pose = t => {
    const step = frame(t);
    let v = poses.get(step);
    if (!v) {
      v = new Volume();
      draw(v, step);
      poses.set(step, v);
    }
    return v;
  };
  return base;
}

// A gust travels down the bank with a lull before the next one.
export const breeze = (t: number) => Math.round(Math.sin(2.9 * t) * (.65 + .35 * Math.sin(1.18 * t)));

// Square sections with the corners knocked off. Recesses have a back wall
// and an open reveal so windows and doors read from oblique angles.
function tower(v: Volume, y: number, r: number, colour: number, door = 0, window = false) {
  for (let z = -r; z <= r; z++) {
    const w = Math.min(r, 2 * r - (r < 4 ? 1 : 2) - Math.abs(z));
    for (let x = -w; x <= w; x++) {
      const opening = door && Math.abs(x) <= door && z > 0;
      const slot = window && (Math.abs(z) <= 1 || Math.abs(x) <= 1);
      if ((opening || slot) && Math.max(Math.abs(x), Math.abs(z)) === r) continue;
      v.dot(x, y, z, opening || slot ? ink : colour);
    }
  }
}

function windmill(v: Volume, accent: number, lift: number) {
  for (let y = -2; y <= 1; y++) tower(v, y, 7, slate);
  for (let y = 2; y <= 8; y++) tower(v, y, 6, white, y <= 6 ? 2 : y === 7 ? 1 : 0, y >= 4 && y <= 6);
  v.box(-3, 1, 6, 3, 1, 8, stone);
  v.box(-3, 0, 8, 3, 0, 9, slate);
  for (let y = 9; y <= 16; y++) tower(v, y, 5, slate, 0, y >= 11 && y <= 13);
  for (let y = 17; y <= 23; y++) {
    const r = y < 19 ? 7 : 25 - y;
    tower(v, y, r, y === 17 ? ink : coal);
  }
  v.box(-1, 15, 5, 1, 17, 8, slate);
  v.box(0, 24, 0, 0, 27, 0, white);
  v.box(1, 26, 0, 2, 27, 0, accent);
  v.box(3, 26 + lift, 0, 4, 27 + lift, 0, accent);
  v.dot(5, 27 + lift, 0, accent);
}

// Map the lattice into the rotating plane. Rounding individual rotated
// voxels would open gaps in the sails as the blades turn.
export function millSails(frame: number) {
  const v = new Volume();
  const angle = .54 + (frame % 16) * Math.PI / 32;
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let x = -13; x <= 13; x++) for (let y = -13; y <= 13; y++) {
    const a = x * c + y * s, b = y * c - x * s;
    const horizontal = Math.abs(a) >= Math.abs(b);
    const r = Math.max(Math.abs(a), Math.abs(b));
    const side = horizontal ? b * Math.sign(a) : -a * Math.sign(b);
    if (x * x + y * y > 13 * 13) continue;
    const arm = r <= 5 && Math.abs(side) <= 1.35;
    const blade = r > 5 && side >= -1 && side < 3;
    const backing = r > 4.5 && side >= -2.2 && side < 4;
    if (!arm && !backing) continue;
    v.dot(x, y + 16, 9, ink);
    if (arm || blade) v.dot(x, y + 16, 10, blade ? white : stone);
  }
  v.box(-2, 14, 9, 2, 18, 10, ink);
  v.box(-1, 15, 10, 1, 17, 10, zones[0].rgb);
  return v;
}

export function cottage() {
  const v: Scenery = new Volume();
  v.vents = [[-5, 16, -2, 'smoke']];
  v.box(-7, -2, -5, 7, 0, 5, slate);
  v.box(-6, 1, -4, 6, 7, 4, white);
  v.box(-2, 1, 4, 2, 5, 4, ink);
  v.box(-1, 6, 4, 1, 6, 4, ink);
  for (const side of [-1, 1]) {
    const x = side * 7;
    v.box(x, 1, -4, x, 7, 4, white);
    v.box(x, 3, -1, x, 5, 1, ink);
    v.box(side * 5 - 2, 1, 5, side * 5 + 2, 7, 5, white);
  }
  v.dot(-2, 6, 5, white);
  v.dot(2, 6, 5, white);
  v.box(-2, 7, 5, 2, 7, 5, white);
  v.box(-7, 1, -5, 7, 7, -5, white);
  for (let y = 8; y <= 13; y++) {
    const r = 14 - y;
    v.box(-8, y, -r, 8, y, r, coal);
    if (r > 1) v.box(-7, y, 1 - r, 7, y, r - 1, white);
  }
  v.box(-6, 10, -3, -4, 14, -1, slate);
  v.box(-6, 15, -3, -4, 15, -1, ink);
  return v;
}

function pine(v: Volume, variant: number, snowy: boolean) {
  v.box(-1, -2, -1, 1, 4, 1, coal);
  const tiers = [
    [4, 4, 3, 2, 3, 3, 2, 1, 2, 2, 1, 1, 0],
    [3, 3, 2, 1, 3, 3, 2, 1, 2, 2, 1, 1, 1, 0],
    [4, 4, 3, 3, 2, 3, 3, 2, 2, 1, 0],
  ][variant];
  for (const [i, r] of tiers.entries()) {
    const tip = i === tiers.length - 1;
    const cap = snowy && i > 0 && tiers[i - 1] >= r;
    const rim = i === 0 || tiers[i - 1] < r;
    const material = cap || tip ? white : rim ? ink : r <= 1 ? stone : slate;
    if (r === 0) v.dot(0, i + 3, 0, material);
    else if (r === 1) v.box(-1, i + 3, -1, 1, i + 3, 1, material);
    else tower(v, i + 3, r, material);
  }
}

function observatory(v: Volume, accent: number, step: number) {
  for (let y = -2; y <= 10; y++) {
    const sill = y <= 0 || y >= 9;
    tower(v, y, sill ? 8 : 7, sill ? slate : white, 0, y >= 3 && y <= 6);
  }
  // The lens and barrel share a tilted axis. Test each block in barrel
  // coordinates to keep the end cap perpendicular even in a side view.
  for (const [i, r] of [7, 7, 7, 6, 6, 5, 4, 2].entries()) {
    v.disc(0, 11 + i, 0, r, i === 0 ? ink : coal);
  }
  for (let x = 0; x <= 17; x++) for (let y = -3; y <= 17; y++) {
    const along = x + y, radial = x - y;
    if (along < 0 || along > 25) continue;
    const ring = along >= 20, mount = along < 8;
    const r = ring ? 5 : mount ? 4 : 3;
    for (let z = -5; z <= 5; z++) {
      const d = z * z + radial * radial / 2;
      if (d > r * r + 1) continue;
      const lens = along === 25 && d < 15;
      const body = ring || mount ? white : along < 10 || along > 17 ? ink : stone;
      const glass = z === step - 3 ? white : accent;
      v.dot(x, 15 + y, z, lens ? d <= 6 ? glass : ink : body);
    }
  }
}

function kilns(v: Volume, accent: number, step: number) {
  v.box(-7, -2, -6, 7, 0, 6, ink);
  v.box(-7, 1, -6, 7, 10, 5, slate);
  v.box(-8, 10, -7, 8, 11, 7, white);
  // A dark firebox, set back into a masonry arch.
  v.box(-4, 1, 5, 4, 7, 5, ink);
  for (const side of [-1, 1]) {
    v.box(side * 5 - 1, 1, 6, side * 5 + 1, 6, 7, white);
    v.box(side * 3 - 1, 6, 6, side * 3 + 1, 7, 7, white);
    v.box(side * 8, 3, -3, side * 8, 6, 2, ink);
  }
  v.box(-3, 7, 6, 3, 8, 7, white);
  v.box(-3, 1, 5, 3, 2, 5, accent);
  v.box(-2, 3, 5, -1, 4 + step, 5, accent);
  v.box(1, 3, 5, 2, 5 - step, 5, accent);
  v.box(-1, 1, 5, 1, 2, 5, 0xffda22);
  for (const [x, z, h] of [[-4, -1, 24], [3, 1, 20]]) {
    v.box(x - 2, 12, z - 2, x + 2, h - 2, z + 2, coal);
    v.box(x - 3, h - 1, z - 3, x + 3, h, z + 3, white);
    v.box(x - 1, h, z - 1, x + 1, h, z + 1, ink);
  }
}

function lighthouse(v: Volume, accent: number, step: number) {
  for (let y = -2; y < 16; y++) {
    const r = y <= 0 ? 7 : 6 - Math.floor(y / 6);
    const stripe = y >= 5 && y < 9;
    tower(v, y, r, y <= 0 ? slate : stripe ? ink : white, y > 0 && y < 5 ? 1 : 0);
  }
  v.disc(0, 16, 0, 6, slate);
  v.disc(0, 17, 0, 6, white);
  v.box(-2, 18, -2, 2, 21, 2, accent);
  // Sweep a bright segment around the four panes, inside the cage.
  const x = Math.round(2 * Math.sin(step * Math.PI / 4)), z = Math.round(2 * Math.cos(step * Math.PI / 4));
  v.box(Math.max(-2, x - 1), 18, Math.max(-2, z - 1), Math.min(2, x + 1), 21, Math.min(2, z + 1), white);
  for (const x of [-3, 3]) for (const z of [-3, 3]) v.box(x, 18, z, x, 21, z, coal);
  for (const [i, r] of [5, 4, 3, 1].entries()) v.disc(0, 22 + i, 0, r, i ? coal : ink);
  v.dot(0, 26, 0, white);
}

function kiteMast(v: Volume, accent: number, lift: number) {
  v.box(-7, -2, -5, 7, 0, 5, coal);
  v.box(-6, 1, -4, 6, 2, 4, stone);
  v.box(-4, 3, -3, 4, 5, 3, coal);
  v.box(-1, 6, -1, 1, 26, 1, white);
  v.box(-9, 24, -1, 9, 25, 1, slate);
  // Fold the sail over the spar. Its two tails stream off to the side.
  for (let y = 12; y <= 32; y++) {
    const w = Math.round((y < 25 ? y - 12 : 32 - y) * (y < 25 ? .73 : 1.31));
    for (let x = -w; x <= w; x++) {
      const z = 4 - Math.floor(Math.abs(x) / 3);
      v.box(x, y, z - 1, x, y, z, (x < 0) === (y < 25) ? white : stone);
    }
  }
  v.box(-1, 9, 3, 1, 12, 4, accent);
  v.box(1, 8, 3, 4, 9, 4, accent);
  v.box(4, 6, 3, 6, 8, 4, accent);
  v.box(7, 6 + lift, 3, 8, 8 + lift, 4, accent);
  v.box(8, 7 + lift, 3, 10, 8 + lift, 4, accent);
  v.box(2, 10, 2, 7, 10, 3, white);
  v.box(7, 10, 2, 8, 11 + lift, 3, white);
}

function belfry(v: Volume, accent: number, swing: number) {
  v.box(-8, -2, -6, 8, 1, 6, slate);
  for (let y = 2; y < 10; y++) tower(v, y, 6, coal, 2, true);
  v.box(-8, 9, -6, 8, 10, 6, white);
  v.box(-8, 11, -6, 8, 11, 6, slate);
  for (const x of [-7, 7]) for (const z of [-5, 5]) {
    v.box(x - 1, 12, z - 1, x + 1, 24, z + 1, white);
    v.box(x - 1, 22, z - 1, x + 1, 23, z + 1, slate);
  }
  v.box(-1, 12, 1 + swing, 1, 14, 3 + swing, accent);
  for (const [i, r] of [5, 5, 4, 4, 4, 4, 3, 2, 1, 1, 1].entries()) {
    v.disc(0, i + 15, i < 5 ? 2 + swing : 2, r, i === 0 ? ink : i < 3 ? accent : stone);
  }
  for (let y = 25; y <= 35; y++) {
    const r = Math.max(1, 35 - y);
    v.box(-r, y, -r, r, y, r, y === 25 ? ink : y === 26 ? white : coal);
  }
  v.dot(0, 36, 0, accent);
}

// A star relief inside a raised, stepped stone astrolabe.
function starwell(v: Volume, accent: number, step: number) {
  v.box(-8, -2, -5, 8, 0, 5, slate);
  for (let y = 1; y <= 10; y++) {
    const r = y === 1 || y > 8 ? 7 : 6;
    tower(v, y, r, r === 7 ? white : coal, 0, y > 2 && y < 8);
  }
  for (const x of [-7, 7]) v.box(x - 1, 11, -2, x + 1, 17, 2, slate);
  for (let x = -12; x <= 12; x++) for (let y = -12; y <= 12; y++) {
    const d = x * x + y * y;
    if (d > 151) continue;
    const rim = d > 90;
    const depth = rim ? 3 : 1;
    v.box(x, y + 23, -depth, x, y + 23, depth, rim ? d > 130 ? slate : white : ink);
    const star = Math.abs(x) + Math.abs(y) + Math.min(Math.abs(x), Math.abs(y)) * 2;
    if (star <= 8) v.box(x, y + 23, -2, x, y + 23, 2, star <= 5 ? accent : white);
    if (d > 96 && Math.min(Math.abs(x), Math.abs(y)) <= 1) v.box(x, y + 23, -4, x, y + 23, 4, accent);
  }
  // A pair of points orbit on the face of the dial.
  for (const side of [-1, 1]) {
    const a = .32 + step * Math.PI / 8, x = Math.round(Math.cos(a) * 8) * side;
    const y = Math.round(Math.sin(a) * 8) * side;
    v.box(x, y + 23, -1, x, y + 23, 1, white);
  }
  v.box(-1, 36, -1, 1, 37, 1, white);
  v.dot(0, 38, 0, accent);
}

function skep(v: Volume, accent: number) {
  for (let y = -2; y <= 4; y++) tower(v, y, 7, y < 2 ? coal : slate);
  // Each of the coiled courses recedes by a block above and below its lip.
  for (const [i, radius] of [8, 9, 10, 10, 9, 8, 6, 4].entries()) {
    for (let j = 0; j < 4; j++) {
      const y = 5 + i * 4 + j;
      const r = j === 0 || j === 3 ? radius - 1 : radius;
      tower(v, y, r, j === 0 ? ink : i === 4 || i === 2 ? slate : white, y <= 11 ? 2 : y === 12 ? 1 : 0);
    }
  }
  v.disc(0, 37, 0, 3, coal);
  v.disc(0, 38, 0, 2, accent);
  for (let i = 0; i < 4; i++) v.box(-3, i + 1, 7, 3, i + 1, 10 - i, stone);
  v.box(4, 21, 9, 7, 23, 10, accent);
  v.box(5, 16, 10, 6, 20, 11, accent);
  v.box(-5, 20, 10, -4, 22, 10, accent);
  v.box(-10, 21, 2, -9, 23, 6, accent);
  v.box(-11, 13, 4, -10, 20, 5, accent);
}

// A two-masted nursery vessel in a stone dry dock, pennants above the sails.
function ferry(v: Volume, accent: number, lift: number) {
  v.box(-7, -2, -4, 7, 0, 4, slate);
  for (let y = 1; y <= 9; y++) {
    const w = 6 + y;
    for (let x = -w; x <= w; x++) {
      const r = Math.min(y + 1, 5, w + 1 - Math.abs(x));
      const raised = Math.max(0, Math.abs(x) - 12);
      v.box(x, y, -r, x, y + raised, r, y === 6 ? white : y > 7 ? stone : coal);
    }
  }
  v.box(-10, 9, -3, 11, 9, 3, slate);
  for (const x of [-8, -4, 0, 4, 8]) v.box(x, 7, 5, x + 1, 8, 5, ink);
  for (const [mast, top, r] of [[-7, 33, 4], [5, 40, 7]]) {
    v.box(mast - 1, 10, -1, mast, top, 0, coal);
    v.box(mast + 1, top - 2, -1, mast + 4, top, 0, accent);
    const tip = top + (mast < 0 ? lift : -lift);
    v.box(mast + 5, tip - 1, -1, mast + 6, tip, 0, accent);
    for (const [lo, hi, width] of [[13, top - 15, r], [top - 12, top - 5, r - 1]]) {
      v.box(mast - width - 1, hi, -1, mast + width + 1, hi, 0, coal);
      for (let y = lo; y <= hi; y++) {
        const belly = Math.round(3 * Math.sin((y - lo) * Math.PI / (hi - lo)));
        v.box(mast - width, y, belly, mast + width, y, belly + 1, white);
        v.box(mast - width + 1, y, belly, mast - width + 2, y, belly + 1, slate);
      }
    }
  }
}

function lantern(v: Volume, x: number, y: number, z: number, accent: number) {
  v.box(x - 1, y - 3, z - 1, x + 1, y + 3, z + 1, ink);
  v.box(x - 1, y - 2, z - 1, x + 1, y + 2, z + 1, accent);
  v.box(x - 2, y - 1, z - 2, x + 2, y + 1, z + 2, accent);
  v.box(x, y - 5, z, x, y - 4, z, white);
}

function market(v: Volume, accent: number, step: number) {
  v.box(-8, -2, -6, 8, 0, 6, slate);
  // Three tiled roofs, each with four raised corner tips.
  for (const [floor, r] of [[1, 8], [15, 6], [27, 4]]) {
    const eave = floor + (floor === 1 ? 9 : 7);
    v.box(1 - r, floor, 2 - r, r - 1, eave, r - 2, coal);
    v.box(-r, floor, 1 - r, r, floor + 1, r - 1, stone);
    for (const x of [1 - r, r - 1]) for (const z of [2 - r, r - 2])
      v.box(x - 1, floor + 1, z - 1, x + 1, eave, z + 1, white);
    for (let x = 3 - r; x <= r - 3; x += 3) {
      const lit = floor === 15 ? x === step * 3 - 6 : step === 4;
      v.box(x, floor + 2, 1 - r, x + 1, eave - 2, r - 1, floor === 1 ? ink : lit ? white : accent);
    }
    for (let step = 0; step < 5; step++) {
      const w = Math.max(1, r + 3 - 2 * step);
      for (let x = -w; x <= w; x++) for (let z = 1 - w; z < w; z++) {
        const lift = Math.max(0, Math.min(Math.abs(x), Math.abs(z) + 1) - w + 2);
        const y = eave + step + lift;
        v.box(x, y - 1, z, x, y, z, step === 0 ? ink : step === 1 ? stone : slate);
      }
    }
  }
  for (const x of [-8, 8]) lantern(v, x, 6, 8, accent);
  v.box(-1, 39, -1, 1, 41, 1, coal);
  v.box(0, 42, 0, 0, 43, 0, white);
  v.dot(0, 44, 0, accent);
}

// A basalt keep cradling an open fire. The buttresses bend outward at the rim.
function furnace(v: Volume, accent: number, step: number) {
  for (let y = -2; y <= 25; y++) {
    const belt = y < 2 || y === 13 || y === 14 || y >= 23;
    tower(v, y, belt ? 8 : 7, y < 2 ? slate : belt ? stone : coal, y >= 2 && y <= 9 ? 2 : y === 10 ? 1 : 0);
  }
  for (const x of [-5, 5]) {
    v.box(x - 1, 5, 7, x + 1, 11, 7, accent);
    v.dot(x, 12, 7, accent);
    for (const z of [-5, 5]) {
      v.box(x - 2, 15, z - 2, x + 2, 22, z + 2, slate);
      for (let y = 26; y < 39; y++) {
        const w = Math.floor((40 - y) / 4), offset = Math.min(3, Math.floor((y - 26) / 4) + 1);
        const a = x + Math.sign(x) * offset, b = z + Math.sign(z) * offset;
        v.box(a - w, y, b - w, a + w, y, b + w, y < 28 ? ink : y > 35 ? white : stone);
      }
    }
  }
  for (let i = 0; i <= 19; i++) {
    const r = Math.min(4, Math.round((19 - i) * .32)), x = Math.round(1.6 * Math.sin(i * .42));
    v.disc(x, 26 + i, 0, r, accent);
    if (i < 10) v.disc(x, 26 + i, 3, 4 - i * .26, white);
    if (i > 9 && i <= 13 + step) v.disc(x, 26 + i, 0, r, 0xffab23);
  }
}

function crownOfLeaves(v: Volume, x: number, y: number, z: number, radius: number, colour: number) {
  for (let i = -radius + 1; i < radius; i++) {
    const r = radius - Math.max(0, Math.abs(i) - 1);
    for (let j = -r; j <= r; j++) {
      const half = Math.min(r, 2 * r - 2 - Math.abs(j));
      v.box(x - half, y + i, z + j, x + half, y + i, z + j, i < 1 - radius / 2 ? coal : colour);
    }
  }
}

// Each bough is a connected sweep of square cells. The bare forks are
// important at long range where the tree is silhouetted over the valley.
function branch(v: Volume, x: number, y: number, z: number, tx: number, ty: number, tz: number, r: number) {
  const n = Math.max(1, Math.abs(tx - x), Math.abs(ty - y), Math.abs(tz - z));
  for (let i = 0; i <= n; i++) {
    const a = Math.round(x + (tx - x) * i / n), b = Math.round(y + (ty - y) * i / n);
    const c = Math.round(z + (tz - z) * i / n);
    v.box(a - r, b - r, c - r, a + r, b + r, c + r, slate);
  }
}

function fruit(v: Volume, x: number, y: number, z: number) {
  v.box(x - 1, y - 1, z - 1, x + 1, y + 1, z + 1, 0xffcc1c);
  v.dot(x, y + 2, z, coal);
  v.box(x + 1, y + 2, z, x + 2, y + 3, z + 1, 0xd7ff56);
  v.dot(x - 1, y + 1, z + 1, white);
}

function motherTree(v: Volume, _accent: number, home = false) {
  const fork = home ? 24 : 16;
  for (let y = -2; y <= fork; y++) {
    const r = y <= 1 ? 6 : y < 4 ? 5 : y < 7 || y >= fork - 3 ? 4 : 3;
    tower(v, y, r, y < 1 ? coal : slate, y >= 1 && y <= 7 ? 2 : y === 8 ? 1 : 0);
  }
  v.box(-2, 1, 4, 2, 5, 4, ink);
  v.box(-1, 2, 4, 1, 4, 4, 0xffcc1c);
  // A row of little white steps and a lantern set into the hollow trunk.
  v.box(-2, 1, 5, 2, 1, 6, stone);
  v.box(-1, 8, 4, 1, 9, 4, white);
  if (!home) {
    for (const side of [-1, 1]) {
      branch(v, 0, 12, 0, side * 9, 18, 0, 2);
      branch(v, side * 9, 18, 0, side * 10, 24, 0, 1);
      crownOfLeaves(v, side * 10, 26, 0, 5, stone);
      fruit(v, side * 10, 24, 6);
    }
    branch(v, 0, 14, 0, 0, 29, -1, 2);
    crownOfLeaves(v, 0, 28, -5, 7, stone);
    crownOfLeaves(v, 0, 29, 4, 7, stone);
    crownOfLeaves(v, 1, 36, 0, 7, white);
    fruit(v, -2, 27, 11);
    fruit(v, 2, 37, 8);
    return;
  }
  // The last summit has a second tier of branches and a broad old canopy.
  branch(v, 0, 22, 0, -2, 32, -1, 3);
  branch(v, -2, 32, -1, 2, 48, -2, 2);
  for (const side of [-1, 1]) {
    const stagger = side > 0 ? 3 : 0;
    branch(v, 0, 14 + stagger, 0, side * 7, 21 + stagger, 2, 2);
    branch(v, side * 7, 21 + stagger, 2, side * 15, 24 + stagger, 3, 2);
    branch(v, side * 15, 24 + stagger, 3, side * 16, 30 + stagger, 3, 1);
    branch(v, side * 7, 21 + stagger, 2, side * 9, 32, -9, 1);
    branch(v, -2, 30, -1, side * 10, 39, 1, 2);
    branch(v, -2, 30, -1, side * 4, 39, 10, 1);
    crownOfLeaves(v, side * 16, 32 + stagger, 3, 7, stone);
    crownOfLeaves(v, side * 9, 35, -9, 8, stone);
    crownOfLeaves(v, side * 11, 42 - stagger, 1, 8, 0xcccccc);
    crownOfLeaves(v, side * 15, 43 - stagger, 3, 5, white);
    crownOfLeaves(v, side * 4, 38, 10, 7, stone);
    fruit(v, side * 17, 31 + stagger, 10);
    fruit(v, side * 8, 38, 17);
    fruit(v, side * 13, 43 - stagger, 10);
    fruit(v, side * 10, 35, -17);
    // Hanging racemes under the lower branches, visible against the trunk.
    for (const [x, len] of [[19, 7], [14, 11], [11, 5]]) {
      v.box(side * x, 30 + stagger - len, 4, side * x, 32 + stagger, 4, slate);
      for (let i = 0; i < len; i += 3) {
        const y = 30 + stagger - i;
        v.box(side * x - 1, y, 4, side * x + 1, y + 1, 5, i + 3 >= len ? 0xd7ff56 : stone);
      }
    }
  }
  crownOfLeaves(v, -3, 45, -6, 9, 0xcccccc);
  crownOfLeaves(v, 3, 47, 5, 9, white);
  crownOfLeaves(v, -6, 50, -3, 6, 0xcccccc);
  crownOfLeaves(v, 1, 52, -2, 7, white);
  fruit(v, 2, 46, 15);
  fruit(v, -7, 47, 4);
  fruit(v, -3, 52, -10);
}

function outcrop(v: Volume, variant: number, quartz: boolean) {
  v.box(-3, -2, -3, 3, 1, 3, coal);
  for (const [x, z, h] of [[-3, 0, 7 + variant], [1, -1, 13 - variant], [2, 2, 5 + variant * 2]]) {
    const r = h > 10 ? 2 : 1;
    const colour = quartz ? stone : slate;
    v.box(x - r, 1, z - r, x + r, h, z + r, colour);
    if (quartz) {
      v.box(x - r, 2, z + r, x, h - 1, z + r, slate);
      v.box(x - r + 1, h + 1, z - r + 1, x + r - 1, h + 2, z + r - 1, white);
    } else {
      v.box(x - r, h, z - r, x + r, h, z + r, stone);
    }
  }
}

function reeds(v: Volume, variant: number, bend: number) {
  v.box(-3, -2, -2, 3, 1, 2, slate);
  for (const [x, z, h] of [[-3, -1, 9 + variant], [0, 1, 13 - variant], [3, 0, 8 + variant]]) {
    v.box(x, 2, z, x, h, z, stone);
    v.dot(x + bend, h - 3, z, stone);
    v.box(x - 1 + bend, h - 2, z - 1, x + bend, h + 1, z, white);
  }
  v.box(-3, 2, 1, -2, 4, 2, coal);
  v.box(1, 2, -2, 2, 5, -1, slate);
}

function orchard(v: Volume, variant: number) {
  v.box(-1, -2, -1, 1, 8, 1, coal);
  v.box(-3, 5, -1, 3, 6, 1, coal);
  crownOfLeaves(v, -2, 8 + variant, 0, 3, slate);
  crownOfLeaves(v, 2, 9 - variant, 0, 3, slate);
  crownOfLeaves(v, 0, 11 + variant, 0, 3, stone);
}

export function tree(zone: number, variant = 0) {
  const v = new Volume();
  const shape = variant % 3;
  if (zone === 1 || zone === 6) outcrop(v, shape, true);
  else if (zone === 2 || zone === 5 || zone === 10) outcrop(v, shape, false);
  else if (zone === 8) return animated((v, bend) => reeds(v, shape, bend), breeze);
  else if (zone === 7 || zone === 9 || zone === 11) orchard(v, shape);
  else pine(v, shape, zone === 3);
  return v;
}

// Smaller echoes of each landmark on the banks between clearings.
export function waypost(zone: number): Scenery {
  const frame = zone === 11 ? () => 0 : zone === 9 ? breeze : scene[zone].frame;
  const v = animated((v, step) => marker(v, zone, step), frame);
  if (zone === 7) v.vents = [[0, 10, 5, 'honey']];
  if (zone === 11) v.vents = [[-5, 12, 3, 'petal']];
  return v;
}

function marker(v: Volume, zone: number, step: number) {
  const accent = zones[zone].rgb;
  if (zone === 11) {
    v.box(-1, -2, -1, 1, 13, 1, slate);
    branch(v, 0, 6, 0, -4, 10, 0, 1);
    branch(v, 0, 8, 0, 4, 13, 0, 1);
    crownOfLeaves(v, -4, 13, 0, 3, stone);
    crownOfLeaves(v, 4, 15, 0, 3, stone);
    crownOfLeaves(v, 0, 18, 0, 4, white);
    fruit(v, 3, 14, 4);
    return;
  }
  v.box(-3, -2, -3, 3, 1, 3, coal);
  v.box(-2, 2, -2, 2, 3, 2, stone);
  v.box(-1, 4, -1, 1, 13, 1, slate);
  if (zone === 4) {
    v.box(-1, 14, -1, 1, 18, 1, white);
    for (let i = 0; i < 7; i++) {
      const drop = Math.floor(i / 3) + (i > 3 ? step : 0);
      v.box(i + 2, 13 - drop, 0, i + 2, 16 - drop, 0, i < 2 ? white : accent);
    }
  } else if (zone === 5 || zone === 9) {
    v.box(-1, 14, -1, 1, 21, 1, slate);
    v.box(-3, 20, -1, 7, 21, 1, white);
    if (zone === 9) lantern(v, 5 + step, 16, 0, accent);
    else {
      v.box(5, 13, step, 5, 19, step, accent);
      for (let i = 0; i < 5; i++) v.disc(5, 14 + i, i < 2 ? step : 0, i < 2 ? 3 : 2, i ? stone : accent);
    }
  } else if (zone === 6) {
    for (let y = 0; y <= 12; y++) {
      const r = Math.min(3, y, 12 - y);
      v.box(-r, 10 + y, -r, r, 10 + y, r, y > 8 ? white : y === 6 - Math.min(step, 8 - step) ? accent : stone);
    }
  } else if (zone === 7) {
    for (let i = 0; i < 4; i++) {
      const r = 5 - Math.abs(i - 1);
      v.box(-r, 8 + i * 3, -r, r, 9 + i * 3, r, i === 2 ? white : stone);
      v.disc(0, 10 + i * 3, 0, r - 1, coal);
    }
    v.box(-1, 10, 4, 1, 12, 5, accent);
  } else if (zone === 8) {
    v.box(-2, 9, -2, 2, 11, 2, white);
    v.box(-2, 12, -2, 2, 15, 2, accent);
    v.box(step, 12, 2, step, 15, 2, white);
    v.disc(0, 16, 0, 4, coal);
    v.disc(0, 17, 0, 2, stone);
    for (const x of [-4, 4]) v.box(x, 1, -1, x, x < 0 ? 6 : 8, 1, slate);
  } else {
    v.box(-2, 4, -2, 2, 10, 2, coal);
    v.box(-3, 11, -3, 3, 12, 3, stone);
    for (let i = 0; i < 9; i++) v.disc(Math.round(Math.sin(i)), 13 + i, 0, 3 - i * .33, i <= 3 + step ? 0xffab23 : accent);
    v.box(-1, 13, 2, 1, 15, 3, white);
  }
}

// A short gesture punctuates long stretches of stillness. Only the beacon,
// astrolabe and fires keep moving between gusts.
const flicker = (t: number) => Math.round(Math.sin(7 * t) * .68 + Math.sin(12.3 * t) * .32);
const scene = [
  { model: windmill, frame: breeze },
  { model: observatory, frame: (t: number) => Math.max(0, Math.floor(t % 5 * 7) - 29) },
  { model: kilns, frame: flicker },
  { model: lighthouse, frame: (t: number) => Math.floor(t * 2.3) % 8 },
  { model: kiteMast, frame: breeze },
  { model: belfry, frame: (t: number) => Math.round(Math.sin(t * 3) * Math.max(0, Math.sin(t * .78))) },
  { model: starwell, frame: (t: number) => Math.floor(t * 2) % 8 },
  { model: skep, frame: () => 0 },
  { model: ferry, frame: breeze },
  { model: market, frame: (t: number) => Math.floor(t * .85) % 5 },
  { model: furnace, frame: flicker },
];

export function building(zone: number, home = false): Scenery {
  const accent = zones[zone].rgb;
  if (zone === 11) {
    const v: Scenery = new Volume();
    motherTree(v, accent, home);
    v.vents = home ? [[-17, 32, 10, 'petal'], [17, 35, 10, 'petal']] :
      [[-11, 25, 5, 'petal'], [11, 25, 5, 'petal']];
    return v;
  }
  const { model, frame } = scene[zone];
  const v = animated((v, step) => model(v, accent, step), frame);
  if (zone === 2) v.vents = [[-4, 25, -1, 'smoke'], [3, 21, 1, 'smoke']];
  if (zone === 7) v.vents = [[5, 16, 11, 'honey'], [-11, 13, 4, 'honey']];
  if (zone === 10) v.vents = [[1, 42, 0, 'spark']];
  return v;
}
