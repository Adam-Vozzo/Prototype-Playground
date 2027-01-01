import type { Vector3 } from 'three';
import { Station, type Finish, sides, box, round, coal, zinc, iron, pearl, white } from './stock.ts';

const handrail: Finish = [.294, .332, .343, 0];
const antiSlip: Finish = [.139, .103, .049, 0];

// Access to the inside of the tower leg from the outboard ledge. The
// ladder opens through the short end of the guard, clear of the door
// swing. At a distance keep the landing and the lit recess together.
export function landing(q: Station, side: number, cheek: number) {
  const face = side * cheek;
  const at = (d: number) => face - side * d;
  q.block(at(.51), .932, 0, 1.19, .172, 3.58, iron, 1);
  q.block(at(1.077), 1.027, 0, .094, .152, 3.58, antiSlip, 1);
  q.block(face, 2.12, -.174, .19, 2.22, 1.327, coal, 1);
  q.block(at(.096), 2.081, -.174, .065, 2.058, 1.136, zinc, 1);
  q.block(at(.203), 3.26, -.174, .533, .136, 1.527, iron, 1);
  q.block(at(.317), 3.167, -.174, .233, .062, .873, white, 1);
  for (const dir of sides) {
    const z = dir * 1.53;
    q.stock.beam(q.at(at(-.13), -.108, z), q.at(at(.958), .917, z), .155, .168, zinc, 1);
    q.block(at(.098), 2.088, -.174 + dir * .563, .12, 2.164, .076, handrail, 2);
    q.block(at(1.058), 1.502, dir * 1.724, .083, 1.13, .083, zinc, 2);
    q.block(at(.51 + dir * .331), .776, 1.806, .061, 2.58, .088, handrail, 2);
  }
  q.block(at(1.058), 1.502, 0, .083, 1.13, .083, zinc, 2);
  for (const y of [1.542, 2.038]) {
    q.block(at(1.058), y, 0, .069, .061, 3.539, handrail, 2);
    q.block(at(.51), y, -1.724, 1.134, .061, .069, handrail, 2);
  }
  for (let i = 0; i < 6; i++) {
    q.block(at(.51), -.277 + i * .254, 1.806, .723, .043, .074, handrail, 2);
  }
  q.block(at(.153), 2.042, .251, .085, .328, .083, handrail, 2);
  for (let i = 0; i < 3; i++) {
    q.block(at(.137), 2.58 + i * .1, -.174, .066, .056, .608, iron, 2);
  }
}

// Centre both pieces on the actual strand. A vertical sleeve would
// break away where the short hangers lean in towards their pin.
export function ferrule(q: Station, foot: Vector3, tip: Vector3, paint: Finish) {
  const dir = tip.clone().sub(foot).normalize();
  const point = (a: number) => foot.clone().addScaledVector(dir, a);
  q.stock.beam(point(.254), point(.91), .494, .494, paint, 1, round, .78, 1.18, .61);
  q.stock.beam(point(.862), point(1.086), .337, .337, coal, 2, round, 1, 1, .81);
  q.stock.beam(point(.416), point(.51), .485, .485, pearl, 2, round, .65);
}

// Two matching cheeks, one pin and an exposed keeper at either end.
export function fork(q: Station, x: number, h: number, paint: Finish) {
  for (const k of sides) q.block(x + k * .263, h, 0, .115, .556, .46, paint, 2, box);
  q.stock.beam(q.at(x - .382, h + .087), q.at(x + .382, h + .087), .217, .217, zinc, 2, round);
}
