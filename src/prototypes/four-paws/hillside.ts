import type { Vector3 } from 'three';

// Coordinates are shared by the playable surfaces, park meshes and landmarks.
// At the starting heading X points right, Z towards the near edge and Y up.
export const mudHill = { start: 7.85, crest: 14.78, z: -1.65, rise: 2.04 };
export const bounds = { west: -13.55, east: mudHill.crest + 3.1, north: -6.15, south: 6.35 };
export const spinner = { x: -8.95, z: 0.75, y: 0.69, r: 1.86 };
export const seesaw = { x: -9.05, z: -3.55, y: 0.75, half: 2.66, width: 1.78 };
export const slideX = -3.65,
  picnicX = 4.47;
export const westRim = (z: number) => 2.5 + 0.055 * Math.cos(z * 1.71);
export const southRim = (x: number) => 2.34 + 0.085 * Math.cos(x * 2);

// The muddy cut climbs east from the picnic terrace. The irregular edges
// are shared with the ground painting so dry grass always means firm footing.
export function mudEdge(x: number, side: number) {
  return mudHill.z + side * (2.21 + 0.16 * Math.cos(2.2 * x + side) + 0.1 * Math.sin(4.2 * x));
}

function onHill(x: number, z: number) {
  return x >= mudHill.start && z >= mudEdge(x, -1) && z <= mudEdge(x, 1);
}

// Offsets along and across the slope. The longer reaches alternate sides,
// giving the other pair a chance to shift the dog's weight up the hill.
export const dryStones = [
  [0.56, -0.83], [0.77, 0.87],
  [1.92, -1.19], [1.99, 0.52],
  [3.10, -0.78], [3.52, 0.9],
  [4.69, -0.46], [4.68, 1.16],
  [6.07, -0.96], [6.23, 0.61],
].map(([along, across], i) => {
  const x = mudHill.start + along;
  const z = mudHill.z + across;
  return {
    x,
    z,
    rx: 0.345 + 0.018 * Math.cos(i),
    rz: 0.392 + 0.044 * Math.sin(i),
    y: ground(x, z) + 0.18,
  };
});

function stoneAt(x: number, z: number) {
  return dryStones.find((s) => ((x - s.x) / s.rx) ** 2 + ((z - s.z) / s.rz) ** 2 <= 1);
}

export function muddy(x: number, z: number) {
  return x < mudHill.crest && onHill(x, z) && !stoneAt(x, z);
}
const summit = mudHill.crest + 1.78;
export const treats = [
  { x: picnicX - 0.2, z: -0.22, y: 2.24, name: 'Picnic table' },
  { x: slideX, z: -1.45, y: 1.28, name: 'Play tower' },
  { x: -0.1, z: 4.32, y: 0.91, name: 'Creek rock' },
  { x: spinner.x - 1.1, z: spinner.z, y: spinner.y, name: 'Roundabout', ride: 'wheel' },
  { x: seesaw.x - 2.12, z: seesaw.z, y: seesaw.y, name: 'Seesaw', ride: 'beam' },
  { x: summit, z: mudHill.z, y: ground(summit, mudHill.z), name: 'Muddy hill' },
];

export function smooth(a: number, b: number, v: number) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function creek(x: number) {
  return 4.2 + (0.35 * Math.sin(x * 0.96 + 0.43) + 0.16 * Math.sin(x * 2.26)) * smooth(7.5, 4.1, Math.abs(x));
}

export const rocks = [
  { x: -1.56, z: 3.91, rx: 0.86, rz: 0.94, y: 0.47 },
  { x: 1.27, z: 4.95, rx: 0.84, rz: 0.91, y: 0.48 },
  { x: -0.1, z: 4.32, rx: 1.19, rz: 1.14, y: 0.91 },
];
export const stairs = [
  { x: 1.26, z: 1.42, w: 0.48, d: 2.12, y: 0.54 },
  { x: 1.74, z: 1.34, w: 0.48, d: 2.16, y: 0.84 },
  { x: 2.22, z: 1.28, w: 0.48, d: 2.12, y: 1.14 },
];

// The same lawn rolls up into a picnic terrace on two sides, pinching
// down to an abrupt retaining wall beside the short stone stair.
export function ground(x: number, z: number) {
  const width = 0.16 + 4.6 * smooth(-1.3, -4.48, z);
  const run = 0.17 + 1.76 * smooth(4.8, 7.08, x);
  const west = westRim(z),
    south = southRim(x);
  const hill = smooth(west - width, west, x) * smooth(south + run, south, z);
  const gully = smooth(1.28, 0.55, Math.abs(z - creek(x)));
  const base = 0.24 + 1.2 * hill - 0.22 * gully;
  if (!onHill(x, z)) return base;
  return base + mudHill.rise * Math.min(1, (x - mudHill.start) / (mudHill.crest - mudHill.start));
}

export const inside = (x: number, z: number) =>
  x >= bounds.west && x <= bounds.east && z >= bounds.north && z <= bounds.south;

