import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Skin } from '../../look/materials';
import { loaded, source, type JointName, type Joints } from './model';

export const notionIds = [
  'thimble',
  'button',
  'eyelet',
  'bodkin',
  'bobbin',
  'felt',
  'wax',
  'chalk',
  'pinch',
  'button-eye',
] as const;
type NotionId = (typeof notionIds)[number];
type Spot = [joint: JointName, x: number, y: number, z: number, rx: number, ry: number, rz: number, size: number];

/** Where each copy sits, centimetres and degrees in the joint's own space (+X is Ravel's left, +Z the front). */
const spots: Record<NotionId, Spot[]> = {
  // Over the clapper, then strung below it.
  thimble: [
    ['clapper', 0, -9.4, 0, 0, 0, 0, 1],
    ['clapper', 0, -14, 0, 0, 40, 6, 0.8],
    ['clapper', 0, -17.8, 0, 0, 80, -6, 0.68],
    ['clapper', 0, -21, 0, 0, 120, 5, 0.58],
  ],
  // Down the front of the smock.
  button: [
    ['chest', 4.6, 15.2, 11.6, -6, 14, 0, 0.62],
    ['chest', 4.9, 9, 12, -3, 14, 30, 0.62],
    ['chest', 5, 2.8, 12, 3, 14, 70, 0.62],
    ['chest', -5, 9, 12, -3, -14, 50, 0.62],
  ],
  // Riveted down either side of the back seam.
  eyelet: [
    ['chest', -7.6, 13, -10.4, -4, 202, 0, 0.8],
    ['chest', 7.6, 13, -10.4, -4, 158, 0, 0.8],
    ['chest', -8.2, 6.4, -10.2, 4, 206, 0, 0.8],
    ['chest', 8.2, 6.4, -10.2, 4, 154, 0, 0.8],
  ],
  // Through the bell like hatpins.
  bodkin: [
    ['hat', 3, 13.6, 2, 12, 0, -72, 1.15],
    ['hat', -1, 17.4, 0, -14, 30, -64, 1.05],
    ['hat', 0, 10, -2, 8, -34, -80, 1.15],
    ['hat', 2, 20.4, 1, 4, 74, -66, 0.9],
  ],
  // Hung from the belt.
  bobbin: [
    ['hips', -15.2, 4, -4.6, 4, 0, 8, 0.8],
    ['hips', -11.8, 3.4, -11, 10, 0, 6, 0.8],
    ['hips', 15.4, 4, -5, 4, 0, -8, 0.8],
    ['hips', 12, 3.4, -11, 10, 0, -6, 0.8],
  ],
  felt: [
    ['footL', 0, 0, 0, 0, 0, 0, 1],
    ['footR', 0, 0, 0, 0, 0, 0, 1],
    ['footL', 0, 3.4, 0, 0, 0, 0, 0.9],
    ['footR', 0, 3.4, 0, 0, 0, 0, 0.9],
  ],
  // A cake on a cord at each hip.
  wax: [
    ['hips', 16.6, -2, 3, 0, 78, 8, 0.75],
    ['hips', -16.6, -2, 3, 0, -78, -8, 0.75],
    ['hips', 15, -4, 9.6, 0, 52, 14, 0.7],
    ['hips', -15, -4, 9.6, 0, -52, -14, 0.7],
  ],
  // Tailor's chalk tucked in the belt behind.
  chalk: [
    ['hips', 4.4, 9.4, -13.2, 14, 180, 8, 0.8],
    ['hips', -4.6, 9.4, -13.2, 14, 180, -10, 0.8],
    ['hips', 0, 10, -13.8, 14, 180, 3, 0.8],
    ['hips', 9.6, 9.4, -11, 12, 145, 6, 0.8],
  ],
  // Little tins at the collar.
  pinch: [
    ['chest', -5.4, 20.4, 10.4, -18, -20, 0, 0.72],
    ['chest', -9.8, 18.6, 8.2, -14, -46, 0, 0.72],
    ['chest', -6.4, 14.4, 12.2, -8, -20, 0, 0.72],
    ['chest', -11, 13, 9.4, -6, -46, 0, 0.72],
  ],
  // Sewn to the bell, looking out behind and to the sides.
  'button-eye': [
    ['hat', -6, 13, -12.2, -4, 206, 0, 0.8],
    ['hat', 13, 12, 3, -4, 78, 0, 0.8],
    ['hat', -13, 12, 3, -4, -78, 0, 0.8],
    ['hat', 5, 19, -10.6, -22, 154, 0, 0.7],
  ],
};
const MOST = 4;
const paints = new WeakMap<Skin, T.Material>();
const alone = new Map<string, T.BufferGeometry>();

