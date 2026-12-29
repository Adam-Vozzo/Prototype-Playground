/** The needle one wakes on: as long as a street, its point down in the mist and its eye up in the white, leaning in towards the town's stern. */
import * as T from 'three';
import type { Coat, Mason, P } from '../mason';
import { giants, farCard } from '../../look/horizon';
import { palettes } from '../palettes';
import { deck } from './town';

const TIP = new T.Vector3(5, -32, 66).add(deck),
  EYE = new T.Vector3(-7, 46, 142).add(deck),
  LONG = TIP.distanceTo(EYE),
  SIDES = 10;
/** Of what it was drawn as. It rises behind whoever wakes on it, where the picture is taken from: any thicker and it is a grey wall across the first one. */
const SLIM = 0.4;
const girth = (t: number) => SLIM * (t < 34 ? 0.12 + 1.9 * Math.sin(((t / 34) * Math.PI) / 2) : 2.02 + (t - 34) * 0.005);
/** Its own space: +Y from the point to the eye, +Z leaning up. */
export const along = EYE.clone().sub(TIP).normalize();
const across = new T.Vector3(0, 1, 0).cross(along).normalize(),
  up = along.clone().cross(across).multiplyScalar(-1);
if (up.y < 0) {
  up.negate();
  across.negate();
}
const space = new T.Matrix4().makeBasis(along.clone().cross(up), along, up).setPosition(TIP);
/** A place on its upper side, this many metres from the point. */
export const onNeedle = (t: number, off = 0) => new T.Vector3(0, t, girth(t) * Math.cos(Math.PI / SIDES) + off).applyMatrix4(space);

export function needle(m: Mason) {
  const steel: Coat = { tex: 'plain', tint: 0xc9c8d2, cell: 7, solid: 'metal' },
    ring = (t: number, r = girth(t), deep = 1): P[] =>
      Array.from({ length: SIDES }, (_, i) => {
        const a = ((i + 0.5) / SIDES) * Math.PI * 2;
        return [Math.sin(a) * r, t, Math.cos(a) * r * deep];
      }),
    skin = (a: P[], b: P[]) => a.forEach((p, i) => m.quad(p, a[(i + 1) % a.length], b[(i + 1) % a.length], b[i], steel));
  // Others like her have come to rest out there, and a loom that has other business: pale, and only for where one looks when there is no town.
  for (const [x, y, z, wide, high, draw] of [
    [20, -70, -230, 250, 190, giants.heddles],
    [-240, -80, -40, 170, 230, giants.bobbin],
    [230, -70, -60, 230, 175, giants.heddles],
  ] as const)
    m.group.add(farCard({ at: new T.Vector3(x, y, z).add(deck), width: wide, height: high, color: palettes.dream.far, px: 512, fade: 0.35, toward: deck }, draw));
  m.with(space, () => {
    const neck = LONG - 15,
      stops = [0, 5, 12, 22, 34, 50, 66, 80, neck];
    for (let k = 1; k < stops.length; k++) skin(ring(stops[k - 1]), ring(stops[k]));
    m.poly(ring(neck), steel);
    // The eye: two prongs that part and meet again.
    const prong = (s: number, t: number, gap: number, r: number): P[] =>
      Array.from({ length: 7 }, (_, i): P => {
        const a = (i / 6) * Math.PI;
        return [s * SLIM * (gap + Math.sin(a) * (r - gap * 0.62)), t, s * SLIM * Math.cos(a) * r * 0.86];
      });
    const shape: [number, number, number][] = [[neck - 0.5, 0.8, 2.3], [neck + 2.2, 1.1, 2.7], [neck + 6, 1.25, 2.8], [neck + 10, 1.1, 2.6], [neck + 12.6, 0.02, 2.1]];
    for (const s of [-1, 1]) for (let k = 1; k < shape.length; k++) skin(prong(s, ...shape[k - 1]), prong(s, ...shape[k]));
    m.poly(ring(neck + 12.4, 2.1 * SLIM, 0.86).reverse(), steel);
    skin(ring(neck + 12.4, 2.1 * SLIM, 0.86), ring(neck + 14.4, 1.7 * SLIM, 0.86));
    skin(ring(neck + 14.4, 1.7 * SLIM, 0.86), ring(LONG + 1, 0.7 * SLIM, 0.86));
    m.poly(ring(LONG + 1, 0.7 * SLIM, 0.86), steel);
  });
}
