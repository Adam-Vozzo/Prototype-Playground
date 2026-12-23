/** Tomorrow puts up a statue wherever you found something, of you as you were that day. */
import { Mesh } from 'three';
import { figureKit } from './figure';
import { plaster } from './materials';
import { momentById } from './moments';
import type { Save } from './save';
import type { World } from './world';

export function createStatues(world: World) {
  let up: Mesh[] = [], n = -1;
  const clear = () => {
    for (const m of up) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    up = [];
    n = -1;
  };
  return {
    update(save: Save) {
      if (world.day !== 2) {
        if (n >= 0) clear();
        return;
      }
      if (n === save.found.length) return;
      clear();
      n = save.found.length;
      save.found.forEach((f, i) => {
        const spec = world.places.find((p) => p.id === f.id);
        if (!spec || momentById.get(f.id)?.day === 2) return;
        const k = figureKit(save.found.slice(0, i + 1).map((q) => q.id), '#f3ead8');
        k.box('#e8b04a', 0, -0.62, 0, 1.6, 0.62, 1.6).box('#f3ead8', 0, -1.4, 0, 2, 0.8, 2);
        const m = new Mesh(k.build(), plaster);
        // On the side you came from, looking at the thing you found.
        const x = spec.x - Math.min(spec.r * 0.82, 30), z = spec.z + 6;
        if (world.land.kept(x, z) < 0.5) return;
        m.position.set(x, world.land.height(x, z) + 1.4 * 3, z);
        m.scale.setScalar(3);
        m.rotation.y = -Math.PI / 2;
        world.extras.add(m);
        up.push(m);
      });
    },
    dispose: clear,
  };
}