export function parkHeight(x: number, z: number) {
  if (x >= mudHill.start) return stoneAt(x, z)?.y ?? ground(x, z);
  const slide = Math.abs(x - slideX);
  if (slide <= 1.1 && z >= -4.44 && z <= -0.46) {
    if (z >= -2.44) return 1.28;
    return 1.28 - (Math.ceil((-z - 2.44) / 0.4 - 1e-8) * 1.04) / 6;
  }
  if (slide <= 0.97 && z > -0.46 && z <= 2.18) return 1.28 - 1.04 * smooth(-0.46, 2.18, z);
  const table = Math.abs(x - picnicX);
  if (Math.abs(z + 0.54) <= 1.58) {
    if (table <= 0.82) return 2.24;
    if (Math.abs(table - 1.16) <= 0.3) return 1.84;
  }
  for (const s of stairs) {
    if (Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2) return s.y;
  }
  let h = ground(x, z);
  for (const r of rocks) {
    if (((x - r.x) / r.rx) ** 2 + ((z - r.z) / r.rz) ** 2 <= 1) h = Math.max(h, r.y);
  }
  return h;
}

function onWheel(x: number, z: number) {
  return (x - spinner.x) ** 2 + (z - spinner.z) ** 2 <= spinner.r ** 2 + 1e-8;
}

type Contact = { state: string; pos: Vector3; anchor: Vector3 };
const maxTilt = 0.145;

// Each walk gets its own pair of rides. The meshes, landing projection,
// planted paws and biscuits all use the same two angles.
export class Hillside {
  readonly inside = inside;
  readonly muddy = muddy;
  readonly hill = mudHill;
  readonly treats = treats.map((t) => ({ ...t }));
  spin = 0;
  tilt = 0;
  private speed = 0;
  private rocking = 0;

  private onBeam(x: number, z: number, tilt = this.tilt) {
    return (
      Math.abs(z - seesaw.z) <= seesaw.width / 2 &&
      Math.abs(x - seesaw.x) <= seesaw.half * Math.cos(tilt) + 1e-8
    );
  }

  heightAt = (x: number, z: number) => {
    if (onWheel(x, z)) return spinner.y;
    if (this.onBeam(x, z)) return seesaw.y + (x - seesaw.x) * Math.tan(this.tilt);
    return parkHeight(x, z);
  };

  supports(ride: string | undefined, paw: Vector3) {
    if (ride === 'wheel') return onWheel(paw.x, paw.z);
    if (ride === 'beam') return this.onBeam(paw.x, paw.z);
    return true;
  }

  push(start: Vector3, end: Vector3) {
    if (!onWheel(end.x, end.z)) return;
    const dx = end.x - start.x,
      dz = end.z - start.z;
    // Stepping onto the roundabout starts it turning. A push along the
    // rim adds torque in either direction, so the team can brake too.
    const kick = onWheel(start.x, start.z) ? 0 : 0.23;
    const turn = (end.x - spinner.x) * dz - (end.z - spinner.z) * dx;
    this.speed = Math.max(-1.15, Math.min(1.15, this.speed + kick + 0.52 * turn));
  }

  update(dt: number, legs: readonly Contact[]) {
    const previous = this.tilt;
    let bump = false;
    let torque = 0;
    for (const { state, anchor } of legs) {
      if (state === 'planted' && this.onBeam(anchor.x, anchor.z))
        torque -= (anchor.x - seesaw.x) / seesaw.half;
    }
    // Damped return spring with soft bounces at the rubber stops.
    this.rocking += (3.8 * torque - 12.5 * this.tilt - 4.1 * this.rocking) * dt;
    this.tilt += this.rocking * dt;
    if (Math.abs(this.tilt) > maxTilt) {
      bump = Math.abs(this.rocking) > 0.3;
      this.tilt = Math.sign(this.tilt) * maxTilt;
      this.rocking *= -0.09;
    }
    const turn = this.speed * dt;
    this.spin += turn;
    this.speed *= Math.exp(-0.56 * dt);
    const c = Math.cos(turn),
      s = Math.sin(turn);
    for (const { state, anchor, pos } of legs) {
      if (state !== 'planted') continue;
      if (onWheel(anchor.x, anchor.z)) {
        const x = anchor.x - spinner.x,
          z = anchor.z - spinner.z;
        anchor.x = spinner.x + c * x - s * z;
        anchor.z = spinner.z + s * x + c * z;
      } else if (this.onBeam(anchor.x, anchor.z, previous)) {
        const along = (anchor.x - seesaw.x) / Math.cos(previous);
        anchor.x = seesaw.x + along * Math.cos(this.tilt);
        anchor.y = seesaw.y + along * Math.sin(this.tilt);
      } else continue;
      pos.copy(anchor);
    }
    this.treats.forEach((t, i) => {
      if (t.ride === 'wheel') {
        const radius = treats[i].x - spinner.x;
        t.x = spinner.x + radius * Math.cos(this.spin);
        t.z = spinner.z + radius * Math.sin(this.spin);
      } else if (t.ride === 'beam') {
        const along = treats[i].x - seesaw.x;
        t.x = seesaw.x + along * Math.cos(this.tilt);
        t.y = seesaw.y + along * Math.sin(this.tilt);
      }
    });
    return bump;
  }
}
export const hillside = () => new Hillside();
