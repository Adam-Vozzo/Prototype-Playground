import type { Vector3 } from 'three';
import { Station, type Finish, sides, box, bevel, round, coal, zinc, iron, pearl, white } from './stock.ts';

const handrail: Finish = [.294, .332, .343, 0];
const antiSlip: Finish = [.139, .103, .049, 0];
const oxide: Finish = [.084, .091, .088, 0];

// A dark fillet under the shoe, feathered out into the iron shelf. Its
// outboard edge stays inside the plate. The wide end cuts into the ledge
// even on a grade, so there is no floating decal seen from the water.
export function bedding(q: Station, x: number, width: number, depth: number, z = 0) {
  q.stock.join(q.course(x - Math.sign(x) * .19, -.557, width + .38, depth + .59, 1.88, z),
    q.course(x, -.376, width - .04, depth - .04, .06, z), iron, bevel, 2);
}

// Seat the hex in the plate and leave only the crown bright.
export function stud(q: Station, x: number, y: number, z: number) {
  q.stock.join(q.course(x, y - .006, .148, .148, .11, z),
    q.course(x, y + .054, .107, .107, 1.26, z), zinc, round, 2);
}

// Narrow the wash below a fastener. Follow the rake of the casting so
// the stain stays on the face all the way to its thin, dry end.
export function runoff(q: Station, x: number, y: number, z: number, drop: number, rake = 0) {
  const width = .039 + .017 * Math.sin(q.p.x + z * 4);
  q.stock.join(q.course(x, y - drop, .008, .012, 1.17, z + rake * drop),
    q.course(x, y, width, .012, .37, z), oxide, box, 2);
}

// The rolled surround sits against the tower. Its return shades the seal,
// while the lamp picks up the top of the leaf and the folds of the vent.
function doorway(q: Station, side: number, face: number) {
  const at = (d: number) => face - side * d;
  const z = -.174;
  const reveal = (d: number, y: number, w: number, h: number, gain: number) => ({
    p: q.at(at(d), y, z), u: q.f.clone().multiplyScalar(-side * w * .5),
    v: q.p.clone().set(0, h * .5, 0), gain,
  });
  q.stock.join(reveal(.005, 2.247, 1.72, 2.56, 1), reveal(.045, 2.116, 1.16, 2.23, .18),
    zinc, bevel, 1);
  q.block(at(.021), 2.12, z, .072, 2.22, 1.123, coal, 1);
  const leaf = (y: number, gain: number) => q.course(at(.083), y, .052, .838, gain, z);
  const waist = leaf(2.28, .9);
  q.stock.join(leaf(1.07, .33), waist, zinc, box, 1);
  q.stock.join(waist, leaf(3.098, 3.16), zinc, box, 1);
  q.block(at(.203), 3.26, z, .533, .136, 1.41, iron, 1);
  q.block(at(.313), 3.177, z, .286, .072, .977, coal, 1);
  q.block(at(.317), 3.142, z, .221, .054, .873, white, 1);
  q.block(at(.101), 3.162, z, .121, .098, 1.044, zinc, 1, box, 1.82);
  q.block(at(.126), 1.032, z, .327, .052, 1.133, zinc, 1, bevel);
  q.block(at(.112), 1.241, z, .023, .214, .756, iron, 2);
  for (const k of sides) {
    const jamb = z + k * .478;
    q.stock.join(q.course(at(.087), 1.018, .13, .095, .34, jamb),
      q.course(at(.087), 3.2, .13, .095, 1.76, jamb), zinc, box, 1);
    // Keep the hinge axis in front of the stop. The 838 mm leaf can
    // swing out past the pull without meeting the front guard.
    const y = 2.132 + k * .82;
    q.block(at(.123), y, z - .35, .047, .084, .137, iron, 2);
    q.block(at(.157), y, z - .424, .063, .183, .063, handrail, 2, round);
    q.block(at(.184), 1.866 + k * .122, z + .319, .124, .047, .048, zinc, 2);
  }
  q.block(at(.115), 1.866, z + .319, .029, .345, .111, iron, 2);
  q.block(at(.241), 1.866, z + .319, .045, .294, .043, handrail, 2, round);

  q.block(at(.117), 2.698, z, .042, .372, .633, coal, 2);
  for (let i = -1; i <= 1; i++) {
    const y = 2.7 + i * .109;
    q.stock.join(q.course(at(.166), y - .031, .036, .574, .47, z),
      q.course(at(.123), y + .04, .036, .574, 2.15, z), zinc, box, 2);
  }
}

