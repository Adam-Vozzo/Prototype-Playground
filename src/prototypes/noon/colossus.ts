/**
 * Someone else. Past the southern edge of today there is a figure as tall as a
 * hill, made of whatever your shadow is made of so far. It keeps level with
 * you, turns when you turn, and with everything you find it stands a little
 * nearer: at first only the top of a head over the horizon.
 */
import { Mesh } from 'three';
import { figureKit } from './figure';
import { plaster } from './materials';
import { MOMENTS } from './moments';
import type { Player } from './player';
import type { Save } from './save';
import type { World } from './world';

const SCALE = 104;

export function createColossus(world: World) {
  let body: Mesh | null = null, n = -1, z = 1000, yaw = 0, x = NaN, step = 0;
  const clear = () => {
    body?.removeFromParent();
    body?.geometry.dispose();
    body = null;
    n = -1;
  };
  return {
    /** True while it is in view and near the middle of it. */
    seen: false,
    update(save: Save, p: Player, dt: number) {
      const on = world.day === 1 && save.found.length > 0;
      this.seen = false;
      if (!on) {
        if (body) body.visible = false;
        return;
      }
      if (n !== save.found.length) {
        const first = n < 0;
        clear();
        n = save.found.length;
        body = new Mesh(figureKit(save.found.map((f) => f.id), '#d8c6b4').build(), plaster);
        body.frustumCulled = false;
        body.userData.noShadow = true;
        body.scale.setScalar(SCALE);
        body.rotation.order = 'YXZ';
        world.extras.add(body);
        if (first) z = goal(n);
      }
      if (!body) return;
      body.visible = true;
      if (Number.isNaN(x) || Math.abs(p.x - x) > 400) x = p.x;
      // It is always a moment behind you.
      const k = 1 - Math.exp(-dt * 0.8), was = x;
      x += (p.x - x) * k;
      z += (goal(n) - z) * (1 - Math.exp(-dt * 0.25));
      let d = p.yaw - yaw;
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
      yaw += d * k;
      step += Math.abs(x - was) * 0.09;
      body.position.set(x, -8, z);
      body.rotation.set(0, yaw, Math.sin(step) * 0.02 * Math.min(1, Math.abs(p.x - x)));
      this.seen = Math.cos(p.yaw - Math.PI) > 0.92 && Math.abs(p.pitch) < 0.4 && p.z > 60;
    },
    dispose: clear,
  };
}
const goal = (n: number) => 960 - 430 * Math.sqrt(n / MOMENTS.length);
