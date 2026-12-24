import * as T from 'three';
import type { Rig, RigMaker, Species } from '../../game/types';
import { Skin } from '../../look/materials';

/** STAND-IN rig: a coloured box that leans. The fauna agents replace entries in `rigs` one at a time. */
export function boxRig(w: number, h: number, l: number, color: number): RigMaker {
  return async () => {
    const node = new T.Group(),
      skin = new Skin(),
      body = new T.Group();
    const g = new T.BoxGeometry(w, h, l).translate(0, h / 2, 0),
      c = new T.Color(color);
    g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: 24 }, () => [c.r, c.g, c.b]).flat(), 3));
    body.add(new T.Mesh(g, skin.material(null)));
    node.add(body);
    const mouth = new T.Object3D(),
      eye = new T.Object3D();
    mouth.position.set(0, h * 0.5, l * 0.55);
    eye.position.set(0, h * 0.8, l * 0.4);
    body.add(mouth, eye);
    const rig: Rig & { skin: Skin } = {
      node,
      skin,
      mouth,
      eye,
      size: { radius: Math.max(w, l) / 2, height: h, length: l },
      update(s) {
        body.position.y = Math.abs(Math.sin(s.time * 9)) * Math.min(0.15, s.vel.length() * 0.04);
        body.rotation.x = s.act === 'attack' ? 0.4 : s.act === 'windup' ? -0.3 : 0;
        body.rotation.z = s.dead ? Math.PI / 2 : 0;
      },
      flash(v) {
        skin.flash(v);
      },
      dispose() {
        g.dispose();
        skin.dispose();
      },
    };
    return rig;
  };
}
export const rigs: Record<Species, RigMaker> = {
  nib: boxRig(0.3, 0.32, 0.4, 0xd8cdb4),
  shuttlejaw: boxRig(0.6, 0.55, 2.2, 0x6f8a72),
  snips: boxRig(0.5, 0.4, 0.9, 0x5a5563),
  heddle: boxRig(1.6, 5.5, 2.4, 0x9a927e),
  beadle: boxRig(0.9, 2.2, 0.7, 0x4a6a62),
};
