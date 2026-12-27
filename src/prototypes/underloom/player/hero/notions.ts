import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Skin } from '../../look/materials';
import { loaded, source, type JointName, type Joints } from './model';

type Spot = [joint: JointName, x: number, y: number, z: number, rx: number, ry: number, rz: number, size: number];

/** Where each is worn, centimetres and degrees in the joint's own space (+X is Ravel's left, +Z the front). No two share a place: any eight can meet. */
const spots: Record<string, Spot[]> = {
  /* the bell */
  thimble: [['clapper', 0, -10.4, 0, 0, 0, 0, 1]],
  muffle: [['clapper', 0, -5.4, 0, 0, 20, 0, 1]],
  bodkin: [
    ['hat', 3, 13.6, 2, 12, 0, -72, 1.15],
    ['hat', 0, 10, -2, 8, -34, -80, 1.05],
  ],
  'button-eye': [['hat', -6, 13, -12.2, -4, 206, 0, 1]],
  lightningrod: [['hat', 0, 27, 0, 0, 0, 0, 1]],
  kitetail: [['hat', 9.6, 2.6, -15.4, 24, -20, 0, 1.15]],
  candle: [['hat', 15, 3.4, 8, 24, 0, 0, 1]],
  /* head and shoulders */
  seed: [['head', 13.2, 9, 1, 0, 70, -58, 1.35]],
  weathervane: [['chest', -17, 27, -1, 0, 30, 10, 1]],
  // Riveted down either side of the back seam.
  eyelet: [
    ['chest', -7.6, 13, -10.4, -4, 202, 0, 0.8],
    ['chest', 7.6, 13, -10.4, -4, 158, 0, 0.8],
  ],
  tape: [['chest', 0, 0, 0, 0, 0, 0, 1]],
  magpie: [['chest', 9.8, 18.6, 8.6, -14, 40, 8, 0.9]],
  pinch: [['chest', -9.8, 18.6, 8.2, -14, -46, 0, 0.8]],
  /* the smock */
  button: [['chest', 4.9, 9, 12, -3, 14, 30, 0.8]],
  partner: [['chest', -4.6, 13, 12.4, -8, -14, 8, 0.9]],
  whistle: [['chest', 0, 6, 14, 0, 0, 0, 0.85]],
  patchwork: [['chest', 5.4, 3.4, -13.2, 4, 184, 45, 1.2]],
  /* the belt, going round */
  bobbin: [['hips', -15.2, 4, -4.6, 4, 0, 8, 0.9]],
  metronome: [['hips', 16.4, 3, 1, 0, 80, 4, 0.8]],
  wax: [['hips', -16.6, -2, 4, 0, -74, -8, 0.8]],
  salt: [['hips', 11.4, 1, 11, 0, 44, 10, 0.8]],
  spore: [['hips', 14.4, 1, -8.6, 10, 120, -8, 0.9]],
  chalk: [['hips', 4.6, 9.4, -13.2, 14, 180, 8, 0.9]],
  sinker: [['hips', 8.4, 0, -13.6, 8, 160, 0, 1]],
  fate: [['hips', -9.4, 7.2, -13.2, 6, 206, 0, 1]],
  /* hands and feet */
  cushion: [['foreL', 5.4, -10.6, 0.6, 0, 0, -84, 0.8]],
  felt: [
    ['footL', 0, 0, 0, 0, 0, 0, 1],
    ['footR', 0, 0, 0, 0, 0, 0, 1],
  ],
  soap: [['shinR', -5.8, -7.4, 1, 0, 90, 6, 0.9]],
};
const ids = Object.keys(spots);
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
    const on = ids.filter((id) => notions.has(id)),
      key = on.join();
    if (key === this.key) return;
    this.key = key;
    this.clear();
    const bones: T.Object3D[] = [],
      parts: T.BufferGeometry[] = [];
    for (const id of on)
      for (const [joint, x, y, z, rx, ry, rz, size] of spots[id]) {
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
