import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import url from '../../models/Ravel.glb?url';
import { silk } from './silk';

/** Joints of Ravel.glb. Each rests unrotated (limbs hang straight down) except the hat, which is tipped back. */
export type Sided = 'arm' | 'fore' | 'hand' | 'fingers' | 'tips' | 'leg' | 'shin' | 'foot' | 'hair' | 'lid';
export type JointName =
  | 'hips'
  | 'chest'
  | 'neck'
  | 'head'
  | 'hat'
  | 'clapper'
  | 'hairBack'
  | 'crook'
  | 'spool'
  | 'tip'
  | 'lens'
  | 'tailA'
  | 'tailB'
  | `${Sided}${'L' | 'R'}`;
export type Joints = Record<JointName, T.Object3D>;

const soft = /^(head|neck|hair)/;
let file: Promise<T.Group> | null = null,
  ready: T.Group | null = null;

/** The model, if it has arrived. */
export const loaded = () => ready;

/** The model as it left Blender, loaded once. Clone before changing anything. */
export function source(): Promise<T.Group> {
  if (file) return file;
  file = new GLTFLoader().loadAsync(url).then(({ scene }) => {
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      // Facets everywhere; only skin, hair and rolled cloth turn their edges.
      o.geometry = toCreasedNormals(o.geometry, soft.test(o.name) ? 1 : 0.32);
      const { map } = o.material as T.MeshBasicMaterial;
      if (map) map.magFilter = T.NearestFilter;
    });
    // One notion is only a thread, and isn't in the file.
    const other = scene.getObjectByName('n_tape_m') as T.Mesh | undefined;
    if (other) {
      const fate = new T.Mesh(silk(other.geometry), other.material);
      fate.name = 'n_fate_m';
      scene.getObjectByName('notions')!.add(fate);
    }
    return (ready = scene);
  });
  // A dropped connection shouldn't be remembered: the next caller tries again.
  file.catch(() => (file = null));
  return file;
}
/** Ravel's joints and rest mesh, without the notions. */
export async function body(): Promise<{ root: T.Group; joints: Joints }> {
  const root = (await source()).clone(true);
  root.getObjectByName('notions')!.removeFromParent();
  const joints = {} as Joints;
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return void (joints[o.name as JointName] = o);
    o.geometry = o.geometry.clone(); // fuse() consumes it
  });
  return { root, joints };
}