const mesh = (from: T.Object3D, id: string) => from.getObjectByName(`n_${id}_m`) as T.Mesh | undefined;

/**
 * A notion on its own, for pickups and the shop. Fits in a ball 0.3 m across around its origin and faces +Z.
 * Everything that shares a `skin` shares one material. Geometry is cached; clone it before changing or freeing it.
 */
export function notionMesh(id: string, skin: Skin): T.Object3D {
  const node = new T.Group();
  const fill = (from: T.Group) => {
    const part = mesh(from, id);
    if (!part) return;
    let g = alone.get(id);
    if (!g) {
      g = part.geometry.clone();
      g.computeBoundingSphere();
      const { center, radius } = g.boundingSphere!;
      g.translate(-center.x, -center.y, -center.z).scale(0.15 / radius, 0.15 / radius, 0.15 / radius);
      alone.set(id, g);
    }
    let m = paints.get(skin);
    if (!m) paints.set(skin, (m = skin.material((part.material as T.MeshBasicMaterial).map)));
    node.add(new T.Mesh(g, m));
  };
  const now = loaded();
  if (now) fill(now);
  else source().then(fill, () => {}); // offline: it stays an empty group
  return node;
}

/** Everything Ravel wears, as one skinned mesh. Rebuilt only when the notions change. */
export class Worn {
  private mesh: T.SkinnedMesh | null = null;
  private key = '';
  constructor(private node: T.Object3D, private joints: Joints, private from: T.Group, private material: T.Material) {}
  update(notions: Map<string, number>) {
    let key = '';
    for (const id of notionIds) key += Math.min(MOST, notions.get(id) ?? 0);
    if (key === this.key) return;
    this.key = key;
    this.clear();
    const bones: T.Object3D[] = [],
      parts: T.BufferGeometry[] = [];
    for (const [i, id] of notionIds.entries())
      for (const [joint, x, y, z, rx, ry, rz, size] of spots[id].slice(0, +key[i] * (id === 'felt' ? 2 : 1))) {
        const bone = this.joints[joint];
        if (!bones.includes(bone)) bones.push(bone);
        const deg = Math.PI / 180;
        const g = mesh(this.from, id)!.geometry.clone();
        g.applyMatrix4(
          new T.Matrix4().compose(
            new T.Vector3(x, y, z).divideScalar(100),
            new T.Quaternion().setFromEuler(new T.Euler(rx * deg, ry * deg, rz * deg, 'YXZ')),
            new T.Vector3(size, size, size),
          ),
        );
        // Each piece belongs to one joint and is already in its space, so the bind matrices stay identity.
        const n = g.getAttribute('position').count,
          index = new Uint16Array(n * 4),
          weight = new Float32Array(n * 4);
        for (let k = 0; k < n; k++) {
          index[k * 4] = bones.indexOf(bone);
          weight[k * 4] = 1;
        }
        g.setAttribute('skinIndex', new T.Uint16BufferAttribute(index, 4));
        g.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4));
        parts.push(g);
      }
    if (!parts.length) return;
    this.mesh = new T.SkinnedMesh(mergeGeometries(parts), this.material);
    for (const g of parts) g.dispose();
    this.node.add(this.mesh);
    this.mesh.bind(new T.Skeleton(bones as T.Bone[], bones.map(() => new T.Matrix4())), new T.Matrix4());
    this.mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.7, 0), 1.6);
  }
  clear() {
    this.mesh?.geometry.dispose();
    this.mesh?.skeleton.dispose();
    this.mesh?.removeFromParent();
    this.mesh = null;
  }
}
