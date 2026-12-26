import * as T from 'three';
import type { Skin } from '../../look/materials';
import { shape } from '../../sim/goods/carve';
import { goodsSheet } from '../../sim/goods/sheet';
import { tops } from '../../sim/goods/standing';
import type { Joints } from './model';

/** Where the iron leaves the wood, metres up the Crook from the grip. */
const NECK = 0.66;
/** Where each head's business end is, and how big it is made. */
const ends: Record<string, { tip: [number, number, number]; size: number; at: number }> = {
  teasel: { tip: [0, 1.0, 0], size: 0.86, at: 0.72 },
  gaff: { tip: [0, 1.24, 0], size: 0.86, at: 0.72 },
  weight: { tip: [0, 0.9, 0.05], size: 0.76, at: 0.8 },
};

/** Cut the hook off the shaft, so that it can come off. Before fuse(). */
export function unhook(j: Joints): T.Object3D {
  const whole = j.crook.getObjectByName('crook_m') as T.Mesh,
    flat = whole.geometry.index ? whole.geometry.toNonIndexed() : whole.geometry,
    pos = flat.getAttribute('position'),
    hook: number[] = [],
    shaft: number[] = [];
  for (let i = 0; i < pos.count; i += 3) (Math.min(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2)) >= NECK - 0.02 ? hook : shaft).push(i, i + 1, i + 2);
  const part = (list: number[], down: number) => {
    const g = new T.BufferGeometry();
    for (const name of Object.keys(flat.attributes)) {
      const a = flat.getAttribute(name),
        out = new Float32Array(list.length * a.itemSize);
      list.forEach((v, k) => {
        for (let c = 0; c < a.itemSize; c++) out[k * a.itemSize + c] = a.getComponent(v, c);
      });
      g.setAttribute(name, new T.BufferAttribute(out, a.itemSize));
    }
    return g.translate(0, down, 0);
  };
  const m = new T.Mesh(part(hook, -NECK), whole.material);
  m.name = 'hook_m';
  m.position.y = NECK;
  j.crook.add(m);
  whole.geometry = part(shaft, 0);
  return m;
}

/** The head that is on it now. */
export class CrookHead {
  private id = 'plain';
  private mesh: T.Mesh | null = null;
  private home = new T.Vector3();
  constructor(private j: Joints, private hook: T.Object3D, private skin: Skin) {
    this.home.copy(j.tip.position);
  }
  update(id = 'plain') {
    if (id === this.id) return;
    this.id = id;
    this.mesh?.removeFromParent();
    this.mesh = null;
    const end = ends[id];
    this.hook.scale.setScalar(end ? 0 : 1);
    if (!end) return void this.j.tip.position.copy(this.home);
    this.j.tip.position.set(...end.tip);
    // The same iron that hung in the room, which is how you know it.
    const { body } = shape('crook:' + id, (c) => tops[id](c));
    this.mesh = new T.Mesh(body!, this.skin.material(goodsSheet()));
    this.mesh.position.y = end.at;
    this.mesh.scale.setScalar(end.size);
    if (id === 'gaff') this.mesh.rotation.y = -Math.PI / 2;
    this.j.crook.add(this.mesh);
  }
  dispose() {
    this.mesh?.removeFromParent();
  }
}