// The ladder opens through the short end of the guard. Fade the fixed
// inspection lamp along the landing and handrail towards the two ends.
export function landing(q: Station, side: number, cheek: number) {
  const face = side * cheek;
  const at = (d: number) => face - side * d;
  doorway(q, side, face);
  q.block(at(1.077), 1.027, 0, .094, .152, 3.58, antiSlip, 1);
  for (const dir of sides) {
    const z = dir * 1.53;
    q.stock.beam(q.at(at(.51), .932, -.174), q.at(at(.51), .932, dir * 1.79),
      1.19, .172, iron, 1, box, 2.06, .54);
    q.stock.beam(q.at(at(-.13), -.108, z), q.at(at(.958), .917, z), .155, .168, zinc, 1, box, .31, .84);
    // The concrete pedestal projects 105 mm beyond the steel casing.
    q.block(at(.13), .139, z, .109, .366, .322, iron, 2);
    q.stock.beam(q.at(at(.17), .025, z), q.at(at(.213), .025, z), .088, .088, zinc, 2, round);
    q.stock.join(q.course(at(.105), -.36 - dir * .075, .015, .012, .62, z),
      q.course(at(.105), -.029, .015, .064, .23, z), oxide, box, 2);

    const stile = at(.51 + dir * .331);
    q.block(stile, -.45, 1.806, .178, .193, .246, iron, 2, bevel);
    q.stock.join(q.course(stile, -.468, .061, .088, .34, 1.806),
      q.course(stile, 2.066, .061, .088, .78, 1.806), handrail, box, 2);
  }
  for (const z of [-1.704, .49, 1.704]) {
    q.block(at(1.039), 1.09, z, .19, .151, .168, iron, 2, bevel);
    q.stock.beam(q.at(at(1.11), 1.098, z), q.at(at(1.151), 1.098, z), .081, .081, zinc, 2, round);
    q.stock.join(q.course(at(1.058), 1.098, .083, .083, .38, z),
      q.course(at(1.058), 2.072, .083, .083, Math.abs(z) < 1 ? 1.68 : .98, z), zinc, box, 2);
  }
  for (const y of [1.542, 2.038]) {
    for (const k of sides) {
      q.stock.beam(q.at(at(1.058), y, -.174), q.at(at(1.058), y, k * 1.745),
        .069, .061, handrail, 2, box, y > 2 ? 1.28 : .87, .43);
    }
    q.block(face, y, -1.704, .186, .148, .157, iron, 2);
    q.block(at(.51), y, -1.704, 1.134, .061, .069, handrail, 2, box, .52);
  }
  for (let i = 0; i < 6; i++) {
    q.block(at(.51), -.277 + i * .254, 1.806, .723, .043, .074, handrail, 2, box, .52 + .058 * i);
  }
}

// Centre the eye and both keepers on the through pin. The two cheeks
// taper to leave space for the rubber seal where the short hangers lean.
export function hanger(q: Station, x: number, tip: Vector3, paint: Finish, strand: Finish) {
  const { stock } = q;
  const h = 1.163, pin = q.at(x, h);
  const dir = tip.clone().sub(pin).normalize();
  const point = (a: number) => pin.clone().addScaledVector(dir, a);
  // Continue this same line to the shelf for the distant model.
  stock.beam(point(-(.52 + h) / dir.y), tip, .159, .159, strand, 0, round, 1.17, .74);
  stock.beam(point(-.301), point(.404), .447, .45, paint, 1, round, .13, .97, .71);
  stock.beam(point(.35), point(.556), .353, .353, iron, 2, round, .41, 1.37, .79);
  stock.beam(point(.192), point(.258), .399, .399, pearl, 2, round, .42, .83);

  bedding(q, x, 1.06, 1.33);
  q.block(x, -.351, 0, 1.06, .295, 1.33, iron, 1, bevel, .52);
  const rake = .07;
  const halfDepth = (y: number) => .52 - rake * (y - .54);
  const body = (y: number, gain: number) =>
    q.course(x, y, .86 - .12 * (y - .54), 2 * halfDepth(y), gain);
  const shoulder = body(.54, 1.09);
  stock.join(body(-.265, .34), shoulder, zinc, bevel, 1);
  stock.join(shoulder, body(.756, .21), zinc, bevel, 1);
  stock.join(q.course(x, .728, 1, 1.17, .43), q.course(x, .879, 1, 1.17, 1.38), iron, bevel, 1);
  stock.join(q.course(x, .868, .951, 1.09, 1.29), q.course(x, .895, .68, .59, .18), iron, bevel, 2);
  for (const k of sides) {
    const cheek = x + k * .268;
    stock.join(q.course(cheek, .864, .156, .654, .38),
      q.course(cheek, h + .178, .128, .31, 1.82), iron, box, 2);
    stock.beam(q.at(x + k * .306, h), q.at(x + k * .359, h), .295, .295, coal, 2, round);
    for (const end of sides) stud(q, cheek, .88, end * .423);
    const drop = .21 + .087 * Math.sin(q.p.x + k * q.p.z);
    runoff(q, x - Math.sign(x) * .268, .732, k * halfDepth(.732), drop, k * rake);
  }
  stock.beam(q.at(x - .396, h), q.at(x + .396, h), .209, .209, zinc, 2, round, 1.26);
}
