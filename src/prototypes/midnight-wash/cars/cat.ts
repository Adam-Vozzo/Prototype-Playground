import * as THREE from 'three';
import type { Piece } from './load';

/** Where the cat is: on the warm bonnet while you're stopped, or behind the back window, looking out at whoever's following. */
export type CatSpot = 'bonnet' | 'shelf';
/** Its bones, counted from the first. */
const enum B { Sit, Loaf, Head, Lids, Tail, Tip }
export const CAT_BONES = 6;
/** As modelled in scripts/midnight-wash/cars/neko.py: where the head turns when it's sitting and lying, where the tail starts to flick. */
const K = 1.16, NECK = [0.335 * K, -0.06 * K] as const, LOW = [0.135 * K, -0.12 * K] as const, ROOT = 0.045 * K, TIP = [0.27 * K, 0.1 * K, 0.04 * K] as const;
export const catPieces = (first: number): Piece[] => [
  { id: 'people', names: ['neko.sit'], bone: first + B.Sit }, { id: 'people', names: ['neko.loaf'], bone: first + B.Loaf }, { id: 'people', names: ['neko.head'], bone: first + B.Head },
  { id: 'people', names: ['neko.lids'], bone: first + B.Lids }, { id: 'people', names: ['neko.tail'], bone: first + B.Tail, blend: [first + B.Tip, 0.07 * K, 0.2 * K, 1] },
];
/** It looks at things for a while, then at something else: [turn, nod, seconds]. The first is you. */
const LOOKS = { bonnet: [[-0.38, 0, 5], [0.55, 0.05, 2.2], [-0.3, -0.12, 3.4], [-1, 0.02, 1.8]], shelf: [[0, 0, 5], [0.55, 0.06, 2], [-0.1, 0.02, 4], [-0.6, 0.04, 1.6]] } as const;
const root = new THREE.Matrix4(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), T = new THREE.Vector3(), S = new THREE.Vector3();
const turned = (m: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry: number, rz: number, k = 1, tall = k): THREE.Matrix4 => m.compose(T.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(k, tall, k));

/** A cat with no plans to move. Poses its own bones among the car's; costs nothing to draw while it isn't there. */
export class Cat {
  private t = 0; private look = 0; private held = 0; private yaw = 0; private nod = 0; private shut = 0; private wait = 2.5; private lean = 0; /** How far it's moved over for a parcel. */ private over = 0;
  constructor(private bones: THREE.Matrix4[], private first: number, private spots: readonly [readonly number[], readonly number[]]) { this.pose(null, 0, 0, 0); }

  /** `ax`, `ay`: how hard the car pulls it about. */
  pose(at: CatSpot | null, dt: number, ax: number, ay: number, over = false, hop = 1): void {
    const b = (n: B): THREE.Matrix4 => this.bones[this.first + n]!;
    if (!at) { for (let n = 0; n < CAT_BONES; n++) this.bones[this.first + n]!.makeScale(0, 0, 0); return; }
    this.over += ((over ? 1 : 0) - this.over) * (1 - Math.exp(-11 * dt)); const up = at === 'bonnet', t = (this.t += dt), [x, y, z, w, high = 0] = this.spots[up ? 0 : 1] as [number, number, number, number, number?], looks = LOOKS[at], ease = (r: number): number => 1 - Math.exp(-r * dt);
    if ((this.held += dt) > looks[this.look % looks.length]![2]) { this.held = 0; this.look++; }
    const [turn, nod] = looks[this.look % looks.length]!; this.yaw += (turn - this.yaw) * ease(7); this.nod += (nod - this.nod) * ease(5); this.lean += (Math.max(-0.3, Math.min(0.3, ay * 0.03)) - this.lean) * ease(4);
    // Blinks: quick ones, and now and then a long slow one, which from a cat is a compliment.
    if ((this.wait -= dt) < 0) { const n = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1; this.shut = n < 0.3 ? 0.9 : 0.13; this.wait = this.shut + 1.6 + n * 3.2; }
    this.shut -= dt;
    const arc = up ? 0 : high * Math.sin(Math.PI * this.over); // no higher than the roof lets it, and away from the glass
    turned(root, x + (up ? 0 : 0.37 * this.over), y + arc, z - 1.2 * arc, up ? w : 0, up ? -0.62 : Math.PI - x * 0.5, up ? 0 : this.lean * 0.5, up ? 1 : w);
    // Up from beside the front wheel, stretched out on the way; `hop` is how far it's got.
    if (up && hop < 1) { const u = hop, j = 1 - u; turned(root, x - (x + 1.02) * j, 0.12 + (y - 0.12) * u + 1.5 * u * j, z + 0.25 * j, -0.5 * (1 - 2 * u) * Math.min(1, 4 * u), -0.62 - 1.1 * j, 0, 1, 1 + 0.5 * u * j); }
    const breath = 1 + 0.018 * Math.sin(t * 2.3), neck = up ? NECK : LOW;
    turned(M, 0, 0, 0, 0, 0, 0, 1, breath); b(up ? B.Sit : B.Loaf).multiplyMatrices(root, M); b(up ? B.Loaf : B.Sit).makeScale(0, 0, 0);
    b(B.Head).multiplyMatrices(root, turned(M, 0, neck[0] * breath, neck[1], this.nod - (up ? 0 : Math.max(-0.12, Math.min(0.12, ax * 0.01))), this.yaw, this.lean * 0.6 + Math.sin(t * 0.7) * 0.03));
    if (this.shut > 0) b(B.Lids).copy(b(B.Head)); else b(B.Lids).makeScale(0, 0, 0);
    // The tail is the only part with somewhere to be: a slow sweep, and the tip flicks on its own.
    const tail = b(B.Tail).multiplyMatrices(root, turned(M, 0, ROOT, 0, 0, 0.12 * Math.sin(t * 0.9), 0.07 + 0.07 * Math.sin(t * 1.3))); if (!up) tail.multiply(M.makeScale(-1, 1, 1)); // on the shelf it lies towards the middle, clear of the glass
    tail.multiply(M.makeTranslation(0, -ROOT, 0));
    const flick = Math.max(0, Math.sin(t * 0.63 + 1)) * Math.sin(t * 5.2);
    b(B.Tip).multiplyMatrices(tail, turned(M, TIP[0], TIP[1], TIP[2], 0.15 * flick, 0, 0.3 * Math.sin(t * 1.7) + 0.4 * flick)).multiply(M.makeTranslation(-TIP[0], -TIP[1], -TIP[2]));
  }
}
